#!/bin/bash
# Runs automatically ONCE when the postgres volume is empty (docker-entrypoint-initdb.d).
# Creates roles/databases, then loads schema, functions, permissions and demo data.
# During this init phase the server only accepts local (socket) connections, so no -h is used.
set -euo pipefail
SQL_DIR="${SQL_DIR:-/sql}"
echo ">> creating roles and databases"
psql -v ON_ERROR_STOP=1 -U postgres -d postgres \
  -v app_owner_pw="'${APP_OWNER_PASSWORD}'" -v app_runtime_pw="'${APP_RUNTIME_PASSWORD}'" -v n8n_pw="'${N8N_DB_PASSWORD}'" \
  -f "${SQL_DIR}/00_create_databases_and_roles.sql"
for f in 01_schema.sql 02_functions.sql 03_permissions.sql 04_seed_data.sql; do
  echo ">> $f"
  PGPASSWORD="${APP_OWNER_PASSWORD}" psql -v ON_ERROR_STOP=1 -U clinic_owner -d clinic_app -f "${SQL_DIR}/$f"
done
# replace the demo staff password with STAFF_PASSWORD from .env
PGPASSWORD="${APP_OWNER_PASSWORD}" psql -v ON_ERROR_STOP=1 -U clinic_owner -d clinic_app -v pw="'${STAFF_PASSWORD}'" <<'SQL'
UPDATE app.users SET password_hash = crypt(:pw, gen_salt('bf',10)) WHERE email = 'staff@clinic.local';
SQL
echo ">> database ready"
