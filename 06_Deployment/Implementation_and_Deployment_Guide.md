# Implementation & Deployment Guide

Follow the steps in order. Every step ends with a **check** so you know it worked before moving on.

- **Option A** runs everything on one laptop (development).
- **Option B** puts the same setup on a VPS for the demo.

Both use Docker Compose, so the steps are the same.

## 0. What you need
| Item | Free? | Notes |
|---|---|---|
| Docker Desktop (Windows/Mac) or Docker Engine (Linux) | yes | `docker compose version` must work |
| A Google account | yes | for Google Calendar, plus Gmail SMTP if you use it |
| An LLM API key | Gemini API has a free tier (Google AI Studio) | any OpenAI-compatible provider works |
| A VPS + domain (only for Option B) | low cost | needs ports 80/443 open; the domain's A record must point to the VPS |

## 1. Start the stack
```bash
cd 06_Deployment
cp .env.example .env          # edit every change-me value (openssl rand -hex 24)
docker compose up -d
docker compose logs postgres | grep "database ready"     # check: printed once on first start
docker compose ps                                        # check: postgres healthy, n8n + caddy running
```
- **What happens on the first start:** `db-init.sh` creates the two databases and roles and loads `02_Database/00…04`, which include the demo clinic, a staff account and a demo patient.
- **To start the database over:** `docker compose down -v` (this **deletes all data**), then `up -d` again.

**Check the database (optional):**
```bash
docker compose exec -T postgres psql -U clinic_runtime -d clinic_app -v ON_ERROR_STOP=1 < ../02_Database/05_database_tests.sql
# -> ALL DATABASE TESTS PASSED   (creates test users; dev only)
```

## 2. Configure the clinic settings
```bash
docker compose exec postgres psql -U clinic_owner -d clinic_app
```
```sql
UPDATE app.clinic SET
  staff_alert_email  = 'your-team@gmail.com',
  manager_email      = 'manager@gmail.com',
  google_calendar_id = 'your.account@gmail.com',      -- see step 4.2
  public_base_url    = 'http://localhost:8080',       -- VPS: 'https://clinic.example.com'
  allowed_origins    = ARRAY['http://localhost:8080']; -- VPS: ARRAY['https://clinic.example.com']
```
The clinic name, address, hours, emergency text, services and doctors are also in the database (`app.clinic`, `app.services`, `app.doctors`, `app.working_hours`, `app.faq_items`). Edit them the same way, or use the admin page for services.

## 3. n8n: owner, credentials, workflows
1. Open **http://localhost:5678**. On a VPS, open a tunnel first: `ssh -L 5678:localhost:5678 user@vps`. Create the owner account.
2. Import the credentials and workflows, then publish them: follow `03_n8n_Workflows/README.md` → *Import — recommended*.
3. Edit **SUB-02 → Send Email → From Email**, then save and re-publish.
4. **Check:** open `http://localhost:8080`. The home page should show the services. That proves Caddy → n8n WF-01 → PostgreSQL works.

## 4. Integrations
### 4.1 E-mail (SMTP)
- **Gmail:**
  1. Turn on 2-Step Verification for the Google account.
  2. Go to *Google Account → Security → App passwords* and create one.
  3. In the n8n credential *Clinic SMTP*, enter: host `smtp.gmail.com`, port `465`, SSL **on**, user = your Gmail address, password = the 16-character app password.
- **Other providers** (e.g. Brevo, Mailgun SMTP): use the host, port and login they give you.
- **Check:** in the editor, open **WF-23** and click *Execute workflow*. The manager address should receive the weekly summary (it may be empty).

### 4.2 Google Calendar
1. **Google Cloud project.** Go to https://console.cloud.google.com, create a project, then *APIs & Services → Library* → enable **Google Calendar API**.
2. **OAuth consent screen.** Set *User type: External*, add yourself as a *Test user*, and add the scope `.../auth/calendar`.
3. **OAuth client.** Go to *Credentials → Create credentials → OAuth client ID → Web application*.
   - Authorized redirect URI: `http://localhost:5678/rest/oauth2-credential/callback`. Copy the exact value shown in the n8n credential form.
4. **Connect n8n.** In the n8n credential *Clinic Google Calendar*, paste the Client ID and Secret, click **Sign in with Google**, and allow access.
5. **Calendar ID.** In Google Calendar → *Settings* → your calendar → *Integrate calendar*, copy the **Calendar ID**. Your primary calendar's ID is your Gmail address. Put it in `app.clinic.google_calendar_id`.
6. **Check.** Book an appointment on the website. Within about 1 minute (WF-20):
   - the event appears in Google Calendar,
   - *My appointments* shows **Confirmed**,
   - the confirmation e-mail arrives.

   **Note:** while the OAuth app is in *Testing* mode, Google refresh tokens expire after about 7 days. Click *Sign in with Google* again a day before the demo.

### 4.3 LLM (chat assistant)
- **Gemini (free tier):**
  1. Create an API key at https://aistudio.google.com.
  2. In the n8n credential *Clinic LLM*, enter: API Key = your key, Base URL = `https://generativelanguage.googleapis.com/v1beta/openai/`.
  3. Model in **WF-10 → Chat Model**: `gemini-3.8-flash`. Confirm the current model name in AI Studio.
