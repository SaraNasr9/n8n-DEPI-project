-- =====================================================================
-- 00_create_databases_and_roles.sql
-- Run ONCE as the PostgreSQL superuser (e.g. user "postgres"), connected
-- to the default "postgres" database.
--
--   psql -U postgres -d postgres -v app_owner_pw="'CHANGE_ME_OWNER'" \
--        -v app_runtime_pw="'CHANGE_ME_RUNTIME'" -v n8n_pw="'CHANGE_ME_N8N'" \
--        -f 00_create_databases_and_roles.sql
--
-- Creates:
--   clinic_owner    : owns the clinic schema + functions (used ONLY for migrations)
--   clinic_runtime  : used by the n8n "Postgres" credential (EXECUTE on API functions only)
--   n8n_user        : used by n8n itself for its internal data (separate database)
--   clinic_app      : application database
--   n8n_internal    : n8n's own database (never queried by workflows)
-- If you use the provided docker-compose.yml, this script runs automatically.
-- =====================================================================

CREATE ROLE clinic_owner   LOGIN PASSWORD :app_owner_pw;
CREATE ROLE clinic_runtime LOGIN PASSWORD :app_runtime_pw;
CREATE ROLE n8n_user       LOGIN PASSWORD :n8n_pw;

CREATE DATABASE clinic_app   OWNER clinic_owner;
CREATE DATABASE n8n_internal OWNER n8n_user;

-- Nobody else may connect to the app database by default
REVOKE ALL ON DATABASE clinic_app FROM PUBLIC;
GRANT CONNECT ON DATABASE clinic_app TO clinic_runtime;

-- Extensions must be created by a superuser inside clinic_app
\connect clinic_app
CREATE EXTENSION IF NOT EXISTS pgcrypto;    -- password hashing (bcrypt), random tokens, sha256
CREATE EXTENSION IF NOT EXISTS btree_gist;  -- needed by the "no overlapping appointments" constraint
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
-- unqualified table names used by the n8n Postgres Chat Memory node resolve to schema chat_memory
ALTER ROLE clinic_runtime IN DATABASE clinic_app SET search_path = chat_memory, public;
