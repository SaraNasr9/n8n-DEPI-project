# n8n Workflow Design

**Project:** Clinic Booking & Patient Follow-up System  
**Target:** n8n 2.49.x (self-hosted)  
**Files:** `03_n8n_Workflows/*.json` (one workflow per file). This document is generated from those files, so node names, order and settings match exactly.

## 1. How the workflows fit together

![Workflow map](diagrams/workflow_map.svg)

* **WF-01..WF-11** are the HTTP API used by the website (Webhook -> ... -> Respond to Webhook).
* **WF-20..WF-23** run on a schedule (outbox, reminders, feedback, weekly report). Each also has a *Run Now* trigger for manual testing.
* **SUB-01..SUB-06** are reusable sub-workflows called with *Execute Workflow* (or as AI tools).
* **WF-24** is the global error workflow.

### 1.1 Design rules used in every workflow

1. **One database call per request.** Each workflow calls exactly one SQL function (`SELECT app.api_xxx($1::jsonb)`) with ONE query parameter. All multi-step writes (appointment + outbox + reminders + audit) happen inside that function, in one transaction. Several Postgres nodes would NOT share a transaction.
2. **Parameterized SQL only.** The request body is passed as `$1` via *Query Parameters* (`={{ [ JSON.stringify(...) ] }}` - an array, so commas inside JSON are safe). User input never becomes SQL text.
3. **Identity comes from the server.** *Prepare Request* reads the session token ONLY from the `cb_sid` HttpOnly cookie. Protected workflows call **SUB-01**, then merge `userId`/`role` from SUB-01 **after** the body (`{ ...body, userId: ... }`) so a `userId` in the body is overwritten.
4. **Standard response.** Every Respond node returns `{ success, data, error: {code, message}, meta }` with the HTTP status chosen by SQL (`r.http`): 200/201/202, 400, 401, 403, 404, 409, 410, 422, 429. Unexpected failures return 500 and trigger WF-24.
5. **Expected outcomes are not errors.** 401/403/409/422 go through normal IF branches; only real failures reach the Error Trigger.
6. **Idempotency.** Booking, cancel and reschedule require an `idempotencyKey`; Calendar events use deterministic IDs; schedulers claim rows with leases.
7. **AI is never trusted with data changes.** The agent can only read availability, propose a change (validated + stored) or ask for a human. The change happens only after the patient presses *Confirm*.

### 1.2 Credentials used

| Credential name (exact) | Type | Used by |
|---|---|---|
| Clinic DB (runtime) | Postgres | all workflows except WF-02 trigger |
| Clinic SMTP | SMTP | SUB-02 |
| Clinic Google Calendar | Google Calendar OAuth2 API | SUB-04 |
| Clinic LLM (OpenAI-compatible) | OpenAI | WF-10 (Chat Model) |

### 1.3 Workflow list

| ID | Name | Trigger | File |
|---|---|---|---|
| SUB-01 | Authorize Request | executeWorkflowTrigger | `SUB-01_Authorize_Request.json` |
| SUB-02 | Send Email | executeWorkflowTrigger | `SUB-02_Send_Email.json` |
| SUB-03 | Availability Lookup | executeWorkflowTrigger | `SUB-03_Availability_Lookup.json` |
| SUB-04 | Calendar Sync Event | executeWorkflowTrigger | `SUB-04_Calendar_Sync_Event.json` |
| SUB-05 | Staff Alert | executeWorkflowTrigger | `SUB-05_Staff_Alert.json` |
| SUB-06 | Propose Appointment Change | executeWorkflowTrigger | `SUB-06_Propose_Appointment_Change.json` |
| WF-01 | API Public Info | Webhook GET `/webhook/v1/public/info` | `WF-01_API_Public_Info.json` |
| WF-02 | API Availability | Webhook GET `/webhook/v1/public/availability` | `WF-02_API_Availability.json` |
| WF-03 | API Register | Webhook POST `/webhook/v1/auth/register` | `WF-03_API_Register.json` |
| WF-04 | API Login | Webhook POST `/webhook/v1/auth/login` | `WF-04_API_Login.json` |
| WF-05 | API Logout | Webhook POST `/webhook/v1/auth/logout` | `WF-05_API_Logout.json` |
| WF-06 | API Me (profile + appointments) | Webhook POST `/webhook/v1/me` | `WF-06_API_Me.json` |
| WF-07 | API Book Appointment | Webhook POST `/webhook/v1/appointments/book` | `WF-07_API_Book_Appointment.json` |
| WF-08 | API Appointment Action | Webhook POST `/webhook/v1/appointments/action` | `WF-08_API_Appointment_Action.json` |
| WF-09 | API Token Action | Webhook POST `/webhook/v1/public/token` | `WF-09_API_Token_Action.json` |
| WF-10 | API Chat Assistant | Webhook POST `/webhook/v1/chat/message` | `WF-10_API_Chat_Assistant.json` |
| WF-11 | API Admin | Webhook POST `/webhook/v1/admin` | `WF-11_API_Admin.json` |
| WF-20 | Outbox Dispatcher (Calendar) | executeWorkflowTrigger | `WF-20_Outbox_Dispatcher.json` |
| WF-21 | Reminder Dispatcher | executeWorkflowTrigger | `WF-21_Reminder_Dispatcher.json` |
| WF-22 | Feedback Request Sender | executeWorkflowTrigger | `WF-22_Feedback_Request_Sender.json` |
| WF-23 | Weekly Feedback Summary | executeWorkflowTrigger | `WF-23_Weekly_Feedback_Summary.json` |
| WF-24 | Global Error Handler | errorTrigger | `WF-24_Global_Error_Handler.json` |

---

## SUB-01 Authorize Request

**File:** `SUB-01_Authorize_Request.json`  
**Workflow ID:** `cbSub01Authorize`  
**Credentials:** Postgres `Clinic DB (runtime)`  
**Called by / used by:** WF-06, WF-07, WF-08, WF-11  
**Tests:** AUTH-07..AUTH-12, BOOK-09

**Purpose.** Central authorization. Every protected endpoint calls it first. It validates the session token from the HttpOnly cookie, the session expiry/idle timeout/revocation, the user status, the required role and the request Origin.

**Input.** `{ token, origin, requiredRole: 'any' | 'patient' | 'staff' }` (built by *Prepare Request* in the caller)

**Output.** `{ r: { ok, http, code, message, data: { userId, role, fullName, email, sessionId } } }`. `ok=false` with `http` 401 (no/expired session) or 403 (wrong role / foreign Origin).

**Error handling & validation.** Never throws for business outcomes; the caller's *Authorized?* IF sends `ok=false` straight to *Respond* with the returned HTTP code.

![SUB-01 diagram](diagrams/workflows/SUB-01.svg)

**Nodes in execution order**

| # | Node | Type | Configuration |
|---|---|---|---|
| 1 | **Start** | executeWorkflowTrigger v1.1 | Accept all data (pass-through)  |
| 2 | **DB: api_authorize** | postgres v2.6 | Operation *Execute Query*. Query: `SELECT app.api_authorize($1::jsonb) AS r`. Query Parameters: `={{ [ JSON.stringify({ token: $json.token, origin: $json.origin, requiredRole: $json.requiredRole }) ] }}`  |

**Connections:** `Start` -> `DB: api_authorize`

---

## SUB-02 Send Email

**File:** `SUB-02_Send_Email.json`  
**Workflow ID:** `cbSub02SendEmail`  
**Credentials:** SMTP `Clinic SMTP`, Postgres `Clinic DB (runtime)`  
**Called by / used by:** SUB-04, SUB-05, WF-21, WF-22, WF-23, WF-24  
**Tests:** SCH-01, SCH-06, SCH-09, ERR-01

