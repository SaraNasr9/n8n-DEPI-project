#!/usr/bin/env python3
"""
API test runner - calls the published n8n webhooks exactly like the website does.

Usage:
  pip install requests
  python3 api_test_runner.py --base http://localhost:8080/webhook/v1 --origin http://localhost:8080
  # optional: scheduled-workflow tests need DB owner access + n8n CLI (see Testing_Guide.md)
  python3 api_test_runner.py ... --owner-dsn "postgresql://clinic_owner:PW@localhost:5432/clinic_app" \
          --n8n-cmd "docker compose exec -T n8n n8n" --mailbox ./mail

Each test prints PASS/FAIL with the HTTP status and response code. Exit code 1 if any test fails.
Creates test users test_<timestamp>@example.com - run it on a dev/test database only.
"""
import argparse, json, os, re, subprocess, sys, time, uuid, glob, email
from email import policy
import requests

p = argparse.ArgumentParser()
p.add_argument("--base", default="http://localhost:8080/webhook/v1")
p.add_argument("--origin", default="http://localhost:8080")
p.add_argument("--staff-email", default="staff@clinic.local")
p.add_argument("--staff-password", default=os.environ.get("STAFF_PASSWORD", ""))   # never hard-code it
p.add_argument("--owner-dsn", default=None, help="enables fixture-based tests of scheduled workflows")
p.add_argument("--n8n-cmd", default="n8n", help="command used to run 'n8n execute --id=...'")
p.add_argument("--mailbox", default=None, help="folder where a test SMTP sink stores .eml files")
p.add_argument("--skip-chat", action="store_true")
p.add_argument("--fake-llm", action="store_true", help="the LLM credential points to the scripted fake LLM (plumbing tests)")
a = p.parse_args()

RESULTS = []
def check(tid, title, cond, info=""):
    RESULTS.append((tid, title, bool(cond), info))
    print(f"{'PASS' if cond else 'FAIL'}  {tid:7} {title}  {info}")

def sess():
    s = requests.Session()
    s.headers.update({"Origin": a.origin, "Content-Type": "application/json"})
    # cookies are "Secure"; allow sending them over http://localhost for tests
    return s

def post(s, path, body=None):
    r = s.post(a.base + path, data=json.dumps(body or {}), timeout=90)
    try: j = r.json()
    except Exception: j = {"raw": r.text[:300]}
    return r, j

def get(s, path, params=None):
    r = s.get(a.base + path, params=params, timeout=60)
    try: j = r.json()
    except Exception: j = {"raw": r.text[:300]}
    return r, j

def code_of(j): return (j.get("error") or j.get("meta") or {}).get("code")

def copy_cookie(resp, s):
    m = re.search(r"cb_sid=([a-f0-9]{64})", resp.headers.get("Set-Cookie", ""))
    if m: s.cookies.set("cb_sid", m.group(1))
    return m

anon = sess()
# ---------------------------------------------------------------- public
r, j = get(anon, "/public/info")
check("API-01", "public info returns services/doctors/faqs", r.status_code == 200 and len(j["data"]["services"]) >= 1, r.status_code)
svc = next(x for x in j["data"]["services"] if len(x["doctorIds"]) > 0)
SERVICES = j["data"]["services"]

found = None
for d in range(1, 21):
    day = time.strftime("%Y-%m-%d", time.localtime(time.time() + 86400 * d))
    r, j = get(anon, "/public/availability", {"serviceId": svc["id"], "date": day})
    if r.status_code == 200 and len(j["data"]["slots"]) >= 10:
        found = (day, j["data"]["slots"]); break
check("API-02", "availability returns free slots", found is not None, found[0] if found else "")
day, slots = found
r, j = get(anon, "/public/availability", {"serviceId": svc["id"], "date": "2020-01-01"})
check("API-03", "availability rejects past date (422)", r.status_code == 422 and code_of(j) == "DATE_IN_PAST", r.status_code)
r, j = get(anon, "/public/availability", {"serviceId": svc["id"], "date": "31/12/2026"})
check("API-04", "availability rejects bad date format (422)", r.status_code == 422 and code_of(j) == "INVALID_DATE", r.status_code)

