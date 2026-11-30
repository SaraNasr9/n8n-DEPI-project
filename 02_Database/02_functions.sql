-- =====================================================================
-- 02_functions.sql  -  business logic as atomic SQL functions
-- Run as clinic_owner on clinic_app (after 01_schema.sql). Safe to re-run.
--
-- Design:
--  * n8n never touches tables directly. Every workflow calls ONE function:
--       SELECT app.api_xxx($1::jsonb) AS r;        (parameterized)
--  * Each api_* function runs in a single transaction, so multi-step
--    writes (appointment + outbox + reminders + audit) are atomic.
--  * Functions are SECURITY DEFINER: the runtime role can EXECUTE them
--    but has no direct table privileges.
--  * Standard result: {"ok":bool,"http":int,"code":text,"message":text,"data":...}
--    n8n uses "http" as the HTTP status code of the webhook response.
-- =====================================================================
SET client_min_messages = warning;

-- ---------------------------------------------------------------- helpers
CREATE OR REPLACE FUNCTION app._r(p_ok boolean, p_http int, p_code text, p_msg text, p_data jsonb DEFAULT NULL)
RETURNS jsonb LANGUAGE sql IMMUTABLE AS $$
  SELECT jsonb_build_object('ok',p_ok,'http',p_http,'code',p_code,'message',p_msg,'data',p_data)
$$;

CREATE OR REPLACE FUNCTION app._hash(p text) RETURNS text
LANGUAGE sql IMMUTABLE SET search_path = app, public AS $$ SELECT encode(digest(p,'sha256'),'hex') $$;

CREATE OR REPLACE FUNCTION app._new_token() RETURNS text
LANGUAGE sql VOLATILE SET search_path = app, public AS $$ SELECT encode(gen_random_bytes(32),'hex') $$;

CREATE OR REPLACE FUNCTION app._uuid(p text) RETURNS uuid LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN RETURN p::uuid; EXCEPTION WHEN others THEN RETURN NULL; END $$;

-- SECURITY FIX (F-05): safe casts for user input -> NULL instead of an uncaught SQL error (HTTP 500 / WF-24 alert flood)
CREATE OR REPLACE FUNCTION app._bool(p text) RETURNS boolean LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN RETURN p::boolean; EXCEPTION WHEN others THEN RETURN NULL; END $$;

CREATE OR REPLACE FUNCTION app._int(p text) RETURNS int LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN RETURN p::int; EXCEPTION WHEN others THEN RETURN NULL; END $$;

CREATE OR REPLACE FUNCTION app._bigint(p text) RETURNS bigint LANGUAGE plpgsql IMMUTABLE AS $$
BEGIN RETURN p::bigint; EXCEPTION WHEN others THEN RETURN NULL; END $$;

CREATE OR REPLACE FUNCTION app._ts(p text) RETURNS timestamptz LANGUAGE plpgsql STABLE AS $$
BEGIN
  IF p IS NULL OR p !~ '^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}' THEN RETURN NULL; END IF;
  RETURN p::timestamptz;
EXCEPTION WHEN others THEN RETURN NULL; END $$;