**Purpose.** The single e-mail sender. All notifications (confirmations, reminders, feedback requests, staff alerts, weekly report, error alerts) go through it, so the From address, logging and failure handling are in one place.

**Input.** `{ to, subject, html, kind, appointmentId, meta }`

**Output.** `{ ok, error, meta }` - `meta` is passed through unchanged so callers (WF-21) can match the result to their item.

**Error handling & validation.** *Send Email* uses **On Error: Continue** and 2 tries; an SMTP failure is returned as `ok=false` and logged in `app.notification_log`, never crashing the caller. Invalid recipient -> skipped and logged.

![SUB-02 diagram](diagrams/workflows/SUB-02.svg)

**Nodes in execution order**

| # | Node | Type | Configuration |
|---|---|---|---|
| 1 | **Start** | executeWorkflowTrigger v1.1 | Accept all data (pass-through)  |
| 2 | **Validate** | code v2 | JavaScript (Run once for all items). Full code is in the JSON file.  |
| 3 | **Valid recipient?** | if v2.2 | Condition: `={{ !$json.skip }}` is true. True -> output 0, False -> output 1.  |
| 4 | **Send Email** | emailSend v2.1 | From `Clinic Notifications <CHANGE_ME_FROM@example.com>` (CHANGE), To `={{ $json.to }}`, Subject `={{ $json.subject }}`, HTML body `={{ $json.html }}`. On error: continue. Settings: On Error = `continueRegularOutput` Retry on fail x2 |
| 5 | **Result** | code v2 | JavaScript (Run once for all items). Full code is in the JSON file.  |
| 6 | **DB: log notification** | postgres v2.6 | Operation *Execute Query*. Query: `SELECT app.api_log_notification($1::jsonb) AS r`. Query Parameters: `={{ [ JSON.stringify({ appointmentId: $json.appointmentId, kind: $json.kind, recipient: $json.to, ok: $json.ok, error: $json.error }) ] }}`  |
| 7 | **Output** | code v2 | JavaScript (Run once for all items). Full code is in the JSON file.  |

**Connections:** `Start` -> `Validate`; `Validate` -> `Valid recipient?`; `Valid recipient?` (output 0) -> `Send Email`; `Valid recipient?` (output 1) -> `Result`; `Send Email` -> `Result`; `Result` -> `DB: log notification`; `DB: log notification` -> `Output`

---

## SUB-03 Availability Lookup

**File:** `SUB-03_Availability_Lookup.json`  
**Workflow ID:** `cbSub03Availability`  
**Credentials:** Postgres  
**Called by / used by:** WF-02 (website), WF-10 tool `check_availability`  
**Tests:** API-02..API-04, CHAT-05

**Purpose.** Computes free slots for a service on a date (optionally one doctor). All rules live in SQL: doctor offers the service, working hours, blocked periods, existing active appointments, minimum lead time, max days ahead.

**Input.** Declared inputs `serviceId`, `doctorId` (may be empty), `date` (YYYY-MM-DD clinic-local). Declared (not pass-through) so the AI tool can fill them with `$fromAI()`.

**Output.** `{ r: { ok, http, data: { date, durationMinutes, slots: [ {doctorId, doctorName, startsAt (UTC ISO), time (HH:MM local)} ] } } }`

**Error handling & validation.** Invalid service/date -> `ok=false`, http 422 with a readable message.

![SUB-03 diagram](diagrams/workflows/SUB-03.svg)

**Nodes in execution order**

| # | Node | Type | Configuration |
|---|---|---|---|
| 1 | **Start** | executeWorkflowTrigger v1.1 | Declared inputs: `serviceId`, `doctorId`, `date`  |
| 2 | **DB: api_availability** | postgres v2.6 | Operation *Execute Query*. Query: `SELECT app.api_availability($1::jsonb) AS r`. Query Parameters: `={{ [ JSON.stringify({ serviceId: $json.serviceId, doctorId: $json.doctorId \|\| null, date: $json.date }) ] }}`  |

**Connections:** `Start` -> `DB: api_availability`

---

## SUB-04 Calendar Sync Event

**File:** `SUB-04_Calendar_Sync_Event.json`  
**Workflow ID:** `cbSub04CalendarSync`  
**Credentials:** Google Calendar OAuth2 `Clinic Google Calendar`, Postgres  
**Called by / used by:** WF-20  
**Tests:** SCH-10 (error/retry path). Success path needs real Google credentials - see Testing Guide TC-CAL-*.

**Purpose.** Applies ONE outbox event (create / update / delete) to Google Calendar, records the result and e-mails the patient. The Google event ID is the appointment UUID without dashes, so retries are idempotent: a create that already happened returns 409 which is treated as success; a delete of a missing event (404/410) is success; an update of a missing event falls back to create.

**Input.** One row from `app.api_outbox_claim`: `{ r: { eventId, eventType, appointmentId, calendarId, start, end, summary, description, ... } }`

**Output.** E-mails sent through SUB-02 (0-2 items).

**Error handling & validation.** Calendar nodes use **On Error: Continue (using error output)**. *Classify Error* decides: success-equivalent, fallback-create, transient (retry with exponential backoff 2,4,8,16 min) or permanent (4xx). `api_outbox_complete` moves the event to `dead_letter` after 5 attempts or a permanent error, sets the appointment to `calendar_sync_failed`, opens a staff task and the workflow e-mails staff.

![SUB-04 diagram](diagrams/workflows/SUB-04.svg)

**Nodes in execution order**

| # | Node | Type | Configuration |
|---|---|---|---|
| 1 | **Start** | executeWorkflowTrigger v1.1 | Accept all data (pass-through)  |
| 2 | **Plan** | code v2 | JavaScript (Run once for all items). Full code is in the JSON file.  |
| 3 | **Operation** | switch v3.2 | Routes on `create`, `update`, `delete` (value `={{ $json.op }}`).  |
| 4 | **Create Event** | googleCalendar v1.3 | Event **create** on calendar `={{ $('Plan').first().json.calendarId }}`, event ID `$('Plan').first().json.gEventId`. On error: continue using error output. Settings: On Error = `continueErrorOutput` |
| 5 | **Update Event** | googleCalendar v1.3 | Event **update** on calendar `={{ $('Plan').first().json.calendarId }}`, event ID `$('Plan').first().json.gEventId`. On error: continue using error output. Settings: On Error = `continueErrorOutput` |
| 6 | **Delete Event** | googleCalendar v1.3 | Event **delete** on calendar `={{ $('Plan').first().json.calendarId }}`, event ID `$('Plan').first().json.gEventId`. On error: continue using error output. Settings: On Error = `continueErrorOutput` |
| 7 | **Success** | code v2 | JavaScript (Run once for all items). Full code is in the JSON file.  |
| 8 | **Classify Error** | code v2 | Decide what a Google error means. Expected outcomes are treated as success. JavaScript (Run once for all items). Full code is in the JSON file.  |
| 9 | **Update target missing?** | if v2.2 | Condition: `={{ $json.fallbackCreate === true }}` is true. True -> output 0, False -> output 1.  |
| 10 | **DB: api_outbox_complete** | postgres v2.6 | Operation *Execute Query*. Query: `SELECT app.api_outbox_complete($1::jsonb) AS r`. Query Parameters: `={{ [ JSON.stringify({ eventId: $('Plan').first().json.eventId, ok: $json.ok, calendarEventId: $('Plan').first().json.gEventId, error: $json.error \|\| null, permanent: $json.permanent \|\| false }) ] }}`  |
| 11 | **Build E-mails** | code v2 | JavaScript (Run once for all items). Full code is in the JSON file.  |
| 12 | **Send E-mails (SUB-02)** | executeWorkflow v1.3 | Calls **SUB-02 Send Email** (By ID `cbSub02SendEmail`), mode *Run once for each item*, wait for completion.  |

