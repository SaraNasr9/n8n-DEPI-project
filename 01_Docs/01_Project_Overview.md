# Clinic Booking & Patient Follow-up System — Project Overview

DEPI graduation project · version 1.0 · 27 Nov 2026

## 1. Problem
Clinics in Egypt take bookings by phone and WhatsApp, and many patients do not show up. Booking by hand is slow, double bookings happen, and nobody reminds patients or asks for feedback afterwards.

## 2. Solution
The system has three parts:
- **A clinic website.** It shows services, prices and doctors, and lets patients book, cancel, reschedule and confirm.
- **A chat assistant.** It answers FAQs and books through the same safe rules as the website.
- **n8n automations.** They sync Google Calendar, send e-mail confirmations, send 24 h / 2 h reminders and a confirmation request, collect feedback after the visit, and send a weekly summary to the manager.

Safety rules are built in:
- The assistant never gives medical advice.
- Urgent messages show emergency instructions immediately and alert staff.

## 3. Architecture
`Website → n8n Webhooks → PostgreSQL`. There is no separately developed backend.

![Architecture](diagrams/architecture.svg)

| Part | Technology | Where |
|---|---|---|
| Website | Plain HTML + CSS + JavaScript, no build step | `04_Frontend/` |
| API + automation | n8n 2.49.8 (self-hosted), 22 workflows | `03_n8n_Workflows/` |
| Database | PostgreSQL 17 (tested on 16 and 17-compatible SQL) | `02_Database/` |
| Hosting | Docker Compose: postgres + n8n + Caddy (HTTPS) on one VPS or laptop | `06_Deployment/` |
| Integrations | Google Calendar (OAuth2), SMTP e-mail, LLM via an OpenAI-compatible API (default Gemini) | n8n credentials |

**Key design decisions**
1. **Business rules are enforced in the database.**
   - Every workflow calls one SQL function (`app.api_*`), and that function runs as one transaction.
   - The exclusion constraint `appointments_no_overlap` makes double booking impossible, even when two requests arrive in the same millisecond.
2. **One origin.** Caddy serves the website and forwards `/webhook/*` to n8n.
   - The session cookie is a normal first-party `HttpOnly; Secure; SameSite=Lax` cookie.
   - No CORS setup is needed.
   - The n8n editor is not public.
3. **Least privilege.** n8n connects as `clinic_runtime`, which can only EXECUTE the `api_*` functions. It cannot read tables, so an injected query can't dump data.
4. **Outbox for Calendar.** A booking is stored first as `pending_calendar_sync`. WF-20 then syncs it to Google Calendar with retries.
   - The Google event ID equals the appointment UUID, so a retry never creates a duplicate event.
   - The patient sees "confirmed" only after the Calendar sync succeeds.
5. **The AI proposes, the patient confirms.**
   - The agent can check availability, propose a change (validated and stored by SQL) or call a human.
   - The appointment changes only when the patient presses **Confirm**.

## 4. Requirements coverage (original brief)

| Brief requirement | Implemented by | Status |
|---|---|---|
| Web chat understands book / cancel / reschedule / prices / hours | WF-10 AI Agent + facts from DB | Built; plumbing tested with a scripted LLM, needs a real LLM key for a live test |
| Agent uses tools to check availability and create/move appointments | Tools `check_availability` (SUB-03) and `propose_appointment_change` (SUB-06) + Confirm | Built and tested (scripted LLM) |
| Availability / events in Google Calendar | Availability computed in PostgreSQL (source of truth); events synced to Google Calendar (WF-20/SUB-04) | Built; Google success path needs your OAuth credential (error/retry path tested) |
| FAQ knowledge base (prices, location, preparation) | `app.faq_items` + services table, injected into the agent and shown on the website | Built and tested |
| Reminders 24 h and 2 h before | WF-21 | Built and tested (local mail server) |
| No reply → confirmation request | Confirmation request at 18 h if not confirmed; still unconfirmed at the 2 h reminder → staff task | Built and tested |
| Feedback after the visit, weekly summary for the manager | WF-22, WF-23 | Built and tested |
| E-mail confirmations; WhatsApp optional | SUB-02 (SMTP). WhatsApp not built (optional) | E-mail tested locally |
| Never gives medical advice; hands over to staff | System prompt rules + `request_staff_handover` tool | Built; rule behaviour must be checked with the real LLM |
| Urgent messages → emergency number + staff alert | Keyword check **before** the AI (EN + AR) + SUB-05 | Built and tested |
| Patient data minimal and visible only to clinic staff | Patients see only their own records (SQL ownership); staff via admin; runtime DB role has no table access | Built and tested |
| Double booking and invalid dates handled safely | Exclusion constraint + `_check_slot` rules + idempotency keys | Tested (10 parallel requests → exactly 1 booking) |
| Stretch: waiting list | Not built | Future work |

## 5. Data model (PostgreSQL schema `app`)

