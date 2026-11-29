-- =====================================================================
-- 01_schema.sql  -  tables, constraints and indexes
-- Run as clinic_owner on database clinic_app:
--   psql -U clinic_owner -d clinic_app -f 01_schema.sql
-- Requires extensions pgcrypto + btree_gist (created by 00_*.sql).
-- All timestamps are timestamptz (stored as UTC instants).
-- =====================================================================
SET client_min_messages = warning;
CREATE SCHEMA IF NOT EXISTS app;
CREATE SCHEMA IF NOT EXISTS chat_memory;   -- used only by n8n "Postgres Chat Memory" node

-- ---------------------------------------------------------------- settings (single clinic)
CREATE TABLE app.clinic (
  id                       smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),   -- exactly one row
  name                     text NOT NULL,
  timezone                 text NOT NULL DEFAULT 'Africa/Cairo',
  address                  text NOT NULL DEFAULT '',
  phone                    text NOT NULL DEFAULT '',
  email                    text NOT NULL DEFAULT '',
  map_url                  text NOT NULL DEFAULT '',
  opening_hours_text       text NOT NULL DEFAULT '',
  policies_text            text NOT NULL DEFAULT '',
  emergency_number         text NOT NULL,
  emergency_message        text NOT NULL,
  staff_alert_email        text NOT NULL,
  manager_email            text NOT NULL,
  google_calendar_id       text NOT NULL DEFAULT 'CHANGE_ME_CALENDAR@group.calendar.google.com', -- e-mail-like ID required by n8n
  public_base_url          text NOT NULL DEFAULT 'http://localhost:8080',
  allowed_origins          text[] NOT NULL DEFAULT ARRAY['http://localhost:8080'],
  slot_minutes             int NOT NULL DEFAULT 30  CHECK (slot_minutes BETWEEN 5 AND 120),
  min_lead_minutes         int NOT NULL DEFAULT 60  CHECK (min_lead_minutes >= 0),
  max_days_ahead           int NOT NULL DEFAULT 60  CHECK (max_days_ahead > 0),
  cancel_cutoff_minutes    int NOT NULL DEFAULT 120 CHECK (cancel_cutoff_minutes >= 0),
  reminder1_minutes        int NOT NULL DEFAULT 1440,  -- 24h reminder (minutes before start)
  confirm_request_minutes  int NOT NULL DEFAULT 1080,  -- confirmation request if not confirmed (18h before)
  reminder2_minutes        int NOT NULL DEFAULT 120,   -- 2h reminder
  feedback_delay_minutes   int NOT NULL DEFAULT 60,    -- after visit marked completed
  session_days             int NOT NULL DEFAULT 7,
  session_idle_hours       int NOT NULL DEFAULT 24
);