**Connections:** `Start` -> `Plan`; `Plan` -> `Operation`; `Operation` (output 0) -> `Create Event`; `Operation` (output 1) -> `Update Event`; `Operation` (output 2) -> `Delete Event`; `Create Event` (output 0) -> `Success`; `Create Event` (output 1) -> `Classify Error`; `Update Event` (output 0) -> `Success`; `Update Event` (output 1) -> `Classify Error`; `Delete Event` (output 0) -> `Success`; `Delete Event` (output 1) -> `Classify Error`; `Classify Error` -> `Update target missing?`; `Update target missing?` (output 0) -> `Create Event`; `Update target missing?` (output 1) -> `DB: api_outbox_complete`; `Success` -> `DB: api_outbox_complete`; `DB: api_outbox_complete` -> `Build E-mails`; `Build E-mails` -> `Send E-mails (SUB-02)`

---

## SUB-05 Staff Alert

**File:** `SUB-05_Staff_Alert.json`  
**Workflow ID:** `cbSub05StaffAlert`  
**Credentials:** Postgres (+ SMTP via SUB-02)  
**Called by / used by:** WF-10 (urgent route and AI tool `request_staff_handover`)  
**Tests:** CHAT-01, CHAT-02, CHAT-10, CHAT-11

**Purpose.** Creates a staff task (urgent message or human handover) and e-mails the staff inbox.

**Input.** Declared inputs `kind` (urgent_message | handover), `details`, `chatSessionId`, `userId`

**Output.** `{ taskId, alertSent, emergencyMessage, message }` (the AI receives this as the tool result)

**Error handling & validation.** E-mail failure does not block the task: the task is stored first, the alert result is returned as `alertSent`.

![SUB-05 diagram](diagrams/workflows/SUB-05.svg)

**Nodes in execution order**

| # | Node | Type | Configuration |
|---|---|---|---|
| 1 | **Start** | executeWorkflowTrigger v1.1 | Declared inputs: `kind`, `details`, `chatSessionId`, `userId`  |
| 2 | **DB: api_staff_task_create** | postgres v2.6 | Operation *Execute Query*. Query: `SELECT app.api_staff_task_create($1::jsonb) AS r`. Query Parameters: `={{ [ JSON.stringify({ kind: $json.kind, details: $json.details, chatSessionId: $json.chatSessionId, userId: $json.userId \|\| null }) ] }}`  |
| 3 | **Build Alert** | code v2 | JavaScript (Run once for all items). Full code is in the JSON file.  |
| 4 | **Send Alert (SUB-02)** | executeWorkflow v1.3 | Calls **SUB-02 Send Email** (By ID `cbSub02SendEmail`), mode *Run once with all items*, wait for completion.  |
| 5 | **Output** | code v2 | JavaScript (Run once for all items). Full code is in the JSON file.  |

**Connections:** `Start` -> `DB: api_staff_task_create`; `DB: api_staff_task_create` -> `Build Alert`; `Build Alert` -> `Send Alert (SUB-02)`; `Send Alert (SUB-02)` -> `Output`

---

## SUB-06 Propose Appointment Change

**File:** `SUB-06_Propose_Appointment_Change.json`  
**Workflow ID:** `cbSub06ProposeAction`  
**Credentials:** Postgres  
**Called by / used by:** WF-10 tool `propose_appointment_change`  
**Tests:** CHAT-06, CHAT-07

**Purpose.** AI tool. Lets the agent PROPOSE book / cancel / reschedule. SQL validates the proposal with the same rules as the website (slot free, working hours, ownership, login) and stores it in `chat_sessions.pending_action` for 15 minutes. It never changes an appointment.

**Input.** Declared inputs `chatSessionId` (injected by WF-10 from the database - the AI cannot choose it), `type`, `serviceId`, `doctorId`, `startsAt`, `appointmentId`, `newStartsAt` (filled by the AI)

**Output.** `{ result: 'PROPOSAL READY: ...' | 'NOT POSSIBLE (CODE): ...' }` - text the agent relays to the patient.

**Error handling & validation.** Every rule violation is returned as text so the agent can explain it; nothing is written except the pending proposal.

![SUB-06 diagram](diagrams/workflows/SUB-06.svg)

**Nodes in execution order**

| # | Node | Type | Configuration |
|---|---|---|---|
| 1 | **Start** | executeWorkflowTrigger v1.1 | Declared inputs: `chatSessionId`, `type`, `serviceId`, `doctorId`, `startsAt`, `appointmentId`, `newStartsAt`  |
| 2 | **DB: api_chat_set_pending** | postgres v2.6 | Operation *Execute Query*. Query: `SELECT app.api_chat_set_pending($1::jsonb) AS r`. Query Parameters: `={{ [ JSON.stringify({ chatSessionId: $json.chatSessionId, action: { type: $json.type, serviceId: $json.serviceId, doctorId: $json.doctorId, startsAt: $json.startsAt, appointmentId: $json.appointmentId, newStartsAt: $json.newStartsAt } }) ] }}`  |
| 3 | **Tool Answer** | code v2 | JavaScript (Run once for all items). Full code is in the JSON file.  |

**Connections:** `Start` -> `DB: api_chat_set_pending`; `DB: api_chat_set_pending` -> `Tool Answer`

---

## WF-01 API Public Info

**File:** `WF-01_API_Public_Info.json`  
**Workflow ID:** `cbWf01PublicInfo`  
**Credentials:** Postgres  
**Called by / used by:** index.html, book.html  
**Tests:** API-01, UI-01

**Purpose.** Public clinic data for the home page and the booking form: clinic info, active services with prices/duration/preparation, active doctors, published FAQs.

**Input.** `GET /webhook/v1/public/info` (no body)

**Output.** `{ success, data: { clinic, services[], doctors[], faqs[] } }`

**Error handling & validation.** Unexpected DB error -> HTTP 500 and WF-24.

![WF-01 diagram](diagrams/workflows/WF-01.svg)

**Nodes in execution order**

| # | Node | Type | Configuration |
|---|---|---|---|
| 1 | **Webhook** | webhook v2.1 | Method `GET`, path `v1/public/info` -> URL `/webhook/v1/public/info`. Response mode: *Using 'Respond to Webhook' node*.  |
| 2 | **DB: api_public_info** | postgres v2.6 | Operation *Execute Query*. Query: `SELECT app.api_public_info($1::jsonb) AS r`. Query Parameters: `={{ [ JSON.stringify({}) ] }}`  |
| 3 | **Respond** | respondToWebhook v1.5 | Respond With JSON. Status code `={{ $json.r.http }}`. Headers: `Cache-Control`. Body: standard envelope `{success, data, error, meta}`.  |

**Connections:** `Webhook` -> `DB: api_public_info`; `DB: api_public_info` -> `Respond`

---

## WF-02 API Availability

**File:** `WF-02_API_Availability.json`  
**Workflow ID:** `cbWf02Availability`  
**Credentials:** -  
**Called by / used by:** book.html, my-appointments.html  
**Tests:** API-02..API-04, UI-04

**Purpose.** Public availability endpoint used by the booking form and the reschedule dialog.

**Input.** `GET /webhook/v1/public/availability?serviceId=&doctorId=&date=YYYY-MM-DD`

**Output.** Standard envelope with `data.slots[]` (see SUB-03).

**Error handling & validation.** 422 INVALID_SERVICE / INVALID_DATE / DATE_IN_PAST / TOO_FAR.

![WF-02 diagram](diagrams/workflows/WF-02.svg)

**Nodes in execution order**