| Table | Purpose |
|---|---|
| `clinic` | Single row of settings: name, timezone, contacts, emergency text, staff/manager e-mails, Calendar ID, reminder offsets, cut-offs |
| `users`, `sessions`, `login_attempts` | Accounts (patient / staff), bcrypt hashes, hashed session tokens, brute-force throttle |
| `doctors`, `services`, `doctor_services`, `working_hours`, `blocked_periods` | Clinic catalogue and availability rules |
| `appointments` | Bookings, with status lifecycle and the no-overlap exclusion constraint |
| `idempotency_records` | Duplicate-request protection for book / cancel / reschedule |
| `outbox_events` | Calendar work queue (pending → processing → completed / dead_letter) |
| `reminders`, `action_tokens` | Scheduled reminders; one-time confirm / feedback links (hash only) |
| `feedback` | One rating per appointment |
| `staff_tasks` | Urgent messages, handovers, no-response cases, Calendar failures |
| `faq_items`, `chat_sessions`, `chat_memory.n8n_chat_histories` | Knowledge base, chat sessions with pending proposals, agent memory |
| `audit_log`, `notification_log`, `error_log` | Who changed what, every e-mail sent or failed, workflow failures |

**Appointment status flow:**
- `pending_calendar_sync` → `confirmed` → `completed`
- Other states: `calendar_sync_failed`, `cancelled`, `no_show`

## 6. Assumptions (made to proceed; change them in `app.clinic` / seed data)

| # | Assumption |
|---|---|
| A1 | One clinic, with fictional demo data (*Nile Family Clinic (Demo)*, 3 doctors, 4 services). No real patient data. |
| A2 | PostgreSQL is the source of truth. Google Calendar is a synced copy for staff. Events that staff add by hand in Calendar do **not** block website slots (block time with `blocked_periods` instead). |
| A3 | A visitor can chat anonymously (FAQ, prices, availability), but booking or changing an appointment needs a logged-in patient account. |
| A4 | Email verification and password reset are not in this version. Two roles exist: **patient** and **staff** (staff accounts are created in SQL). |
| A5 | Timezone is Africa/Cairo. Slots are on a 30-min grid. Bookings need at least 60 min lead time and can be up to 60 days ahead. Patients can change or cancel up to 120 min before the appointment. |
| A6 | The confirmation request goes out 18 h before the visit if the patient hasn't confirmed. If they are still unconfirmed at the 2 h reminder, a staff task opens. There is no automatic cancellation. |
| A7 | Staff mark visits **completed** in the admin page. The feedback e-mail goes out 60 min later, and the weekly report on Sunday 09:00. |
| A8 | The emergency number is 123 (Egypt ambulance) and the emergency wording is a placeholder. The clinic must approve the final text. |
| A9 | The website is in English. The chat assistant answers in Arabic or English, and the urgent keywords include Arabic. |

## 7. Security & privacy summary
- **Passwords:** bcrypt (pgcrypto, cost 10), 8–72 characters.
- **Sessions:** a 256-bit random token in an HttpOnly cookie, with only its SHA-256 hash stored. Sessions expire after 7 days, or after 24 h without activity, and are revoked at logout.
- **Login:** the error is generic, and 5 failures in 15 min trigger a 429.
- **Origin:** every authenticated or state-changing call checks the `Origin` header against `app.clinic.allowed_origins` (CSRF defence, together with SameSite=Lax).
- **Data access:** `userId` always comes from the session, never from the request body. Other patients' appointments answer 404.
- **Database role:** the runtime role can only execute API functions. The n8n editor listens only on 127.0.0.1.
- **Execution data:** pruned after 7 days. Error logs store no request bodies.
- **Weekly report:** contains no patient names or e-mails.

## 8. Verification status (honest)

| Item | Status |
|---|---|
| SQL schema + functions | Executed on PostgreSQL 16: 10 database tests + 10-way race test passed |
| 22 workflow JSON files | Imported with the n8n CLI into **n8n 2.49.8**, published, and executed through real webhooks: 59/59 API tests passed |
| Website | Tested in headless Chrome through a same-origin proxy: 12/12 UI tests passed |
| E-mail | Tested with a local SMTP catcher. Not yet with Gmail or Brevo. |
| Google Calendar | Error, retry and dead-letter path tested. **Success path not executed**: it needs your Google OAuth credential. |
| LLM | Agent, tools and memory wiring tested with a scripted fake LLM. **Answer quality and medical-advice refusal still need testing with the real model.** |
| Docker Compose / Caddy | Written, not executed (no Docker in the build environment). `db-init.sh` was tested on a fresh PostgreSQL. |

## 9. Limitations & future work
- Waiting-list automation (stretch goal) and the WhatsApp channel
- Email verification and password reset
- Separate doctor and receptionist roles
- Admin screens for working hours, blocked periods and FAQ editing (managed by SQL in this version)
- Reading busy times from Google Calendar, if staff should also block time there
- Rate limiting at the proxy (Caddy needs a plugin), CAPTCHA on registration
- A real load test. The design targets a single clinic, not high traffic.