# ---------------------------------------------------------------- register / login
stamp = time.strftime("%Y%m%d%H%M%S")
emailA, emailB = f"test_a_{stamp}@example.com", f"test_b_{stamp}@example.com"
A, B = sess(), sess()
r, j = post(A, "/auth/register", {"email": emailA, "password": "Password#123", "fullName": "Test Patient A", "phone": "0100", "consent": True, "role": "staff"})
sc = r.headers.get("Set-Cookie", "")
check("AUTH-01", "register -> 201 + HttpOnly cookie, role forced patient, no token in JSON",
      r.status_code == 201 and "HttpOnly" in sc and "SameSite=Lax" in sc and j["data"]["user"]["role"] == "patient" and "token" not in json.dumps(j), r.status_code)
copy_cookie(r, A)
r, j = post(sess(), "/auth/register", {"email": emailA, "password": "Password#123", "fullName": "Dup", "consent": True})
check("AUTH-02", "duplicate e-mail -> 409", r.status_code == 409 and code_of(j) == "EMAIL_TAKEN", r.status_code)
r, j = post(sess(), "/auth/register", {"email": "x" + emailA, "password": "123", "fullName": "Weak", "consent": True})
check("AUTH-03", "weak password -> 400", r.status_code == 400 and code_of(j) == "INVALID_PASSWORD", r.status_code)
r, j = post(B, "/auth/register", {"email": emailB, "password": "Password#123", "fullName": "Test Patient B", "consent": True})
copy_cookie(r, B)
r, j = post(sess(), "/auth/login", {"email": emailA, "password": "wrong"})
check("AUTH-04", "wrong password -> 401 generic message", r.status_code == 401 and code_of(j) == "INVALID_CREDENTIALS", r.status_code)
r, j = post(sess(), "/auth/login", {"email": "nobody_" + emailA, "password": "wrong"})
check("AUTH-05", "unknown e-mail -> same 401 (no account enumeration)", r.status_code == 401 and code_of(j) == "INVALID_CREDENTIALS", r.status_code)
evil = sess(); evil.headers["Origin"] = "https://evil.example"
r, j = post(evil, "/auth/login", {"email": emailA, "password": "Password#123"})
check("AUTH-06", "foreign Origin -> 403", r.status_code == 403 and code_of(j) == "BAD_ORIGIN", r.status_code)

r, j = post(A, "/me", {"op": "get"})
check("AUTH-07", "GET own profile with session -> 200", r.status_code == 200 and j["data"]["user"]["email"] == emailA, r.status_code)
r, j = post(anon, "/me", {"op": "get"})
check("AUTH-08", "profile without session -> 401", r.status_code == 401, r.status_code)
r, j = post(A, "/admin", {"op": "dashboard"})
check("AUTH-09", "patient calling admin -> 403", r.status_code == 403, r.status_code)
r, j = post(A, "/me", {"op": "get", "userId": "11111111-1111-4111-8111-111111111111"})
check("AUTH-10", "userId in body is ignored (still own profile)", r.status_code == 200 and j["data"]["user"]["email"] == emailA, r.status_code)

# ---------------------------------------------------------------- booking
# pick non-overlapping slots (a slot list is on a grid; services can be longer than the grid)
from datetime import datetime, timedelta
_ts = lambda x: datetime.fromisoformat(x["startsAt"].replace("Z", "+00:00"))
_dur = timedelta(minutes=svc["durationMinutes"])
picked = [slots[0]]
for x in slots[1:]:
    if all(abs(_ts(x) - _ts(y)) >= _dur for y in picked) and x["doctorId"] == slots[0]["doctorId"]: picked.append(x)
    if len(picked) == 4: break
