# Frontend & Webhook Integration

## 1. How the website talks to n8n
- The website is a set of static files in `04_Frontend/`, with no build step and no framework.
- All network calls go through **`assets/js/api.js`**, using `fetch(API_BASE + path, { credentials: 'same-origin' })`. `API_BASE` is `/webhook/v1`.
- The website and n8n share **one origin**: Caddy (production) or `dev-server.js` (local) serves the pages and forwards `/webhook/*` to n8n.
  - The browser therefore sends the session cookie automatically.
  - No CORS configuration is needed.
- **Session cookie** `cb_sid`:
  - Set by n8n (WF-03/WF-04) with `HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=604800`.
  - JavaScript cannot read it. The page only keeps `{fullName, role}` in `sessionStorage` to draw the menu.
- **Every response has the same shape:**

```json
{ "success": true,  "data": { ... }, "error": null, "meta": { "code": "OK", "message": "OK" } }
{ "success": false, "data": null, "error": { "code": "SLOT_UNAVAILABLE", "message": "The selected time is no longer available." }, "meta": { ... } }
```
`api.js` turns this into `{ ok, status, data, code, message }`, and pages show `message` to the user.

- **Idempotency:** the booking page creates a UUID `idempotencyKey` when a slot is chosen. A double click or a network retry sends the same key, so it never creates a second booking.

## 2. Pages, actions and webhooks

| Page | What it shows | User actions → webhook |
|---|---|---|
| `index.html` | Clinic info, map link, hours, services and prices, doctors, FAQ, contact, chat button | load → `GET /public/info` (WF-01) |
| `login.html` | Log in / Create account tabs | log in → `POST /auth/login` (WF-04); register → `POST /auth/register` (WF-03); then redirects to My appointments (patient) or Admin (staff) |
| `book.html` | 4 steps: service → doctor (optional) → date → time slots, then a summary | load → `GET /public/info`; date/service change → `GET /public/availability` (WF-02); **Confirm booking** → `POST /appointments/book` (WF-07). On 401 it goes to login; on 409 it reloads the slots |
| `my-appointments.html` | Upcoming and past appointments with status badges; profile form | load → `POST /me {op:'get'}` (WF-06); **I will attend** / **Cancel** / **Move** → `POST /appointments/action` (WF-08); Move uses `GET /public/availability`; **Save profile** → `POST /me {op:'update'}`. Auto-refreshes every 20 s while a booking is "Pending confirmation" |
| `confirm.html?token=…` | Opened from reminder e-mails; shows the appointment | load → `POST /public/token {action:'peek'}`; **Yes, I will attend** → `{action:'confirm'}` (WF-09) |
| `feedback.html?token=…` | 1–5 stars + comment | load → `{action:'peek'}`; **Send** → `{action:'feedback', rating, comment}` (WF-09) |
| `admin.html` (staff) | Tabs: Dashboard KPIs, Appointments (by date/status), Tasks (urgent first), Doctors & services, Feedback | each tab → `POST /admin {op:...}` (WF-11): `dashboard`, `appointments`, `set_status` (Completed / No-show), `cancel`, `tasks`, `resolve_task`, `catalog`, `upsert_service`, `feedback` |
| chat widget (all public pages) | Floating panel; emergency replies in red; Confirm/Cancel buttons for proposals | send → `POST /chat/message {chatSessionId, message}`; Confirm/Cancel → `{chatSessionId, actionId, decision}` (WF-10) |
| menu (all pages) | Login state | **Log out** → `POST /auth/logout` (WF-05) |

## 3. Endpoint reference

Base URL: `https://<your-domain>/webhook/v1` (local: `http://localhost:8080/webhook/v1`).

| Method & path | Auth | Request body / query | Success | Typical errors |
|---|---|---|---|---|
| `GET /public/info` | – | – | 200 `{clinic, services[], doctors[], faqs[]}` | – |
| `GET /public/availability` | – | `?serviceId=&doctorId=&date=YYYY-MM-DD` | 200 `{date, durationMinutes, slots[{doctorId, doctorName, startsAt, time}]}` | 422 INVALID_SERVICE / INVALID_DATE / DATE_IN_PAST / TOO_FAR |
| `POST /auth/register` | – | `{fullName, email, phone?, password, consent:true}` | 201 + cookie, `{user}` | 400 INVALID_* / CONSENT_REQUIRED, 409 EMAIL_TAKEN, 403 BAD_ORIGIN |
| `POST /auth/login` | – | `{email, password}` | 200 + cookie, `{user}` | 401 INVALID_CREDENTIALS, 429 TOO_MANY_ATTEMPTS |
| `POST /auth/logout` | cookie | `{}` | 200, cookie cleared | – |
| `POST /me` | any user | `{op:'get'}` or `{op:'update', fullName, phone}` | 200 `{user, appointments[]}` | 401 |
| `POST /appointments/book` | patient | `{serviceId, doctorId, startsAt, idempotencyKey}` | 202 appointment (`pending_calendar_sync`) | 409 SLOT_UNAVAILABLE / IDEMPOTENCY_CONFLICT, 422 rule errors, 400, 401 |
| `POST /appointments/action` | patient | `{appointmentId, action:'cancel'\|'reschedule'\|'confirm', newStartsAt?, reason?, idempotencyKey}` | 202 (cancel/reschedule), 200 (confirm) | 404, 409, 422 CHANGE_CUTOFF / INVALID_STATE |
| `POST /public/token` | one-time token | `{token, action:'peek'\|'confirm'\|'feedback', rating?, comment?}` | 200 / 201 | 404 TOKEN_INVALID, 409 ALREADY_SUBMITTED |
| `POST /chat/message` | optional | `{chatSessionId?, message}` or `{chatSessionId, actionId, decision}` | 200 `{chatSessionId, loggedIn, reply, pendingAction, urgent, result?}` | 403 BAD_ORIGIN |
| `POST /admin` | staff | `{op, ...}` (see WF-11) | 200 | 401, 403, 400 INVALID_OP, 422 |

Times:
- `startsAt` values are UTC ISO strings (`2026-11-29T08:00:00Z`) exactly as returned by availability.
- The server formats local times (`startsLocal: "Sun 29 Nov 2026 10:00"`) in the clinic timezone, so the browser never converts times.

## 4. Example: booking request/response (real output from the test run)

```http
POST /webhook/v1/appointments/book
Cookie: cb_sid=… (sent automatically)
Content-Type: application/json

{"serviceId":"aaaaaaaa-0000-4000-8000-000000000001","doctorId":"11111111-1111-4111-8111-111111111111",
 "startsAt":"2026-11-29T08:00:00Z","idempotencyKey":"5c4c0c0e-…"}
```
```json
HTTP/1.1 202
{"success":true,"data":{"id":"…","status":"pending_calendar_sync","startsLocal":"Sun 29 Nov 2026 10:00",
 "doctorName":"Dr. Mona Hassan","serviceName":"General Consultation","price":300,"currency":"EGP",
 "patientConfirmed":false,"canChange":true, …},"error":null,"meta":{"code":"PENDING_CALENDAR_SYNC", …}}
```

## 5. Running the website locally
```bash
cd 04_Frontend
N8N_URL=http://localhost:5678 node dev-server.js     # http://localhost:8080
```
Then add `http://localhost:8080` to `app.clinic.allowed_origins` (the seed data already does this).

## 6. Changing the look
- **Colours:** the variables at the top of `assets/css/style.css`.
- **Clinic name, address, hours, policies and emergency text:** these come from the database (`app.clinic`), not from HTML.
- **Screenshots:** in `05_Testing/screenshots/`.