| # | Node | Type | Configuration |
|---|---|---|---|
| 1 | **Webhook** | webhook v2.1 | Method `GET`, path `v1/public/availability` -> URL `/webhook/v1/public/availability`. Response mode: *Using 'Respond to Webhook' node*.  |
| 2 | **Availability (SUB-03)** | executeWorkflow v1.3 | Calls **SUB-03 Availability Lookup** (By ID `cbSub03Availability`), mode *Run once with all items*, wait for completion. Inputs: `serviceId` = `={{ $json.query.serviceId \|\| '' }}`, `doctorId` = `={{ $json.query.doctorId \|\| '' }}`, `date` = `={{ $json.query.date \|\| '' }}`  |
| 3 | **Respond** | respondToWebhook v1.5 | Respond With JSON. Status code `={{ $json.r.http }}`. Headers: `Cache-Control`. Body: standard envelope `{success, data, error, meta}`.  |

**Connections:** `Webhook` -> `Availability (SUB-03)`; `Availability (SUB-03)` -> `Respond`

---

## WF-03 API Register

**File:** `WF-03_API_Register.json`  
**Workflow ID:** `cbWf03Register`  
**Credentials:** Postgres  
**Called by / used by:** login.html (Create account)  
**Tests:** AUTH-01..AUTH-03, UI-02, UI-03

**Purpose.** Patient self-registration. Creates a **patient** (any role in the body is ignored), stores a bcrypt hash (pgcrypto, cost 10) and logs the user in.

**Input.** `POST /webhook/v1/auth/register` body `{ fullName, email, phone?, password, consent: true }`

**Output.** 201 + `Set-Cookie: cb_sid=<64 hex>; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800` and body `{ data: { user } }` (token never in JSON).

**Error handling & validation.** 400 INVALID_EMAIL / INVALID_PASSWORD / INVALID_NAME / CONSENT_REQUIRED, 409 EMAIL_TAKEN, 403 BAD_ORIGIN.

![WF-03 diagram](diagrams/workflows/WF-03.svg)

**Nodes in execution order**

| # | Node | Type | Configuration |
|---|---|---|---|
| 1 | **Webhook** | webhook v2.1 | Method `POST`, path `v1/auth/register` -> URL `/webhook/v1/auth/register`. Response mode: *Using 'Respond to Webhook' node*.  |
| 2 | **Prepare Request** | code v2 | Normalise the HTTP request. Authorization is NOT decided here (SUB-01 does it). JavaScript (Run once for all items). Full code is in the JSON file.  |
| 3 | **DB: api_register** | postgres v2.6 | Operation *Execute Query*. Query: `SELECT app.api_register($1::jsonb) AS r`. Query Parameters: `={{ [ JSON.stringify({ ...$json.body, origin: $json.origin }) ] }}`  |
| 4 | **Success?** | if v2.2 | Condition: `={{ $json.r.ok }}` is true. True -> output 0, False -> output 1.  |
| 5 | **Respond + Set-Cookie** | respondToWebhook v1.5 | Respond With JSON. Status code `={{ $json.r.http }}`. Headers: `Cache-Control`, `Set-Cookie`. Body: standard envelope `{success, data, error, meta}`.  |
| 6 | **Respond Error** | respondToWebhook v1.5 | Respond With JSON. Status code `={{ $json.r.http }}`. Headers: `Cache-Control`. Body: standard envelope `{success, data, error, meta}`.  |

**Connections:** `Webhook` -> `Prepare Request`; `Prepare Request` -> `DB: api_register`; `DB: api_register` -> `Success?`; `Success?` (output 0) -> `Respond + Set-Cookie`; `Success?` (output 1) -> `Respond Error`

---

## WF-04 API Login

**File:** `WF-04_API_Login.json`  
**Workflow ID:** `cbWf04Login`  
**Credentials:** Postgres  
**Called by / used by:** login.html  
**Tests:** AUTH-04..AUTH-06, ADM-01

**Purpose.** Login. Generic error for unknown e-mail and wrong password; throttling after 5 failures in 15 minutes.

**Input.** `POST /webhook/v1/auth/login` body `{ email, password }`

**Output.** 200 + session cookie + `{ data: { user: { id, fullName, email, role } } }`

**Error handling & validation.** 401 INVALID_CREDENTIALS, 429 TOO_MANY_ATTEMPTS, 403 BAD_ORIGIN.

![WF-04 diagram](diagrams/workflows/WF-04.svg)

**Nodes in execution order**

| # | Node | Type | Configuration |
|---|---|---|---|
| 1 | **Webhook** | webhook v2.1 | Method `POST`, path `v1/auth/login` -> URL `/webhook/v1/auth/login`. Response mode: *Using 'Respond to Webhook' node*.  |
| 2 | **Prepare Request** | code v2 | Normalise the HTTP request. Authorization is NOT decided here (SUB-01 does it). JavaScript (Run once for all items). Full code is in the JSON file.  |
| 3 | **DB: api_login** | postgres v2.6 | Operation *Execute Query*. Query: `SELECT app.api_login($1::jsonb) AS r`. Query Parameters: `={{ [ JSON.stringify({ ...$json.body, origin: $json.origin }) ] }}`  |
| 4 | **Success?** | if v2.2 | Condition: `={{ $json.r.ok }}` is true. True -> output 0, False -> output 1.  |
| 5 | **Respond + Set-Cookie** | respondToWebhook v1.5 | Respond With JSON. Status code `={{ $json.r.http }}`. Headers: `Cache-Control`, `Set-Cookie`. Body: standard envelope `{success, data, error, meta}`.  |
| 6 | **Respond Error** | respondToWebhook v1.5 | Respond With JSON. Status code `={{ $json.r.http }}`. Headers: `Cache-Control`. Body: standard envelope `{success, data, error, meta}`.  |

**Connections:** `Webhook` -> `Prepare Request`; `Prepare Request` -> `DB: api_login`; `DB: api_login` -> `Success?`; `Success?` (output 0) -> `Respond + Set-Cookie`; `Success?` (output 1) -> `Respond Error`

---

## WF-05 API Logout

**File:** `WF-05_API_Logout.json`  
**Workflow ID:** `cbWf05Logout`  
**Credentials:** Postgres  
**Called by / used by:** all pages (menu)  
**Tests:** AUTH-11, AUTH-12

**Purpose.** Logout: revokes the server-side session (so a copied cookie stops working) and clears the cookie.

**Input.** `POST /webhook/v1/auth/logout`

**Output.** 200 + `Set-Cookie: cb_sid=; Max-Age=0`

**Error handling & validation.** Always 200.

![WF-05 diagram](diagrams/workflows/WF-05.svg)

**Nodes in execution order**

| # | Node | Type | Configuration |
|---|---|---|---|
| 1 | **Webhook** | webhook v2.1 | Method `POST`, path `v1/auth/logout` -> URL `/webhook/v1/auth/logout`. Response mode: *Using 'Respond to Webhook' node*.  |
| 2 | **Prepare Request** | code v2 | Normalise the HTTP request. Authorization is NOT decided here (SUB-01 does it). JavaScript (Run once for all items). Full code is in the JSON file.  |
| 3 | **DB: api_logout** | postgres v2.6 | Operation *Execute Query*. Query: `SELECT app.api_logout($1::jsonb) AS r`. Query Parameters: `={{ [ JSON.stringify({ token: $json.token }) ] }}`  |
| 4 | **Respond + Clear Cookie** | respondToWebhook v1.5 | Respond With JSON. Status code `={{ $json.r.http }}`. Headers: `Cache-Control`, `Set-Cookie`. Body: standard envelope `{success, data, error, meta}`.  |

**Connections:** `Webhook` -> `Prepare Request`; `Prepare Request` -> `DB: api_logout`; `DB: api_logout` -> `Respond + Clear Cookie`

---

## WF-06 API Me (profile + appointments)

**File:** `WF-06_API_Me.json`  
**Workflow ID:** `cbWf06Me`  
**Credentials:** Postgres  
**Called by / used by:** my-appointments.html, admin.html, login check  
**Tests:** AUTH-07, AUTH-08, AUTH-10