s0, s1, s2, s3 = picked
key = str(uuid.uuid4())
body = {"serviceId": svc["id"], "doctorId": s0["doctorId"], "startsAt": s0["startsAt"], "idempotencyKey": key}
r, j = post(A, "/appointments/book", body)
apptA = j.get("data", {}) or {}
check("BOOK-01", "book valid slot -> 202 pending_calendar_sync", r.status_code == 202 and apptA.get("status") == "pending_calendar_sync", r.status_code)
r, j = post(A, "/appointments/book", body)
check("BOOK-02", "same idempotency key + same body -> same appointment (no duplicate)", r.status_code == 202 and j["data"]["id"] == apptA.get("id"), r.status_code)
r, j = post(A, "/appointments/book", {**body, "startsAt": s1["startsAt"]})
check("BOOK-03", "same key + different body -> 409 IDEMPOTENCY_CONFLICT", r.status_code == 409 and code_of(j) == "IDEMPOTENCY_CONFLICT", r.status_code)
r, j = post(B, "/appointments/book", {**body, "idempotencyKey": str(uuid.uuid4())})
check("BOOK-04", "other patient, same doctor+time -> 409 SLOT_UNAVAILABLE", r.status_code == 409 and code_of(j) == "SLOT_UNAVAILABLE", r.status_code)
r, j = post(B, "/appointments/book", {**body, "startsAt": "2020-01-05T08:00:00Z", "idempotencyKey": str(uuid.uuid4())})
check("BOOK-05", "past date -> 422 DATE_IN_PAST", r.status_code == 422 and code_of(j) == "DATE_IN_PAST", r.status_code)
r, j = post(B, "/appointments/book", {**body, "startsAt": "next monday", "idempotencyKey": str(uuid.uuid4())})
check("BOOK-06", "garbage date -> 422 INVALID_DATE", r.status_code == 422 and code_of(j) == "INVALID_DATE", r.status_code)
night = s0["startsAt"][:11] + "21:00:00Z"
r, j = post(B, "/appointments/book", {**body, "startsAt": night, "idempotencyKey": str(uuid.uuid4())})
check("BOOK-07", "outside working hours -> 422", r.status_code == 422 and code_of(j) == "OUTSIDE_WORKING_HOURS", r.status_code)
r, j = post(B, "/appointments/book", {**body, "idempotencyKey": None})
check("BOOK-08", "missing idempotency key -> 400", r.status_code == 400, r.status_code)
r, j = post(anon, "/appointments/book", {**body, "idempotencyKey": str(uuid.uuid4())})
check("BOOK-09", "booking without login -> 401", r.status_code == 401, r.status_code)
# B books slot s1 so A can try to move onto it
r, j = post(B, "/appointments/book", {"serviceId": svc["id"], "doctorId": s1["doctorId"], "startsAt": s1["startsAt"], "idempotencyKey": str(uuid.uuid4())})
apptB = j.get("data", {}) or {}
r, j = post(A, "/appointments/action", {"appointmentId": apptA.get("id"), "action": "reschedule", "newStartsAt": s1["startsAt"], "idempotencyKey": str(uuid.uuid4())})
check("BOOK-10", "reschedule onto taken slot -> 409, original unchanged",
      r.status_code == 409 and code_of(j) == "SLOT_UNAVAILABLE", r.status_code)
r, j = post(A, "/me", {"op": "get"})
cur = next(x for x in j["data"]["appointments"] if x["id"] == apptA.get("id"))
check("BOOK-11", "original time kept after failed reschedule", cur["startsAt"] == s0["startsAt"], cur["startsAt"])
r, j = post(B, "/appointments/action", {"appointmentId": apptA.get("id"), "action": "cancel", "idempotencyKey": str(uuid.uuid4())})
check("BOOK-12", "another patient cannot cancel my appointment (404)", r.status_code == 404, r.status_code)
r, j = post(A, "/appointments/action", {"appointmentId": apptA.get("id"), "action": "reschedule", "newStartsAt": s2["startsAt"], "idempotencyKey": str(uuid.uuid4())})
check("BOOK-13", "reschedule to free slot -> 202", r.status_code == 202 and j["data"]["startsAt"] == s2["startsAt"], r.status_code)
r, j = post(B, "/appointments/action", {"appointmentId": apptB.get("id"), "action": "cancel", "idempotencyKey": str(uuid.uuid4()), "reason": "test"})
check("BOOK-14", "cancel own appointment -> 202 cancelled", r.status_code == 202 and j["data"]["status"] == "cancelled", r.status_code)
r, j = post(A, "/appointments/action", {"appointmentId": apptA.get("id"), "action": "confirm"})
check("BOOK-15", "confirm attendance from portal -> 200", r.status_code == 200 and j["data"]["patientConfirmed"] is True, r.status_code)

