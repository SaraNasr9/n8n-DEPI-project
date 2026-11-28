# n8n Workflows — import & configuration

22 workflows, one JSON file each. Target: **n8n 2.49.8**. They were imported with the n8n CLI into 2.49.8, published and executed (see `05_Testing`). Older 1.x versions are **not** supported.

| Group | Files |
|---|---|
| Sub-workflows | `SUB-01_Authorize_Request`, `SUB-02_Send_Email`, `SUB-03_Availability_Lookup`, `SUB-04_Calendar_Sync_Event`, `SUB-05_Staff_Alert`, `SUB-06_Propose_Appointment_Change` |
| Website API (webhooks) | `WF-01` … `WF-11` |
| Scheduled | `WF-20` Outbox (1 min), `WF-21` Reminders (5 min), `WF-22` Feedback (15 min), `WF-23` Weekly summary (Sun 09:00) |
| Error | `WF-24_Global_Error_Handler` (already set as *Error workflow* in all others) |

Full design of every node: `01_Docs/02_n8n_Workflow_Design.md`.

## Credentials (placeholders — no secrets in these files)
Workflows reference 4 credentials by fixed ID/name. `credentials/credentials.template.json` contains them with `CHANGE_ME` values:

| ID | Name | Type | What to enter |
|---|---|---|---|
| `cbPgRuntime` | Clinic DB (runtime) | Postgres | host `postgres` (Docker) or `localhost`, db `clinic_app`, user `clinic_runtime`, password = `APP_RUNTIME_PASSWORD` |
| `cbSmtp` | Clinic SMTP | SMTP | e.g. Gmail: `smtp.gmail.com`, port 465, SSL on, your address + **App Password** |
| `cbLlm` | Clinic LLM (OpenAI-compatible) | OpenAI | API key + Base URL (Gemini: `https://generativelanguage.googleapis.com/v1beta/openai/`) |
| `cbGoogleCal` | Clinic Google Calendar | Google Calendar OAuth2 API | Client ID + Secret from Google Cloud, then **Sign in with Google** in the editor |

## Import — recommended (CLI, keeps workflow IDs so all sub-workflow links work)
1. Open the editor once (`http://localhost:5678`) and create the owner account.
2. Copy the template, fill in real values, then import:
```bash
cp 03_n8n_Workflows/credentials/credentials.template.json ~/creds.local.json   # edit it; never commit it
docker compose cp ~/creds.local.json n8n:/tmp/creds.json
docker compose exec n8n n8n import:credentials --input=/tmp/creds.json
docker compose exec n8n rm /tmp/creds.json
docker compose exec n8n n8n import:workflow --separate --input=/workflows
```
3. Publish (activate) every workflow:
```bash
for id in cbSub01Authorize cbSub02SendEmail cbSub03Availability cbSub04CalendarSync cbSub05StaffAlert cbSub06ProposeAction \
  cbWf01PublicInfo cbWf02Availability cbWf03Register cbWf04Login cbWf05Logout cbWf06Me cbWf07Book cbWf08ApptAction \
  cbWf09TokenAction cbWf10Chat cbWf11Admin cbWf20OutboxDispatcher cbWf21Reminders cbWf22FeedbackSender \
  cbWf23WeeklySummary cbWf24ErrorHandler; do docker compose exec n8n n8n publish:workflow --id=$id; done
docker compose restart n8n
```
4. In the editor, open the credential **Clinic Google Calendar** → *Sign in with Google*.

## Import — alternative (editor UI)
*Workflows → Import from File* works too, but n8n gives each workflow a **new ID**, so after importing **all** files you must re-link them:
- every **Execute Workflow** node (named `… (SUB-0x)`) → choose the sub-workflow *From list*
- WF-10 tool nodes `check_availability`, `propose_appointment_change`, `request_staff_handover` → choose SUB-03 / SUB-06 / SUB-05
- each workflow's *Settings → Error workflow* → `WF-24 Global Error Handler`
- each node with a credential → select the credential.
Import the SUB-* files first.

## Required edits after import
| Where | Change |
|---|---|
| SUB-02 → node *Send Email* → **From Email** | your sender, e.g. `Clinic <you@gmail.com>` (must match the SMTP account) |
| WF-10 → node *Chat Model* → **Model** | keep `gemini-3.8-flash` (check the current name in Google AI Studio) or e.g. `gpt-4o-mini` for OpenAI |
| WF-10 → node *Urgent Check + Route* | review the urgent keyword list with the clinic |
| Database `app.clinic` | `staff_alert_email`, `manager_email`, `google_calendar_id` (must look like an e-mail, not `primary`), `public_base_url`, `allowed_origins` |

## Webhook URLs
Production URL = `<PUBLIC_URL>/webhook/<path>`, e.g. `https://clinic.example.com/webhook/v1/auth/login`. They only answer while the workflow is **published**. The *Test URL* (`/webhook-test/…`) works only while you click *Listen for test event* in the editor and is not exposed by Caddy.

## Placeholders in the files
`CHANGE_ME_FROM@example.com` (SUB-02), the credential IDs above, and the model name. Nothing else needs editing.
