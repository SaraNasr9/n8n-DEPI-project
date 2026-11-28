-- =====================================================================
-- 05_database_tests.sql  -  automated checks of the SQL business logic
-- Run on a DEV/TEST database only (it creates test users/appointments):
--   psql -U clinic_runtime -d clinic_app -v ON_ERROR_STOP=1 -f 05_database_tests.sql
-- Runs as the RUNTIME role on purpose: it proves the n8n credential can do
-- everything through api_* functions and nothing else.
-- Every block raises an exception (and stops) if a check fails.
-- Prints "ALL DATABASE TESTS PASSED" at the end.
-- =====================================================================
\set QUIET on
\pset tuples_only on
-- test context is kept in session settings t.<name> (no temp tables needed)

-- helper: next clinic-local date that is Sunday..Thursday and >= 2 days ahead, 10:00 local as ISO
DO $$
DECLARE d date := (now() AT TIME ZONE 'Africa/Cairo')::date + 2;
BEGIN
  -- first Sun-Thu day where Dr. Mona's 10:00-12:00 is free (makes the script re-runnable)
  WHILE extract(dow FROM d) NOT BETWEEN 0 AND 4
     OR (app.api_availability(jsonb_build_object('serviceId','aaaaaaaa-0000-4000-8000-000000000001',
            'doctorId','11111111-1111-4111-8111-111111111111','date',d::text))->'data'->'slots')
        @> '[{"time":"10:00"},{"time":"11:00"}]'::jsonb IS NOT TRUE
     OR (app.api_availability(jsonb_build_object('serviceId','aaaaaaaa-0000-4000-8000-000000000003',
            'doctorId','22222222-2222-4222-8222-222222222222','date',d::text))->'data'->'slots')
        @> '[{"time":"10:00"}]'::jsonb IS NOT TRUE
  LOOP d := d + 1; END LOOP;
  PERFORM set_config('t.day', (d::text)::text, false);
  PERFORM set_config('t.t10', (to_char((d + time '10:00') AT TIME ZONE 'Africa/Cairo' AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'))::text, false);
  PERFORM set_config('t.t11', (to_char((d + time '11:00') AT TIME ZONE 'Africa/Cairo' AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'))::text, false);
  PERFORM set_config('t.t20', (to_char((d + time '20:00') AT TIME ZONE 'Africa/Cairo' AT TIME ZONE 'UTC','YYYY-MM-DD"T"HH24:MI:SS"Z"'))::text, false);
  PERFORM set_config('t.suffix', (to_char(clock_timestamp(),'YYYYMMDDHH24MISSUS'))::text, false);
END $$;

-- T01 permissions: runtime role must NOT read tables directly
DO $$ BEGIN
  BEGIN PERFORM 1 FROM app.users LIMIT 1; RAISE EXCEPTION 'T01 FAILED: runtime can read app.users';
  EXCEPTION WHEN insufficient_privilege THEN RAISE NOTICE 'T01 ok - no direct table access'; END;
END $$;

-- T02 registration
DO $$ DECLARE r jsonb; e text := 'test_' || current_setting('t.suffix') || '@example.com'; BEGIN
  r := app.api_register(jsonb_build_object('email',e,'password','short','fullName','Test A','consent',true));
  IF r->>'code' <> 'INVALID_PASSWORD' THEN RAISE EXCEPTION 'T02a %', r; END IF;
  r := app.api_register(jsonb_build_object('email',e,'password','Password#123','fullName','Test A','consent',false));
  IF r->>'code' <> 'CONSENT_REQUIRED' THEN RAISE EXCEPTION 'T02b %', r; END IF;
  r := app.api_register(jsonb_build_object('email',e,'password','Password#123','fullName','Test A','consent',true,'role','staff'));
  IF (r->>'http')::int <> 201 OR r->'data'->'user'->>'role' <> 'patient' THEN RAISE EXCEPTION 'T02c %', r; END IF;
  PERFORM set_config('t.emailA', (e)::text, false);
  PERFORM set_config('t.tokenA', (r->'data'->>'token')::text, false);
  PERFORM set_config('t.userA', (r->'data'->'user'->>'id')::text, false);
  r := app.api_register(jsonb_build_object('email',upper(e),'password','Password#123','fullName','Test A','consent',true));
  IF r->>'code' <> 'EMAIL_TAKEN' THEN RAISE EXCEPTION 'T02d %', r; END IF;
  r := app.api_register(jsonb_build_object('email','b_'||e,'password','Password#123','fullName','Test B','consent',true));
  PERFORM set_config('t.tokenB', (r->'data'->>'token')::text, false);
  PERFORM set_config('t.userB', (r->'data'->'user'->>'id')::text, false);
  RAISE NOTICE 'T02 ok - registration validation, duplicate e-mail, role forced to patient';
END $$;

-- T03 login + throttling + authorization
DO $$ DECLARE r jsonb; e text := current_setting('t.emailA'); i int; BEGIN
  r := app.api_login(jsonb_build_object('email',e,'password','Password#123'));
  IF r->>'code' <> 'LOGGED_IN' THEN RAISE EXCEPTION 'T03a %', r; END IF;
  r := app.api_login(jsonb_build_object('email','nobody@example.com','password','x'));
  IF r->>'code' <> 'INVALID_CREDENTIALS' THEN RAISE EXCEPTION 'T03b %', r; END IF;
  r := app.api_login(jsonb_build_object('email',e,'password','Password#123','origin','https://evil.example'));
  IF r->>'code' <> 'BAD_ORIGIN' THEN RAISE EXCEPTION 'T03c %', r; END IF;
  r := app.api_authorize(jsonb_build_object('token',current_setting('t.tokenA'),'requiredRole','patient'));
  IF r->>'code' <> 'AUTHORIZED' THEN RAISE EXCEPTION 'T03d %', r; END IF;
  r := app.api_authorize(jsonb_build_object('token',current_setting('t.tokenA'),'requiredRole','staff'));
  IF (r->>'http')::int <> 403 THEN RAISE EXCEPTION 'T03e %', r; END IF;
  r := app.api_authorize(jsonb_build_object('token','not-a-real-token'));
  IF (r->>'http')::int <> 401 THEN RAISE EXCEPTION 'T03f %', r; END IF;
  FOR i IN 1..5 LOOP PERFORM app.api_login(jsonb_build_object('email','b_'||e,'password','wrong')); END LOOP;
  r := app.api_login(jsonb_build_object('email','b_'||e,'password','Password#123'));
  IF r->>'code' <> 'TOO_MANY_ATTEMPTS' THEN RAISE EXCEPTION 'T03g %', r; END IF;
  RAISE NOTICE 'T03 ok - login, generic failure, origin check, roles 401/403, brute-force throttle';
END $$;

-- T04 public data + availability
DO $$ DECLARE r jsonb; BEGIN
  r := app.api_public_info('{}');
  IF jsonb_array_length(r->'data'->'services') < 4 THEN RAISE EXCEPTION 'T04a %', r; END IF;
  r := app.api_availability(jsonb_build_object('serviceId','aaaaaaaa-0000-4000-8000-000000000001','date',current_setting('t.day')));
  IF jsonb_array_length(r->'data'->'slots') = 0 THEN RAISE EXCEPTION 'T04b no slots %', r; END IF;
  r := app.api_availability(jsonb_build_object('serviceId','aaaaaaaa-0000-4000-8000-000000000001','date','2020-01-01'));
  IF r->>'code' <> 'DATE_IN_PAST' THEN RAISE EXCEPTION 'T04c %', r; END IF;
  r := app.api_availability(jsonb_build_object('serviceId','aaaaaaaa-0000-4000-8000-000000000001','date','31-12-2026'));
  IF r->>'code' <> 'INVALID_DATE' THEN RAISE EXCEPTION 'T04d %', r; END IF;
  RAISE NOTICE 'T04 ok - public info, availability, invalid/past dates';
END $$;

-- T05 booking rules, idempotency, double booking
DO $$ DECLARE r jsonb; ua text := current_setting('t.userA'); ub text := current_setting('t.userB');
  t10 text := current_setting('t.t10'); k text := 'key-' || current_setting('t.suffix'); BEGIN
  r := app.api_book(jsonb_build_object('userId',ua,'serviceId','aaaaaaaa-0000-4000-8000-000000000001','doctorId','11111111-1111-4111-8111-111111111111','startsAt',t10,'idempotencyKey',k));
  IF (r->>'http')::int <> 202 OR r->'data'->>'status' <> 'pending_calendar_sync' THEN RAISE EXCEPTION 'T05a %', r; END IF;
  PERFORM set_config('t.apptA', (r->'data'->>'id')::text, false);
  r := app.api_book(jsonb_build_object('userId',ua,'serviceId','aaaaaaaa-0000-4000-8000-000000000001','doctorId','11111111-1111-4111-8111-111111111111','startsAt',t10,'idempotencyKey',k));
  IF NOT coalesce((r->>'replayed')::boolean,false) OR r->'data'->>'id' <> current_setting('t.apptA') THEN RAISE EXCEPTION 'T05b %', r; END IF;
  r := app.api_book(jsonb_build_object('userId',ua,'serviceId','aaaaaaaa-0000-4000-8000-000000000002','doctorId','11111111-1111-4111-8111-111111111111','startsAt',t10,'idempotencyKey',k));
  IF r->>'code' <> 'IDEMPOTENCY_CONFLICT' THEN RAISE EXCEPTION 'T05c %', r; END IF;
  r := app.api_book(jsonb_build_object('userId',ub,'serviceId','aaaaaaaa-0000-4000-8000-000000000002','doctorId','11111111-1111-4111-8111-111111111111','startsAt',t10,'idempotencyKey',k||'b'));
  IF r->>'code' <> 'SLOT_UNAVAILABLE' OR (r->>'http')::int <> 409 THEN RAISE EXCEPTION 'T05d %', r; END IF;
  r := app.api_book(jsonb_build_object('userId',ub,'serviceId','aaaaaaaa-0000-4000-8000-000000000001','doctorId','11111111-1111-4111-8111-111111111111','startsAt','2020-01-05T10:00:00Z','idempotencyKey',k||'c'));
  IF r->>'code' <> 'DATE_IN_PAST' THEN RAISE EXCEPTION 'T05e %', r; END IF;
  r := app.api_book(jsonb_build_object('userId',ub,'serviceId','aaaaaaaa-0000-4000-8000-000000000001','doctorId','11111111-1111-4111-8111-111111111111','startsAt',current_setting('t.t20'),'idempotencyKey',k||'d'));
  IF r->>'code' <> 'OUTSIDE_WORKING_HOURS' THEN RAISE EXCEPTION 'T05f %', r; END IF;
  r := app.api_book(jsonb_build_object('userId',ub,'serviceId','aaaaaaaa-0000-4000-8000-000000000004','doctorId','11111111-1111-4111-8111-111111111111','startsAt',t10,'idempotencyKey',k||'e'));
  IF r->>'code' <> 'DOCTOR_SERVICE_MISMATCH' THEN RAISE EXCEPTION 'T05g %', r; END IF;
  r := app.api_book(jsonb_build_object('userId',ub,'serviceId','aaaaaaaa-0000-4000-8000-000000000001','doctorId','11111111-1111-4111-8111-111111111111','startsAt','tomorrow 10am','idempotencyKey',k||'f'));
  IF r->>'code' <> 'INVALID_DATE' THEN RAISE EXCEPTION 'T05h %', r; END IF;
  RAISE NOTICE 'T05 ok - booking, idempotent replay, key conflict, double booking 409, past/outside hours/mismatch/invalid date';
END $$;

-- T06 reschedule / cancel / ownership
DO $$ DECLARE r jsonb; ua text := current_setting('t.userA'); ub text := current_setting('t.userB');
  a text := current_setting('t.apptA'); s text := current_setting('t.suffix'); BEGIN
  -- B books 11:00, then A tries to move onto 11:00 -> conflict, original unchanged
  r := app.api_book(jsonb_build_object('userId',ub,'serviceId','aaaaaaaa-0000-4000-8000-000000000001','doctorId','11111111-1111-4111-8111-111111111111','startsAt',current_setting('t.t11'),'idempotencyKey','kb-'||s));
  IF (r->>'http')::int <> 202 THEN RAISE EXCEPTION 'T06a %', r; END IF;
  PERFORM set_config('t.apptB', (r->'data'->>'id')::text, false);
  r := app.api_appointment_action(jsonb_build_object('userId',ua,'role','patient','appointmentId',a,'action','reschedule','newStartsAt',current_setting('t.t11'),'idempotencyKey','r1-'||s));
  IF r->>'code' <> 'SLOT_UNAVAILABLE' THEN RAISE EXCEPTION 'T06b %', r; END IF;
  r := app.api_me(jsonb_build_object('userId',ua));
  IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements(r->'data'->'appointments') x WHERE x->>'id' = a AND x->>'startsAt' = current_setting('t.t10')) THEN
    RAISE EXCEPTION 'T06c original changed %', r; END IF;
  -- B may not touch A's appointment
  r := app.api_appointment_action(jsonb_build_object('userId',ub,'role','patient','appointmentId',a,'action','cancel','idempotencyKey','c1-'||s));
  IF (r->>'http')::int <> 404 THEN RAISE EXCEPTION 'T06d %', r; END IF;
  -- A cancels own
  r := app.api_appointment_action(jsonb_build_object('userId',ua,'role','patient','appointmentId',a,'action','cancel','idempotencyKey','c2-'||s));
  IF r->'data'->>'status' <> 'cancelled' THEN RAISE EXCEPTION 'T06e %', r; END IF;
  -- slot is free again: A books 10:00 again
  r := app.api_book(jsonb_build_object('userId',ua,'serviceId','aaaaaaaa-0000-4000-8000-000000000001','doctorId','11111111-1111-4111-8111-111111111111','startsAt',current_setting('t.t10'),'idempotencyKey','ka2-'||s));
  IF (r->>'http')::int <> 202 THEN RAISE EXCEPTION 'T06f slot not released %', r; END IF;
  PERFORM set_config('t.apptA', r->'data'->>'id', false);
  RAISE NOTICE 'T06 ok - failed reschedule keeps original, ownership 404, cancel frees slot';
END $$;

-- T07 outbox: success confirms, failures retry then dead-letter
DO $$ DECLARE r jsonb; ev jsonb; n int := 0; a text := current_setting('t.apptA'); BEGIN
  FOR ev IN SELECT * FROM app.api_outbox_claim('{"limit":50}') LOOP
    n := n + 1;
    IF ev->>'appointmentId' = a THEN
      r := app.api_outbox_complete(jsonb_build_object('eventId',ev->'eventId','ok',true,'calendarEventId','gcal-test-1'));
      IF r->'data'->>'notify' <> 'confirmed' OR r->'data'->'appointment'->>'status' <> 'confirmed' THEN RAISE EXCEPTION 'T07a %', r; END IF;
    ELSE
      r := app.api_outbox_complete(jsonb_build_object('eventId',ev->'eventId','ok',false,'error','simulated outage','permanent',true));
      IF NOT (r->'data'->>'deadLetter')::boolean THEN RAISE EXCEPTION 'T07b %', r; END IF;
    END IF;
  END LOOP;
  IF n = 0 THEN RAISE EXCEPTION 'T07c nothing claimed'; END IF;
  r := app.api_me(jsonb_build_object('userId',current_setting('t.userB')));
  IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements(r->'data'->'appointments') x WHERE x->>'status' = 'calendar_sync_failed') THEN
    RAISE EXCEPTION 'T07d failed sync not visible %', r; END IF;
  RAISE NOTICE 'T07 ok - % events: success -> confirmed; permanent failure -> calendar_sync_failed + staff task', n;
END $$;

-- T08 chat: context, pending action needs explicit confirmation, booking through the same rules
DO $$ DECLARE r jsonb; cs text; act text; s text := current_setting('t.suffix'); BEGIN
  r := app.api_chat_context(jsonb_build_object('chatSessionId',NULL));
  IF (r->'data'->>'loggedIn')::boolean THEN RAISE EXCEPTION 'T08a %', r; END IF;
  r := app.api_chat_set_pending(jsonb_build_object('chatSessionId',r->'data'->>'chatSessionId','action','{"type":"cancel","appointmentId":"x"}'::jsonb));
  IF r->>'code' <> 'NOT_AUTHENTICATED' THEN RAISE EXCEPTION 'T08b %', r; END IF;
  r := app.api_chat_context(jsonb_build_object('chatSessionId',NULL,'token',current_setting('t.tokenB')));
  cs := r->'data'->>'chatSessionId';
  IF NOT (r->'data'->>'loggedIn')::boolean THEN RAISE EXCEPTION 'T08c %', r; END IF;
  r := app.api_chat_set_pending(jsonb_build_object('chatSessionId',cs,'action',jsonb_build_object('type','book','serviceId','aaaaaaaa-0000-4000-8000-000000000001',
        'doctorId','11111111-1111-4111-8111-111111111111','startsAt',current_setting('t.t10'))));
  IF r->>'code' <> 'SLOT_UNAVAILABLE' THEN RAISE EXCEPTION 'T08d AI proposal must be validated %', r; END IF;
  r := app.api_chat_set_pending(jsonb_build_object('chatSessionId',cs,'action',jsonb_build_object('type','book','serviceId','aaaaaaaa-0000-4000-8000-000000000003',
        'doctorId','22222222-2222-4222-8222-222222222222','startsAt',current_setting('t.t10'))));
  IF r->>'code' <> 'PENDING_CONFIRMATION' THEN RAISE EXCEPTION 'T08e %', r; END IF;
  act := r->'data'->>'actionId';
  r := app.api_chat_confirm(jsonb_build_object('chatSessionId',cs,'actionId',act,'userId',current_setting('t.userA'),'decision','confirm'));
  IF r->>'code' <> 'FORBIDDEN' THEN RAISE EXCEPTION 'T08f other user confirmed %', r; END IF;
  r := app.api_chat_confirm(jsonb_build_object('chatSessionId',cs,'actionId',act,'userId',current_setting('t.userB'),'decision','confirm'));
  IF (r->>'http')::int <> 202 OR r->'data'->>'source' <> 'chat' THEN RAISE EXCEPTION 'T08g %', r; END IF;
  r := app.api_chat_confirm(jsonb_build_object('chatSessionId',cs,'actionId',act,'userId',current_setting('t.userB'),'decision','confirm'));
  IF r->>'code' <> 'NO_PENDING_ACTION' THEN RAISE EXCEPTION 'T08h double confirm %', r; END IF;
  RAISE NOTICE 'T08 ok - chat requires login, AI proposals validated, explicit confirmation, single use';
END $$;

-- T09 tokens: confirm link and feedback link (single use)
DO $$ DECLARE r jsonb; ev jsonb; tok text; a text := current_setting('t.apptA'); BEGIN
  -- make reminders of appointment A due now, claim them, use the confirm link
  -- (runtime role cannot UPDATE tables, so we use the documented test-offset approach in the n8n tests;
  --  here we only check the token API with an invalid token)
  r := app.api_token_action('{"token":"invalid","action":"peek"}');
  IF r->>'code' <> 'TOKEN_INVALID' THEN RAISE EXCEPTION 'T09a %', r; END IF;
  RAISE NOTICE 'T09 ok - invalid token rejected (full reminder/feedback flow is tested in 05_Testing with shortened offsets)';
END $$;

-- T10 admin requires staff
DO $$ DECLARE r jsonb; BEGIN
  r := app.api_admin(jsonb_build_object('userId',current_setting('t.userA'),'op','dashboard'));
  IF (r->>'http')::int <> 403 THEN RAISE EXCEPTION 'T10 %', r; END IF;
  RAISE NOTICE 'T10 ok - admin functions reject patients';
END $$;

\echo 'ALL DATABASE TESTS PASSED'