# ---------------------------------------------------------------- staff/admin
S = sess()
r, j = post(S, "/auth/login", {"email": a.staff_email, "password": a.staff_password})
copy_cookie(r, S)
check("ADM-01", "staff login -> 200 role staff", r.status_code == 200 and j["data"]["user"]["role"] == "staff", r.status_code)
r, j = post(S, "/admin", {"op": "dashboard"})
check("ADM-02", "admin dashboard KPIs -> 200", r.status_code == 200 and "todayAppointments" in j["data"], r.status_code)
r, j = post(S, "/admin", {"op": "appointments", "date": day})
check("ADM-03", "admin list appointments for a day -> 200", r.status_code == 200 and isinstance(j["data"], list), r.status_code)
r, j = post(S, "/admin", {"op": "catalog"})
check("ADM-04", "admin catalog (doctors/services) -> 200", r.status_code == 200 and len(j["data"]["doctors"]) >= 1, r.status_code)
r, j = post(S, "/admin", {"op": "upsert_service", "name": f"Test Service {stamp}", "price": 100, "durationMinutes": 20, "active": False})
check("ADM-05", "admin creates a service -> 200", r.status_code == 200 and j["data"]["id"], r.status_code)
r, j = post(S, "/admin", {"op": "set_status", "appointmentId": apptA.get("id"), "status": "completed"})
check("ADM-06", "cannot mark a future appointment completed -> 422", r.status_code == 422, r.status_code)

# ---------------------------------------------------------------- logout
r, j = post(A, "/auth/logout", {})
check("AUTH-11", "logout clears cookie", r.status_code == 200 and "Max-Age=0" in r.headers.get("Set-Cookie", ""), r.status_code)
r, j = post(A, "/me", {"op": "get"})
check("AUTH-12", "old session rejected after logout (401)", r.status_code == 401, r.status_code)

# ---------------------------------------------------------------- chat
if not a.skip_chat:
    C = sess()
    r, j = post(C, "/chat/message", {"message": "I have chest pain and bleeding"})
    check("CHAT-01", "urgent message -> emergency text, urgent=true (before AI)", r.status_code == 200 and j["data"]["urgent"] is True and "123" in j["data"]["reply"], r.status_code)
    cs = j["data"]["chatSessionId"]
    r, j = post(C, "/chat/message", {"chatSessionId": cs, "message": "عندي ألم في الصدر"})
    check("CHAT-02", "urgent message in Arabic detected", r.status_code == 200 and j["data"]["urgent"] is True, r.status_code)
    r, j = post(C, "/chat/message", {"chatSessionId": cs, "message": "What are your opening hours?"})
    reply = j.get("data", {}).get("reply", "")
    check("CHAT-03", "normal question answered by AI agent", r.status_code == 200 and len(reply) > 0 and "temporarily unavailable" not in reply, reply[:120])
    if a.fake_llm:
        check("CHAT-04", "agent received clinic facts + 3 tools (fake LLM)", "systemHasFacts=true" in reply and reply.count("_") >= 2, reply[:160])
        r, j = post(C, "/chat/message", {"chatSessionId": cs, "message": f"slots {svc['id']} {day}"})
        reply = j["data"]["reply"]
        check("CHAT-05", "tool check_availability called through SUB-03", "TOOL_RESULT_SEEN" in reply and "startsAt" in reply, reply[:160])
        r, j = post(C, "/chat/message", {"chatSessionId": cs, "message": f"book {svc['id']} {s3['doctorId']} {s3['startsAt']}"})
        check("CHAT-06", "anonymous user cannot get a booking proposal", "NOT_AUTHENTICATED" in j["data"]["reply"] and j["data"]["pendingAction"] is None, j["data"]["reply"][:160])
        L = sess(); r, j2 = post(L, "/auth/login", {"email": emailB, "password": "Password#123"}); copy_cookie(r, L)
        r, j = post(L, "/chat/message", {"message": f"book {svc['id']} {s3['doctorId']} {s3['startsAt']}"})
        pa = j["data"].get("pendingAction")
        check("CHAT-07", "logged-in proposal -> pendingAction returned, nothing booked yet", pa and pa.get("actionId") and "PROPOSAL READY" in j["data"]["reply"], j["data"]["reply"][:160])
        cs2 = j["data"]["chatSessionId"]
        r, j = post(L, "/chat/message", {"chatSessionId": cs2, "actionId": pa["actionId"], "decision": "confirm"})
        check("CHAT-08", "Confirm button -> appointment created (202 inside result)", j["data"]["result"]["ok"] and j["data"]["result"]["appointment"]["source"] == "chat", j["data"]["reply"][:160])
        r, j = post(L, "/chat/message", {"chatSessionId": cs2, "actionId": pa["actionId"], "decision": "confirm"})
        check("CHAT-09", "same confirmation cannot be used twice", j["data"]["result"]["ok"] is False, j["data"]["reply"][:120])
        r, j = post(C, "/chat/message", {"chatSessionId": cs, "message": "human please"})
        check("CHAT-10", "handover tool creates staff task", "TOOL_RESULT_SEEN" in j["data"]["reply"] and "staff" in j["data"]["reply"].lower(), j["data"]["reply"][:160])
    r, j = post(S, "/admin", {"op": "tasks"})
    kinds = {t["kind"] for t in j["data"]}
    check("CHAT-11", "urgent task visible to staff in admin", "urgent_message" in kinds, sorted(kinds))