-- ---------------------------------------------------------------- users & sessions
CREATE TABLE app.users (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email          text NOT NULL,
  full_name      text NOT NULL CHECK (length(full_name) BETWEEN 2 AND 100),
  phone          text NOT NULL DEFAULT '',
  password_hash  text NOT NULL,
  role           text NOT NULL DEFAULT 'patient' CHECK (role IN ('patient','staff')),
  status         text NOT NULL DEFAULT 'active'  CHECK (status IN ('active','disabled')),
  consent_at     timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_email_uq ON app.users (lower(email));

CREATE TABLE app.sessions (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       uuid NOT NULL REFERENCES app.users(id) ON DELETE CASCADE,
  token_hash    text NOT NULL UNIQUE,              -- sha256(raw token); raw token only in the cookie
  created_at    timestamptz NOT NULL DEFAULT now(),
  expires_at    timestamptz NOT NULL,
  last_seen_at  timestamptz NOT NULL DEFAULT now(),
  revoked_at    timestamptz
);
CREATE INDEX sessions_user_idx ON app.sessions(user_id);

CREATE TABLE app.login_attempts (
  id            bigserial PRIMARY KEY,
  email         text NOT NULL,
  success       boolean NOT NULL,
  attempted_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX login_attempts_idx ON app.login_attempts (lower(email), attempted_at);

-- ---------------------------------------------------------------- clinic catalogue
CREATE TABLE app.doctors (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name  text NOT NULL,
  specialty  text NOT NULL DEFAULT '',
  bio        text NOT NULL DEFAULT '',
  active     boolean NOT NULL DEFAULT true
);

CREATE TABLE app.services (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name              text NOT NULL UNIQUE,
  description       text NOT NULL DEFAULT '',
  price             numeric(10,2) NOT NULL CHECK (price >= 0),
  currency          text NOT NULL DEFAULT 'EGP',
  duration_minutes  int NOT NULL CHECK (duration_minutes BETWEEN 5 AND 480),
  preparation       text NOT NULL DEFAULT '',
  active            boolean NOT NULL DEFAULT true
);

CREATE TABLE app.doctor_services (
  doctor_id   uuid REFERENCES app.doctors(id)  ON DELETE CASCADE,
  service_id  uuid REFERENCES app.services(id) ON DELETE CASCADE,
  PRIMARY KEY (doctor_id, service_id)
);

CREATE TABLE app.working_hours (
  id          serial PRIMARY KEY,
  doctor_id   uuid NOT NULL REFERENCES app.doctors(id) ON DELETE CASCADE,
  weekday     smallint NOT NULL CHECK (weekday BETWEEN 0 AND 6),   -- 0 = Sunday (PostgreSQL dow)
  start_time  time NOT NULL,
  end_time    time NOT NULL,
  CHECK (end_time > start_time)
);
CREATE INDEX working_hours_doc_idx ON app.working_hours(doctor_id, weekday);

CREATE TABLE app.blocked_periods (
  id         serial PRIMARY KEY,
  doctor_id  uuid REFERENCES app.doctors(id) ON DELETE CASCADE,  -- NULL = whole clinic closed
  starts_at  timestamptz NOT NULL,
  ends_at    timestamptz NOT NULL,
  reason     text NOT NULL DEFAULT '',
  CHECK (ends_at > starts_at)
);

-- ---------------------------------------------------------------- appointments
CREATE TABLE app.appointments (
  id                     uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id             uuid NOT NULL REFERENCES app.users(id),
  doctor_id              uuid NOT NULL REFERENCES app.doctors(id),
  service_id             uuid NOT NULL REFERENCES app.services(id),
  starts_at              timestamptz NOT NULL,
  ends_at                timestamptz NOT NULL,
  status                 text NOT NULL DEFAULT 'pending_calendar_sync' CHECK (status IN
                           ('pending_calendar_sync','confirmed','calendar_sync_failed',
                            'completed','cancelled','no_show')),
  patient_confirmed_at   timestamptz,
  calendar_event_id      text,
  sync_error             text,
  cancel_reason          text,
  cancelled_by           text NOT NULL DEFAULT '',
  contact_name           text NOT NULL DEFAULT '',
  contact_phone          text NOT NULL DEFAULT '',
  contact_email          text NOT NULL DEFAULT '',
  visit_type             text NOT NULL DEFAULT '',
  payment_method         text NOT NULL DEFAULT '',
  notes                  text NOT NULL DEFAULT '',
  source                 text NOT NULL DEFAULT 'web' CHECK (source IN ('web','chat','staff')),
  completed_at           timestamptz,
  feedback_requested_at  timestamptz,
  version                int NOT NULL DEFAULT 1,
  created_at             timestamptz NOT NULL DEFAULT now(),
  updated_at             timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at),
  -- THE double-booking guard: no two "active" appointments of one doctor may overlap.
  CONSTRAINT appointments_no_overlap EXCLUDE USING gist (
    doctor_id WITH =,
    tstzrange(starts_at, ends_at, '[)') WITH &&
  ) WHERE (status IN ('pending_calendar_sync','confirmed','calendar_sync_failed'))
);
CREATE INDEX appointments_patient_idx ON app.appointments(patient_id, starts_at);
CREATE INDEX appointments_start_idx   ON app.appointments(starts_at);

CREATE TABLE app.idempotency_records (
  user_id       uuid NOT NULL,
  operation     text NOT NULL,
  idem_key      text NOT NULL CHECK (length(idem_key) BETWEEN 8 AND 100),
  request_hash  text NOT NULL,
  response      jsonb NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, operation, idem_key)
);