- **OpenAI:** keep the default base URL and set the model to e.g. `gpt-4o-mini`.
- **Groq:** base URL `https://api.groq.com/openai/v1`, with a Groq model name.
- **Check:** open the chat on the website and ask *"How much is a dermatology consultation?"*. The answer should be **450 EGP**, taken from the database.

## 5. Website
- **With Docker:** Caddy serves `04_Frontend/` automatically at `http://localhost:8080` (Option A) or `https://your-domain` (Option B).
- **Without Docker:** use the frontend dev server, as described in `01_Docs/03_Frontend_and_Webhook_Integration.md`.
- **Logins:**
  - Staff: `staff@clinic.local` with the `STAFF_PASSWORD` from `.env`.
  - Demo patient: `patient@clinic.local` / `PatientDemo#2026`. Change or delete it before a public demo.

## 6. VPS (Option B) in short
1. Install Docker on Ubuntu (`curl -fsSL https://get.docker.com | sh`).
2. Copy the project folder to the server.
3. In `.env`, set `SITE_ADDRESS=clinic.example.com` and `PUBLIC_URL=https://clinic.example.com`.
4. Point the domain's DNS A record to the VPS IP.
5. Run `docker compose up -d`. Caddy gets the HTTPS certificate automatically.
6. Repeat steps 2–4 of this guide, using `https://clinic.example.com` in `app.clinic`.
7. The editor stays private. Reach it with `ssh -L 5678:localhost:5678 user@vps` and open http://localhost:5678.

## 7. Testing each part
See `05_Testing/Testing_Guide.md`. In short:
- **Database:** `05_database_tests.sql`
- **All webhooks:** `python3 05_Testing/api_test_runner.py --base http://localhost:8080/webhook/v1 --origin http://localhost:8080`
- **Website:** `node 05_Testing/ui_smoke_test.js`
- **Scheduled workflows:** open the workflow in the editor and click *Execute workflow*. The *Run Now* trigger runs the same logic.
- **Fast reminder test:** `UPDATE app.clinic SET min_lead_minutes=5, reminder1_minutes=20, confirm_request_minutes=15, reminder2_minutes=10;`, then book a slot about 25 min ahead. Set the values back afterwards.

## 8. Operations
- **Backup:** `docker compose exec postgres pg_dump -U postgres -Fc clinic_app > clinic_app_$(date +%F).dump`
- **Restore:** `docker compose exec -T postgres pg_restore -U postgres -d clinic_app --clean < file.dump`
- **Workflows:** export them after every change: `docker compose exec n8n n8n export:workflow --all --separate --output=/home/node/.n8n/export`. Copy the files to Git.
- **Keep `N8N_ENCRYPTION_KEY` safe.** Without it, the saved credentials cannot be decrypted.
- **Monitoring:**
  - Admin dashboard: *Calendar sync failed*, *Open tasks*, *URGENT open*.
  - Tables `app.error_log` and `app.notification_log`.
  - n8n → *Executions*.

## 9. Common errors

| Symptom | Cause | Fix |
|---|---|---|
| Website shows "Cannot reach the server" / 404 on `/webhook/v1/...` | Workflow not published, or n8n not running | publish (step 3), `docker compose logs n8n` |
| `403 BAD_ORIGIN` | The website URL is not in `app.clinic.allowed_origins` | add the exact origin (scheme + host + port) |
| Login works but the next page sends you back to login | Cookie not stored: site opened via a LAN IP over http (Secure cookie) | use `http://localhost:8080` locally or HTTPS on the VPS |
| `Credentials could not be decrypted` | `N8N_ENCRYPTION_KEY` changed | restore the original key, or re-create the credentials |
| `password authentication failed for user "clinic_runtime"` | Wrong password in the Postgres credential | use `APP_RUNTIME_PASSWORD` from `.env`, host `postgres` |
| `permission denied for table …` in a custom query | The runtime role may only call `app.api_*` functions (by design) | add logic as a SQL function (as `clinic_owner`) and grant EXECUTE |
| Appointment stays "Pending confirmation" | Google credential not connected / wrong calendar ID | Admin → Tasks shows "Calendar sync failed"; fix the credential, then `UPDATE app.outbox_events SET status='pending', attempts=0, next_attempt_at=now() WHERE status='dead_letter';` |
| `Calendar parameter's value is invalid` | `google_calendar_id` is `primary` or not e-mail-like | use the Calendar ID from Google settings |
| No e-mails | SMTP credential / From address | check `app.notification_log.error`; use a Gmail **App Password**, port 465 + SSL |
| Chat replies "assistant is temporarily unavailable" | LLM key, base URL or model name wrong, or quota hit | open WF-10's execution → *Chat Model* error |
| Execute Workflow node error "workflow does not exist" | Imported through the UI (new IDs) | re-select the sub-workflows (see the workflows README) or re-import with the CLI |
| Error workflow did not run | It only runs for production executions, not manual test runs | test through the website / webhook URL |