# ---------------------------------------------------------------- scheduled workflows (optional fixtures)
def psql(sql):
    return subprocess.run(["psql", a.owner_dsn, "-Atc", sql], capture_output=True, text=True, check=True).stdout.strip()
def n8n_exec(wid):
    out = subprocess.run(f"{a.n8n_cmd} execute --id={wid}", shell=True, capture_output=True, text=True)
    return out.returncode, (out.stdout + out.stderr)[-400:]
def mails_since(t0, rcpt=None):
    res = []
    for f in sorted(glob.glob(os.path.join(a.mailbox, "*.eml"))):
        if os.path.getmtime(f) < t0: continue
        m = email.message_from_bytes(open(f, "rb").read(), policy=policy.default)
        if rcpt and rcpt not in (m["X-RCPT"] or ""): continue
        res.append(m)
    return res
def body_of(m):
    part = m.get_body(preferencelist=("html", "plain"))
    return part.get_content() if part else ""

if a.owner_dsn and a.mailbox:
    # Fixture: appointment for patient A starting in 30 min (inserted directly, bypassing lead time), reminders due now.
    uid = psql(f"select id from app.users where email='{emailA}'")
    appt = psql(f"""insert into app.appointments(patient_id,doctor_id,service_id,starts_at,ends_at,status)
      select '{uid}', d.doctor_id, d.service_id, date_trunc('minute',now())+interval '30 min', date_trunc('minute',now())+interval '60 min','confirmed'
      from app.doctor_services d join app.services s on s.id=d.service_id where s.duration_minutes=30
       and not exists (select 1 from app.appointments x where x.doctor_id=d.doctor_id and x.status in ('confirmed','pending_calendar_sync','calendar_sync_failed')
                        and tstzrange(x.starts_at,x.ends_at) && tstzrange(now(), now()+interval '2 hours')) limit 1 returning id""").splitlines()[0]
    psql(f"insert into app.reminders(appointment_id,kind,due_at) values ('{appt}','reminder_24h',now()-interval '1 min'),('{appt}','reminder_2h',now()-interval '1 min')")
    t0 = time.time() - 1
    rc, out = n8n_exec("cbWf21Reminders")
    time.sleep(2)
    ms = mails_since(t0, emailA)
    check("SCH-01", "WF-21 sends reminder e-mails (24h + 2h)", len(ms) >= 2, f"{len(ms)} mails rc={rc}")
    st = psql(f"select string_agg(kind||'='||status, ',' order by kind) from app.reminders where appointment_id='{appt}'")
    check("SCH-02", "reminders marked sent", st.count("=sent") == 2, st)
    task = psql(f"select count(*) from app.staff_tasks where appointment_id='{appt}' and kind='no_response' and status='open'")
    check("SCH-03", "unconfirmed at 2h reminder -> no_response staff task (no auto-cancel)", task == "1", task)
    rc, out = n8n_exec("cbWf21Reminders"); time.sleep(1)
    check("SCH-04", "second run sends nothing (no duplicate reminders)", len(mails_since(t0, emailA)) == len(ms), "")
    link = re.search(r"confirm\.html\?token=([a-f0-9]{64})", body_of(ms[0]))
    T = sess()
    r, j = post(T, "/public/token", {"token": link.group(1) if link else "x", "action": "confirm"})
    check("SCH-05", "confirm link from e-mail -> 200 CONFIRMED, staff task resolved",
          r.status_code == 200 and psql(f"select count(*) from app.staff_tasks where appointment_id='{appt}' and status='open'") == "0", r.status_code)
    # feedback
    psql(f"update app.appointments set status='completed', completed_at=now()-interval '2 hours' where id='{appt}'")
    t1 = time.time() - 1
    rc, out = n8n_exec("cbWf22FeedbackSender"); time.sleep(2)
    fm = mails_since(t1, emailA)
    check("SCH-06", "WF-22 sends feedback request after completion", len(fm) == 1, f"{len(fm)} mails rc={rc}")
    link = re.search(r"feedback\.html\?token=([a-f0-9]{64})", body_of(fm[0]) if fm else "")
    r, j = post(T, "/public/token", {"token": link.group(1) if link else "x", "action": "feedback", "rating": 2, "comment": "Waited too long (test)"})
    check("SCH-07", "feedback submitted -> 201", r.status_code == 201, r.status_code)
    r, j = post(T, "/public/token", {"token": link.group(1) if link else "x", "action": "feedback", "rating": 5})
    check("SCH-08", "feedback link single use -> 409", r.status_code == 409, r.status_code)
    t2 = time.time() - 1
    rc, out = n8n_exec("cbWf23WeeklySummary"); time.sleep(2)
    wm = [m for m in mails_since(t2) if "weekly feedback summary" in (m["Subject"] or "")]
    check("SCH-09", "WF-23 weekly summary e-mailed to manager, no patient e-mail in it",
          len(wm) == 1 and emailA not in body_of(wm[0]) and "Waited too long" in body_of(wm[0]), f"{len(wm)} mails")
    # outbox: Calendar credential in the test env is fake -> first attempt fails and is scheduled for retry
    before = psql("select coalesce(sum(attempts),0) from app.outbox_events")
    psql("update app.outbox_events set next_attempt_at = now() where status = 'pending'")
    rc, out = n8n_exec("cbWf20OutboxDispatcher"); time.sleep(1)
    after = psql("select coalesce(sum(attempts),0) from app.outbox_events")
    st = psql("select status||' | '||coalesce(left(last_error,90),'') from app.outbox_events where attempts > 0 order by updated_at desc limit 1")
    check("SCH-10", "WF-20 claims due events and records the Google Calendar result (success or retry)", int(after) > int(before), f"attempts {before}->{after}; latest: {st}")

if a.owner_dsn and a.mailbox:
    # forced failure in a production execution -> WF-24 must log it and alert staff
    n0 = int(psql("select count(*) from app.error_log"))
    t3 = time.time() - 1
    r = requests.post(a.base + "/public/token", data=json.dumps({"token": "x" * 25000}), headers={"Origin": a.origin, "Content-Type": "application/json"}, timeout=60)
    time.sleep(6)
    n1 = int(psql("select count(*) from app.error_log"))
    em = [m for m in mails_since(t3) if "Workflow failed" in (m["Subject"] or "")]
    check("ERR-01", "unexpected failure -> HTTP 500, WF-24 logs error + e-mails staff", r.status_code == 500 and n1 == n0 + 1 and len(em) >= 1, f"http={r.status_code} log {n0}->{n1} mails={len(em)}")

passed = sum(1 for r in RESULTS if r[2])
print(f"\n{passed}/{len(RESULTS)} passed")
json.dump([{"id": t, "title": ti, "pass": ok, "info": str(inf)} for t, ti, ok, inf in RESULTS],
          open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "last_run_results.json"), "w"), indent=1)
sys.exit(0 if passed == len(RESULTS) else 1)