-- ---------------------------------------------------------------- outbox (Calendar sync)
CREATE TABLE app.outbox_events (
  id               bigserial PRIMARY KEY,
  event_type       text NOT NULL CHECK (event_type IN ('calendar.create','calendar.update','calendar.delete')),
  appointment_id   uuid NOT NULL REFERENCES app.appointments(id),
  status           text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','completed','dead_letter')),
  attempts         int NOT NULL DEFAULT 0,
  next_attempt_at  timestamptz NOT NULL DEFAULT now(),
  locked_until     timestamptz,
  last_error       text,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX outbox_due_idx ON app.outbox_events(status, next_attempt_at);

-- ---------------------------------------------------------------- reminders
CREATE TABLE app.reminders (
  id              bigserial PRIMARY KEY,
  appointment_id  uuid NOT NULL REFERENCES app.appointments(id) ON DELETE CASCADE,
  kind            text NOT NULL CHECK (kind IN ('reminder_24h','confirmation_request','reminder_2h')),
  due_at          timestamptz NOT NULL,
  status          text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','sent','skipped','failed')),
  attempts        int NOT NULL DEFAULT 0,
  locked_until    timestamptz,
  sent_at         timestamptz,
  last_error      text,
  UNIQUE (appointment_id, kind)          -- one reminder of each kind per appointment
);
CREATE INDEX reminders_due_idx ON app.reminders(status, due_at);

-- one-time links e-mailed to patients (confirm attendance / feedback)
CREATE TABLE app.action_tokens (
  token_hash      text PRIMARY KEY,
  kind            text NOT NULL CHECK (kind IN ('confirm','feedback')),
  appointment_id  uuid NOT NULL REFERENCES app.appointments(id) ON DELETE CASCADE,
  expires_at      timestamptz NOT NULL,
  used_at         timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE app.feedback (
  id              bigserial PRIMARY KEY,
  appointment_id  uuid NOT NULL UNIQUE REFERENCES app.appointments(id),
  patient_id      uuid NOT NULL REFERENCES app.users(id),
  rating          smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment         text NOT NULL DEFAULT '' CHECK (length(comment) <= 1000),
  submitted_at    timestamptz NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------- staff work queue
CREATE TABLE app.staff_tasks (
  id               bigserial PRIMARY KEY,
  kind             text NOT NULL CHECK (kind IN ('urgent_message','handover','no_response','calendar_sync_failed')),
  appointment_id   uuid REFERENCES app.appointments(id),
  user_id          uuid REFERENCES app.users(id),
  chat_session_id  uuid,
  details          text NOT NULL DEFAULT '',
  status           text NOT NULL DEFAULT 'open' CHECK (status IN ('open','resolved')),
  created_at       timestamptz NOT NULL DEFAULT now(),
  resolved_at      timestamptz,
  resolved_by      uuid REFERENCES app.users(id)
);
CREATE UNIQUE INDEX staff_tasks_one_open_per_appt
  ON app.staff_tasks(kind, appointment_id) WHERE status = 'open' AND appointment_id IS NOT NULL;

-- ---------------------------------------------------------------- knowledge base & chat
CREATE TABLE app.faq_items (
  id         serial PRIMARY KEY,
  question   text NOT NULL,
  answer     text NOT NULL,
  category   text NOT NULL DEFAULT 'general',
  published  boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0
);

CREATE TABLE app.chat_sessions (
  id                      uuid PRIMARY KEY DEFAULT gen_random_uuid(),   -- opaque id kept by the browser
  user_id                 uuid REFERENCES app.users(id),
  pending_action          jsonb,           -- action proposed by the AI, waits for explicit confirmation
  pending_action_id       uuid,
  pending_action_expires  timestamptz,
  created_at              timestamptz NOT NULL DEFAULT now(),
  last_seen_at            timestamptz NOT NULL DEFAULT now()
);

-- Table used by the n8n "Postgres Chat Memory" node (same layout the node creates itself)
CREATE TABLE IF NOT EXISTS chat_memory.n8n_chat_histories (
  id          serial PRIMARY KEY,
  session_id  varchar(255) NOT NULL,
  message     jsonb NOT NULL
);
CREATE INDEX IF NOT EXISTS n8n_chat_histories_session_idx ON chat_memory.n8n_chat_histories(session_id);

-- ---------------------------------------------------------------- logs
CREATE TABLE app.audit_log (
  id             bigserial PRIMARY KEY,
  actor_user_id  uuid,
  action         text NOT NULL,
  entity         text NOT NULL,
  entity_id      text,
  details        jsonb NOT NULL DEFAULT '{}',
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE app.notification_log (
  id              bigserial PRIMARY KEY,
  appointment_id  uuid,
  kind            text NOT NULL,
  recipient       text NOT NULL,
  status          text NOT NULL CHECK (status IN ('sent','failed')),
  error           text,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE app.error_log (
  id             bigserial PRIMARY KEY,
  workflow_name  text,
  execution_id   text,
  node_name      text,
  message        text,
  created_at     timestamptz NOT NULL DEFAULT now()
);