CREATE OR REPLACE FUNCTION app._iso(p timestamptz) RETURNS text LANGUAGE sql STABLE AS $$
  SELECT to_char(p AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"') $$;

CREATE OR REPLACE FUNCTION app._local(p timestamptz) RETURNS text
LANGUAGE sql STABLE SET search_path = app, public AS $$
  SELECT to_char(p AT TIME ZONE (SELECT timezone FROM app.clinic),'Dy DD Mon YYYY HH24:MI') $$;

CREATE OR REPLACE FUNCTION app._origin_ok(p_origin text) RETURNS boolean
LANGUAGE sql STABLE SET search_path = app, public AS $$
  SELECT coalesce(p_origin,'') = '' OR EXISTS (SELECT 1 FROM app.clinic WHERE p_origin = ANY(allowed_origins))
$$;

CREATE OR REPLACE FUNCTION app._audit(p_actor uuid, p_action text, p_entity text, p_id text, p_details jsonb DEFAULT '{}')
RETURNS void LANGUAGE sql SET search_path = app, public AS $$
  INSERT INTO app.audit_log(actor_user_id, action, entity, entity_id, details) VALUES (p_actor,p_action,p_entity,p_id,p_details)
$$;

-- appointment as JSON (safe for patient/staff screens)
CREATE OR REPLACE FUNCTION app._appt(p_id uuid) RETURNS jsonb
LANGUAGE sql STABLE SET search_path = app, public AS $$
  SELECT jsonb_build_object(
    'id', a.id, 'status', a.status, 'startsAt', app._iso(a.starts_at), 'endsAt', app._iso(a.ends_at),
    'startsLocal', app._local(a.starts_at), 'doctorId', d.id, 'doctorName', d.full_name,
    'serviceId', s.id, 'serviceName', s.name, 'price', s.price, 'currency', s.currency,
    'preparation', s.preparation, 'patientConfirmed', a.patient_confirmed_at IS NOT NULL,
    'visitType', a.visit_type, 'paymentMethod', a.payment_method, 'notes', a.notes,
    'contactName', a.contact_name, 'contactPhone', a.contact_phone, 'contactEmail', a.contact_email,
    'source', a.source, 'syncError', a.sync_error, 'cancelReason', a.cancel_reason, 'cancelledBy', a.cancelled_by,
    'hasFeedback', EXISTS (SELECT 1 FROM app.feedback f WHERE f.appointment_id = a.id),
    'canChange', a.status IN ('pending_calendar_sync','confirmed','calendar_sync_failed') AND a.starts_at > now())
  FROM app.appointments a JOIN app.doctors d ON d.id = a.doctor_id JOIN app.services s ON s.id = a.service_id
  WHERE a.id = p_id
$$;

-- Validates a requested slot. Returns NULL when valid, otherwise {code,message}.
CREATE OR REPLACE FUNCTION app._check_slot(p_doctor uuid, p_service uuid, p_start timestamptz,
                                           p_exclude uuid, p_patient boolean)
RETURNS jsonb LANGUAGE plpgsql STABLE SET search_path = app, public AS $$
DECLARE c app.clinic; s app.services; v_end timestamptz; ls timestamp; le timestamp;
BEGIN
  SELECT * INTO c FROM app.clinic;
  SELECT * INTO s FROM app.services WHERE id = p_service AND active;
  IF NOT FOUND THEN RETURN jsonb_build_object('code','INVALID_SERVICE','message','The selected service does not exist.'); END IF;
  IF NOT EXISTS (SELECT 1 FROM app.doctors WHERE id = p_doctor AND active) THEN
    RETURN jsonb_build_object('code','INVALID_DOCTOR','message','The selected doctor does not exist.'); END IF;
  IF NOT EXISTS (SELECT 1 FROM app.doctor_services WHERE doctor_id = p_doctor AND service_id = p_service) THEN
    RETURN jsonb_build_object('code','DOCTOR_SERVICE_MISMATCH','message','This doctor does not offer the selected service.'); END IF;
  IF p_start IS NULL THEN RETURN jsonb_build_object('code','INVALID_DATE','message','The date/time is not valid.'); END IF;
  IF p_start <= now() THEN RETURN jsonb_build_object('code','DATE_IN_PAST','message','The selected time is in the past.'); END IF;
  IF p_patient AND p_start < now() + make_interval(mins => c.min_lead_minutes) THEN
    RETURN jsonb_build_object('code','TOO_SOON','message', format('Bookings must be at least %s minutes in advance.', c.min_lead_minutes)); END IF;
  IF p_start > now() + make_interval(days => c.max_days_ahead) THEN
    RETURN jsonb_build_object('code','TOO_FAR','message', format('Bookings are open up to %s days ahead.', c.max_days_ahead)); END IF;
  v_end := p_start + make_interval(mins => s.duration_minutes);
  ls := p_start AT TIME ZONE c.timezone; le := v_end AT TIME ZONE c.timezone;
  IF ls::date <> le::date OR NOT EXISTS (
       SELECT 1 FROM app.working_hours w
       WHERE w.doctor_id = p_doctor AND w.weekday = extract(dow FROM ls)
         AND ls::time >= w.start_time AND le::time <= w.end_time) THEN
    RETURN jsonb_build_object('code','OUTSIDE_WORKING_HOURS','message','The doctor is not working at the selected time.'); END IF;
  IF EXISTS (SELECT 1 FROM app.blocked_periods b WHERE (b.doctor_id = p_doctor OR b.doctor_id IS NULL)
               AND tstzrange(b.starts_at,b.ends_at,'[)') && tstzrange(p_start,v_end,'[)')) THEN
    RETURN jsonb_build_object('code','BLOCKED_PERIOD','message','The clinic/doctor is unavailable at the selected time.'); END IF;
  IF EXISTS (SELECT 1 FROM app.appointments a WHERE a.doctor_id = p_doctor AND a.id IS DISTINCT FROM p_exclude
               AND a.status IN ('pending_calendar_sync','confirmed','calendar_sync_failed')
               AND tstzrange(a.starts_at,a.ends_at,'[)') && tstzrange(p_start,v_end,'[)')) THEN
    RETURN jsonb_build_object('code','SLOT_UNAVAILABLE','message','The selected time is no longer available.'); END IF;
  RETURN NULL;
END $$;

-- (re)creates the reminder rows for an appointment; only reminders still in the future
CREATE OR REPLACE FUNCTION app._schedule_reminders(p_appt uuid) RETURNS void
LANGUAGE plpgsql SET search_path = app, public AS $$
DECLARE c app.clinic; v_start timestamptz; k text; m int;
BEGIN
  SELECT * INTO c FROM app.clinic;
  SELECT starts_at INTO v_start FROM app.appointments WHERE id = p_appt;
  FOR k, m IN SELECT * FROM (VALUES ('reminder_24h', c.reminder1_minutes),
                                    ('confirmation_request', c.confirm_request_minutes),
                                    ('reminder_2h', c.reminder2_minutes)) v LOOP
    IF v_start - make_interval(mins => m) > now() THEN
      INSERT INTO app.reminders(appointment_id, kind, due_at) VALUES (p_appt, k, v_start - make_interval(mins => m))
      ON CONFLICT (appointment_id, kind) DO UPDATE
        SET due_at = EXCLUDED.due_at, status = 'pending', attempts = 0, sent_at = NULL, last_error = NULL, locked_until = NULL;
    ELSE
      UPDATE app.reminders SET status = 'skipped' WHERE appointment_id = p_appt AND kind = k AND status IN ('pending','processing');
    END IF;
  END LOOP;
END $$;

-- ================================================================ AUTH
CREATE OR REPLACE FUNCTION app._create_session(p_user uuid) RETURNS text
LANGUAGE plpgsql SET search_path = app, public AS $$
DECLARE v_token text := app._new_token(); c app.clinic;
BEGIN
  SELECT * INTO c FROM app.clinic;
  INSERT INTO app.sessions(user_id, token_hash, expires_at)
  VALUES (p_user, app._hash(v_token), now() + make_interval(days => c.session_days));
  RETURN v_token;
END $$;

CREATE OR REPLACE FUNCTION app.api_register(p jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = app, public AS $$
DECLARE v_email text := lower(trim(p->>'email')); v_pw text := p->>'password';
        v_name text := trim(p->>'fullName'); v_phone text := trim(coalesce(p->>'phone','')); v_id uuid; v_token text;
BEGIN
  IF NOT app._origin_ok(p->>'origin') THEN RETURN app._r(false,403,'BAD_ORIGIN','Request origin not allowed.'); END IF;
  IF v_email IS NULL OR v_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' OR length(v_email) > 200 THEN
    RETURN app._r(false,400,'INVALID_EMAIL','Please enter a valid email address.'); END IF;
  IF v_pw IS NULL OR length(v_pw) < 8 OR octet_length(v_pw) > 72 THEN
    RETURN app._r(false,400,'INVALID_PASSWORD','Password must be 8-72 characters.'); END IF;
  IF v_name IS NULL OR length(v_name) NOT BETWEEN 2 AND 100 THEN
    RETURN app._r(false,400,'INVALID_NAME','Please enter your full name.'); END IF;
  IF v_phone !~ '^[0-9+ ()-]{0,20}$' THEN RETURN app._r(false,400,'INVALID_PHONE','Please enter a valid phone number.'); END IF;
  IF coalesce(app._bool(p->>'consent'), false) IS NOT TRUE THEN
    RETURN app._r(false,400,'CONSENT_REQUIRED','Please accept the privacy notice.'); END IF;
  BEGIN
    INSERT INTO app.users(email, full_name, phone, password_hash, role, consent_at)
    VALUES (v_email, v_name, v_phone, crypt(v_pw, gen_salt('bf', 10)), 'patient', now())   -- always patient
    RETURNING id INTO v_id;
  EXCEPTION WHEN unique_violation THEN
    RETURN app._r(false,409,'EMAIL_TAKEN','An account with this email already exists. Please log in.');
  END;
  v_token := app._create_session(v_id);
  PERFORM app._audit(v_id,'register','user',v_id::text);
  RETURN app._r(true,201,'REGISTERED','Account created.',
    jsonb_build_object('token',v_token,'user',jsonb_build_object('id',v_id,'fullName',v_name,'email',v_email,'role','patient')));
END $$;

CREATE OR REPLACE FUNCTION app.api_login(p jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = app, public AS $$
DECLARE v_email text := lower(trim(coalesce(p->>'email',''))); u app.users; v_fails int;
BEGIN
  IF NOT app._origin_ok(p->>'origin') THEN RETURN app._r(false,403,'BAD_ORIGIN','Request origin not allowed.'); END IF;
  SELECT count(*) INTO v_fails FROM app.login_attempts
   WHERE lower(email) = v_email AND NOT success AND attempted_at > now() - interval '15 minutes';
  IF v_fails >= 5 THEN RETURN app._r(false,429,'TOO_MANY_ATTEMPTS','Too many failed attempts. Try again in 15 minutes.'); END IF;
  SELECT * INTO u FROM app.users WHERE lower(email) = v_email;
  IF NOT FOUND OR u.status <> 'active' OR u.password_hash <> crypt(coalesce(p->>'password',''), u.password_hash) THEN
    INSERT INTO app.login_attempts(email, success) VALUES (v_email, false);
    RETURN app._r(false,401,'INVALID_CREDENTIALS','Email or password is incorrect.');   -- generic on purpose
  END IF;
  INSERT INTO app.login_attempts(email, success) VALUES (v_email, true);
  RETURN app._r(true,200,'LOGGED_IN','Logged in.', jsonb_build_object('token', app._create_session(u.id),
    'user', jsonb_build_object('id',u.id,'fullName',u.full_name,'email',u.email,'role',u.role)));
END $$;

CREATE OR REPLACE FUNCTION app.api_logout(p jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = app, public AS $$
BEGIN
  UPDATE app.sessions SET revoked_at = now() WHERE token_hash = app._hash(coalesce(p->>'token','')) AND revoked_at IS NULL;
  RETURN app._r(true,200,'LOGGED_OUT','Logged out.');
END $$;

-- Called by SUB-01 Authorize for EVERY protected request.
-- p: {token, origin, requiredRole: 'any'|'patient'|'staff'}
CREATE OR REPLACE FUNCTION app.api_authorize(p jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = app, public AS $$
DECLARE s app.sessions; u app.users; c app.clinic; v_req text := coalesce(p->>'requiredRole','any');
BEGIN
  SELECT * INTO c FROM app.clinic;
  IF NOT app._origin_ok(p->>'origin') THEN RETURN app._r(false,403,'BAD_ORIGIN','Request origin not allowed.'); END IF;
  IF coalesce(p->>'token','') = '' THEN RETURN app._r(false,401,'NOT_AUTHENTICATED','Please log in.'); END IF;
  SELECT * INTO s FROM app.sessions WHERE token_hash = app._hash(p->>'token');
  IF NOT FOUND OR s.revoked_at IS NOT NULL OR s.expires_at < now()
     OR s.last_seen_at < now() - make_interval(hours => c.session_idle_hours) THEN
    RETURN app._r(false,401,'SESSION_EXPIRED','Your session has expired. Please log in again.'); END IF;
  SELECT * INTO u FROM app.users WHERE id = s.user_id;
  IF u.status <> 'active' THEN RETURN app._r(false,401,'ACCOUNT_DISABLED','Account disabled.'); END IF;
  IF v_req <> 'any' AND u.role <> v_req THEN RETURN app._r(false,403,'FORBIDDEN','You do not have permission for this action.'); END IF;
  UPDATE app.sessions SET last_seen_at = now() WHERE id = s.id;
  RETURN app._r(true,200,'AUTHORIZED','OK', jsonb_build_object('userId',u.id,'role',u.role,'fullName',u.full_name,
                                                               'email',u.email,'sessionId',s.id));
END $$;

-- ================================================================ PUBLIC
CREATE OR REPLACE FUNCTION app.api_public_info(p jsonb DEFAULT '{}') RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = app, public AS $$
  SELECT app._r(true,200,'OK','OK', jsonb_build_object(
    'clinic', (SELECT jsonb_build_object('name',name,'address',address,'phone',phone,'email',email,'mapUrl',map_url,
               'openingHours',opening_hours_text,'policies',policies_text,'timezone',timezone,
               'emergencyNumber',emergency_number) FROM app.clinic),
    'services', coalesce((SELECT jsonb_agg(jsonb_build_object('id',s.id,'name',s.name,'description',s.description,
               'price',s.price,'currency',s.currency,'durationMinutes',s.duration_minutes,'preparation',s.preparation,
               'doctorIds',(SELECT coalesce(jsonb_agg(ds.doctor_id),'[]') FROM app.doctor_services ds JOIN app.doctors d ON d.id=ds.doctor_id AND d.active WHERE ds.service_id=s.id))
               ORDER BY s.name) FROM app.services s WHERE s.active),'[]'),
    'doctors', coalesce((SELECT jsonb_agg(jsonb_build_object('id',d.id,'fullName',d.full_name,'specialty',d.specialty,'bio',d.bio,
               'serviceIds',(SELECT coalesce(jsonb_agg(ds.service_id),'[]') FROM app.doctor_services ds WHERE ds.doctor_id=d.id))
               ORDER BY d.full_name) FROM app.doctors d WHERE d.active),'[]'),
    'faqs', coalesce((SELECT jsonb_agg(jsonb_build_object('question',question,'answer',answer,'category',category) ORDER BY sort_order,id)
               FROM app.faq_items WHERE published),'[]')))
$$;

-- p: {serviceId, doctorId (optional), date 'YYYY-MM-DD' in clinic local time}
CREATE OR REPLACE FUNCTION app.api_availability(p jsonb) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = app, public AS $$
DECLARE c app.clinic; s app.services; v_date date; v_doc uuid := app._uuid(p->>'doctorId'); v_slots jsonb;
BEGIN
  SELECT * INTO c FROM app.clinic;
  SELECT * INTO s FROM app.services WHERE id = app._uuid(p->>'serviceId') AND active;
  IF NOT FOUND THEN RETURN app._r(false,422,'INVALID_SERVICE','Please choose a valid service.'); END IF;
  IF coalesce(p->>'doctorId','') <> '' AND v_doc IS NULL THEN RETURN app._r(false,422,'INVALID_DOCTOR','Invalid doctor.'); END IF;
  BEGIN v_date := (p->>'date')::date; EXCEPTION WHEN others THEN v_date := NULL; END;
  IF v_date IS NULL OR (p->>'date') !~ '^\d{4}-\d{2}-\d{2}$' THEN RETURN app._r(false,422,'INVALID_DATE','Date must be YYYY-MM-DD.'); END IF;
  IF v_date < (now() AT TIME ZONE c.timezone)::date THEN RETURN app._r(false,422,'DATE_IN_PAST','The selected date is in the past.'); END IF;
  IF v_date > (now() AT TIME ZONE c.timezone)::date + c.max_days_ahead THEN RETURN app._r(false,422,'TOO_FAR','Date is too far ahead.'); END IF;

  WITH cand AS (
    SELECT d.id AS doctor_id, d.full_name,
           ((v_date + w.start_time) AT TIME ZONE c.timezone) + make_interval(mins => g * c.slot_minutes) AS st
    FROM app.doctors d
    JOIN app.doctor_services ds ON ds.doctor_id = d.id AND ds.service_id = s.id
    JOIN app.working_hours w ON w.doctor_id = d.id AND w.weekday = extract(dow FROM v_date)
    CROSS JOIN LATERAL generate_series(0, floor(extract(epoch FROM (w.end_time - w.start_time))/60 / c.slot_minutes)::int) g
    WHERE d.active AND (v_doc IS NULL OR d.id = v_doc)
  ), ok AS (
    SELECT * FROM cand
    WHERE ((st + make_interval(mins => s.duration_minutes)) AT TIME ZONE c.timezone)::time
            <= (SELECT max(w.end_time) FROM app.working_hours w WHERE w.doctor_id = cand.doctor_id AND w.weekday = extract(dow FROM v_date)
                AND (cand.st AT TIME ZONE c.timezone)::time >= w.start_time)
      AND app._check_slot(cand.doctor_id, s.id, cand.st, NULL, true) IS NULL
  )
  SELECT coalesce(jsonb_agg(jsonb_build_object('doctorId',doctor_id,'doctorName',full_name,'startsAt',app._iso(st),
                  'time',to_char(st AT TIME ZONE c.timezone,'HH24:MI')) ORDER BY st, full_name),'[]')
  INTO v_slots FROM ok;
  RETURN app._r(true,200,'OK','OK', jsonb_build_object('date',v_date,'serviceId',s.id,'durationMinutes',s.duration_minutes,'slots',v_slots));
END $$;

-- ================================================================ BOOKING
-- p: {userId, serviceId, doctorId, startsAt (ISO with offset), idempotencyKey, source}
CREATE OR REPLACE FUNCTION app.api_book(p jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = app, public AS $$
DECLARE v_user uuid := app._uuid(p->>'userId'); v_key text := p->>'idempotencyKey';
        v_srv uuid := app._uuid(p->>'serviceId'); v_doc uuid := app._uuid(p->>'doctorId');
        v_start timestamptz := app._ts(p->>'startsAt'); v_hash text; v_prev app.idempotency_records;
        v_err jsonb; v_id uuid; v_res jsonb; v_dur int;
BEGIN
  IF v_user IS NULL OR NOT EXISTS (SELECT 1 FROM app.users WHERE id = v_user AND role = 'patient' AND status = 'active') THEN
    RETURN app._r(false,403,'FORBIDDEN','Only patient accounts can book.'); END IF;
  IF v_key IS NULL OR length(v_key) NOT BETWEEN 8 AND 100 THEN
    RETURN app._r(false,400,'IDEMPOTENCY_KEY_REQUIRED','Missing idempotency key.'); END IF;
  v_hash := app._hash(concat_ws('|', p->>'serviceId', p->>'doctorId', p->>'startsAt'));
  BEGIN   -- reserve the key first: a concurrent duplicate waits here, then sees the stored result
    INSERT INTO app.idempotency_records(user_id, operation, idem_key, request_hash, response)
    VALUES (v_user, 'book', v_key, v_hash, '{}');
  EXCEPTION WHEN unique_violation THEN
    SELECT * INTO v_prev FROM app.idempotency_records WHERE user_id = v_user AND operation = 'book' AND idem_key = v_key;
    IF v_prev.request_hash <> v_hash THEN
      RETURN app._r(false,409,'IDEMPOTENCY_CONFLICT','This request key was already used with different data.'); END IF;
    RETURN v_prev.response || jsonb_build_object('replayed', true);
  END;

  v_err := app._check_slot(v_doc, v_srv, v_start, NULL, true);
  IF v_err IS NOT NULL THEN
    v_res := app._r(false, CASE WHEN v_err->>'code' = 'SLOT_UNAVAILABLE' THEN 409 ELSE 422 END, v_err->>'code', v_err->>'message');
  ELSE
    SELECT duration_minutes INTO v_dur FROM app.services WHERE id = v_srv;
    BEGIN
      INSERT INTO app.appointments(patient_id, doctor_id, service_id, starts_at, ends_at,
                                   contact_name, contact_phone, contact_email, visit_type, payment_method, notes, source)
      VALUES (v_user, v_doc, v_srv, v_start, v_start + make_interval(mins => v_dur),
              left(trim(coalesce(p->>'patientName','')), 120),
              left(trim(coalesce(p->>'patientPhone','')), 40),
              left(trim(coalesce(p->>'patientEmail','')), 200),
              left(trim(coalesce(p->>'visitType','')), 60),
              left(trim(coalesce(p->>'paymentMethod','')), 120),
              left(trim(coalesce(p->>'notes','')), 1000),
              CASE WHEN p->>'source' IN ('web','chat','staff') THEN p->>'source' ELSE 'web' END)
      RETURNING id INTO v_id;
    EXCEPTION WHEN exclusion_violation THEN      -- lost the race: database guard wins
      v_id := NULL;
    END;
    IF v_id IS NULL THEN
      v_res := app._r(false,409,'SLOT_UNAVAILABLE','The selected time is no longer available.');
    ELSE
      INSERT INTO app.outbox_events(event_type, appointment_id) VALUES ('calendar.create', v_id);
      PERFORM app._schedule_reminders(v_id);
      PERFORM app._audit(v_user,'book','appointment',v_id::text, jsonb_build_object('source',p->>'source'));
      v_res := app._r(true,202,'PENDING_CALENDAR_SYNC','Booking received. Confirmation follows shortly.', app._appt(v_id));
    END IF;
  END IF;
  UPDATE app.idempotency_records SET response = v_res WHERE user_id = v_user AND operation = 'book' AND idem_key = v_key;
  RETURN v_res;
END $$;

-- p: {userId, role, appointmentId, action: cancel|reschedule|confirm, newStartsAt, reason, idempotencyKey}
CREATE OR REPLACE FUNCTION app.api_appointment_action(p jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = app, public AS $$
DECLARE v_user uuid := app._uuid(p->>'userId'); v_role text := p->>'role'; v_act text := p->>'action';
        a app.appointments; c app.clinic; v_new timestamptz; v_err jsonb; v_dur int; v_ok boolean;
        v_key text := p->>'idempotencyKey'; v_hash text; v_prev app.idempotency_records; v_res jsonb;
BEGIN
  SELECT * INTO c FROM app.clinic;
  IF v_act NOT IN ('cancel','reschedule','confirm') OR v_act IS NULL THEN RETURN app._r(false,400,'INVALID_ACTION','Unknown action.'); END IF;
  SELECT * INTO a FROM app.appointments WHERE id = app._uuid(p->>'appointmentId') FOR UPDATE;
  IF NOT FOUND OR (v_role <> 'staff' AND a.patient_id IS DISTINCT FROM v_user) THEN
    RETURN app._r(false,404,'NOT_FOUND','Appointment not found.'); END IF;      -- hide other patients' records

  IF v_act IN ('cancel','reschedule') THEN
    IF v_key IS NULL OR length(v_key) NOT BETWEEN 8 AND 100 THEN RETURN app._r(false,400,'IDEMPOTENCY_KEY_REQUIRED','Missing idempotency key.'); END IF;
    v_hash := app._hash(concat_ws('|', a.id, v_act, p->>'newStartsAt'));
    BEGIN
      INSERT INTO app.idempotency_records(user_id, operation, idem_key, request_hash, response) VALUES (v_user, v_act, v_key, v_hash, '{}');
    EXCEPTION WHEN unique_violation THEN
      SELECT * INTO v_prev FROM app.idempotency_records WHERE user_id = v_user AND operation = v_act AND idem_key = v_key;
      IF v_prev.request_hash <> v_hash THEN RETURN app._r(false,409,'IDEMPOTENCY_CONFLICT','This request key was already used with different data.'); END IF;
      RETURN v_prev.response || jsonb_build_object('replayed', true);
    END;
  END IF;

  IF a.status NOT IN ('pending_calendar_sync','confirmed','calendar_sync_failed') OR a.starts_at <= now() THEN
    v_res := app._r(false,422,'INVALID_STATE','This appointment can no longer be changed.');
  ELSIF v_act IN ('cancel','reschedule') AND v_role <> 'staff'
        AND a.starts_at < now() + make_interval(mins => c.cancel_cutoff_minutes) THEN
    v_res := app._r(false,422,'CHANGE_CUTOFF', format('Changes are allowed up to %s minutes before the appointment. Please call the clinic.', c.cancel_cutoff_minutes));
  ELSIF v_act = 'cancel' THEN
    UPDATE app.appointments SET status='cancelled', cancel_reason=left(coalesce(p->>'reason',''),300),
           cancelled_by=CASE WHEN v_role='staff' THEN 'staff' ELSE 'patient' END,
           updated_at=now(), version=version+1 WHERE id = a.id;
    UPDATE app.reminders SET status='skipped' WHERE appointment_id = a.id AND status IN ('pending','processing');
    INSERT INTO app.outbox_events(event_type, appointment_id) VALUES ('calendar.delete', a.id);
    PERFORM app._audit(v_user,'cancel','appointment',a.id::text, jsonb_build_object('role',v_role));
    v_res := app._r(true,202,'CANCELLED','Appointment cancelled.', app._appt(a.id));
  ELSIF v_act = 'reschedule' THEN
    v_new := app._ts(p->>'newStartsAt');
    v_err := app._check_slot(a.doctor_id, a.service_id, v_new, a.id, v_role <> 'staff');
    IF v_err IS NOT NULL THEN
      v_res := app._r(false, CASE WHEN v_err->>'code'='SLOT_UNAVAILABLE' THEN 409 ELSE 422 END, v_err->>'code', v_err->>'message');
    ELSE
      SELECT duration_minutes INTO v_dur FROM app.services WHERE id = a.service_id;
      v_ok := true;
      BEGIN
        UPDATE app.appointments SET starts_at = v_new, ends_at = v_new + make_interval(mins => v_dur),
               status = 'pending_calendar_sync', patient_confirmed_at = NULL, updated_at = now(), version = version + 1
         WHERE id = a.id;
      EXCEPTION WHEN exclusion_violation THEN v_ok := false;   -- original row is untouched
      END;
      IF NOT v_ok THEN
        v_res := app._r(false,409,'SLOT_UNAVAILABLE','The selected time is no longer available.');
      ELSE
        INSERT INTO app.outbox_events(event_type, appointment_id) VALUES ('calendar.update', a.id);
        PERFORM app._schedule_reminders(a.id);
        PERFORM app._audit(v_user,'reschedule','appointment',a.id::text, jsonb_build_object('from',app._iso(a.starts_at),'to',app._iso(v_new)));
        v_res := app._r(true,202,'PENDING_CALENDAR_SYNC','Appointment moved. Confirmation follows shortly.', app._appt(a.id));
      END IF;
    END IF;
  ELSE -- confirm attendance
    UPDATE app.appointments SET patient_confirmed_at = coalesce(patient_confirmed_at, now()), updated_at = now() WHERE id = a.id;
    UPDATE app.reminders SET status='skipped' WHERE appointment_id = a.id AND kind='confirmation_request' AND status='pending';
    UPDATE app.staff_tasks SET status='resolved', resolved_at=now() WHERE appointment_id = a.id AND kind='no_response' AND status='open';
    PERFORM app._audit(v_user,'confirm','appointment',a.id::text);
    v_res := app._r(true,200,'CONFIRMED','Thank you, your attendance is confirmed.', app._appt(a.id));
  END IF;

  IF v_act IN ('cancel','reschedule') THEN
    UPDATE app.idempotency_records SET response = v_res WHERE user_id = v_user AND operation = v_act AND idem_key = v_key;
  END IF;
  RETURN v_res;
END $$;

-- ================================================================ PATIENT PORTAL
CREATE OR REPLACE FUNCTION app.api_me(p jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = app, public AS $$
DECLARE u app.users;
BEGIN
  SELECT * INTO u FROM app.users WHERE id = app._uuid(p->>'userId');
  IF NOT FOUND THEN RETURN app._r(false,404,'NOT_FOUND','User not found.'); END IF;
  IF p->>'op' = 'update' THEN
    IF length(trim(coalesce(p->>'fullName',''))) NOT BETWEEN 2 AND 100 THEN RETURN app._r(false,400,'INVALID_NAME','Please enter your full name.'); END IF;
    IF coalesce(p->>'phone','') !~ '^[0-9+ ()-]{0,20}$' THEN RETURN app._r(false,400,'INVALID_PHONE','Please enter a valid phone number.'); END IF;
    UPDATE app.users SET full_name = trim(p->>'fullName'), phone = coalesce(p->>'phone',''), updated_at = now()
     WHERE id = u.id RETURNING * INTO u;
    PERFORM app._audit(u.id,'update_profile','user',u.id::text);
  END IF;
  RETURN app._r(true,200,'OK','OK', jsonb_build_object(
    'user', jsonb_build_object('id',u.id,'fullName',u.full_name,'email',u.email,'phone',u.phone,'role',u.role),
    'appointments', coalesce((SELECT jsonb_agg(app._appt(a.id) ORDER BY a.starts_at DESC)
                              FROM app.appointments a WHERE a.patient_id = u.id),'[]')));
END $$;

-- ================================================================ ONE-TIME LINKS
-- p: {token, action: peek|confirm|feedback, rating, comment}
CREATE OR REPLACE FUNCTION app.api_token_action(p jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = app, public AS $$
DECLARE t app.action_tokens; a app.appointments; v_act text := coalesce(p->>'action','peek'); v_rating int;
BEGIN
  SELECT * INTO t FROM app.action_tokens WHERE token_hash = app._hash(coalesce(p->>'token','')) FOR UPDATE;
  IF NOT FOUND OR t.expires_at < now() THEN RETURN app._r(false,404,'TOKEN_INVALID','This link is invalid or has expired.'); END IF;
  SELECT * INTO a FROM app.appointments WHERE id = t.appointment_id;
  IF v_act = 'peek' THEN
    RETURN app._r(true,200,'OK','OK', jsonb_build_object('kind',t.kind,'used',t.used_at IS NOT NULL,
      'appointment', app._appt(a.id) - 'syncError' - 'cancelReason'));
  ELSIF v_act = 'confirm' AND t.kind = 'confirm' THEN
    IF a.status NOT IN ('pending_calendar_sync','confirmed','calendar_sync_failed') OR a.starts_at <= now() THEN
      RETURN app._r(false,422,'INVALID_STATE','This appointment can no longer be confirmed.'); END IF;
    UPDATE app.action_tokens SET used_at = coalesce(used_at, now()) WHERE token_hash = t.token_hash;
    RETURN app.api_appointment_action(jsonb_build_object('userId',a.patient_id,'role','patient','appointmentId',a.id,'action','confirm'));
  ELSIF v_act = 'feedback' AND t.kind = 'feedback' THEN
    IF t.used_at IS NOT NULL THEN RETURN app._r(false,409,'ALREADY_SUBMITTED','Feedback was already submitted. Thank you!'); END IF;
    BEGIN v_rating := (p->>'rating')::int; EXCEPTION WHEN others THEN v_rating := NULL; END;
    IF v_rating IS NULL OR v_rating NOT BETWEEN 1 AND 5 THEN RETURN app._r(false,400,'INVALID_RATING','Rating must be 1-5.'); END IF;
    IF length(coalesce(p->>'comment','')) > 1000 THEN RETURN app._r(false,400,'COMMENT_TOO_LONG','Comment is limited to 1000 characters.'); END IF;
    INSERT INTO app.feedback(appointment_id, patient_id, rating, comment) VALUES (a.id, a.patient_id, v_rating, coalesce(p->>'comment',''))
      ON CONFLICT (appointment_id) DO NOTHING;
    UPDATE app.action_tokens SET used_at = now() WHERE token_hash = t.token_hash;
    RETURN app._r(true,201,'FEEDBACK_SAVED','Thank you for your feedback!');
  END IF;
  RETURN app._r(false,400,'INVALID_ACTION','This link cannot be used for that action.');
END $$;

-- ================================================================ OUTBOX (Calendar sync)
-- Returns one row per claimed event (lease 5 min). Events of the same appointment are processed in order.
CREATE OR REPLACE FUNCTION app.api_outbox_claim(p jsonb) RETURNS SETOF jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = app, public AS $$
DECLARE e app.outbox_events; c app.clinic;
BEGIN
  SELECT * INTO c FROM app.clinic;
  FOR e IN
    UPDATE app.outbox_events o SET status='processing', attempts=attempts+1, locked_until=now()+interval '5 minutes', updated_at=now()
     WHERE o.id IN (
       SELECT x.id FROM app.outbox_events x
        WHERE ((x.status='pending' AND x.next_attempt_at <= now()) OR (x.status='processing' AND x.locked_until < now()))
          AND NOT EXISTS (SELECT 1 FROM app.outbox_events y WHERE y.appointment_id = x.appointment_id AND y.id < x.id
                            AND y.status IN ('pending','processing'))
        ORDER BY x.id FOR UPDATE SKIP LOCKED LIMIT coalesce((p->>'limit')::int, 10))
    RETURNING o.*
  LOOP
    RETURN NEXT (SELECT jsonb_build_object(
      'eventId', e.id, 'eventType', e.event_type, 'attempt', e.attempts, 'appointmentId', a.id,
      'calendarId', c.google_calendar_id, 'calendarEventId', a.calendar_event_id, 'timezone', c.timezone,
      'start', app._iso(a.starts_at), 'end', app._iso(a.ends_at),
      'summary', s.name || ' - ' || u.full_name || ' (' || d.full_name || ')',
      'description', 'Patient: ' || u.full_name || E'\nPhone: ' || u.phone || E'\nService: ' || s.name ||
                     E'\nBooked via: ' || a.source || E'\nAppointment ID: ' || a.id,
      'searchFrom', app._iso(a.starts_at - interval '1 day'), 'searchTo', app._iso(a.ends_at + interval '1 day'))
     FROM app.appointments a JOIN app.users u ON u.id=a.patient_id JOIN app.doctors d ON d.id=a.doctor_id
     JOIN app.services s ON s.id=a.service_id WHERE a.id = e.appointment_id);
  END LOOP;
END $$;

-- p: {eventId, ok, calendarEventId, error, permanent}
-- Returns what to e-mail: notify = confirmed|rescheduled|cancelled|null, staffAlert = bool
CREATE OR REPLACE FUNCTION app.api_outbox_complete(p jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = app, public AS $$
DECLARE e app.outbox_events; a app.appointments; c app.clinic; v_notify text; v_staff boolean := false; v_dead boolean := false;
BEGIN
  SELECT * INTO c FROM app.clinic;
  SELECT * INTO e FROM app.outbox_events WHERE id = (p->>'eventId')::bigint FOR UPDATE;
  IF NOT FOUND OR e.status <> 'processing' THEN RETURN app._r(false,409,'NOT_PROCESSING','Event is not being processed.'); END IF;
  SELECT * INTO a FROM app.appointments WHERE id = e.appointment_id FOR UPDATE;

  IF coalesce((p->>'ok')::boolean,false) THEN
    UPDATE app.outbox_events SET status='completed', last_error=NULL, updated_at=now() WHERE id = e.id;
    IF e.event_type IN ('calendar.create','calendar.update') THEN
      UPDATE app.appointments SET calendar_event_id = coalesce(nullif(p->>'calendarEventId',''), calendar_event_id), sync_error = NULL,
             status = CASE WHEN status IN ('pending_calendar_sync','calendar_sync_failed') THEN 'confirmed' ELSE status END,
             updated_at = now() WHERE id = a.id RETURNING * INTO a;
      IF a.status = 'confirmed' THEN v_notify := CASE WHEN e.event_type = 'calendar.create' THEN 'confirmed' ELSE 'rescheduled' END; END IF;
      UPDATE app.staff_tasks SET status='resolved', resolved_at=now() WHERE appointment_id=a.id AND kind='calendar_sync_failed' AND status='open';
    ELSE
      UPDATE app.appointments SET calendar_event_id = NULL WHERE id = a.id;
      v_notify := 'cancelled';
    END IF;
  ELSE
    v_dead := coalesce((p->>'permanent')::boolean,false) OR e.attempts >= 5;
    IF v_dead THEN
      UPDATE app.outbox_events SET status='dead_letter', last_error=left(p->>'error',500), updated_at=now() WHERE id=e.id;
      IF e.event_type = 'calendar.delete' THEN
        v_notify := 'cancelled';      -- cancellation is valid in the DB even if Calendar failed
      ELSIF a.status IN ('pending_calendar_sync','confirmed') THEN
        UPDATE app.appointments SET status='calendar_sync_failed', sync_error=left(p->>'error',300), updated_at=now() WHERE id=a.id;
      END IF;
      INSERT INTO app.staff_tasks(kind, appointment_id, user_id, details)
      VALUES ('calendar_sync_failed', a.id, a.patient_id, 'Google Calendar ' || e.event_type || ' failed: ' || left(coalesce(p->>'error',''),300))
      ON CONFLICT DO NOTHING;
      v_staff := true;
    ELSE
      UPDATE app.outbox_events SET status='pending', last_error=left(p->>'error',500),
             next_attempt_at = now() + make_interval(mins => power(2, e.attempts)::int), updated_at=now() WHERE id=e.id;
    END IF;
  END IF;
  RETURN app._r(true,200,'OK','OK', jsonb_build_object('notify',v_notify,'staffAlert',v_staff,'deadLetter',v_dead,
    'appointment', app._appt(a.id), 'patientEmail',(SELECT email FROM app.users WHERE id=a.patient_id),
    'patientName',(SELECT full_name FROM app.users WHERE id=a.patient_id),
    'clinicName', c.name, 'clinicPhone', c.phone, 'staffEmail', c.staff_alert_email, 'portalUrl', c.public_base_url || '/my-appointments.html'));
END $$;

-- ================================================================ REMINDERS
CREATE OR REPLACE FUNCTION app.api_reminders_claim(p jsonb) RETURNS SETOF jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = app, public AS $$
DECLARE r app.reminders; a app.appointments; c app.clinic; v_tok text;
BEGIN
  SELECT * INTO c FROM app.clinic;
  FOR r IN SELECT * FROM app.reminders x
            WHERE (x.status='pending' AND x.due_at <= now()) OR (x.status='processing' AND x.locked_until < now())
            ORDER BY x.due_at FOR UPDATE SKIP LOCKED LIMIT coalesce((p->>'limit')::int, 20)
  LOOP
    SELECT * INTO a FROM app.appointments WHERE id = r.appointment_id;
    IF a.status NOT IN ('pending_calendar_sync','confirmed','calendar_sync_failed') OR a.starts_at <= now()
       OR (r.kind = 'confirmation_request' AND a.patient_confirmed_at IS NOT NULL) THEN
      UPDATE app.reminders SET status='skipped' WHERE id = r.id;          -- not eligible any more
      CONTINUE;
    END IF;
    UPDATE app.reminders SET status='processing', attempts=attempts+1, locked_until=now()+interval '5 minutes' WHERE id = r.id;
    v_tok := NULL;
    IF a.patient_confirmed_at IS NULL THEN
      v_tok := app._new_token();
      INSERT INTO app.action_tokens(token_hash, kind, appointment_id, expires_at) VALUES (app._hash(v_tok),'confirm',a.id,a.starts_at);
    END IF;
    IF r.kind = 'reminder_2h' AND a.patient_confirmed_at IS NULL THEN   -- no reply: hand to staff, never auto-cancel
      INSERT INTO app.staff_tasks(kind, appointment_id, user_id, details)
      VALUES ('no_response', a.id, a.patient_id, 'Patient has not confirmed. Appointment at ' || app._local(a.starts_at)) ON CONFLICT DO NOTHING;
    END IF;
    RETURN NEXT jsonb_build_object('reminderId', r.id, 'kind', r.kind, 'attempt', r.attempts + 1,
      'appointment', app._appt(a.id), 'patientEmail', (SELECT email FROM app.users WHERE id=a.patient_id),
      'patientName', (SELECT full_name FROM app.users WHERE id=a.patient_id),
      'confirmUrl', CASE WHEN v_tok IS NULL THEN NULL ELSE c.public_base_url || '/confirm.html?token=' || v_tok END,
      'clinicName', c.name, 'clinicPhone', c.phone, 'clinicAddress', c.address);
  END LOOP;
END $$;

-- p: {reminderId, ok, error, recipient}
CREATE OR REPLACE FUNCTION app.api_reminder_complete(p jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = app, public AS $$
DECLARE r app.reminders;
BEGIN
  SELECT * INTO r FROM app.reminders WHERE id = (p->>'reminderId')::bigint FOR UPDATE;
  IF NOT FOUND THEN RETURN app._r(false,404,'NOT_FOUND','Reminder not found.'); END IF;
  IF coalesce((p->>'ok')::boolean,false) THEN
    UPDATE app.reminders SET status='sent', sent_at=now(), last_error=NULL WHERE id=r.id;
  ELSIF r.attempts >= 3 THEN
    UPDATE app.reminders SET status='failed', last_error=left(p->>'error',500) WHERE id=r.id;
  ELSE
    UPDATE app.reminders SET status='pending', last_error=left(p->>'error',500),
           due_at = now() + make_interval(mins => power(2, r.attempts)::int) WHERE id=r.id;
  END IF;
  RETURN app._r(true,200,'OK','OK');   -- the e-mail itself is logged by SUB-02 (api_log_notification)
END $$;

CREATE OR REPLACE FUNCTION app.api_log_notification(p jsonb) RETURNS jsonb
LANGUAGE sql SECURITY DEFINER SET search_path = app, public AS $$
  INSERT INTO app.notification_log(appointment_id, kind, recipient, status, error)
  VALUES (app._uuid(p->>'appointmentId'), coalesce(p->>'kind','other'), coalesce(p->>'recipient',''),
          CASE WHEN coalesce((p->>'ok')::boolean,false) THEN 'sent' ELSE 'failed' END, left(p->>'error',500))
  RETURNING app._r(true,200,'OK','OK');
$$;

-- ================================================================ FEEDBACK
CREATE OR REPLACE FUNCTION app.api_feedback_claim(p jsonb) RETURNS SETOF jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = app, public AS $$
DECLARE a app.appointments; c app.clinic; v_tok text;
BEGIN
  SELECT * INTO c FROM app.clinic;
  FOR a IN SELECT * FROM app.appointments x
            WHERE x.status='completed' AND x.feedback_requested_at IS NULL
              AND coalesce(x.completed_at, x.ends_at) + make_interval(mins => c.feedback_delay_minutes) <= now()
            ORDER BY x.completed_at FOR UPDATE SKIP LOCKED LIMIT coalesce((p->>'limit')::int, 20)
  LOOP
    UPDATE app.appointments SET feedback_requested_at = now() WHERE id = a.id;
    v_tok := app._new_token();
    INSERT INTO app.action_tokens(token_hash, kind, appointment_id, expires_at) VALUES (app._hash(v_tok),'feedback',a.id, now() + interval '14 days');
    RETURN NEXT jsonb_build_object('appointment', app._appt(a.id),
      'patientEmail', (SELECT email FROM app.users WHERE id=a.patient_id), 'patientName', (SELECT full_name FROM app.users WHERE id=a.patient_id),
      'feedbackUrl', c.public_base_url || '/feedback.html?token=' || v_tok, 'clinicName', c.name);
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION app.api_weekly_summary(p jsonb) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = app, public AS $$
DECLARE c app.clinic; v_days int := greatest(1, least(coalesce(app._int(p->>'days'), 7), 365)); v_from timestamptz := now() - make_interval(days => v_days);
BEGIN
  SELECT * INTO c FROM app.clinic;
  RETURN app._r(true,200,'OK','OK', jsonb_build_object(
    'clinicName', c.name, 'managerEmail', c.manager_email,
    'from', to_char(v_from AT TIME ZONE c.timezone,'DD Mon YYYY'), 'to', to_char(now() AT TIME ZONE c.timezone,'DD Mon YYYY'),
    'responses', (SELECT count(*) FROM app.feedback WHERE submitted_at >= v_from),
    'averageRating', (SELECT round(avg(rating)::numeric,2) FROM app.feedback WHERE submitted_at >= v_from),
    'distribution', (SELECT jsonb_object_agg(r, (SELECT count(*) FROM app.feedback f WHERE f.rating=r AND f.submitted_at >= v_from)) FROM generate_series(1,5) r),
    'byService', coalesce((SELECT jsonb_agg(x) FROM (SELECT s.name AS service, count(*) AS responses, round(avg(f.rating)::numeric,2) AS avg
                 FROM app.feedback f JOIN app.appointments a ON a.id=f.appointment_id JOIN app.services s ON s.id=a.service_id
                 WHERE f.submitted_at >= v_from GROUP BY s.name ORDER BY s.name) x),'[]'),
    'lowRatingComments', coalesce((SELECT jsonb_agg(x) FROM (SELECT f.rating, s.name AS service, f.comment
                 FROM app.feedback f JOIN app.appointments a ON a.id=f.appointment_id JOIN app.services s ON s.id=a.service_id
                 WHERE f.submitted_at >= v_from AND f.rating <= 2 AND f.comment <> '' ORDER BY f.submitted_at DESC LIMIT 10) x),'[]'),
    'appointments', (SELECT jsonb_object_agg(status, n) FROM (SELECT status, count(*) n FROM app.appointments
                 WHERE starts_at >= v_from AND starts_at < now() GROUP BY status) x)));
END $$;

-- ================================================================ CHAT
-- p: {chatSessionId, token, origin}  -> session + facts for the AI prompt
CREATE OR REPLACE FUNCTION app.api_chat_context(p jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = app, public AS $$
DECLARE c app.clinic; cs app.chat_sessions; v_auth jsonb; v_user uuid; v_name text; v_facts text; v_appts jsonb; v_list text;
BEGIN
  SELECT * INTO c FROM app.clinic;
  IF NOT app._origin_ok(p->>'origin') THEN RETURN app._r(false,403,'BAD_ORIGIN','Request origin not allowed.'); END IF;
  IF coalesce(p->>'token','') <> '' THEN
    v_auth := app.api_authorize(jsonb_build_object('token',p->>'token','requiredRole','any'));
    IF (v_auth->>'ok')::boolean AND v_auth->'data'->>'role' = 'patient' THEN
      v_user := (v_auth->'data'->>'userId')::uuid; v_name := v_auth->'data'->>'fullName'; END IF;
  END IF;
  SELECT * INTO cs FROM app.chat_sessions WHERE id = app._uuid(p->>'chatSessionId') FOR UPDATE;
  -- a session bound to a user is never reused by someone else / anonymously
  IF NOT FOUND OR (cs.user_id IS NOT NULL AND cs.user_id IS DISTINCT FROM v_user) THEN
    INSERT INTO app.chat_sessions(user_id) VALUES (v_user) RETURNING * INTO cs;
  ELSE
    UPDATE app.chat_sessions SET user_id = coalesce(user_id, v_user), last_seen_at = now() WHERE id = cs.id RETURNING * INTO cs;
  END IF;
  IF coalesce(app._bool(p->>'clearPending'),false) THEN   -- a new message invalidates an older unconfirmed proposal
    UPDATE app.chat_sessions SET pending_action = NULL, pending_action_id = NULL, pending_action_expires = NULL WHERE id = cs.id;
  END IF;

  v_facts := 'Clinic: ' || c.name || E'\nAddress: ' || c.address || E'\nPhone: ' || c.phone ||
    E'\nOpening hours: ' || c.opening_hours_text || E'\nPolicies: ' || c.policies_text ||
    E'\nToday (clinic time): ' || to_char(now() AT TIME ZONE c.timezone,'FMDay DD Month YYYY HH24:MI') || ' (' || c.timezone || ')' ||
    E'\n\nSERVICES (id | name | price | duration | preparation | doctors):\n' ||
    coalesce((SELECT string_agg(s.id || ' | ' || s.name || ' | ' || s.price || ' ' || s.currency || ' | ' || s.duration_minutes || ' min | ' ||
             coalesce(nullif(s.preparation,''),'none') || ' | ' ||
             coalesce((SELECT string_agg(d.full_name || ' [' || d.id || ']', ', ') FROM app.doctor_services ds JOIN app.doctors d ON d.id=ds.doctor_id AND d.active WHERE ds.service_id=s.id),'-'),
             E'\n' ORDER BY s.name) FROM app.services s WHERE s.active),'') ||
    E'\n\nDOCTORS (id | name | specialty):\n' ||
    coalesce((SELECT string_agg(d.id || ' | ' || d.full_name || ' | ' || d.specialty, E'\n' ORDER BY d.full_name) FROM app.doctors d WHERE d.active),'') ||
    E'\n\nFAQ:\n' ||
    coalesce((SELECT string_agg('Q: ' || question || E'\nA: ' || answer, E'\n' ORDER BY sort_order, id) FROM app.faq_items WHERE published),'');

  IF v_user IS NOT NULL THEN
    SELECT coalesce(jsonb_agg(app._appt(a.id) ORDER BY a.starts_at),'[]'),
           coalesce(string_agg(a.id || ' | ' || s.name || ' with ' || d.full_name || ' | ' || app._local(a.starts_at) || ' | ' || a.status, E'\n' ORDER BY a.starts_at),'none')
      INTO v_appts, v_list
      FROM app.appointments a JOIN app.services s ON s.id=a.service_id JOIN app.doctors d ON d.id=a.doctor_id
     WHERE a.patient_id = v_user AND a.status IN ('pending_calendar_sync','confirmed','calendar_sync_failed') AND a.starts_at > now();
  END IF;

  RETURN app._r(true,200,'OK','OK', jsonb_build_object('chatSessionId', cs.id, 'userId', v_user, 'userName', v_name,
    'loggedIn', v_user IS NOT NULL, 'facts', v_facts,
    'appointmentsText', CASE WHEN v_user IS NULL THEN 'Patient is NOT logged in.' ELSE 'Upcoming appointments (id | service | time | status):' || E'\n' || coalesce(v_list,'none') END,
    'appointments', coalesce(v_appts,'[]'), 'emergencyNumber', c.emergency_number, 'emergencyMessage', c.emergency_message,
    'staffEmail', c.staff_alert_email, 'clinicName', c.name));
END $$;

-- Validates an action proposed by the AI and stores it until the patient explicitly confirms.
-- p: {chatSessionId, action:{type:book|cancel|reschedule, serviceId, doctorId, startsAt, appointmentId, newStartsAt}}
CREATE OR REPLACE FUNCTION app.api_chat_set_pending(p jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = app, public AS $$
DECLARE cs app.chat_sessions; x jsonb := p->'action'; v_type text := p->'action'->>'type'; v_err jsonb;
        a app.appointments; v_summary text; v_id uuid := gen_random_uuid(); v_start timestamptz; s app.services; d app.doctors;
BEGIN
  SELECT * INTO cs FROM app.chat_sessions WHERE id = app._uuid(p->>'chatSessionId') FOR UPDATE;
  IF NOT FOUND THEN RETURN app._r(false,404,'NO_SESSION','Chat session not found.'); END IF;
  IF cs.user_id IS NULL THEN RETURN app._r(false,401,'NOT_AUTHENTICATED','Please log in to book or change appointments.'); END IF;
  IF v_type = 'book' THEN
    v_start := app._ts(x->>'startsAt');
    v_err := app._check_slot(app._uuid(x->>'doctorId'), app._uuid(x->>'serviceId'), v_start, NULL, true);
    IF v_err IS NOT NULL THEN RETURN app._r(false,422,v_err->>'code',v_err->>'message'); END IF;
    SELECT * INTO s FROM app.services WHERE id = app._uuid(x->>'serviceId');
    SELECT * INTO d FROM app.doctors  WHERE id = app._uuid(x->>'doctorId');
    v_summary := format('Book %s with %s on %s (%s %s).', s.name, d.full_name, app._local(v_start), s.price, s.currency);
    x := jsonb_build_object('type','book','serviceId',s.id,'doctorId',d.id,'startsAt',app._iso(v_start));
  ELSIF v_type IN ('cancel','reschedule') THEN
    SELECT * INTO a FROM app.appointments WHERE id = app._uuid(x->>'appointmentId') AND patient_id = cs.user_id
       AND status IN ('pending_calendar_sync','confirmed','calendar_sync_failed') AND starts_at > now();
    IF NOT FOUND THEN RETURN app._r(false,404,'NOT_FOUND','I could not find that upcoming appointment.'); END IF;
    SELECT * INTO s FROM app.services WHERE id = a.service_id;
    IF v_type = 'cancel' THEN
      v_summary := format('Cancel your %s appointment on %s.', s.name, app._local(a.starts_at));
      x := jsonb_build_object('type','cancel','appointmentId',a.id);
    ELSE
      v_start := app._ts(x->>'newStartsAt');
      v_err := app._check_slot(a.doctor_id, a.service_id, v_start, a.id, true);
      IF v_err IS NOT NULL THEN RETURN app._r(false,422,v_err->>'code',v_err->>'message'); END IF;
      v_summary := format('Move your %s appointment from %s to %s.', s.name, app._local(a.starts_at), app._local(v_start));
      x := jsonb_build_object('type','reschedule','appointmentId',a.id,'newStartsAt',app._iso(v_start));
    END IF;
  ELSE
    RETURN app._r(false,400,'INVALID_ACTION','Unknown action type.');
  END IF;
  UPDATE app.chat_sessions SET pending_action = x || jsonb_build_object('summary',v_summary), pending_action_id = v_id,
         pending_action_expires = now() + interval '15 minutes' WHERE id = cs.id;
  RETURN app._r(true,200,'PENDING_CONFIRMATION', v_summary, jsonb_build_object('actionId',v_id,'summary',v_summary,'action',x));
END $$;

-- p: {chatSessionId, userId, actionId, decision: confirm|reject}
CREATE OR REPLACE FUNCTION app.api_chat_confirm(p jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = app, public AS $$
DECLARE cs app.chat_sessions; x jsonb; v_res jsonb;
BEGIN
  SELECT * INTO cs FROM app.chat_sessions WHERE id = app._uuid(p->>'chatSessionId') FOR UPDATE;
  IF NOT FOUND OR cs.pending_action_id IS NULL OR cs.pending_action_id IS DISTINCT FROM app._uuid(p->>'actionId') THEN
    RETURN app._r(false,404,'NO_PENDING_ACTION','There is nothing waiting for confirmation.'); END IF;
  IF cs.user_id IS DISTINCT FROM app._uuid(p->>'userId') THEN RETURN app._r(false,403,'FORBIDDEN','Not your conversation.'); END IF;
  x := cs.pending_action;
  UPDATE app.chat_sessions SET pending_action = NULL, pending_action_id = NULL, pending_action_expires = NULL WHERE id = cs.id;
  IF cs.pending_action_expires < now() THEN RETURN app._r(false,410,'ACTION_EXPIRED','That request expired. Please ask again.'); END IF;
  IF p->>'decision' = 'reject' THEN RETURN app._r(true,200,'ACTION_DISCARDED','OK, nothing was changed.'); END IF;
  IF x->>'type' = 'book' THEN
    v_res := app.api_book(jsonb_build_object('userId',cs.user_id,'serviceId',x->>'serviceId','doctorId',x->>'doctorId',
                          'startsAt',x->>'startsAt','idempotencyKey',cs.pending_action_id::text,'source','chat'));
  ELSE
    v_res := app.api_appointment_action(jsonb_build_object('userId',cs.user_id,'role','patient','appointmentId',x->>'appointmentId',
                          'action',x->>'type','newStartsAt',x->>'newStartsAt','idempotencyKey',cs.pending_action_id::text,'reason','via chat'));
  END IF;
  RETURN v_res;
END $$;

-- returns the action waiting for the patient's explicit confirmation (if any)
CREATE OR REPLACE FUNCTION app.api_chat_get_pending(p jsonb) RETURNS jsonb
LANGUAGE sql SECURITY DEFINER SET search_path = app, public AS $$
  SELECT app._r(true,200,'OK','OK', (SELECT CASE WHEN pending_action_id IS NOT NULL AND pending_action_expires > now()
     THEN jsonb_build_object('actionId',pending_action_id,'summary',pending_action->>'summary','type',pending_action->>'type') END
     FROM app.chat_sessions WHERE id = app._uuid(p->>'chatSessionId')))
$$;

-- p: {kind: urgent_message|handover, details, chatSessionId, userId}
CREATE OR REPLACE FUNCTION app.api_staff_task_create(p jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = app, public AS $$
DECLARE v_id bigint; c app.clinic;
BEGIN
  SELECT * INTO c FROM app.clinic;
  INSERT INTO app.staff_tasks(kind, user_id, chat_session_id, details)
  VALUES (CASE WHEN p->>'kind' IN ('urgent_message','handover') THEN p->>'kind' ELSE 'handover' END,
          app._uuid(p->>'userId'), app._uuid(p->>'chatSessionId'), left(coalesce(p->>'details',''),1000))
  RETURNING id INTO v_id;
  RETURN app._r(true,201,'TASK_CREATED','OK', jsonb_build_object('taskId',v_id,'staffEmail',c.staff_alert_email,
     'emergencyNumber',c.emergency_number,'emergencyMessage',c.emergency_message,'clinicName',c.name,'adminUrl',c.public_base_url || '/admin.html'));
END $$;

-- ================================================================ ADMIN (staff only; userId comes from SUB-01)
CREATE OR REPLACE FUNCTION app.api_admin(p jsonb) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = app, public AS $$
DECLARE v_user uuid := app._uuid(p->>'userId'); v_op text := p->>'op'; c app.clinic; v_tz text; v_id uuid; v_date date; v_res jsonb;
BEGIN
  SELECT * INTO c FROM app.clinic; v_tz := c.timezone;
  IF NOT EXISTS (SELECT 1 FROM app.users WHERE id = v_user AND role = 'staff' AND status = 'active') THEN
    RETURN app._r(false,403,'FORBIDDEN','Staff only.'); END IF;     -- defence in depth (SUB-01 already checked)

  IF v_op = 'dashboard' THEN
    RETURN app._r(true,200,'OK','OK', jsonb_build_object(
      'todayAppointments', (SELECT count(*) FROM app.appointments WHERE (starts_at AT TIME ZONE v_tz)::date = (now() AT TIME ZONE v_tz)::date
                              AND status NOT IN ('cancelled')),
      'upcomingUnconfirmed', (SELECT count(*) FROM app.appointments WHERE starts_at > now() AND patient_confirmed_at IS NULL
                              AND status IN ('pending_calendar_sync','confirmed','calendar_sync_failed')),
      'pendingSync', (SELECT count(*) FROM app.appointments WHERE status = 'pending_calendar_sync'),
      'syncFailed', (SELECT count(*) FROM app.appointments WHERE status = 'calendar_sync_failed'),
      'cancelledLast7Days', (SELECT count(*) FROM app.appointments WHERE status='cancelled' AND updated_at > now()-interval '7 days'),
      'noShowsLast30Days', (SELECT count(*) FROM app.appointments WHERE status='no_show' AND starts_at > now()-interval '30 days'),
      'openTasks', (SELECT count(*) FROM app.staff_tasks WHERE status='open'),
      'urgentOpen', (SELECT count(*) FROM app.staff_tasks WHERE status='open' AND kind='urgent_message'),
      'avgRating30Days', (SELECT round(avg(rating)::numeric,2) FROM app.feedback WHERE submitted_at > now()-interval '30 days')));

  ELSIF v_op = 'appointments' THEN
    BEGIN v_date := nullif(p->>'date','')::date; EXCEPTION WHEN others THEN RETURN app._r(false,400,'INVALID_DATE','Date must be YYYY-MM-DD.'); END;
    RETURN app._r(true,200,'OK','OK', coalesce((SELECT jsonb_agg(app._appt(a.id) || jsonb_build_object(
                    'patientName', coalesce(nullif(a.contact_name,''), u.full_name),
                    'patientEmail', coalesce(nullif(a.contact_email,''), u.email),
                    'patientPhone', coalesce(nullif(a.contact_phone,''), u.phone),
                    'accountName', u.full_name,
                    'accountPhone', u.phone,
                    'accountEmail', u.email)
                    ORDER BY a.starts_at) FROM app.appointments a JOIN app.users u ON u.id=a.patient_id
       WHERE (v_date IS NULL OR (a.starts_at AT TIME ZONE v_tz)::date = v_date)
         AND (coalesce(p->>'status','') = '' OR a.status = p->>'status')
         AND (coalesce(p->>'doctorId','') = '' OR a.doctor_id = app._uuid(p->>'doctorId'))
       LIMIT 300),'[]'));

  ELSIF v_op = 'set_status' THEN
    IF p->>'status' NOT IN ('completed','no_show') THEN RETURN app._r(false,400,'INVALID_STATUS','Status must be completed or no_show.'); END IF;
    UPDATE app.appointments SET status = p->>'status', completed_at = CASE WHEN p->>'status'='completed' THEN now() END, updated_at = now()
     WHERE id = app._uuid(p->>'appointmentId') AND status IN ('confirmed','pending_calendar_sync','calendar_sync_failed') AND starts_at <= now() + interval '1 hour'
     RETURNING id INTO v_id;
    IF v_id IS NULL THEN RETURN app._r(false,422,'INVALID_STATE','Only active appointments that have started (or start within 1 hour) can be marked.'); END IF;
    UPDATE app.reminders SET status='skipped' WHERE appointment_id = v_id AND status='pending';
    PERFORM app._audit(v_user,'set_status_'||(p->>'status'),'appointment',v_id::text);
    RETURN app._r(true,200,'OK','Status updated.', app._appt(v_id));

  ELSIF v_op = 'cancel' THEN
    RETURN app.api_appointment_action(p || jsonb_build_object('role','staff','action','cancel'));

  ELSIF v_op = 'tasks' THEN
    RETURN app._r(true,200,'OK','OK', coalesce((SELECT jsonb_agg(jsonb_build_object('id',t.id,'kind',t.kind,'details',t.details,'status',t.status,
             'createdLocal',app._local(t.created_at),'appointment',CASE WHEN t.appointment_id IS NULL THEN NULL ELSE app._appt(t.appointment_id) END,
             'patientName',u.full_name,'patientEmail',u.email,'patientPhone',u.phone) ORDER BY (t.kind='urgent_message') DESC, t.created_at DESC)
           FROM app.staff_tasks t LEFT JOIN app.users u ON u.id=t.user_id WHERE t.status = coalesce(nullif(p->>'status',''),'open')),'[]'));

  ELSIF v_op = 'resolve_task' THEN
    UPDATE app.staff_tasks SET status='resolved', resolved_at=now(), resolved_by=v_user WHERE id = app._bigint(p->>'taskId') AND status='open';
    IF NOT FOUND THEN RETURN app._r(false,404,'NOT_FOUND','Task not found or already resolved.'); END IF;
    RETURN app._r(true,200,'OK','Task resolved.');

  ELSIF v_op = 'feedback' THEN
    RETURN app._r(true,200,'OK','OK', jsonb_build_object('summary', app.api_weekly_summary(jsonb_build_object('days',coalesce(app._int(p->>'days'),30)))->'data',
      'items', coalesce((SELECT jsonb_agg(jsonb_build_object('rating',f.rating,'comment',f.comment,'submittedLocal',app._local(f.submitted_at),
               'serviceName',s.name,'doctorName',d.full_name) ORDER BY f.submitted_at DESC)
        FROM app.feedback f JOIN app.appointments a ON a.id=f.appointment_id JOIN app.services s ON s.id=a.service_id JOIN app.doctors d ON d.id=a.doctor_id
        WHERE f.submitted_at > now() - make_interval(days => coalesce(app._int(p->>'days'),30))),'[]')));

  ELSIF v_op = 'catalog' THEN
    RETURN app._r(true,200,'OK','OK', jsonb_build_object(
      'doctors', coalesce((SELECT jsonb_agg(jsonb_build_object('id',d.id,'fullName',d.full_name,'specialty',d.specialty,'bio',d.bio,'active',d.active,
                 'serviceIds',(SELECT coalesce(jsonb_agg(service_id),'[]') FROM app.doctor_services WHERE doctor_id=d.id),
                 'workingHours',(SELECT coalesce(jsonb_agg(jsonb_build_object('weekday',weekday,'start',to_char(start_time,'HH24:MI'),'end',to_char(end_time,'HH24:MI')) ORDER BY weekday,start_time),'[]')
                                 FROM app.working_hours WHERE doctor_id=d.id)) ORDER BY d.full_name) FROM app.doctors d),'[]'),
      'services', coalesce((SELECT jsonb_agg(jsonb_build_object('id',s.id,'name',s.name,'description',s.description,'price',s.price,'currency',s.currency,
                 'durationMinutes',s.duration_minutes,'preparation',s.preparation,'active',s.active) ORDER BY s.name) FROM app.services s),'[]')));

  ELSIF v_op = 'upsert_doctor' THEN
    IF length(trim(coalesce(p->>'fullName',''))) < 2 THEN RETURN app._r(false,400,'INVALID_NAME','Doctor name is required.'); END IF;
    v_id := app._uuid(p->>'id');
    IF v_id IS NULL THEN
      INSERT INTO app.doctors(full_name, specialty, bio, active) VALUES (trim(p->>'fullName'), coalesce(p->>'specialty',''), coalesce(p->>'bio',''), coalesce(app._bool(p->>'active'),true)) RETURNING id INTO v_id;
    ELSE
      UPDATE app.doctors SET full_name=trim(p->>'fullName'), specialty=coalesce(p->>'specialty',''), bio=coalesce(p->>'bio',''), active=coalesce(app._bool(p->>'active'),true) WHERE id=v_id;
      IF NOT FOUND THEN RETURN app._r(false,404,'NOT_FOUND','Doctor not found.'); END IF;
    END IF;
    IF jsonb_typeof(p->'serviceIds') = 'array' THEN
      DELETE FROM app.doctor_services WHERE doctor_id = v_id;
      INSERT INTO app.doctor_services(doctor_id, service_id) SELECT v_id, s.id FROM app.services s
        WHERE s.id::text IN (SELECT jsonb_array_elements_text(p->'serviceIds'));
    END IF;
    PERFORM app._audit(v_user,'upsert_doctor','doctor',v_id::text, p - 'userId' - 'op');
    RETURN app._r(true,200,'OK','Doctor saved.', jsonb_build_object('id',v_id));

  ELSIF v_op = 'upsert_service' THEN
    IF length(trim(coalesce(p->>'name',''))) < 2 THEN RETURN app._r(false,400,'INVALID_NAME','Service name is required.'); END IF;
    BEGIN
      v_id := app._uuid(p->>'id');
      IF v_id IS NULL THEN
        INSERT INTO app.services(name, description, price, duration_minutes, preparation, active)
        VALUES (trim(p->>'name'), coalesce(p->>'description',''), (p->>'price')::numeric, (p->>'durationMinutes')::int, coalesce(p->>'preparation',''), coalesce(app._bool(p->>'active'),true))
        RETURNING id INTO v_id;
      ELSE
        UPDATE app.services SET name=trim(p->>'name'), description=coalesce(p->>'description',''), price=(p->>'price')::numeric,
               duration_minutes=(p->>'durationMinutes')::int, preparation=coalesce(p->>'preparation',''), active=coalesce(app._bool(p->>'active'),true) WHERE id=v_id;
        IF NOT FOUND THEN RETURN app._r(false,404,'NOT_FOUND','Service not found.'); END IF;
      END IF;
    EXCEPTION WHEN unique_violation THEN RETURN app._r(false,409,'DUPLICATE_NAME','A service with this name exists.');
              WHEN others THEN RETURN app._r(false,400,'INVALID_SERVICE','Check price (>= 0) and duration (5-480 minutes).');
    END;
    PERFORM app._audit(v_user,'upsert_service','service',v_id::text, p - 'userId' - 'op');
    RETURN app._r(true,200,'OK','Service saved.', jsonb_build_object('id',v_id));
  END IF;
  RETURN app._r(false,400,'INVALID_OP','Unknown admin operation.');
END $$;

-- ================================================================ ERROR LOG
CREATE OR REPLACE FUNCTION app.api_log_error(p jsonb) RETURNS jsonb
LANGUAGE sql SECURITY DEFINER SET search_path = app, public AS $$
  INSERT INTO app.error_log(workflow_name, execution_id, node_name, message)
  VALUES (left(p->>'workflowName',200), left(p->>'executionId',100), left(p->>'nodeName',200), left(p->>'message',2000))
  RETURNING app._r(true,200,'OK','OK', jsonb_build_object('staffEmail',(SELECT staff_alert_email FROM app.clinic)));
$$;
