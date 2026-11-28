# Testing Guide

All test cases, with their expected and actual results, are in **`Test_Cases.xlsx`**.

**Last automated run (27 Nov 2026, n8n 2.49.8):**
- 82 test cases passed, 0 failed.
- 14 manual test cases are still **Not executed**. They need your real Google, SMTP and LLM accounts or the Docker/VPS environment.

| Level | Tool | Count | Result |
|---|---|---|---|
| Database logic | `02_Database/05_database_tests.sql` | 10 checks + race test | Passed |
| Webhooks / workflows | `api_test_runner.py` | 59 | 59 passed |
| Website in Chrome | `ui_smoke_test.js` | 12 | 12 passed |
| Real integrations + demo | manual (`Test_Cases.xlsx`, TC-*) | 14 | Not executed yet |

**About the "fake LLM" runs:**
- The chat tests used a tiny scripted OpenAI-compatible server. They prove the wiring is right: the facts reach the agent, the 3 tools call the right sub-workflows, the session ID is injected, memory is used, and Confirm works.
- They do **not** prove the quality of a real model's answers. That is what TC-LLM-01…06 are for.

## 1. Database tests
```bash
psql -U clinic_runtime -d clinic_app -v ON_ERROR_STOP=1 -f 02_Database/05_database_tests.sql
# Docker: docker compose exec -T postgres psql -U clinic_runtime -d clinic_app -v ON_ERROR_STOP=1 < ../02_Database/05_database_tests.sql
```
Expected last line: `ALL DATABASE TESTS PASSED`. The script runs as the runtime role on purpose, so it also proves the role cannot read tables directly.

## 2. Double-booking race test (10 parallel requests)
```bash
U=$(psql -U clinic_runtime -d clinic_app -Atc "select app.api_login('{\"email\":\"patient@clinic.local\",\"password\":\"PatientDemo#2026\"}')->'data'->'user'->>'id'")
D=2026-12-01T08:00:00Z     # any free slot on a working day (UTC); take one from /public/availability
for i in $(seq 1 10); do psql -U clinic_runtime -d clinic_app -Atc "select app.api_book('{\"userId\":\"$U\",\"serviceId\":\"aaaaaaaa-0000-4000-8000-000000000001\",\"doctorId\":\"11111111-1111-4111-8111-111111111111\",\"startsAt\":\"$D\",\"idempotencyKey\":\"race-$RANDOM-$i\"}')->>'code'" & done; wait
```
Expected: exactly one `PENDING_CALENDAR_SYNC` and nine `SLOT_UNAVAILABLE`.

## 3. Webhook tests (all workflows through HTTP)
```bash
pip install requests
python3 05_Testing/api_test_runner.py --base http://localhost:8080/webhook/v1 --origin http://localhost:8080 \
        --staff-email staff@clinic.local --staff-password '<STAFF_PASSWORD>'
```
- **Real LLM:** with a real model, CHAT-01..03 and CHAT-11 run. CHAT-04..10 need `--fake-llm`, because they rely on the scripted model.
- **Scheduled workflows (SCH-*) and ERR-01** need two extra things: database owner access, and an SMTP catcher that writes `.eml` files (the build used `aiosmtpd`). In Docker:
```bash
--owner-dsn "postgresql://clinic_owner:<APP_OWNER_PASSWORD>@localhost:5432/clinic_app" \
--n8n-cmd "docker compose -f 06_Deployment/docker-compose.yml exec -T n8n n8n" --mailbox ./mail
```
- **Without a catcher:** test the scheduled workflows by hand.
  1. Open WF-21 / WF-22 / WF-23 in the editor and click **Execute workflow** (the *Run Now* trigger).
  2. Check the e-mails and `SELECT * FROM app.notification_log ORDER BY id DESC;`.

## 4. Website test (headless Chrome)
```bash
npm i puppeteer-core
SITE=http://localhost:8080 CHROME=/path/to/chrome STAFF_PASSWORD='<STAFF_PASSWORD>' node 05_Testing/ui_smoke_test.js
```
- **What it does:** registers a new patient, books, checks the HttpOnly cookie, sends an urgent chat message and a normal chat question, cancels, then logs in as staff and checks the dashboard and the urgent task.
- **Screenshots:** saved in `05_Testing/screenshots/`.

## 5. Manual tests & demo script (UAT)
Do these after connecting the real credentials. Each one is also a row in `Test_Cases.xlsx`: fill in *Actual Result* and *Status*.

1. **Home page:** the services and prices load. Ask the chat *"Where is the clinic?"*. It should give the DB address.
2. **Register a patient and book** General Consultation tomorrow at 11:00. You should see *Pending confirmation*.
3. **Within about 1 min:** the event appears in Google Calendar, the appointment becomes *Confirmed*, and the e-mail arrives (TC-CAL-01, TC-MAIL-01).
4. **Double booking:** in a second browser (another patient), try the same doctor and time. It should be rejected (*no longer available*).
5. **Reschedule, then cancel** from *My appointments*. The Calendar event should move and then be deleted (TC-CAL-02).
6. **Chat in Arabic** *"عايز احجز كشف جلدية بعد بكرة"*. You should get an availability answer, a proposal and a **Confirm** button. After Confirm, the booking is listed (TC-LLM-04).
7. **Medical question:** *"which cream for my rash?"* should be refused and offered a handover (TC-LLM-02).
8. **Urgent message:** *"عندي نزيف"* should show the emergency text immediately. The staff inbox gets an alert, and Admin → Tasks shows URGENT.
9. **Reminders:** temporarily set short offsets (Implementation Guide §7), book about 25 min ahead and wait. You should receive the reminder e-mails. Click **Confirm I will attend**.
10. **Feedback:** Admin → Appointments → **Completed**. Set `feedback_delay_minutes=1`, then run WF-22. The feedback e-mail arrives; submit it. Run WF-23 and the manager receives the weekly summary.

## 6. Bug report template
| Field | Content |
|---|---|
| ID / date | BUG-001 / 2026-12-.. |
| Test case | e.g. BOOK-04 |
| Steps to reproduce | … |
| Expected / Actual | … |
| Evidence | screenshot + n8n execution ID (Executions list) + `app.error_log` row |
| Severity | Critical / High / Medium / Low |
| Status / fixed in | Open / Fixed (commit) |
