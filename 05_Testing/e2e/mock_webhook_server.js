'use strict';

const http = require('http');
const crypto = require('crypto');

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const PHONE_RE = /^[0-9+ ()-]{0,20}$/;
const SID_RE = /(?:^|;\s*)cb_sid=([a-f0-9]{64})/;

const URGENT_KEYWORDS = [
  'chest pain', 'heart attack', "can't breathe", 'cannot breathe',
  'difficulty breathing', 'not breathing', 'bleeding', 'blood loss',
  'unconscious', 'fainted', 'seizure', 'stroke', 'suicide', 'kill myself',
  'overdose', 'poison', 'severe pain', 'emergency', 'choking',
  'ألم في الصدر', 'الم في الصدر', 'وجع في صدري', 'ضيق تنفس',
  'مش قادر اتنفس', 'نزيف', 'بينزف', 'اغماء', 'إغماء', 'فاقد الوعي',
  'تشنج', 'جلطة', 'انتحار', 'تسمم', 'طوارئ', 'حالة طارئة',
];

const MEDICAL_KEYWORDS = [
  'headache', 'fever', 'antibiotic', 'what medicine', 'diagnose', 'diagnosis',
  'dosage', 'prescription', 'symptom', 'painkiller', 'rash', 'cough',
  'دواء', 'علاج', 'صداع', 'سخونية', 'مضاد حيوي', 'تشخيص', 'جرعة', 'أعراض',
];

const HANDOVER_KEYWORDS = [
  'human', 'staff', 'agent', 'reception', 'complaint', 'speak to someone',
  'talk to someone', 'real person', 'موظف', 'بشري', 'شكوى', 'الاستقبال', 'حد يرد',
];

const WEEKDAY_MAP = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

function sha256(str) {
  return crypto.createHash('sha256').update(String(str)).digest('hex');
}

function newToken() {
  return crypto.randomBytes(32).toString('hex');
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 32).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password, stored) {
  const parts = String(stored || '').split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  const actual = crypto.scryptSync(String(password), salt, 32);
  const expected = Buffer.from(expectedHex, 'hex');
  return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
}

function toIsoUtc(ms) {
  return new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
}

function getTzParts(ms, timeZone) {
  const dtf = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const parts = {};
  for (const p of dtf.formatToParts(new Date(ms))) {
    if (p.type !== 'literal') parts[p.type] = p.value;
  }
  if (parts.hour === '24') parts.hour = '00';
  const numDtf = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  const numParts = {};
  for (const p of numDtf.formatToParts(new Date(ms))) {
    if (p.type !== 'literal') numParts[p.type] = p.value;
  }
  return {
    weekdayName: parts.weekday,
    weekday: WEEKDAY_MAP[parts.weekday] ?? 0,
    year: Number(numParts.year),
    month: Number(numParts.month),
    day: Number(numParts.day),
    monthName: parts.month,
    dayStr: parts.day,
    yearStr: parts.year,
    dateStr: `${numParts.year}-${numParts.month}-${numParts.day}`,
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    timeStr: `${parts.hour}:${parts.minute}`,
    localLabel: `${parts.weekday} ${parts.day} ${parts.month} ${parts.year} ${parts.hour}:${parts.minute}`,
  };
}

function formatLocal(ms, timeZone) {
  return getTzParts(ms, timeZone).localLabel;
}

function formatDayMonthYear(ms, timeZone) {
  const p = getTzParts(ms, timeZone);
  return `${p.dayStr} ${p.monthName} ${p.yearStr}`;
}

function parseStrictDate(dateStr) {
  if (typeof dateStr !== 'string' || !DATE_RE.test(dateStr)) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return { y, m, d };
}

function localDateTimeToUtcMs(dateStr, timeStr, timeZone) {
  const d = parseStrictDate(dateStr);
  if (!d) return null;
  const [hh, mm] = String(timeStr).split(':').map(Number);
  if (!Number.isInteger(hh) || !Number.isInteger(mm)) return null;
  // Iterative offset refinement for exact timezone-local -> UTC conversion
  let guess = Date.UTC(d.y, d.m - 1, d.d, hh, mm, 0);
  for (let i = 0; i < 3; i++) {
    const p = getTzParts(guess, timeZone);
    const actualAsUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, 0);
    const targetAsUtc = Date.UTC(d.y, d.m - 1, d.d, hh, mm, 0);
    const diff = targetAsUtc - actualAsUtc;
    if (diff === 0) break;
    guess += diff;
  }
  return guess;
}

function parseTimestamp(str) {
  if (typeof str !== 'string') return null;
  if (!/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(str)) return null;
  if (!parseStrictDate(str.slice(0, 10))) return null;
  const ms = Date.parse(str);
  return Number.isFinite(ms) ? ms : null;
}

function timeToMinutes(hhmm) {
  const [h, m] = String(hhmm).split(':').map(Number);
  return h * 60 + m;
}