**Purpose.** Patient/staff profile and the patient's own appointments; profile update.

**Input.** `POST /webhook/v1/me` body `{ op: 'get' }` or `{ op: 'update', fullName, phone }`

**Output.** `{ data: { user, appointments[] } }`

**Error handling & validation.** 401 if not logged in. A `userId` sent in the body is overwritten by the session's userId.

![WF-06 diagram](diagrams/workflows/WF-06.svg)

**Nodes in execution order**

| # | Node | Type | Configuration |
|---|---|---|---|
| 1 | **Webhook** | webhook v2.1 | Method `POST`, path `v1/me` -> URL `/webhook/v1/me`. Response mode: *Using 'Respond to Webhook' node*.  |
| 2 | **Prepare Request** | code v2 | Normalise the HTTP request. Authorization is NOT decided here (SUB-01 does it). JavaScript (Run once for all items). Full code is in the JSON file.  |
| 3 | **Authorize (SUB-01)** | executeWorkflow v1.3 | Calls **SUB-01 Authorize Request** (By ID `cbSub01Authorize`), mode *Run once with all items*, wait for completion.  |
| 4 | **Authorized?** | if v2.2 | Condition: `={{ $json.r.ok }}` is true. True -> output 0, False -> output 1.  |
| 5 | **DB: api_me** | postgres v2.6 | Operation *Execute Query*. Query: `SELECT app.api_me($1::jsonb) AS r`. Query Parameters: `={{ [ JSON.stringify({ ...$('Prepare Request').first().json.body, userId: $json.r.data.userId }) ] }}`  |
| 6 | **Respond** | respondToWebhook v1.5 | Respond With JSON. Status code `={{ $json.r.http }}`. Headers: `Cache-Control`. Body: standard envelope `{success, data, error, meta}`.  |

**Connections:** `Webhook` -> `Prepare Request`; `Prepare Request` -> `Authorize (SUB-01)`; `Authorize (SUB-01)` -> `Authorized?`; `Authorized?` (output 0) -> `DB: api_me`; `Authorized?` (output 1) -> `Respond`; `DB: api_me` -> `Respond`

---

## WF-07 API Book Appointment

**File:** `WF-07_API_Book_Appointment.json`  
**Workflow ID:** `cbWf07Book`  
**Credentials:** Postgres  
**Called by / used by:** book.html  
**Tests:** BOOK-01..BOOK-09, UI-05, DB race test

**Purpose.** Create a booking from the website. One atomic SQL call validates the slot, inserts the appointment (`pending_calendar_sync`), the Calendar outbox event and the reminder rows, and stores the idempotency result.

**Input.** `POST /webhook/v1/appointments/book` body `{ serviceId, doctorId, startsAt (UTC ISO from availability), idempotencyKey (UUID per click) }`

**Output.** 202 `PENDING_CALENDAR_SYNC` + appointment. Repeat with the same key -> same response (`replayed: true`).

**Error handling & validation.** 409 SLOT_UNAVAILABLE (exclusion constraint), 409 IDEMPOTENCY_CONFLICT, 422 DATE_IN_PAST / INVALID_DATE / OUTSIDE_WORKING_HOURS / BLOCKED_PERIOD / DOCTOR_SERVICE_MISMATCH / TOO_SOON / TOO_FAR, 400 IDEMPOTENCY_KEY_REQUIRED, 401/403.

![WF-07 diagram](diagrams/workflows/WF-07.svg)

**Nodes in execution order**

| # | Node | Type | Configuration |
|---|---|---|---|
| 1 | **Webhook** | webhook v2.1 | Method `POST`, path `v1/appointments/book` -> URL `/webhook/v1/appointments/book`. Response mode: *Using 'Respond to Webhook' node*.  |
| 2 | **Prepare Request** | code v2 | Normalise the HTTP request. Authorization is NOT decided here (SUB-01 does it). JavaScript (Run once for all items). Full code is in the JSON file.  |
| 3 | **Authorize (SUB-01)** | executeWorkflow v1.3 | Calls **SUB-01 Authorize Request** (By ID `cbSub01Authorize`), mode *Run once with all items*, wait for completion.  |
| 4 | **Authorized?** | if v2.2 | Condition: `={{ $json.r.ok }}` is true. True -> output 0, False -> output 1.  |
| 5 | **DB: api_book** | postgres v2.6 | Operation *Execute Query*. Query: `SELECT app.api_book($1::jsonb) AS r`. Query Parameters: `={{ [ JSON.stringify({ ...$('Prepare Request').first().json.body, userId: $json.r.data.userId, source: 'web' }) ] }}`  |
| 6 | **Respond** | respondToWebhook v1.5 | Respond With JSON. Status code `={{ $json.r.http }}`. Headers: `Cache-Control`. Body: standard envelope `{success, data, error, meta}`.  |

**Connections:** `Webhook` -> `Prepare Request`; `Prepare Request` -> `Authorize (SUB-01)`; `Authorize (SUB-01)` -> `Authorized?`; `Authorized?` (output 0) -> `DB: api_book`; `Authorized?` (output 1) -> `Respond`; `DB: api_book` -> `Respond`

---

## WF-08 API Appointment Action

**File:** `WF-08_API_Appointment_Action.json`  
**Workflow ID:** `cbWf08ApptAction`  
**Credentials:** Postgres  
**Called by / used by:** my-appointments.html  
**Tests:** BOOK-10..BOOK-15, UI-09

**Purpose.** Patient actions on an existing appointment: cancel, reschedule, confirm attendance. Ownership is enforced in SQL; a failed reschedule leaves the original appointment untouched.

**Input.** `POST /webhook/v1/appointments/action` body `{ appointmentId, action: 'cancel'|'reschedule'|'confirm', newStartsAt?, reason?, idempotencyKey }`

**Output.** 202 (cancel/reschedule - Calendar update follows) or 200 (confirm).

**Error handling & validation.** 404 for other patients' appointments, 409 SLOT_UNAVAILABLE, 422 CHANGE_CUTOFF (less than 2 h before) / INVALID_STATE.

![WF-08 diagram](diagrams/workflows/WF-08.svg)

**Nodes in execution order**

| # | Node | Type | Configuration |
|---|---|---|---|
| 1 | **Webhook** | webhook v2.1 | Method `POST`, path `v1/appointments/action` -> URL `/webhook/v1/appointments/action`. Response mode: *Using 'Respond to Webhook' node*.  |
| 2 | **Prepare Request** | code v2 | Normalise the HTTP request. Authorization is NOT decided here (SUB-01 does it). JavaScript (Run once for all items). Full code is in the JSON file.  |
| 3 | **Authorize (SUB-01)** | executeWorkflow v1.3 | Calls **SUB-01 Authorize Request** (By ID `cbSub01Authorize`), mode *Run once with all items*, wait for completion.  |
| 4 | **Authorized?** | if v2.2 | Condition: `={{ $json.r.ok }}` is true. True -> output 0, False -> output 1.  |
| 5 | **DB: api_appointment_action** | postgres v2.6 | Operation *Execute Query*. Query: `SELECT app.api_appointment_action($1::jsonb) AS r`. Query Parameters: `={{ [ JSON.stringify({ ...$('Prepare Request').first().json.body, userId: $json.r.data.userId, role: 'patient' }) ] }}`  |
| 6 | **Respond** | respondToWebhook v1.5 | Respond With JSON. Status code `={{ $json.r.http }}`. Headers: `Cache-Control`. Body: standard envelope `{success, data, error, meta}`.  |

**Connections:** `Webhook` -> `Prepare Request`; `Prepare Request` -> `Authorize (SUB-01)`; `Authorize (SUB-01)` -> `Authorized?`; `Authorized?` (output 0) -> `DB: api_appointment_action`; `Authorized?` (output 1) -> `Respond`; `DB: api_appointment_action` -> `Respond`

