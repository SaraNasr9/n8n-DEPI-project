-- =====================================================================
-- 03_permissions.sql  -  least-privilege access for the n8n runtime role
-- Run as clinic_owner on clinic_app (after 02_functions.sql).
-- clinic_runtime can ONLY execute the api_* functions. It cannot read or
-- change tables directly, run DDL, or call internal helper functions.
-- Exception: the chat_memory schema, which the n8n "Postgres Chat Memory"
-- node reads/writes directly.
-- =====================================================================
REVOKE ALL ON SCHEMA app FROM PUBLIC;
REVOKE ALL ON ALL TABLES    IN SCHEMA app FROM PUBLIC, clinic_runtime;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA app FROM PUBLIC, clinic_runtime;

GRANT USAGE ON SCHEMA app TO clinic_runtime;
DO $$
DECLARE f record;
BEGIN
  FOR f IN SELECT p.oid::regprocedure AS sig FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
           WHERE n.nspname = 'app' AND p.proname LIKE 'api\_%' LOOP
    EXECUTE format('GRANT EXECUTE ON FUNCTION %s TO clinic_runtime', f.sig);
  END LOOP;
END $$;

-- chat memory (n8n Postgres Chat Memory node)
GRANT USAGE, CREATE ON SCHEMA chat_memory TO clinic_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA chat_memory TO clinic_runtime;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA chat_memory TO clinic_runtime;
-- NOTE: the runtime role's search_path is set to chat_memory in 00_create_databases_and_roles.sql