function addDaysToDateStr(dateStr, days) {
  const d = parseStrictDate(dateStr);
  if (!d) return null;
  const ms = Date.UTC(d.y, d.m - 1, d.d + days);
  const dt = new Date(ms);
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const day = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function createInitialState(options = {}) {
  const extraOrigins = Array.isArray(options.allowedOrigins) ? options.allowedOrigins : [];
  const baseWorkingHours = [0, 1, 2, 3, 4].map(w => ({ weekday: w, start: '09:00', end: '17:00' }));

  const doctors = [
    {
      id: '11111111-1111-4111-8111-111111111111',
      fullName: 'Dr. Mona Hassan',
      specialty: 'General Practice',
      bio: 'Family medicine and routine check-ups.',
      active: true,
      workingHours: [...baseWorkingHours, { weekday: 6, start: '10:00', end: '14:00' }],
    },
    {
      id: '22222222-2222-4222-8222-222222222222',
      fullName: 'Dr. Karim Adel',
      specialty: 'Dermatology',
      bio: 'Skin consultations and follow-ups.',
      active: true,
      workingHours: [...baseWorkingHours],
    },
    {
      id: '33333333-3333-4333-8333-333333333333',
      fullName: 'Dr. Sara Nabil',
      specialty: 'Dentistry',
      bio: 'General dentistry and cleaning.',
      active: true,
      workingHours: [...baseWorkingHours],
    },
  ];

  const services = [
    {
      id: 'aaaaaaaa-0000-4000-8000-000000000001',
      name: 'General Consultation',
      description: 'Consultation with a general practitioner.',
      price: 300,
      currency: 'EGP',
      durationMinutes: 30,
      preparation: 'Bring any previous test results and your current medication list.',
      active: true,
    },
    {
      id: 'aaaaaaaa-0000-4000-8000-000000000002',
      name: 'Follow-up Visit',
      description: 'Follow-up within 14 days of a previous visit.',
      price: 150,
      currency: 'EGP',
      durationMinutes: 15,
      preparation: 'None.',
      active: true,
    },
    {
      id: 'aaaaaaaa-0000-4000-8000-000000000003',
      name: 'Dermatology Consultation',
      description: 'Skin, hair and nail consultation.',
      price: 450,
      currency: 'EGP',
      durationMinutes: 30,
      preparation: 'Do not apply creams or make-up on the affected area on the day of the visit.',
      active: true,
    },
    {
      id: 'aaaaaaaa-0000-4000-8000-000000000004',
      name: 'Dental Cleaning',
      description: 'Scaling and polishing.',
      price: 600,
      currency: 'EGP',
      durationMinutes: 60,
      preparation: 'Brush your teeth before the visit.',
      active: true,
    },
  ];

  const doctorServices = [
    { doctorId: '11111111-1111-4111-8111-111111111111', serviceId: 'aaaaaaaa-0000-4000-8000-000000000001' },
    { doctorId: '11111111-1111-4111-8111-111111111111', serviceId: 'aaaaaaaa-0000-4000-8000-000000000002' },
    { doctorId: '22222222-2222-4222-8222-222222222222', serviceId: 'aaaaaaaa-0000-4000-8000-000000000003' },
    { doctorId: '22222222-2222-4222-8222-222222222222', serviceId: 'aaaaaaaa-0000-4000-8000-000000000002' },
    { doctorId: '33333333-3333-4333-8333-333333333333', serviceId: 'aaaaaaaa-0000-4000-8000-000000000004' },
  ];

  const faqs = [
    { question: 'Where is the clinic?', answer: '12 Example St., Dokki, Giza. Parking is available on the side street.', category: 'location', sortOrder: 1, published: true },
    { question: 'What are your opening hours?', answer: 'Sunday to Thursday 09:00-17:00, Saturday 10:00-14:00. Closed on Friday.', category: 'hours', sortOrder: 2, published: true },
    { question: 'How much is a consultation?', answer: 'General consultation 300 EGP, follow-up 150 EGP, dermatology 450 EGP, dental cleaning 600 EGP.', category: 'prices', sortOrder: 3, published: true },
    { question: 'Which payment methods do you accept?', answer: 'Cash and cards at the reception.', category: 'prices', sortOrder: 4, published: true },
    { question: 'How do I prepare for my visit?', answer: 'Each service has its own preparation instructions, shown when you book and in your reminder e-mail.', category: 'preparation', sortOrder: 5, published: true },
    { question: 'Can I cancel or change my appointment?', answer: 'Yes, from "My appointments" or the chat assistant up to 2 hours before the visit. Later changes: please call the clinic.', category: 'policy', sortOrder: 6, published: true },
  ];

  const nowMs = Date.now();
  const users = [
    {
      id: '90000000-0000-4000-8000-000000000001',
      email: 'staff@clinic.local',
      fullName: 'Reception Staff',
      phone: '+20 100 000 0001',
      passwordHash: hashPassword('StaffDemo#2026'),
      role: 'staff',
      status: 'active',
      consentAt: nowMs,
      createdAt: nowMs,
      updatedAt: nowMs,
    },
    {
      id: '90000000-0000-4000-8000-000000000002',
      email: 'patient@clinic.local',
      fullName: 'Demo Patient',
      phone: '+20 100 000 0002',
      passwordHash: hashPassword('PatientDemo#2026'),
      role: 'patient',
      status: 'active',
      consentAt: nowMs,
      createdAt: nowMs,
      updatedAt: nowMs,
    },
  ];

  return {
    clinic: {
      name: 'Nile Family Clinic (Demo)',
      timezone: 'Africa/Cairo',
      address: '12 Example St., Dokki, Giza, Egypt',
      phone: '+20 2 0000 0000',
      email: 'clinic@example.com',
      mapUrl: 'https://maps.google.com/?q=Dokki+Giza',
      openingHours: 'Sunday-Thursday 09:00-17:00, Saturday 10:00-14:00, Friday closed',
      policies: 'Please arrive 10 minutes early. Changes and cancellations are possible up to 2 hours before the appointment through the website; otherwise call the clinic.',
      emergencyNumber: '123',
      emergencyMessage: 'If this is an emergency, call the ambulance on 123 immediately or go to the nearest emergency department. Our staff have been notified and will contact you.',
      staffAlertEmail: 'staff-alerts@example.com',
      managerEmail: 'manager@example.com',
      allowedOrigins: Array.from(new Set(['http://localhost:8080', 'http://127.0.0.1:8080', ...extraOrigins])),
      slotMinutes: 30,
      minLeadMinutes: 60,
      maxDaysAhead: 60,
      cancelCutoffMinutes: 120,
      sessionDays: 7,
      sessionIdleHours: 24,
    },
    doctors,
    services,
    doctorServices,
    faqs,
    users,
    sessions: new Map(), // tokenHash -> session
    loginAttempts: [], // { email, success, attemptedAt }
    appointments: [], // appointment objects
    blockedPeriods: [], // { id, doctorId | null, startsAtMs, endsAtMs, reason }
    idempotencyRecords: new Map(), // `${userId}:${op}:${key}` -> { requestHash, status, response }
    actionTokens: new Map(), // tokenHash -> { token, tokenHash, kind, appointmentId, expiresAtMs, usedAtMs }
    feedback: [], // { id, appointmentId, patientId, rating, comment, submittedAtMs }
    staffTasks: [], // { id, kind, appointmentId, userId, chatSessionId, details, status, createdAtMs, resolvedAtMs, resolvedBy }
    nextTaskId: 1,
    chatSessions: new Map(), // id -> { id, userId, lastSeenAtMs, pendingAction, pendingActionId, pendingActionExpiresMs }
    faults: [], // { route, method, op, status, code, message, once }
  };
}

function createMockWebhookServer(options = {}) {
  let state = createInitialState(options);
  let boundPort = null;

  function now() {
    return Date.now();
  }

  function isOriginAllowed(origin) {
    if (!origin) return true;
    if (state.clinic.allowedOrigins.includes(origin)) return true;
    if (!options.strictOrigins && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
      return true;
    }
    return false;
  }

  function formatAppt(a) {
    const doc = state.doctors.find(d => d.id === a.doctorId) || { id: a.doctorId, fullName: 'Unknown Doctor' };
    const svc = state.services.find(s => s.id === a.serviceId) || { id: a.serviceId, name: 'Unknown Service', price: 0, currency: 'EGP', preparation: '' };
    const hasFeedback = state.feedback.some(f => f.appointmentId === a.id);
    const activeStatuses = ['pending_calendar_sync', 'confirmed', 'calendar_sync_failed'];
    return {
      id: a.id,
      status: a.status,
      startsAt: toIsoUtc(a.startsAtMs),
      endsAt: toIsoUtc(a.endsAtMs),
      startsLocal: formatLocal(a.startsAtMs, state.clinic.timezone),
      doctorId: doc.id,
      doctorName: doc.fullName,
      serviceId: svc.id,
      serviceName: svc.name,
      price: svc.price,
      currency: svc.currency || 'EGP',
      preparation: svc.preparation || '',
      patientConfirmed: a.patientConfirmedAtMs !== null && a.patientConfirmedAtMs !== undefined,
      source: a.source || 'web',
      syncError: a.syncError ?? null,
      cancelReason: a.cancelReason ?? null,
      hasFeedback,
      canChange: activeStatuses.includes(a.status) && a.startsAtMs > now(),
    };
  }

  function checkSlot(doctorId, serviceId, startMs, excludeApptId, isPatient) {
    const c = state.clinic;
    const svc = state.services.find(s => s.id === serviceId && s.active);
    if (!svc) return { code: 'INVALID_SERVICE', message: 'The selected service does not exist.' };

    const doc = state.doctors.find(d => d.id === doctorId && d.active);
    if (!doc) return { code: 'INVALID_DOCTOR', message: 'The selected doctor does not exist.' };

    const offers = state.doctorServices.some(ds => ds.doctorId === doctorId && ds.serviceId === serviceId);
    if (!offers) return { code: 'DOCTOR_SERVICE_MISMATCH', message: 'This doctor does not offer the selected service.' };

    if (startMs === null || !Number.isFinite(startMs)) {
      return { code: 'INVALID_DATE', message: 'The date/time is not valid.' };
    }

    const cur = now();
    if (startMs <= cur) return { code: 'DATE_IN_PAST', message: 'The selected time is in the past.' };
    if (isPatient && startMs < cur + c.minLeadMinutes * 60000) {
      return { code: 'TOO_SOON', message: `Bookings must be at least ${c.minLeadMinutes} minutes in advance.` };
    }
    if (startMs > cur + c.maxDaysAhead * 86400000) {
      return { code: 'TOO_FAR', message: `Bookings are open up to ${c.maxDaysAhead} days ahead.` };
    }

    const endMs = startMs + svc.durationMinutes * 60000;
    const ls = getTzParts(startMs, c.timezone);
    const le = getTzParts(endMs, c.timezone);

    // Handle exact midnight end time on same local date check vs date rollover
    const lsMin = timeToMinutes(ls.timeStr);
    const leMin = ls.dateStr === le.dateStr ? timeToMinutes(le.timeStr) : (le.timeStr === '00:00' ? 1440 : -1);

    const whMatch = ls.dateStr === le.dateStr
      ? doc.workingHours.some(w => w.weekday === ls.weekday && lsMin >= timeToMinutes(w.start) && leMin <= timeToMinutes(w.end))
      : false;

    if (!whMatch) {
      return { code: 'OUTSIDE_WORKING_HOURS', message: 'The doctor is not working at the selected time.' };
    }

    const blocked = state.blockedPeriods.some(b =>
      (b.doctorId === doctorId || b.doctorId === null || b.doctorId === undefined) &&
      b.startsAtMs < endMs && b.endsAtMs > startMs
    );
    if (blocked) {
      return { code: 'BLOCKED_PERIOD', message: 'The clinic/doctor is unavailable at the selected time.' };
    }

    const activeStatuses = ['pending_calendar_sync', 'confirmed', 'calendar_sync_failed'];
    const conflict = state.appointments.some(a =>
      a.doctorId === doctorId &&
      a.id !== excludeApptId &&
      activeStatuses.includes(a.status) &&
      a.startsAtMs < endMs && a.endsAtMs > startMs
    );
    if (conflict) {
      return { code: 'SLOT_UNAVAILABLE', message: 'The selected time is no longer available.' };
    }

    return null;
  }

  function extractSid(req) {
    const cookie = req.headers.cookie || '';
    const m = SID_RE.exec(cookie);
    return m ? m[1] : '';
  }

  function authorize(req, requiredRole = 'any') {
    const origin = req.headers.origin || '';
    if (!isOriginAllowed(origin)) {
      return { ok: false, http: 403, code: 'BAD_ORIGIN', message: 'Request origin not allowed.' };
    }
    const token = extractSid(req);
    if (!token) {
      return { ok: false, http: 401, code: 'NOT_AUTHENTICATED', message: 'Please log in.' };
    }
    const s = state.sessions.get(sha256(token));
    const cur = now();
    if (
      !s ||
      s.revokedAtMs !== null ||
      s.expiresAtMs < cur ||
      s.lastSeenAtMs < cur - state.clinic.sessionIdleHours * 3600000
    ) {
      return { ok: false, http: 401, code: 'SESSION_EXPIRED', message: 'Your session has expired. Please log in again.' };
    }
    const u = state.users.find(x => x.id === s.userId);
    if (!u || u.status !== 'active') {
      return { ok: false, http: 401, code: 'ACCOUNT_DISABLED', message: 'Account disabled.' };
    }
    if (requiredRole !== 'any' && u.role !== requiredRole) {
      return { ok: false, http: 403, code: 'FORBIDDEN', message: 'You do not have permission for this action.' };
    }
    s.lastSeenAtMs = cur;
    return { ok: true, user: u, session: s, token };
  }

  function createSession(userId) {
    const token = newToken();
    const cur = now();
    state.sessions.set(sha256(token), {
      id: crypto.randomUUID(),
      userId,
      tokenHash: sha256(token),
      createdAtMs: cur,
      lastSeenAtMs: cur,
      expiresAtMs: cur + state.clinic.sessionDays * 86400000,
      revokedAtMs: null,
    });
    return token;
  }

  function sessionCookie(token) {
    return `cb_sid=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=604800`;
  }

  function clearSessionCookie() {
    return 'cb_sid=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0';
  }

  function sendJson(res, status, payload, extraHeaders = {}) {
    res.writeHead(status, {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    });
    res.end(JSON.stringify(payload));
  }

  function sendStd(res, httpStatus, ok, code, message, data = null, extraHeaders = {}) {
    const body = {
      success: !!ok,
      data: ok ? data : null,
      error: ok ? null : { code, message },
      meta: { code, message },
    };
    sendJson(res, httpStatus, body, extraHeaders);
  }

  function sendAuthEnv(res, httpStatus, ok, code, message, userObj = null, extraHeaders = {}) {
    const body = {
      success: !!ok,
      data: ok ? { user: userObj } : null,
      error: ok ? null : { code, message },
      meta: { code },
    };
    sendJson(res, httpStatus, body, extraHeaders);
  }

  function readBody(req) {
    return new Promise((resolve, reject) => {
      const chunks = [];
      let total = 0;
      req.on('data', c => {
        total += c.length;
        chunks.push(c);
      });
      req.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        resolve({ raw, byteLength: Buffer.byteLength(raw, 'utf8') });
      });
      req.on('error', reject);
    });
  }

  function parseJsonObject(raw) {
    if (!raw || !raw.trim()) return {};
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) return parsed;
      return {};
    } catch {
      return {};
    }
  }

  function checkFault(pathname, method, body) {
    for (let i = 0; i < state.faults.length; i++) {
      const f = state.faults[i];
      if (f.route && f.route !== pathname && !pathname.endsWith(f.route)) continue;
      if (f.method && f.method.toUpperCase() !== method.toUpperCase()) continue;
      if (f.op && (!body || body.op !== f.op)) continue;
      if (f.once) state.faults.splice(i, 1);
      return f;
    }
    return null;
  }

  function performBook(userId, body, source = 'web') {
    const key = body.idempotencyKey;
    if (typeof key !== 'string' || key.length < 8 || key.length > 100) {
      return { http: 400, ok: false, code: 'IDEMPOTENCY_KEY_REQUIRED', message: 'Missing idempotency key.' };
    }
    const user = state.users.find(u => u.id === userId && u.role === 'patient' && u.status === 'active');
    if (!user) {
      return { http: 403, ok: false, code: 'FORBIDDEN', message: 'Only patient accounts can book.' };
    }
    const reqHash = sha256(`${body.serviceId || ''}|${body.doctorId || ''}|${body.startsAt || ''}`);
    const idemKey = `${userId}:book:${key}`;
    const prev = state.idempotencyRecords.get(idemKey);
    if (prev) {
      if (prev.requestHash !== reqHash) {
        return { http: 409, ok: false, code: 'IDEMPOTENCY_CONFLICT', message: 'This request key was already used with different data.' };
      }
      return { ...prev.result, replayed: true };
    }

    const startMs = parseTimestamp(body.startsAt);
    const err = checkSlot(body.doctorId, body.serviceId, startMs, null, true);
    let result;
    if (err) {
      result = {
        http: err.code === 'SLOT_UNAVAILABLE' ? 409 : 422,
        ok: false,
        code: err.code,
        message: err.message,
      };
    } else {
      const svc = state.services.find(s => s.id === body.serviceId);
      const appt = {
        id: crypto.randomUUID(),
        patientId: userId,
        doctorId: body.doctorId,
        serviceId: body.serviceId,
        startsAtMs: startMs,
        endsAtMs: startMs + svc.durationMinutes * 60000,
        status: 'pending_calendar_sync',
        source: ['web', 'chat', 'staff'].includes(source) ? source : 'web',
        patientConfirmedAtMs: null,
        syncError: null,
        cancelReason: null,
        completedAtMs: null,
        createdAtMs: now(),
        updatedAtMs: now(),
      };
      state.appointments.push(appt);
      result = {
        http: 202,
        ok: true,
        code: 'PENDING_CALENDAR_SYNC',
        message: 'Booking received. Confirmation follows shortly.',
        data: formatAppt(appt),
      };
    }
    state.idempotencyRecords.set(idemKey, { requestHash: reqHash, result });
    return result;
  }

  function performAppointmentAction(userId, role, body) {
    const action = body.action;
    if (!['cancel', 'reschedule', 'confirm'].includes(action)) {
      return { http: 400, ok: false, code: 'INVALID_ACTION', message: 'Unknown action.' };
    }
    const appt = state.appointments.find(a => a.id === body.appointmentId);
    if (!appt || (role !== 'staff' && appt.patientId !== userId)) {
      return { http: 404, ok: false, code: 'NOT_FOUND', message: 'Appointment not found.' };
    }

    let idemKey = null;
    let reqHash = null;
    if (action === 'cancel' || action === 'reschedule') {
      const key = body.idempotencyKey;
      if (typeof key !== 'string' || key.length < 8 || key.length > 100) {
        return { http: 400, ok: false, code: 'IDEMPOTENCY_KEY_REQUIRED', message: 'Missing idempotency key.' };
      }
      idemKey = `${userId}:${action}:${key}`;
      reqHash = sha256(`${appt.id}|${action}|${body.newStartsAt || ''}`);
      const prev = state.idempotencyRecords.get(idemKey);
      if (prev) {
        if (prev.requestHash !== reqHash) {
          return { http: 409, ok: false, code: 'IDEMPOTENCY_CONFLICT', message: 'This request key was already used with different data.' };
        }
        return { ...prev.result, replayed: true };
      }
    }

    const cur = now();
    const activeStatuses = ['pending_calendar_sync', 'confirmed', 'calendar_sync_failed'];
    let result;

    if (!activeStatuses.includes(appt.status) || appt.startsAtMs <= cur) {
      result = { http: 422, ok: false, code: 'INVALID_STATE', message: 'This appointment can no longer be changed.' };
    } else if (
      (action === 'cancel' || action === 'reschedule') &&
      role !== 'staff' &&
      appt.startsAtMs < cur + state.clinic.cancelCutoffMinutes * 60000
    ) {
      result = {
        http: 422,
        ok: false,
        code: 'CHANGE_CUTOFF',
        message: `Changes are allowed up to ${state.clinic.cancelCutoffMinutes} minutes before the appointment. Please call the clinic.`,
      };
    } else if (action === 'cancel') {
      appt.status = 'cancelled';
      appt.cancelReason = String(body.reason || '').slice(0, 300);
      appt.updatedAtMs = cur;
      result = { http: 202, ok: true, code: 'CANCELLED', message: 'Appointment cancelled.', data: formatAppt(appt) };
    } else if (action === 'reschedule') {
      const newStartMs = parseTimestamp(body.newStartsAt);
      const err = checkSlot(appt.doctorId, appt.serviceId, newStartMs, appt.id, role !== 'staff');
      if (err) {
        result = {
          http: err.code === 'SLOT_UNAVAILABLE' ? 409 : 422,
          ok: false,
          code: err.code,
          message: err.message,
        };
      } else {
        const svc = state.services.find(s => s.id === appt.serviceId);
        appt.startsAtMs = newStartMs;
        appt.endsAtMs = newStartMs + svc.durationMinutes * 60000;
        appt.status = 'pending_calendar_sync';
        appt.patientConfirmedAtMs = null;
        appt.updatedAtMs = cur;
        result = {
          http: 202,
          ok: true,
          code: 'PENDING_CALENDAR_SYNC',
          message: 'Appointment moved. Confirmation follows shortly.',
          data: formatAppt(appt),
        };
      }
    } else {
      if (appt.patientConfirmedAtMs === null) appt.patientConfirmedAtMs = cur;
      appt.updatedAtMs = cur;
      for (const t of state.staffTasks) {
        if (t.appointmentId === appt.id && t.kind === 'no_response' && t.status === 'open') {
          t.status = 'resolved';
          t.resolvedAtMs = cur;
        }
      }
      result = {
        http: 200,
        ok: true,
        code: 'CONFIRMED',
        message: 'Thank you, your attendance is confirmed.',
        data: formatAppt(appt),
      };
    }

    if (idemKey) {
      state.idempotencyRecords.set(idemKey, { requestHash: reqHash, result });
    }
    return result;
  }

  function computeAvailability(serviceId, doctorId, dateStr) {
    const svc = UUID_RE.test(String(serviceId || ''))
      ? state.services.find(s => s.id === serviceId && s.active)
      : null;
    if (!svc) return { http: 422, ok: false, code: 'INVALID_SERVICE', message: 'Please choose a valid service.' };

    const docIdStr = String(doctorId || '').trim();
    if (docIdStr !== '' && !UUID_RE.test(docIdStr)) {
      return { http: 422, ok: false, code: 'INVALID_DOCTOR', message: 'Invalid doctor.' };
    }

    const parsedDate = parseStrictDate(dateStr);
    if (!parsedDate) return { http: 422, ok: false, code: 'INVALID_DATE', message: 'Date must be YYYY-MM-DD.' };

    const todayStr = getTzParts(now(), state.clinic.timezone).dateStr;
    if (dateStr < todayStr) {
      return { http: 422, ok: false, code: 'DATE_IN_PAST', message: 'The selected date is in the past.' };
    }
    const maxStr = addDaysToDateStr(todayStr, state.clinic.maxDaysAhead);
    if (dateStr > maxStr) {
      return { http: 422, ok: false, code: 'TOO_FAR', message: 'Date is too far ahead.' };
    }

    const probeMs = localDateTimeToUtcMs(dateStr, '12:00', state.clinic.timezone);
    const weekday = getTzParts(probeMs, state.clinic.timezone).weekday;
    const slotStep = state.clinic.slotMinutes;
    const slots = [];

    const doctors = state.doctors.filter(d =>
      d.active &&
      (!docIdStr || d.id === docIdStr) &&
      state.doctorServices.some(ds => ds.doctorId === d.id && ds.serviceId === svc.id)
    );

    for (const d of doctors) {
      const whs = d.workingHours.filter(w => w.weekday === weekday);
      for (const w of whs) {
        const startMin = timeToMinutes(w.start);
        const endMin = timeToMinutes(w.end);
        for (let m = startMin; m + svc.durationMinutes <= endMin; m += slotStep) {
          const hh = String(Math.floor(m / 60)).padStart(2, '0');
          const mm = String(m % 60).padStart(2, '0');
          const timeStr = `${hh}:${mm}`;
          const stMs = localDateTimeToUtcMs(dateStr, timeStr, state.clinic.timezone);
          if (stMs === null) continue;
          if (checkSlot(d.id, svc.id, stMs, null, true) === null) {
            slots.push({
              doctorId: d.id,
              doctorName: d.fullName,
              startsAt: toIsoUtc(stMs),
              time: timeStr,
            });
          }
        }
      }
    }

    slots.sort((a, b) => a.startsAt.localeCompare(b.startsAt) || a.doctorName.localeCompare(b.doctorName));
    return {
      http: 200,
      ok: true,
      code: 'OK',
      message: 'OK',
      data: {
        date: dateStr,
        serviceId: svc.id,
        durationMinutes: svc.durationMinutes,
        slots,
      },
    };
  }

  function createTask(kind, details, extra = {}) {
    const task = {
      id: state.nextTaskId++,
      kind,
      details: String(details || '').slice(0, 1000),
      status: 'open',
      createdAtMs: now(),
      resolvedAtMs: null,
      resolvedBy: null,
      appointmentId: extra.appointmentId || null,
      userId: extra.userId || null,
      chatSessionId: extra.chatSessionId || null,
    };
    state.staffTasks.push(task);
    return task;
  }

  function handleChat(req, res, body) {
    const origin = req.headers.origin || '';
    if (!isOriginAllowed(origin)) {
      return sendJson(res, 403, {
        success: false,
        data: null,
        error: { code: 'BAD_ORIGIN', message: 'Request origin not allowed.' },
      });
    }

    // Optional cookie auth: only patient binds userId
    let userId = null;
    let userName = null;
    const token = extractSid(req);
    if (token) {
      const s = state.sessions.get(sha256(token));
      const cur = now();
      if (s && s.revokedAtMs === null && s.expiresAtMs >= cur && s.lastSeenAtMs >= cur - state.clinic.sessionIdleHours * 3600000) {
        const u = state.users.find(x => x.id === s.userId && x.status === 'active');
        if (u && u.role === 'patient') {
          userId = u.id;
          userName = u.fullName;
          s.lastSeenAtMs = cur;
        }
      }
    }

    const reqSid = typeof body.chatSessionId === 'string' && UUID_RE.test(body.chatSessionId) ? body.chatSessionId : null;
    let cs = reqSid ? state.chatSessions.get(reqSid) : null;
    if (!cs || (cs.userId !== null && cs.userId !== userId)) {
      cs = {
        id: crypto.randomUUID(),
        userId,
        lastSeenAtMs: now(),
        pendingAction: null,
        pendingActionId: null,
        pendingActionExpiresMs: null,
      };
      state.chatSessions.set(cs.id, cs);
    } else {
      if (cs.userId === null && userId !== null) cs.userId = userId;
      cs.lastSeenAtMs = now();
    }

    const loggedIn = userId !== null;
    const replyOk = (payload) => sendJson(res, 200, { success: true, data: payload, error: null });

    // Confirm / Reject mode
    if (body.actionId) {
      const actionId = String(body.actionId);
      const decision = body.decision === 'reject' ? 'reject' : 'confirm';
      let r;
      if (!cs.pendingActionId || cs.pendingActionId !== actionId) {
        r = { ok: false, http: 404, code: 'NO_PENDING_ACTION', message: 'There is nothing waiting for confirmation.', data: null };
      } else if (cs.userId !== userId) {
        r = { ok: false, http: 403, code: 'FORBIDDEN', message: 'Not your conversation.', data: null };
      } else {
        const pa = cs.pendingAction;
        const expiresMs = cs.pendingActionExpiresMs;
        cs.pendingAction = null;
        cs.pendingActionId = null;
        cs.pendingActionExpiresMs = null;

        if (expiresMs < now()) {
          r = { ok: false, http: 410, code: 'ACTION_EXPIRED', message: 'That request expired. Please ask again.', data: null };
        } else if (decision === 'reject') {
          r = { ok: true, http: 200, code: 'ACTION_DISCARDED', message: 'OK, nothing was changed.', data: null };
        } else if (pa.type === 'book') {
          r = performBook(cs.userId, {
            serviceId: pa.serviceId,
            doctorId: pa.doctorId,
            startsAt: pa.startsAt,
            idempotencyKey: actionId,
          }, 'chat');
        } else {
          r = performAppointmentAction(cs.userId, 'patient', {
            appointmentId: pa.appointmentId,
            action: pa.type,
            newStartsAt: pa.newStartsAt,
            reason: 'via chat',
            idempotencyKey: actionId,
          });
        }
      }

      const appt = r.data || null;
      let reply;
      if (r.code === 'ACTION_DISCARDED') {
        reply = 'OK, nothing was changed. How else can I help?';
      } else if (r.ok) {
        const base = r.code === 'CONFIRMED' ? r.message : `Done. ${r.message}`;
        const detail = appt && appt.startsLocal ? ` (${appt.serviceName}, ${appt.doctorName}, ${appt.startsLocal})` : '';
        reply = `${base}${detail} You will receive an e-mail shortly.`;
      } else {
        reply = `Sorry, that could not be completed: ${r.message}`;
      }

      return replyOk({
        chatSessionId: cs.id,
        loggedIn,
        reply,
        result: { ok: !!r.ok, code: r.code, appointment: appt },
        pendingAction: null,
        urgent: false,
      });
    }

    // Message mode: clear previous unconfirmed pending action
    cs.pendingAction = null;
    cs.pendingActionId = null;
    cs.pendingActionExpiresMs = null;

    const msg = String(body.message || '').trim().slice(0, 1000);
    if (!msg) {
      return replyOk({
        chatSessionId: cs.id,
        loggedIn,
        reply: 'Hello! I can help you book, cancel or reschedule appointments and answer questions about prices, opening hours and preparation. مرحباً! أقدر أساعدك في الحجز والأسعار والمواعيد.',
        pendingAction: null,
        urgent: false,
      });
    }

    const lower = msg.toLowerCase();
    if (URGENT_KEYWORDS.some(k => lower.includes(k))) {
      createTask('urgent_message', msg, { userId, chatSessionId: cs.id });
      return replyOk({
        chatSessionId: cs.id,
        loggedIn,
        reply: `${state.clinic.emergencyMessage} (Emergency number: ${state.clinic.emergencyNumber})`,
        pendingAction: null,
        urgent: true,
      });
    }

    if (MEDICAL_KEYWORDS.some(k => lower.includes(k))) {
      createTask('handover', `Medical question deflection: ${msg}`, { userId, chatSessionId: cs.id });
      return replyOk({
        chatSessionId: cs.id,
        loggedIn,
        reply: 'I cannot provide medical advice, diagnoses, or medication recommendations. I have notified our clinic staff so a team member can assist you, or you can book a consultation.',
        pendingAction: null,
        urgent: false,
      });
    }

    if (HANDOVER_KEYWORDS.some(k => lower.includes(k))) {
      createTask('handover', msg, { userId, chatSessionId: cs.id });
      return replyOk({
        chatSessionId: cs.id,
        loggedIn,
        reply: `I have forwarded your request to our reception staff (${state.clinic.phone}). They will follow up with you shortly.`,
        pendingAction: null,
        urgent: false,
      });
    }

    // Explicit structured or natural-language booking/change proposal
    const bookCmd = /^book\s+([0-9a-f-]+)\s+([0-9a-f-]+)\s+(\S+)/i.exec(msg);
    const wantsBook = bookCmd || /\b(book|schedule|reserve)\b|احجز|حجز موعد/i.test(lower);
    const wantsCancel = /\bcancel\b|إلغاء|الغاء/i.test(lower);
    const wantsReschedule = /\breschedule\b|\bmove\b|تعديل|تغيير موعد/i.test(lower);

    if (wantsBook || wantsCancel || wantsReschedule) {
      if (!loggedIn) {
        return replyOk({
          chatSessionId: cs.id,
          loggedIn: false,
          reply: 'Please log in or register first so I can prepare a booking or appointment change for you. (NOT_AUTHENTICATED)',
          pendingAction: null,
          urgent: false,
        });
      }

      if (wantsBook) {
        let svcId = bookCmd ? bookCmd[1] : null;
        let docId = bookCmd ? bookCmd[2] : null;
        let startsAt = bookCmd ? bookCmd[3] : null;

        if (!svcId) {
          const matchedSvc = state.services.find(s => s.active && lower.includes(s.name.toLowerCase())) ||
            state.services.find(s => s.active);
          if (matchedSvc) {
            svcId = matchedSvc.id;
            const todayStr = getTzParts(now(), state.clinic.timezone).dateStr;
            for (let d = 1; d <= 7 && !startsAt; d++) {
              const av = computeAvailability(svcId, '', addDaysToDateStr(todayStr, d));
              if (av.ok && av.data.slots.length > 0) {
                docId = av.data.slots[0].doctorId;
                startsAt = av.data.slots[0].startsAt;
              }
            }
          }
        }

        const startMs = parseTimestamp(startsAt);
        const err = checkSlot(docId, svcId, startMs, null, true);
        if (err) {
          return replyOk({
            chatSessionId: cs.id,
            loggedIn: true,
            reply: `I could not prepare that booking: ${err.message}`,
            pendingAction: null,
            urgent: false,
          });
        }
        const s = state.services.find(x => x.id === svcId);
        const d = state.doctors.find(x => x.id === docId);
        const actionId = crypto.randomUUID();
        const summary = `Book ${s.name} with ${d.fullName} on ${formatLocal(startMs, state.clinic.timezone)} (${s.price} ${s.currency}).`;
        cs.pendingActionId = actionId;
        cs.pendingActionExpiresMs = now() + 15 * 60000;
        cs.pendingAction = { type: 'book', serviceId: s.id, doctorId: d.id, startsAt: toIsoUtc(startMs), summary };
        return replyOk({
          chatSessionId: cs.id,
          loggedIn: true,
          reply: `PROPOSAL READY: ${summary} Please press Confirm to book.`,
          pendingAction: { actionId, summary, type: 'book' },
          urgent: false,
        });
      }

      // Cancel or Reschedule upcoming appointment
      const upcoming = state.appointments
        .filter(a => a.patientId === userId && ['pending_calendar_sync', 'confirmed', 'calendar_sync_failed'].includes(a.status) && a.startsAtMs > now())
        .sort((a, b) => a.startsAtMs - b.startsAtMs);

      if (!upcoming.length) {
        return replyOk({
          chatSessionId: cs.id,
          loggedIn: true,
          reply: 'You do not have any upcoming appointments to modify.',
          pendingAction: null,
          urgent: false,
        });
      }

      const target = upcoming[0];
      const s = state.services.find(x => x.id === target.serviceId);
      const actionId = crypto.randomUUID();
      if (wantsCancel) {
        const summary = `Cancel your ${s.name} appointment on ${formatLocal(target.startsAtMs, state.clinic.timezone)}.`;
        cs.pendingActionId = actionId;
        cs.pendingActionExpiresMs = now() + 15 * 60000;
        cs.pendingAction = { type: 'cancel', appointmentId: target.id, summary };
        return replyOk({
          chatSessionId: cs.id,
          loggedIn: true,
          reply: `PROPOSAL READY: ${summary} Please press Confirm to proceed.`,
          pendingAction: { actionId, summary, type: 'cancel' },
          urgent: false,
        });
      } else {
        const todayStr = getTzParts(now(), state.clinic.timezone).dateStr;
        let newStartsAt = null;
        for (let d = 1; d <= 10 && !newStartsAt; d++) {
          const av = computeAvailability(target.serviceId, target.doctorId, addDaysToDateStr(todayStr, d));
          if (av.ok) {
            const alt = av.data.slots.find(sl => sl.startsAt !== toIsoUtc(target.startsAtMs));
            if (alt) newStartsAt = alt.startsAt;
          }
        }
        if (!newStartsAt) {
          return replyOk({
            chatSessionId: cs.id,
            loggedIn: true,
            reply: 'No alternative slots are available right now for rescheduling.',
            pendingAction: null,
            urgent: false,
          });
        }
        const newMs = parseTimestamp(newStartsAt);
        const summary = `Move your ${s.name} appointment from ${formatLocal(target.startsAtMs, state.clinic.timezone)} to ${formatLocal(newMs, state.clinic.timezone)}.`;
        cs.pendingActionId = actionId;
        cs.pendingActionExpiresMs = now() + 15 * 60000;
        cs.pendingAction = { type: 'reschedule', appointmentId: target.id, newStartsAt, summary };
        return replyOk({
          chatSessionId: cs.id,
          loggedIn: true,
          reply: `PROPOSAL READY: ${summary} Please press Confirm to reschedule.`,
          pendingAction: { actionId, summary, type: 'reschedule' },
          urgent: false,
        });
      }
    }

    // FAQ & Clinic Info matching
    if (/hour|open|time|close|مواعيد|ساعات|يفتح/i.test(lower)) {
      return replyOk({
        chatSessionId: cs.id,
        loggedIn,
        reply: `Our opening hours are: ${state.clinic.openingHours}.`,
        pendingAction: null,
        urgent: false,
      });
    }
    if (/where|address|location|map|parking|عنوان|فين|موقع/i.test(lower)) {
      return replyOk({
        chatSessionId: cs.id,
        loggedIn,
        reply: `We are located at ${state.clinic.address}. Parking is available on the side street.`,
        pendingAction: null,
        urgent: false,
      });
    }
    if (/price|cost|much|fee|pay|cash|card|سعر|أسعار|تكلفة|كشف|دفع/i.test(lower)) {
      const prices = state.services.filter(s => s.active).map(s => `${s.name}: ${s.price} ${s.currency}`).join(', ');
      return replyOk({
        chatSessionId: cs.id,
        loggedIn,
        reply: `Our prices: ${prices}. We accept cash and cards at the reception.`,
        pendingAction: null,
        urgent: false,
      });
    }
    if (/prep|prepare|before|تحضير|استعداد/i.test(lower)) {
      const preps = state.services.filter(s => s.active).map(s => `${s.name}: ${s.preparation || 'None'}`).join(' | ');
      return replyOk({
        chatSessionId: cs.id,
        loggedIn,
        reply: `Preparation instructions: ${preps}`,
        pendingAction: null,
        urgent: false,
      });
    }
    if (/doctor|specialty|specialist|دكتور|أطباء|طبيب/i.test(lower)) {
      const docs = state.doctors.filter(d => d.active).map(d => `${d.fullName} (${d.specialty})`).join(', ');
      return replyOk({
        chatSessionId: cs.id,
        loggedIn,
        reply: `Our doctors: ${docs}.`,
        pendingAction: null,
        urgent: false,
      });
    }

    return replyOk({
      chatSessionId: cs.id,
      loggedIn,
      reply: `Hello${userName ? ' ' + userName : ''}! I can help you with opening hours (${state.clinic.openingHours}), service prices, preparation, or booking/changing an appointment.`,
      pendingAction: null,
      urgent: false,
    });
  }

  function handleAdmin(req, res, body) {
    const auth = authorize(req, 'staff');
    if (!auth.ok) return sendStd(res, auth.http, false, auth.code, auth.message);

    const op = body.op;
    const cur = now();
    const tz = state.clinic.timezone;

    if (op === 'dashboard') {
      const todayStr = getTzParts(cur, tz).dateStr;
      const activeSt = ['pending_calendar_sync', 'confirmed', 'calendar_sync_failed'];
      const recentFb = state.feedback.filter(f => f.submittedAtMs > cur - 30 * 86400000);
      const avg = recentFb.length
        ? Math.round((recentFb.reduce((s, f) => s + f.rating, 0) / recentFb.length) * 100) / 100
        : null;
      return sendStd(res, 200, true, 'OK', 'OK', {
        todayAppointments: state.appointments.filter(a => getTzParts(a.startsAtMs, tz).dateStr === todayStr && a.status !== 'cancelled').length,
        upcomingUnconfirmed: state.appointments.filter(a => a.startsAtMs > cur && a.patientConfirmedAtMs === null && activeSt.includes(a.status)).length,
        pendingSync: state.appointments.filter(a => a.status === 'pending_calendar_sync').length,
        syncFailed: state.appointments.filter(a => a.status === 'calendar_sync_failed').length,
        cancelledLast7Days: state.appointments.filter(a => a.status === 'cancelled' && a.updatedAtMs > cur - 7 * 86400000).length,
        noShowsLast30Days: state.appointments.filter(a => a.status === 'no_show' && a.startsAtMs > cur - 30 * 86400000).length,
        openTasks: state.staffTasks.filter(t => t.status === 'open').length,
        urgentOpen: state.staffTasks.filter(t => t.status === 'open' && t.kind === 'urgent_message').length,
        avgRating30Days: avg,
      });
    }

    if (op === 'appointments') {
      const dateFilter = String(body.date || '').trim();
      if (dateFilter !== '' && !parseStrictDate(dateFilter)) {
        return sendStd(res, 400, false, 'INVALID_DATE', 'Date must be YYYY-MM-DD.');
      }
      const statusFilter = String(body.status || '').trim();
      const docFilter = String(body.doctorId || '').trim();

      const items = state.appointments
        .filter(a => {
          if (dateFilter && getTzParts(a.startsAtMs, tz).dateStr !== dateFilter) return false;
          if (statusFilter && a.status !== statusFilter) return false;
          if (docFilter) {
            if (!UUID_RE.test(docFilter) || a.doctorId !== docFilter) return false;
          }
          return true;
        })
        .sort((a, b) => a.startsAtMs - b.startsAtMs)
        .slice(0, 300)
        .map(a => {
          const patient = state.users.find(u => u.id === a.patientId) || {};
          return {
            ...formatAppt(a),
            patientName: patient.fullName || '',
            patientEmail: patient.email || '',
            patientPhone: patient.phone || '',
          };
        });
      return sendStd(res, 200, true, 'OK', 'OK', items);
    }

    if (op === 'set_status') {
      if (!['completed', 'no_show'].includes(body.status)) {
        return sendStd(res, 400, false, 'INVALID_STATUS', 'Status must be completed or no_show.');
      }
      const appt = state.appointments.find(a =>
        a.id === body.appointmentId &&
        ['confirmed', 'pending_calendar_sync', 'calendar_sync_failed'].includes(a.status) &&
        a.startsAtMs <= cur + 3600000
      );
      if (!appt) {
        return sendStd(res, 422, false, 'INVALID_STATE', 'Only active appointments that have started (or start within 1 hour) can be marked.');
      }
      appt.status = body.status;
      if (body.status === 'completed') appt.completedAtMs = cur;
      appt.updatedAtMs = cur;
      return sendStd(res, 200, true, 'OK', 'Status updated.', formatAppt(appt));
    }

    if (op === 'cancel') {
      const r = performAppointmentAction(auth.user.id, 'staff', { ...body, action: 'cancel' });
      return sendStd(res, r.http, r.ok, r.code, r.message, r.data || null);
    }

    if (op === 'tasks') {
      const statusFilter = String(body.status || '').trim() || 'open';
      const items = state.staffTasks
        .filter(t => t.status === statusFilter)
        .sort((a, b) => {
          const ua = a.kind === 'urgent_message' ? 1 : 0;
          const ub = b.kind === 'urgent_message' ? 1 : 0;
          if (ub !== ua) return ub - ua;
          return b.createdAtMs - a.createdAtMs;
        })
        .map(t => {
          const u = t.userId ? state.users.find(x => x.id === t.userId) : null;
          const a = t.appointmentId ? state.appointments.find(x => x.id === t.appointmentId) : null;
          return {
            id: t.id,
            kind: t.kind,
            details: t.details,
            status: t.status,
            createdLocal: formatLocal(t.createdAtMs, tz),
            appointment: a ? formatAppt(a) : null,
            patientName: u ? u.fullName : null,
            patientEmail: u ? u.email : null,
            patientPhone: u ? u.phone : null,
          };
        });
      return sendStd(res, 200, true, 'OK', 'OK', items);
    }

    if (op === 'resolve_task') {
      const tid = Number(body.taskId);
      const t = state.staffTasks.find(x => x.id === tid && x.status === 'open');
      if (!t) {
        return sendStd(res, 404, false, 'NOT_FOUND', 'Task not found or already resolved.');
      }
      t.status = 'resolved';
      t.resolvedAtMs = cur;
      t.resolvedBy = auth.user.id;
      return sendStd(res, 200, true, 'OK', 'Task resolved.', null);
    }

    if (op === 'feedback') {
      const days = Number.isFinite(Number(body.days)) && Number(body.days) > 0 ? Math.floor(Number(body.days)) : 30;
      const fromMs = cur - days * 86400000;
      const windowFb = state.feedback
        .filter(f => f.submittedAtMs >= fromMs)
        .sort((a, b) => b.submittedAtMs - a.submittedAtMs);

      const distribution = { '1': 0, '2': 0, '3': 0, '4': 0, '5': 0 };
      const byServiceMap = new Map();
      const lowRatingComments = [];

      for (const f of windowFb) {
        distribution[String(f.rating)] = (distribution[String(f.rating)] || 0) + 1;
        const appt = state.appointments.find(a => a.id === f.appointmentId);
        const svc = appt ? state.services.find(s => s.id === appt.serviceId) : null;
        const svcName = svc ? svc.name : 'General Consultation';
        if (!byServiceMap.has(svcName)) byServiceMap.set(svcName, { service: svcName, sum: 0, responses: 0 });
        const entry = byServiceMap.get(svcName);
        entry.sum += f.rating;
        entry.responses += 1;

        if (f.rating <= 2 && f.comment && lowRatingComments.length < 10) {
          lowRatingComments.push({ rating: f.rating, service: svcName, comment: f.comment });
        }
      }

      const byService = Array.from(byServiceMap.values())
        .sort((a, b) => a.service.localeCompare(b.service))
        .map(x => ({ service: x.service, responses: x.responses, avg: Math.round((x.sum / x.responses) * 100) / 100 }));

      const apptWindow = state.appointments.filter(a => a.startsAtMs >= fromMs && a.startsAtMs < cur);
      let apptSummary = null;
      if (apptWindow.length > 0) {
        apptSummary = {};
        for (const a of apptWindow) {
          apptSummary[a.status] = (apptSummary[a.status] || 0) + 1;
        }
      }

      const avg = windowFb.length
        ? Math.round((windowFb.reduce((s, f) => s + f.rating, 0) / windowFb.length) * 100) / 100
        : null;

      const items = windowFb.map(f => {
        const appt = state.appointments.find(a => a.id === f.appointmentId);
        const svc = appt ? state.services.find(s => s.id === appt.serviceId) : null;
        const doc = appt ? state.doctors.find(d => d.id === appt.doctorId) : null;
        return {
          rating: f.rating,
          comment: f.comment || '',
          submittedLocal: formatLocal(f.submittedAtMs, tz),
          serviceName: svc ? svc.name : '',
          doctorName: doc ? doc.fullName : '',
        };
      });

      return sendStd(res, 200, true, 'OK', 'OK', {
        summary: {
          clinicName: state.clinic.name,
          managerEmail: state.clinic.managerEmail,
          from: formatDayMonthYear(fromMs, tz),
          to: formatDayMonthYear(cur, tz),
          responses: windowFb.length,
          averageRating: avg,
          distribution,
          byService,
          lowRatingComments,
          appointments: apptSummary,
        },
        items,
      });
    }

    if (op === 'catalog') {
      const doctors = [...state.doctors]
        .sort((a, b) => a.fullName.localeCompare(b.fullName))
        .map(d => ({
          id: d.id,
          fullName: d.fullName,
          specialty: d.specialty,
          bio: d.bio,
          active: d.active,
          serviceIds: state.doctorServices.filter(ds => ds.doctorId === d.id).map(ds => ds.serviceId),
          workingHours: [...d.workingHours].sort((a, b) => a.weekday - b.weekday || a.start.localeCompare(b.start)),
        }));
      const services = [...state.services]
        .sort((a, b) => a.name.localeCompare(b.name))
        .map(s => ({ ...s }));
      return sendStd(res, 200, true, 'OK', 'OK', { doctors, services });
    }

    if (op === 'upsert_doctor') {
      const fullName = String(body.fullName || '').trim();
      if (fullName.length < 2) {
        return sendStd(res, 400, false, 'INVALID_NAME', 'Doctor name is required.');
      }
      const docId = UUID_RE.test(String(body.id || '')) ? String(body.id) : null;
      let doc;
      if (!docId) {
        doc = {
          id: crypto.randomUUID(),
          fullName,
          specialty: String(body.specialty || ''),
          bio: String(body.bio || ''),
          active: body.active !== undefined ? !!body.active : true,
          workingHours: Array.isArray(body.workingHours) && body.workingHours.length
            ? body.workingHours
            : [0, 1, 2, 3, 4].map(w => ({ weekday: w, start: '09:00', end: '17:00' })),
        };
        state.doctors.push(doc);
      } else {
        doc = state.doctors.find(d => d.id === docId);
        if (!doc) return sendStd(res, 404, false, 'NOT_FOUND', 'Doctor not found.');
        doc.fullName = fullName;
        doc.specialty = String(body.specialty || '');
        doc.bio = String(body.bio || '');
        doc.active = body.active !== undefined ? !!body.active : true;
        if (Array.isArray(body.workingHours)) doc.workingHours = body.workingHours;
      }
      if (Array.isArray(body.serviceIds)) {
        state.doctorServices = state.doctorServices.filter(ds => ds.doctorId !== doc.id);
        const validSvcIds = new Set(state.services.map(s => s.id));
        for (const sid of new Set(body.serviceIds)) {
          if (validSvcIds.has(sid)) state.doctorServices.push({ doctorId: doc.id, serviceId: sid });
        }
      }
      return sendStd(res, 200, true, 'OK', 'Doctor saved.', { id: doc.id });
    }

    if (op === 'upsert_service') {
      const name = String(body.name || '').trim();
      if (name.length < 2) {
        return sendStd(res, 400, false, 'INVALID_NAME', 'Service name is required.');
      }
      const price = Number(body.price);
      const duration = Number(body.durationMinutes);
      if (!Number.isFinite(price) || price < 0 || !Number.isInteger(duration) || duration < 5 || duration > 480) {
        return sendStd(res, 400, false, 'INVALID_SERVICE', 'Check price (>= 0) and duration (5-480 minutes).');
      }
      const svcId = UUID_RE.test(String(body.id || '')) ? String(body.id) : null;
      const dup = state.services.some(s => s.name.toLowerCase() === name.toLowerCase() && s.id !== svcId);
      if (dup) {
        return sendStd(res, 409, false, 'DUPLICATE_NAME', 'A service with this name exists.');
      }
      let svc;
      if (!svcId) {
        svc = {
          id: crypto.randomUUID(),
          name,
          description: String(body.description || ''),
          price,
          currency: String(body.currency || 'EGP'),
          durationMinutes: duration,
          preparation: String(body.preparation || ''),
          active: body.active !== undefined ? !!body.active : true,
        };
        state.services.push(svc);
      } else {
        svc = state.services.find(s => s.id === svcId);
        if (!svc) return sendStd(res, 404, false, 'NOT_FOUND', 'Service not found.');
        svc.name = name;
        svc.description = String(body.description || '');
        svc.price = price;
        svc.durationMinutes = duration;
        svc.preparation = String(body.preparation || '');
        svc.active = body.active !== undefined ? !!body.active : true;
      }
      return sendStd(res, 200, true, 'OK', 'Service saved.', { id: svc.id });
    }

    return sendStd(res, 400, false, 'INVALID_OP', 'Unknown admin operation.');
  }

  function applySeedPatch(patch) {
    if (!patch || typeof patch !== 'object') return;
    if (patch.clinic && typeof patch.clinic === 'object') {
      Object.assign(state.clinic, patch.clinic);
    }
    if (Array.isArray(patch.users)) {
      for (const u of patch.users) {
        const userObj = {
          id: u.id || crypto.randomUUID(),
          email: String(u.email).trim().toLowerCase(),
          fullName: u.fullName || 'Seeded User',
          phone: u.phone || '',
          passwordHash: u.password ? hashPassword(u.password) : (u.passwordHash || hashPassword('Password#123')),
          role: u.role || 'patient',
          status: u.status || 'active',
          consentAt: now(),
          createdAt: now(),
          updatedAt: now(),
        };
        const idx = state.users.findIndex(x => x.id === userObj.id || x.email === userObj.email);
        if (idx >= 0) state.users[idx] = userObj;
        else state.users.push(userObj);
      }
    }
    if (Array.isArray(patch.blockedPeriods)) {
      for (const b of patch.blockedPeriods) {
        state.blockedPeriods.push({
          id: b.id || crypto.randomUUID(),
          doctorId: b.doctorId !== undefined ? b.doctorId : null,
          startsAtMs: typeof b.startsAtMs === 'number' ? b.startsAtMs : parseTimestamp(b.startsAt),
          endsAtMs: typeof b.endsAtMs === 'number' ? b.endsAtMs : parseTimestamp(b.endsAt),
          reason: b.reason || 'Blocked',
        });
      }
    }
    if (Array.isArray(patch.appointments)) {
      for (const a of patch.appointments) {
        const startsAtMs = typeof a.startsAtMs === 'number' ? a.startsAtMs : parseTimestamp(a.startsAt);
        const svc = state.services.find(s => s.id === a.serviceId);
        const dur = svc ? svc.durationMinutes : 30;
        const endsAtMs = typeof a.endsAtMs === 'number' ? a.endsAtMs : (a.endsAt ? parseTimestamp(a.endsAt) : startsAtMs + dur * 60000);
        const patient = a.patientId
          ? state.users.find(u => u.id === a.patientId)
          : state.users.find(u => u.email === (a.patientEmail || 'patient@clinic.local'));
        const obj = {
          id: a.id || crypto.randomUUID(),
          patientId: patient ? patient.id : state.users[1].id,
          doctorId: a.doctorId || state.doctors[0].id,
          serviceId: a.serviceId || state.services[0].id,
          startsAtMs,
          endsAtMs,
          status: a.status || 'confirmed',
          source: a.source || 'web',
          patientConfirmedAtMs: a.patientConfirmedAtMs ?? (a.patientConfirmed ? now() : null),
          syncError: a.syncError ?? null,
          cancelReason: a.cancelReason ?? null,
          completedAtMs: a.completedAtMs ?? null,
          createdAtMs: a.createdAtMs ?? now(),
          updatedAtMs: a.updatedAtMs ?? now(),
        };
        const idx = state.appointments.findIndex(x => x.id === obj.id);
        if (idx >= 0) state.appointments[idx] = obj;
        else state.appointments.push(obj);
      }
    }
    if (Array.isArray(patch.updateAppointments)) {
      for (const u of patch.updateAppointments) {
        const appt = state.appointments.find(a => a.id === u.id);
        if (appt) {
          if (u.status !== undefined) appt.status = u.status;
          if (u.syncError !== undefined) appt.syncError = u.syncError;
          if (u.cancelReason !== undefined) appt.cancelReason = u.cancelReason;
          if (u.patientConfirmed !== undefined) appt.patientConfirmedAtMs = u.patientConfirmed ? now() : null;
          if (u.startsAt !== undefined) appt.startsAtMs = parseTimestamp(u.startsAt);
          if (u.endsAt !== undefined) appt.endsAtMs = parseTimestamp(u.endsAt);
          appt.updatedAtMs = now();
        }
      }
    }
    if (Array.isArray(patch.tokens)) {
      for (const t of patch.tokens) {
        const rawTok = t.token || newToken();
        const th = sha256(rawTok);
        state.actionTokens.set(th, {
          token: rawTok,
          tokenHash: th,
          kind: t.kind || 'confirm',
          appointmentId: t.appointmentId,
          expiresAtMs: typeof t.expiresAtMs === 'number'
            ? t.expiresAtMs
            : (t.expiresAt ? parseTimestamp(t.expiresAt) : now() + 7 * 86400000),
          usedAtMs: t.usedAtMs !== undefined ? t.usedAtMs : (t.used ? now() : null),
        });
      }
    }
    if (Array.isArray(patch.tasks)) {
      for (const t of patch.tasks) {
        state.staffTasks.push({
          id: t.id || state.nextTaskId++,
          kind: t.kind || 'handover',
          details: t.details || '',
          status: t.status || 'open',
          createdAtMs: t.createdAtMs || now(),
          resolvedAtMs: t.resolvedAtMs || null,
          resolvedBy: t.resolvedBy || null,
          appointmentId: t.appointmentId || null,
          userId: t.userId || null,
          chatSessionId: t.chatSessionId || null,
        });
      }
    }
    if (Array.isArray(patch.feedback)) {
      for (const f of patch.feedback) {
        state.feedback.push({
          id: f.id || crypto.randomUUID(),
          appointmentId: f.appointmentId,
          patientId: f.patientId || state.users[1].id,
          rating: Number(f.rating),
          comment: f.comment || '',
          submittedAtMs: typeof f.submittedAtMs === 'number'
            ? f.submittedAtMs
            : (f.submittedAt ? parseTimestamp(f.submittedAt) : now()),
        });
      }
    }
  }

  function resetState(initialFixtures) {
    state = createInitialState(options);
    if (initialFixtures) applySeedPatch(initialFixtures);
  }

  function seedState(patch) {
    applySeedPatch(patch);
    return getState();
  }

  function setFault(rule) {
    if (rule && rule.clear) {
      state.faults = [];
      return;
    }
    if (rule) state.faults.push(rule);
  }

  function clearFaults() {
    state.faults = [];
  }

  function getState() {
    return {
      clinic: { ...state.clinic },
      doctors: state.doctors.map(d => ({ ...d })),
      services: state.services.map(s => ({ ...s })),
      doctorServices: state.doctorServices.map(ds => ({ ...ds })),
      faqs: state.faqs.map(f => ({ ...f })),
      users: state.users.map(u => ({ id: u.id, email: u.email, fullName: u.fullName, phone: u.phone, role: u.role, status: u.status })),
      appointments: state.appointments.map(a => formatAppt(a)),
      staffTasks: state.staffTasks.map(t => ({ ...t })),
      feedback: state.feedback.map(f => ({ ...f })),
      blockedPeriods: state.blockedPeriods.map(b => ({ ...b })),
      tokens: Array.from(state.actionTokens.values()).map(t => ({
        token: t.token,
        kind: t.kind,
        appointmentId: t.appointmentId,
        used: t.usedAtMs !== null,
        expired: t.expiresAtMs < now(),
      })),
      sessionCount: state.sessions.size,
      faults: [...state.faults],
    };
  }

  const server = http.createServer(async (req, res) => {
    try {
      const urlObj = new URL(req.url, `http://${req.headers.host || '127.0.0.1'}`);
      const pathname = urlObj.pathname;
      const method = (req.method || 'GET').toUpperCase();

      // Test control endpoints (never under /webhook/v1/*)
      if (pathname === '/__test__/reset' && method === 'POST') {
        const { raw } = await readBody(req);
        const body = parseJsonObject(raw);
        resetState(body.fixtures || body.seed || null);
        return sendJson(res, 200, { ok: true, state: getState() });
      }
      if (pathname === '/__test__/state' && method === 'GET') {
        return sendJson(res, 200, { ok: true, state: getState() });
      }
      if (pathname === '/__test__/seed' && method === 'POST') {
        const { raw } = await readBody(req);
        const body = parseJsonObject(raw);
        const nextState = seedState(body);
        return sendJson(res, 200, { ok: true, state: nextState });
      }
      if (pathname === '/__test__/fault' && method === 'POST') {
        const { raw } = await readBody(req);
        const body = parseJsonObject(raw);
        if (body.action === 'clear' || body.clear) {
          clearFaults();
        } else {
          setFault(body.rule || body);
        }
        return sendJson(res, 200, { ok: true, faults: state.faults });
      }

      if (!pathname.startsWith('/webhook/v1/')) {
        return sendJson(res, 404, { success: false, data: null, error: { code: 'NOT_FOUND', message: 'Not found.' } });
      }

      // WF-01: GET /webhook/v1/public/info
      if (pathname === '/webhook/v1/public/info' && method === 'GET') {
        const fault = checkFault(pathname, method, null);
        if (fault) return sendStd(res, fault.status || 500, false, fault.code || 'FAULT', fault.message || 'Simulated fault');
        const activeDocs = state.doctors.filter(d => d.active);
        const activeDocIds = new Set(activeDocs.map(d => d.id));
        const services = state.services
          .filter(s => s.active)
          .sort((a, b) => a.name.localeCompare(b.name))
          .map(s => ({
            id: s.id,
            name: s.name,
            description: s.description,
            price: s.price,
            currency: s.currency,
            durationMinutes: s.durationMinutes,
            preparation: s.preparation,
            doctorIds: state.doctorServices
              .filter(ds => ds.serviceId === s.id && activeDocIds.has(ds.doctorId))
              .map(ds => ds.doctorId),
          }));
        const doctors = activeDocs
          .sort((a, b) => a.fullName.localeCompare(b.fullName))
          .map(d => ({
            id: d.id,
            fullName: d.fullName,
            specialty: d.specialty,
            bio: d.bio,
            serviceIds: state.doctorServices.filter(ds => ds.doctorId === d.id).map(ds => ds.serviceId),
          }));
        const faqs = state.faqs
          .filter(f => f.published)
          .sort((a, b) => a.sortOrder - b.sortOrder)
          .map(f => ({ question: f.question, answer: f.answer, category: f.category }));
        return sendStd(res, 200, true, 'OK', 'OK', {
          clinic: {
            name: state.clinic.name,
            address: state.clinic.address,
            phone: state.clinic.phone,
            email: state.clinic.email,
            mapUrl: state.clinic.mapUrl,
            openingHours: state.clinic.openingHours,
            policies: state.clinic.policies,
            timezone: state.clinic.timezone,
            emergencyNumber: state.clinic.emergencyNumber,
          },
          services,
          doctors,
          faqs,
        });
      }

      // WF-02: GET /webhook/v1/public/availability
      if (pathname === '/webhook/v1/public/availability' && method === 'GET') {
        const fault = checkFault(pathname, method, null);
        if (fault) return sendStd(res, fault.status || 500, false, fault.code || 'FAULT', fault.message || 'Simulated fault');
        const serviceId = urlObj.searchParams.get('serviceId') || '';
        const doctorId = urlObj.searchParams.get('doctorId') || '';
        const dateStr = urlObj.searchParams.get('date') || '';
        const av = computeAvailability(serviceId, doctorId, dateStr);
        return sendStd(res, av.http, av.ok, av.code, av.message, av.data || null);
      }

      // All remaining WF-03..WF-11 endpoints are POST
      if (method !== 'POST') {
        return sendStd(res, 405, false, 'METHOD_NOT_ALLOWED', 'Method not allowed.');
      }

      const { raw, byteLength } = await readBody(req);
      const isChat = pathname === '/webhook/v1/chat/message';
      const body = parseJsonObject(raw);

      if (!isChat && (byteLength > 20000 || JSON.stringify(body).length > 20000)) {
        return sendStd(res, 500, false, 'PAYLOAD_TOO_LARGE', 'Request body exceeds 20000 bytes.');
      }

      const fault = checkFault(pathname, method, body);
      if (fault) {
        if (isChat) {
          return sendJson(res, fault.status || 500, {
            success: false,
            data: null,
            error: { code: fault.code || 'FAULT', message: fault.message || 'Simulated fault' },
          });
        }
        return sendStd(res, fault.status || 500, false, fault.code || 'FAULT', fault.message || 'Simulated fault');
      }

      // WF-03: POST /webhook/v1/auth/register
      if (pathname === '/webhook/v1/auth/register') {
        const origin = req.headers.origin || '';
        if (!isOriginAllowed(origin)) {
          return sendAuthEnv(res, 403, false, 'BAD_ORIGIN', 'Request origin not allowed.');
        }
        const email = String(body.email || '').trim().toLowerCase();
        const pw = typeof body.password === 'string' ? body.password : '';
        const fullName = String(body.fullName || '').trim();
        const phone = String(body.phone || '').trim();

        if (!email || !EMAIL_RE.test(email) || email.length > 200) {
          return sendAuthEnv(res, 400, false, 'INVALID_EMAIL', 'Please enter a valid email address.');
        }
        if (pw.length < 8 || Buffer.byteLength(pw, 'utf8') > 72) {
          return sendAuthEnv(res, 400, false, 'INVALID_PASSWORD', 'Password must be 8-72 characters.');
        }
        if (fullName.length < 2 || fullName.length > 100) {
          return sendAuthEnv(res, 400, false, 'INVALID_NAME', 'Please enter your full name.');
        }
        if (!PHONE_RE.test(phone)) {
          return sendAuthEnv(res, 400, false, 'INVALID_PHONE', 'Please enter a valid phone number.');
        }
        if (body.consent !== true) {
          return sendAuthEnv(res, 400, false, 'CONSENT_REQUIRED', 'Please accept the privacy notice.');
        }
        if (state.users.some(u => u.email.toLowerCase() === email)) {
          return sendAuthEnv(res, 409, false, 'EMAIL_TAKEN', 'An account with this email already exists. Please log in.');
        }

        const user = {
          id: crypto.randomUUID(),
          email,
          fullName,
          phone,
          passwordHash: hashPassword(pw),
          role: 'patient', // always forced patient
          status: 'active',
          consentAt: now(),
          createdAt: now(),
          updatedAt: now(),
        };
        state.users.push(user);
        const token = createSession(user.id);
        return sendAuthEnv(
          res,
          201,
          true,
          'REGISTERED',
          'Account created.',
          { id: user.id, fullName: user.fullName, email: user.email, role: 'patient' },
          { 'Set-Cookie': sessionCookie(token) }
        );
      }

      // WF-04: POST /webhook/v1/auth/login
      if (pathname === '/webhook/v1/auth/login') {
        const origin = req.headers.origin || '';
        if (!isOriginAllowed(origin)) {
          return sendAuthEnv(res, 403, false, 'BAD_ORIGIN', 'Request origin not allowed.');
        }
        const email = String(body.email || '').trim().toLowerCase();
        const pw = typeof body.password === 'string' ? body.password : '';
        const cur = now();
        const recentFails = state.loginAttempts.filter(
          a => a.email === email && !a.success && a.attemptedAt > cur - 15 * 60000
        ).length;
        if (recentFails >= 5) {
          return sendAuthEnv(res, 429, false, 'TOO_MANY_ATTEMPTS', 'Too many failed attempts. Try again in 15 minutes.');
        }
        const user = state.users.find(u => u.email.toLowerCase() === email);
        if (!user || user.status !== 'active' || !verifyPassword(pw, user.passwordHash)) {
          state.loginAttempts.push({ email, success: false, attemptedAt: cur });
          return sendAuthEnv(res, 401, false, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
        }
        state.loginAttempts.push({ email, success: true, attemptedAt: cur });
        const token = createSession(user.id);
        return sendAuthEnv(
          res,
          200,
          true,
          'LOGGED_IN',
          'Logged in.',
          { id: user.id, fullName: user.fullName, email: user.email, role: user.role },
          { 'Set-Cookie': sessionCookie(token) }
        );
      }

      // WF-05: POST /webhook/v1/auth/logout
      if (pathname === '/webhook/v1/auth/logout') {
        const token = extractSid(req);
        if (token) {
          const s = state.sessions.get(sha256(token));
          if (s && s.revokedAtMs === null) s.revokedAtMs = now();
        }
        return sendStd(res, 200, true, 'LOGGED_OUT', 'Logged out.', null, { 'Set-Cookie': clearSessionCookie() });
      }

      // WF-06: POST /webhook/v1/me
      if (pathname === '/webhook/v1/me') {
        const auth = authorize(req, 'any');
        if (!auth.ok) return sendStd(res, auth.http, false, auth.code, auth.message);
        const user = auth.user;
        if (body.op === 'update') {
          const fullName = String(body.fullName || '').trim();
          const phone = String(body.phone || '').trim();
          if (fullName.length < 2 || fullName.length > 100) {
            return sendStd(res, 400, false, 'INVALID_NAME', 'Please enter your full name.');
          }
          if (!PHONE_RE.test(phone)) {
            return sendStd(res, 400, false, 'INVALID_PHONE', 'Please enter a valid phone number.');
          }
          user.fullName = fullName;
          user.phone = phone;
          user.updatedAt = now();
        }
        const appts = state.appointments
          .filter(a => a.patientId === user.id)
          .sort((a, b) => b.startsAtMs - a.startsAtMs)
          .map(formatAppt);
        return sendStd(res, 200, true, 'OK', 'OK', {
          user: { id: user.id, fullName: user.fullName, email: user.email, phone: user.phone || '', role: user.role },
          appointments: appts,
        });
      }

      // WF-07: POST /webhook/v1/appointments/book
      if (pathname === '/webhook/v1/appointments/book') {
        const auth = authorize(req, 'patient');
        if (!auth.ok) return sendStd(res, auth.http, false, auth.code, auth.message);
        const r = performBook(auth.user.id, body, 'web');
        const payload = {
          success: !!r.ok,
          data: r.ok ? (r.data || null) : null,
          error: r.ok ? null : { code: r.code, message: r.message },
          meta: { code: r.code, message: r.message },
        };
        if (r.replayed) payload.replayed = true;
        return sendJson(res, r.http, payload);
      }

      // WF-08: POST /webhook/v1/appointments/action
      if (pathname === '/webhook/v1/appointments/action') {
        const auth = authorize(req, 'patient');
        if (!auth.ok) return sendStd(res, auth.http, false, auth.code, auth.message);
        const r = performAppointmentAction(auth.user.id, auth.user.role, body);
        const payload = {
          success: !!r.ok,
          data: r.ok ? (r.data || null) : null,
          error: r.ok ? null : { code: r.code, message: r.message },
          meta: { code: r.code, message: r.message },
        };
        if (r.replayed) payload.replayed = true;
        return sendJson(res, r.http, payload);
      }

      // WF-09: POST /webhook/v1/public/token
      if (pathname === '/webhook/v1/public/token') {
        const rawTok = String(body.token || '');
        const act = body.action || 'peek';
        const t = state.actionTokens.get(sha256(rawTok));
        const cur = now();
        if (!t || t.expiresAtMs < cur) {
          return sendStd(res, 404, false, 'TOKEN_INVALID', 'This link is invalid or has expired.');
        }
        const appt = state.appointments.find(a => a.id === t.appointmentId);
        if (!appt) {
          return sendStd(res, 404, false, 'TOKEN_INVALID', 'This link is invalid or has expired.');
        }

        if (act === 'peek') {
          const obj = formatAppt(appt);
          delete obj.syncError;
          delete obj.cancelReason;
          return sendStd(res, 200, true, 'OK', 'OK', {
            kind: t.kind,
            used: t.usedAtMs !== null,
            appointment: obj,
          });
        }

        if (act === 'confirm' && t.kind === 'confirm') {
          const activeSt = ['pending_calendar_sync', 'confirmed', 'calendar_sync_failed'];
          if (!activeSt.includes(appt.status) || appt.startsAtMs <= cur) {
            return sendStd(res, 422, false, 'INVALID_STATE', 'This appointment can no longer be confirmed.');
          }
          if (t.usedAtMs === null) t.usedAtMs = cur;
          const r = performAppointmentAction(appt.patientId, 'patient', {
            appointmentId: appt.id,
            action: 'confirm',
          });
          return sendStd(res, r.http, r.ok, r.code, r.message, r.data || null);
        }

        if (act === 'feedback' && t.kind === 'feedback') {
          if (t.usedAtMs !== null) {
            return sendStd(res, 409, false, 'ALREADY_SUBMITTED', 'Feedback was already submitted. Thank you!');
          }
          const rating = Number(body.rating);
          if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
            return sendStd(res, 400, false, 'INVALID_RATING', 'Rating must be 1-5.');
          }
          const comment = String(body.comment || '');
          if (comment.length > 1000) {
            return sendStd(res, 400, false, 'COMMENT_TOO_LONG', 'Comment is limited to 1000 characters.');
          }
          if (!state.feedback.some(f => f.appointmentId === appt.id)) {
            state.feedback.push({
              id: crypto.randomUUID(),
              appointmentId: appt.id,
              patientId: appt.patientId,
              rating,
              comment,
              submittedAtMs: cur,
            });
          }
          t.usedAtMs = cur;
          return sendStd(res, 201, true, 'FEEDBACK_SAVED', 'Thank you for your feedback!', null);
        }

        return sendStd(res, 400, false, 'INVALID_ACTION', 'This link cannot be used for that action.');
      }

      // WF-10: POST /webhook/v1/chat/message
      if (pathname === '/webhook/v1/chat/message') {
        return handleChat(req, res, body);
      }

      // WF-11: POST /webhook/v1/admin
      if (pathname === '/webhook/v1/admin') {
        return handleAdmin(req, res, body);
      }

      return sendStd(res, 404, false, 'NOT_FOUND', 'Unknown webhook endpoint.');
    } catch (err) {
      return sendStd(res, 500, false, 'INTERNAL_ERROR', err.message || 'Internal mock server error');
    }
  });

  async function start(port = 0, host = '127.0.0.1') {
    await new Promise((resolve, reject) => {
      server.once('error', reject);
      server.listen(port, host, () => {
        server.removeListener('error', reject);
        const addr = server.address();
        boundPort = addr && typeof addr === 'object' ? addr.port : port;
        resolve();
      });
    });
    return { port: boundPort, host };
  }

  async function stop() {
    if (!server.listening) return;
    await new Promise((resolve) => server.close(() => resolve()));
    boundPort = null;
  }

  function getPort() {
    if (boundPort !== null) return boundPort;
    const addr = server.address();
    return addr && typeof addr === 'object' ? addr.port : null;
  }

  return {
    server,
    start,
    stop,
    resetState,
    seedState,
    setFault,
    clearFaults,
    getState,
    getPort,
  };
}

if (require.main === module) {
  const port = Number(process.env.PORT || 5678);
  const host = process.env.HOST || '127.0.0.1';
  const mock = createMockWebhookServer();
  mock.start(port, host).then(({ port: p, host: h }) => {
    console.log(`Mock webhook server listening on http://${h}:${p} (/webhook/v1/*)`);
  }).catch((err) => {
    console.error('Failed to start mock webhook server:', err);
    process.exit(1);
  });
}

module.exports = {
  createMockWebhookServer,
  createInitialState,
};