---

## WF-09 API Token Action

**File:** `WF-09_API_Token_Action.json`  
**Workflow ID:** `cbWf09TokenAction`  
**Credentials:** Postgres  
**Called by / used by:** confirm.html, feedback.html  
**Tests:** SCH-05, SCH-07, SCH-08

**Purpose.** One-time links from e-mails (no login): look at the appointment (`peek`), confirm attendance (`confirm`) or submit feedback (`feedback`). Tokens are random 256-bit values; only their SHA-256 hash is stored.

**Input.** `POST /webhook/v1/public/token` body `{ token, action, rating?, comment? }`

**Output.** Standard envelope.

**Error handling & validation.** 404 TOKEN_INVALID (unknown/expired), 409 ALREADY_SUBMITTED, 400 INVALID_RATING.

![WF-09 diagram](diagrams/workflows/WF-09.svg)

**Nodes in execution order**

| # | Node | Type | Configuration |
|---|---|---|---|
| 1 | **Webhook** | webhook v2.1 | Method `POST`, path `v1/public/token` -> URL `/webhook/v1/public/token`. Response mode: *Using 'Respond to Webhook' node*.  |
| 2 | **Prepare Request** | code v2 | Normalise the HTTP request. Authorization is NOT decided here (SUB-01 does it). JavaScript (Run once for all items). Full code is in the JSON file.  |
| 3 | **DB: api_token_action** | postgres v2.6 | Operation *Execute Query*. Query: `SELECT app.api_token_action($1::jsonb) AS r`. Query Parameters: `={{ [ JSON.stringify($json.body) ] }}`  |
| 4 | **Respond** | respondToWebhook v1.5 | Respond With JSON. Status code `={{ $json.r.http }}`. Headers: `Cache-Control`. Body: standard envelope `{success, data, error, meta}`.  |

**Connections:** `Webhook` -> `Prepare Request`; `Prepare Request` -> `DB: api_token_action`; `DB: api_token_action` -> `Respond`

---

## WF-10 API Chat Assistant

**File:** `WF-10_API_Chat_Assistant.json`  
**Workflow ID:** `cbWf10Chat`  
**Credentials:** LLM `Clinic LLM (OpenAI-compatible)`, Postgres (context + chat memory)  
**Called by / used by:** chat widget on all public pages  
**Tests:** CHAT-01..CHAT-11, UI-07, UI-08

**Purpose.** The chat assistant. Order of processing: (1) load chat context from SQL (session, login state, clinic facts, upcoming appointments; clears an older unconfirmed proposal); (2) **deterministic urgent-keyword check before any AI** (English + Arabic list); (3) AI Agent answers from the facts and may call 3 tools; (4) proposed changes are executed only when the patient presses Confirm (route `confirm`).

**Input.** `POST /webhook/v1/chat/message` body `{ chatSessionId?, message }` or `{ chatSessionId, actionId, decision: 'confirm'|'reject' }`

**Output.** `{ data: { chatSessionId, loggedIn, reply, pendingAction: {actionId, summary} | null, urgent, result? } }`

**Error handling & validation.** AI Agent uses **On Error: Continue**: if the LLM fails the patient gets a polite fallback message (booking form / phone). Unknown/expired proposals -> readable message.

![WF-10 diagram](diagrams/workflows/WF-10.svg)

**Nodes in execution order**

| # | Node | Type | Configuration |
|---|---|---|---|
| 1 | **Webhook** | webhook v2.1 | Method `POST`, path `v1/chat/message` -> URL `/webhook/v1/chat/message`. Response mode: *Using 'Respond to Webhook' node*.  |
| 2 | **Prepare Chat** | code v2 | JavaScript (Run once for all items). Full code is in the JSON file.  |
| 3 | **DB: api_chat_context** | postgres v2.6 | Operation *Execute Query*. Query: `SELECT app.api_chat_context($1::jsonb) AS r`. Query Parameters: `={{ [ JSON.stringify({ chatSessionId: $json.chatSessionId, token: $json.token, origin: $json.origin, clearPending: $json.route === 'message' }) ] }}`  |
| 4 | **Urgent Check + Route** | code v2 | Deterministic safety rule: runs before any AI call. Edit the lists to match clinic policy. JavaScript (Run once for all items). Full code is in the JSON file.  |
| 5 | **Route** | switch v3.2 | Routes on `confirm`, `urgent`, `ai`, `empty`, `error` (value `={{ $json.route }}`).  |
| 6 | **DB: api_chat_confirm** | postgres v2.6 | Operation *Execute Query*. Query: `SELECT app.api_chat_confirm($1::jsonb) AS r`. Query Parameters: `={{ [ JSON.stringify({ chatSessionId: $json.ctx.chatSessionId, userId: $json.ctx.userId, actionId: $json.actionId, decision: $json.decision }) ] }}`  |
| 7 | **Format Confirm Reply** | code v2 | JavaScript (Run once for all items). Full code is in the JSON file.  |
| 8 | **Staff Alert (SUB-05)** | executeWorkflow v1.3 | Calls **SUB-05 Staff Alert** (By ID `cbSub05StaffAlert`), mode *Run once with all items*, wait for completion. Inputs: `kind` = `urgent_message`, `details` = `={{ $json.message }}`, `chatSessionId` = `={{ $json.ctx.chatSessionId }}`, `userId` = `={{ $json.ctx.userId \|\| '' }}`  |
| 9 | **Format Urgent Reply** | code v2 | JavaScript (Run once for all items). Full code is in the JSON file.  |
| 10 | **AI Agent** | agent v2.2 | Prompt (defined): `={{ $json.message }}`. System message: clinic rules + facts from SQL (see JSON). Max iterations 6. On error: continue. Settings: On Error = `continueRegularOutput` |
| 11 | **Chat Model** | lmChatOpenAi v1.2 | Model `gemini-3.8-flash`, temperature 0.2. Credential type OpenAI (base URL can point to Gemini/Groq/OpenAI).  |
| 12 | **Chat Memory** | memoryPostgresChat v1.3 | Session key `={{ $('Urgent Check + Route').first().json.ctx.chatSessionId }}`, table `n8n_chat_histories` (schema chat_memory), last 10 messages.  |
| 13 | **check_availability** | toolWorkflow v2.2 | Tool -> **SUB-03 Availability Lookup**. Description given to the AI: "Returns free appointment slots for one service on one date. Inputs: serviceId (UUID from the services list), doctorId (UUID, or empty for any doctor), date (YYY..."  |
| 14 | **propose_appointment_change** | toolWorkflow v2.2 | Tool -> **SUB-06 Propose Appointment Change**. Description given to the AI: "Creates a PROPOSAL (not final) to book, cancel or reschedule. type: book \| cancel \| reschedule. For book: serviceId, doctorId, startsAt (exact value from check_..."  |
| 15 | **request_staff_handover** | toolWorkflow v2.2 | Tool -> **SUB-05 Staff Alert**. Description given to the AI: "Hands the conversation to a human clinic staff member (e.g. medical questions, complaints, anything you cannot answer from the facts). Input: reason (short text..."  |
| 16 | **DB: api_chat_get_pending** | postgres v2.6 | Operation *Execute Query*. Query: `SELECT app.api_chat_get_pending($1::jsonb) AS r`. Query Parameters: `={{ [ JSON.stringify({ chatSessionId: $('Urgent Check + Route').first().json.ctx.chatSessionId }) ] }}`  |
| 17 | **Format AI Reply** | code v2 | JavaScript (Run once for all items). Full code is in the JSON file.  |
| 18 | **Format Empty/Error** | code v2 | JavaScript (Run once for all items). Full code is in the JSON file.  |
| 19 | **Respond** | respondToWebhook v1.5 | Respond With JSON. Status code `={{ $json.http }}`. Headers: `Cache-Control`. Body: standard envelope `{success, data, error, meta}`.  |

**Connections:** `Chat Model` -> `AI Agent` [ai_languageModel]; `Chat Memory` -> `AI Agent` [ai_memory]; `check_availability` -> `AI Agent` [ai_tool]; `propose_appointment_change` -> `AI Agent` [ai_tool]; `request_staff_handover` -> `AI Agent` [ai_tool]; `Webhook` -> `Prepare Chat`; `Prepare Chat` -> `DB: api_chat_context`; `DB: api_chat_context` -> `Urgent Check + Route`; `Urgent Check + Route` -> `Route`; `Route` (output 0) -> `DB: api_chat_confirm`; `Route` (output 1) -> `Staff Alert (SUB-05)`; `Route` (output 2) -> `AI Agent`; `Route` (output 3) -> `Format Empty/Error`; `Route` (output 4) -> `Format Empty/Error`; `DB: api_chat_confirm` -> `Format Confirm Reply`; `Format Confirm Reply` -> `Respond`; `Staff Alert (SUB-05)` -> `Format Urgent Reply`; `Format Urgent Reply` -> `Respond`; `AI Agent` -> `DB: api_chat_get_pending`; `DB: api_chat_get_pending` -> `Format AI Reply`; `Format AI Reply` -> `Respond`; `Format Empty/Error` -> `Respond`

---

## WF-11 API Admin

**File:** `WF-11_API_Admin.json`  
**Workflow ID:** `cbWf11Admin`  
**Credentials:** Postgres  
**Called by / used by:** admin.html  
**Tests:** ADM-01..ADM-06, UI-10, UI-11

**Purpose.** All staff operations through one endpoint with an `op` field (staff role required, checked in SUB-01 and again in SQL).

**Input.** `POST /webhook/v1/admin` body `{ op, ... }` ops: `dashboard`, `appointments {date?, status?, doctorId?}`, `set_status {appointmentId, status: completed|no_show}`, `cancel {appointmentId, idempotencyKey, reason}`, `tasks {status?}`, `resolve_task {taskId}`, `feedback {days?}`, `catalog`, `upsert_doctor {...}`, `upsert_service {...}`

**Output.** Standard envelope.

**Error handling & validation.** 403 for non-staff, 400 INVALID_OP, 422 for invalid state changes.

![WF-11 diagram](diagrams/workflows/WF-11.svg)

**Nodes in execution order**

| # | Node | Type | Configuration |
|---|---|---|---|
| 1 | **Webhook** | webhook v2.1 | Method `POST`, path `v1/admin` -> URL `/webhook/v1/admin`. Response mode: *Using 'Respond to Webhook' node*.  |
| 2 | **Prepare Request** | code v2 | Normalise the HTTP request. Authorization is NOT decided here (SUB-01 does it). JavaScript (Run once for all items). Full code is in the JSON file.  |
| 3 | **Authorize (SUB-01)** | executeWorkflow v1.3 | Calls **SUB-01 Authorize Request** (By ID `cbSub01Authorize`), mode *Run once with all items*, wait for completion.  |
| 4 | **Authorized?** | if v2.2 | Condition: `={{ $json.r.ok }}` is true. True -> output 0, False -> output 1.  |
| 5 | **DB: api_admin** | postgres v2.6 | Operation *Execute Query*. Query: `SELECT app.api_admin($1::jsonb) AS r`. Query Parameters: `={{ [ JSON.stringify({ ...$('Prepare Request').first().json.body, userId: $json.r.data.userId }) ] }}`  |
| 6 | **Respond** | respondToWebhook v1.5 | Respond With JSON. Status code `={{ $json.r.http }}`. Headers: `Cache-Control`. Body: standard envelope `{success, data, error, meta}`.  |

**Connections:** `Webhook` -> `Prepare Request`; `Prepare Request` -> `Authorize (SUB-01)`; `Authorize (SUB-01)` -> `Authorized?`; `Authorized?` (output 0) -> `DB: api_admin`; `Authorized?` (output 1) -> `Respond`; `DB: api_admin` -> `Respond`

---

## WF-20 Outbox Dispatcher (Calendar)

**File:** `WF-20_Outbox_Dispatcher.json`  
**Workflow ID:** `cbWf20OutboxDispatcher`  
**Credentials:** Postgres  
**Called by / used by:** -  
**Tests:** SCH-10

**Purpose.** Outbox dispatcher. Claims due Calendar events with a 5-minute lease and `FOR UPDATE SKIP LOCKED` (overlapping runs never take the same event; events of one appointment are processed in order) and runs SUB-04 once per event.

**Input.** Schedule: every 1 minute. Also *Run Now* trigger for manual/CLI runs.

**Output.** -

**Error handling & validation.** Per-event errors are handled in SUB-04. A crashed run leaves events `processing`; their lease expires and they are claimed again.

![WF-20 diagram](diagrams/workflows/WF-20.svg)

**Nodes in execution order**

| # | Node | Type | Configuration |
|---|---|---|---|
| 1 | **Run Now (manual / CLI)** | executeWorkflowTrigger v1.1 | Accept all data (pass-through)  |
| 2 | **Schedule** | scheduleTrigger v1.2 | Every 1 minute(s)  |
| 3 | **DB: api_outbox_claim** | postgres v2.6 | Operation *Execute Query*. Query: `SELECT x AS r FROM app.api_outbox_claim($1::jsonb) x`. Query Parameters: `={{ [ JSON.stringify({ limit: 10 }) ] }}`  |
| 4 | **Sync Each Event (SUB-04)** | executeWorkflow v1.3 | Calls **SUB-04 Calendar Sync Event** (By ID `cbSub04CalendarSync`), mode *Run once for each item*, wait for completion.  |

**Connections:** `Schedule` -> `DB: api_outbox_claim`; `Run Now (manual / CLI)` -> `DB: api_outbox_claim`; `DB: api_outbox_claim` -> `Sync Each Event (SUB-04)`

---

## WF-21 Reminder Dispatcher

**File:** `WF-21_Reminder_Dispatcher.json`  
**Workflow ID:** `cbWf21Reminders`  
**Credentials:** Postgres (+ SMTP via SUB-02)  
**Called by / used by:** -  
**Tests:** SCH-01..SCH-05

**Purpose.** Sends the 24 h reminder, the confirmation request (18 h before, only if not yet confirmed) and the 2 h reminder. Each e-mail contains a one-time *Confirm I will attend* link. If the patient is still unconfirmed at the 2 h reminder, SQL opens a `no_response` staff task - the system never auto-cancels.

**Input.** Schedule: every 5 minutes (+ Run Now).

**Output.** Reminder rows -> `sent` / retry / `failed` (after 3 attempts).

**Error handling & validation.** Reminders of cancelled/past appointments are skipped. Unique (appointment, kind) prevents duplicates; claiming with lease prevents double sending.

![WF-21 diagram](diagrams/workflows/WF-21.svg)

**Nodes in execution order**

| # | Node | Type | Configuration |
|---|---|---|---|
| 1 | **Run Now (manual / CLI)** | executeWorkflowTrigger v1.1 | Accept all data (pass-through)  |
| 2 | **Schedule** | scheduleTrigger v1.2 | Every 5 minute(s)  |
| 3 | **DB: api_reminders_claim** | postgres v2.6 | Operation *Execute Query*. Query: `SELECT x AS r FROM app.api_reminders_claim($1::jsonb) x`. Query Parameters: `={{ [ JSON.stringify({ limit: 20 }) ] }}`  |
| 4 | **Build Reminder E-mail** | code v2 | JavaScript (Run once for all items). Full code is in the JSON file.  |
| 5 | **Send (SUB-02)** | executeWorkflow v1.3 | Calls **SUB-02 Send Email** (By ID `cbSub02SendEmail`), mode *Run once for each item*, wait for completion.  |
| 6 | **DB: api_reminder_complete** | postgres v2.6 | Operation *Execute Query*. Query: `SELECT app.api_reminder_complete($1::jsonb) AS r`. Query Parameters: `={{ [ JSON.stringify({ reminderId: $json.meta.reminderId, ok: $json.ok, error: $json.error }) ] }}`  |

**Connections:** `Schedule` -> `DB: api_reminders_claim`; `Run Now (manual / CLI)` -> `DB: api_reminders_claim`; `DB: api_reminders_claim` -> `Build Reminder E-mail`; `Build Reminder E-mail` -> `Send (SUB-02)`; `Send (SUB-02)` -> `DB: api_reminder_complete`

---

## WF-22 Feedback Request Sender

**File:** `WF-22_Feedback_Request_Sender.json`  
**Workflow ID:** `cbWf22FeedbackSender`  
**Credentials:** Postgres (+ SMTP)  
**Called by / used by:** -  
**Tests:** SCH-06

**Purpose.** Post-visit feedback request for appointments marked **completed** by staff, after `feedback_delay_minutes` (default 60).

**Input.** Schedule: every 15 minutes (+ Run Now).

**Output.** One e-mail per visit with a single-use link valid 14 days.

**Error handling & validation.** Each appointment is claimed once (`feedback_requested_at`).

![WF-22 diagram](diagrams/workflows/WF-22.svg)

**Nodes in execution order**

| # | Node | Type | Configuration |
|---|---|---|---|
| 1 | **Run Now (manual / CLI)** | executeWorkflowTrigger v1.1 | Accept all data (pass-through)  |
| 2 | **Schedule** | scheduleTrigger v1.2 | Every 15 minute(s)  |
| 3 | **DB: api_feedback_claim** | postgres v2.6 | Operation *Execute Query*. Query: `SELECT x AS r FROM app.api_feedback_claim($1::jsonb) x`. Query Parameters: `={{ [ JSON.stringify({ limit: 20 }) ] }}`  |
| 4 | **Build Feedback E-mail** | code v2 | JavaScript (Run once for all items). Full code is in the JSON file.  |
| 5 | **Send (SUB-02)** | executeWorkflow v1.3 | Calls **SUB-02 Send Email** (By ID `cbSub02SendEmail`), mode *Run once for each item*, wait for completion.  |

**Connections:** `Schedule` -> `DB: api_feedback_claim`; `Run Now (manual / CLI)` -> `DB: api_feedback_claim`; `DB: api_feedback_claim` -> `Build Feedback E-mail`; `Build Feedback E-mail` -> `Send (SUB-02)`

---

## WF-23 Weekly Feedback Summary

**File:** `WF-23_Weekly_Feedback_Summary.json`  
**Workflow ID:** `cbWf23WeeklySummary`  
**Credentials:** Postgres (+ SMTP)  
**Called by / used by:** -  
**Tests:** SCH-09

**Purpose.** Weekly summary for the clinic manager: number of responses, average, distribution, per service, low-rating comments, appointment counts. Aggregated in SQL; no patient names or e-mails in the report.

**Input.** Schedule: cron `0 9 * * 0` (Sunday 09:00 Africa/Cairo) (+ Run Now).

**Output.** E-mail to `app.clinic.manager_email`.

**Error handling & validation.** -

![WF-23 diagram](diagrams/workflows/WF-23.svg)

**Nodes in execution order**

| # | Node | Type | Configuration |
|---|---|---|---|
| 1 | **Run Now (manual / CLI)** | executeWorkflowTrigger v1.1 | Accept all data (pass-through)  |
| 2 | **Schedule** | scheduleTrigger v1.2 | Cron `0 9 * * 0` (workflow timezone Africa/Cairo)  |
| 3 | **DB: api_weekly_summary** | postgres v2.6 | Operation *Execute Query*. Query: `SELECT app.api_weekly_summary($1::jsonb) AS r`. Query Parameters: `={{ [ JSON.stringify({ days: 7 }) ] }}`  |
| 4 | **Build Report** | code v2 | JavaScript (Run once for all items). Full code is in the JSON file.  |
| 5 | **Send (SUB-02)** | executeWorkflow v1.3 | Calls **SUB-02 Send Email** (By ID `cbSub02SendEmail`), mode *Run once with all items*, wait for completion.  |

**Connections:** `Schedule` -> `DB: api_weekly_summary`; `Run Now (manual / CLI)` -> `DB: api_weekly_summary`; `DB: api_weekly_summary` -> `Build Report`; `Build Report` -> `Send (SUB-02)`

---

## WF-24 Global Error Handler

**File:** `WF-24_Global_Error_Handler.json`  
**Workflow ID:** `cbWf24ErrorHandler`  
**Credentials:** Postgres (+ SMTP)  
**Called by / used by:** all workflows  
**Tests:** ERR-01

**Purpose.** Global error workflow (set in the Settings of every other workflow). Logs workflow name, node, execution id and the error message (no request bodies) in `app.error_log` and e-mails the staff inbox.

**Input.** Error Trigger (production executions only - not manual test runs).

**Output.** -

**Error handling & validation.** Errors inside the error workflow do not trigger it again.

![WF-24 diagram](diagrams/workflows/WF-24.svg)

**Nodes in execution order**

| # | Node | Type | Configuration |
|---|---|---|---|
| 1 | **Error Trigger** | errorTrigger v1 | Fires when a production execution of a workflow that uses this as Error Workflow fails.  |
| 2 | **Normalize** | code v2 | JavaScript (Run once for all items). Full code is in the JSON file.  |
| 3 | **DB: api_log_error** | postgres v2.6 | Operation *Execute Query*. Query: `SELECT app.api_log_error($1::jsonb) AS r`. Query Parameters: `={{ [ JSON.stringify($json) ] }}`  |
| 4 | **Build Alert** | code v2 | JavaScript (Run once for all items). Full code is in the JSON file.  |
| 5 | **Send (SUB-02)** | executeWorkflow v1.3 | Calls **SUB-02 Send Email** (By ID `cbSub02SendEmail`), mode *Run once with all items*, wait for completion.  |

**Connections:** `Error Trigger` -> `Normalize`; `Normalize` -> `DB: api_log_error`; `DB: api_log_error` -> `Build Alert`; `Build Alert` -> `Send (SUB-02)`

---

## Appendix: AI Agent system prompt (WF-10)

```
You are the booking assistant of {{ $json.ctx.clinicName }}. You help with: booking, cancelling and rescheduling appointments, prices, opening hours, location and preparation instructions.

STRICT RULES
1. You NEVER give medical advice, never interpret symptoms, never suggest treatments or medication. If asked, say you cannot help with medical questions and offer to connect the patient with clinic staff (tool request_staff_handover).
2. Use ONLY the facts below and tool results. Never invent prices, doctors, times, policies or phone numbers. If unsure, say so and offer a staff handover.
3. Before proposing any time, call check_availability and use the exact startsAt value it returns.
4. To book, cancel or reschedule, call propose_appointment_change. This only creates a PROPOSAL; tell the patient to press the Confirm button. Never claim an appointment is booked, cancelled or moved.
5. Booking/cancelling/rescheduling requires the patient to be logged in. If not logged in, ask them to log in or create an account on the website first.
6. Reply in the patient's language (Arabic or English), short and friendly. Use clinic local time ({{ $json.ctx.clinicName }} timezone) when talking about times.

CLINIC FACTS
{{ $json.ctx.facts }}

PATIENT
Logged in: {{ $json.ctx.loggedIn }}{{ $json.ctx.loggedIn ? ' (' + $json.ctx.userName + ')' : '' }}
{{ $json.ctx.appointmentsText }}
```

The urgent keyword list (English + Arabic) is in node *Urgent Check + Route* of WF-10. Edit it to match the clinic's approved list.