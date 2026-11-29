// ---------------------------------------------------------------------------
// api.js - the ONLY place that talks to n8n.
// The website and the webhooks are served from the same origin (reverse proxy),
// so the HttpOnly session cookie is sent automatically ("same-origin").
// The browser never sees the session token, DB credentials or API keys.
// ---------------------------------------------------------------------------
const API_BASE = window.CLINIC_API_BASE || '/webhook/v1';

async function apiCall(method, path, body, query) {
  let url = API_BASE + path;
  if (query) url += '?' + new URLSearchParams(query).toString();
  let res, json;
  try {
    res = await fetch(url, {
      method,
      credentials: 'same-origin',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    const msg = (window.I18n && window.I18n.errorMessage)
      ? window.I18n.errorMessage('NETWORK', 'Cannot reach the server. Check your connection.')
      : 'Cannot reach the server. Check your connection.';
    return { ok: false, status: 0, code: 'NETWORK', message: msg, rawMessage: 'Cannot reach the server. Check your connection.' };
  }
  try { json = await res.json(); } catch { json = null; }
  if (!json) {
    const rawMsg = `Server error (${res.status}).`;
    const msg = (window.I18n && window.I18n.errorMessage)
      ? window.I18n.errorMessage('BAD_RESPONSE', rawMsg)
      : rawMsg;
    return { ok: false, status: res.status, code: 'BAD_RESPONSE', message: msg, rawMessage: rawMsg };
  }
  const ok = !!json.success;
  const code = json.error ? json.error.code : (json.meta ? json.meta.code : null);
  const rawMessage = json.error ? json.error.message : (json.meta ? json.meta.message : '');
  let message = rawMessage;
  if (window.I18n) {
    if (!ok) {
      message = window.I18n.errorMessage(code, rawMessage);
    } else if (code) {
      const successKey = 'success.' + code;
      const localized = window.I18n.t(successKey);
      if (localized !== successKey) message = localized;
    }
  }
  return {
    ok,
    status: res.status,
    data: json.data,
    code,
    message,
    rawMessage,
  };
}

const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));

const Api = {
  publicInfo:   ()            => apiCall('GET', '/public/info'),
  availability: (q)           => apiCall('GET', '/public/availability', null, q),
  register:     (b)           => apiCall('POST', '/auth/register', b),
  login:        (b)           => apiCall('POST', '/auth/login', b),
  logout:       ()            => apiCall('POST', '/auth/logout', {}),
  me:           ()            => apiCall('POST', '/me', { op: 'get' }),
  updateMe:     (b)           => apiCall('POST', '/me', { op: 'update', ...b }),
  // idempotencyKey is created once per user action and re-sent on retries
  book:         (b, key)      => apiCall('POST', '/appointments/book', { ...b, idempotencyKey: key }),
  apptAction:   (b, key)      => apiCall('POST', '/appointments/action', { ...b, idempotencyKey: key || newKey() }),
  token:        (b)           => apiCall('POST', '/public/token', b),
  chat:         (b)           => apiCall('POST', '/chat/message', b),
  admin:        (op, b = {})  => apiCall('POST', '/admin', { op, ...b }),
};

// ------------------------------------------------------------------ UI helpers
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const $ = (sel, root = document) => root.querySelector(sel);

function showMsg(el, text, kind = 'error') {
  if (!el) return;
  el.className = 'msg ' + kind;
  el.textContent = text;
  el.hidden = !text;
  if (text) el.setAttribute('role', kind === 'error' ? 'alert' : 'status');
  else el.removeAttribute('role');
}

function setBusy(btn, busy, label) {
  if (!btn) return;
  btn.disabled = !!busy;
  if (busy) {
    btn.setAttribute('aria-busy', 'true');
    if (label && !btn.dataset.origLabel) {
      btn.dataset.origLabel = btn.textContent;
    }
    if (typeof label === 'string') {
      btn.textContent = label;
    } else if (label) {
      btn.textContent = window.I18n ? window.I18n.t('action.wait') : 'Please wait...';
    }
  } else {
    btn.removeAttribute('aria-busy');
    if (btn.dataset.origLabel !== undefined) {
      btn.textContent = btn.dataset.origLabel;
      delete btn.dataset.origLabel;
    }
  }
}

const DEFAULT_STATUS_LABEL = {
  pending_calendar_sync: 'Pending confirmation',
  confirmed: 'Confirmed',
  calendar_sync_failed: 'Pending - clinic will confirm',
  completed: 'Completed',
  cancelled: 'Cancelled',
  no_show: 'No-show',
};

const STATUS_LABEL = { ...DEFAULT_STATUS_LABEL };

function syncStatusLabels() {
  if (!window.I18n || !window.I18n.statusLabel) return;
  Object.keys(DEFAULT_STATUS_LABEL).forEach((k) => {
    STATUS_LABEL[k] = window.I18n.statusLabel(k);
  });
}

syncStatusLabels();
if (typeof document !== 'undefined') {
  document.addEventListener('cb:langchange', syncStatusLabels);
}

const STATUS_ICONS = {
  pending_calendar_sync: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/></svg>',
  confirmed: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><polyline points="8.5 12.5 11 15 15.5 9.5"/></svg>',
  calendar_sync_failed: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
  completed: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>',
  cancelled: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
  no_show: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="8" y1="12" x2="16" y2="12"/></svg>',
  unknown: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>',
};

function statusBadge(s) {
  const safeStatus = String(s || 'unknown');
  const label = (window.I18n && window.I18n.statusLabel)
    ? window.I18n.statusLabel(safeStatus)
    : (STATUS_LABEL[safeStatus] || safeStatus);
  const icon = STATUS_ICONS[safeStatus] || STATUS_ICONS.unknown;
  return `<span class="badge st-${esc(safeStatus)}" data-status="${esc(safeStatus)}"><span class="badge-ico" aria-hidden="true">${icon}</span><span class="badge-txt">${esc(label)}</span></span>`;
}

const todayLocal = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

function formatClinicTimeOnly(isoStr, fallbackLocal) {
  if (isoStr) {
    const d = new Date(isoStr);
    if (!isNaN(d.getTime())) {
      const parts = new Intl.DateTimeFormat('en-US', {
        timeZone: 'Africa/Cairo',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).formatToParts(d);
      const h = (parts.find(p => p.type === 'hour') || {}).value || '00';
      const m = (parts.find(p => p.type === 'minute') || {}).value || '00';
      const dp = ((parts.find(p => p.type === 'dayPeriod') || {}).value || '').toUpperCase();
      return `${h}:${m} ${dp === 'AM' ? 'ص' : 'م'}`;
    }
  }
  if (fallbackLocal) {
    const match = /(\d{1,2}):(\d{2})/.exec(String(fallbackLocal));
    if (match) {
      const hh = Number(match[1]);
      const h12 = String(hh % 12 === 0 ? 12 : hh % 12).padStart(2, '0');
      return `${h12}:${match[2]} ${hh < 12 ? 'ص' : 'م'}`;
    }
  }
  return '—';
}

function formatClinicDateAr(isoStr) {
  if (!isoStr) return '—';
  const d = new Date(isoStr);
  if (isNaN(d.getTime())) return String(isoStr);
  const days = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const months = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
  }).formatToParts(d);
  const wdMap = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
  const wd = wdMap[(parts.find(p => p.type === 'weekday') || {}).value];
  const day = Number((parts.find(p => p.type === 'day') || {}).value);
  const month = Number((parts.find(p => p.type === 'month') || {}).value);
  const year = (parts.find(p => p.type === 'year') || {}).value;
  return `${days[wd] || ''}، ${day} ${months[month - 1] || ''} ${year}`;
}

function money(p, c) {
  if (p == null || p === '' || !Number.isFinite(Number(p))) return '-';
  const code = c || 'EGP';
  const locale = (window.I18n && window.I18n.getLang && window.I18n.getLang() === 'ar') ? 'ar-EG' : undefined;
  let unit = code;
  if (window.I18n && window.I18n.t) {
    const key = 'unit.currency.' + code;
    const tr = window.I18n.t(key);
    if (tr !== key) unit = tr;
  }
  return `${Number(p).toLocaleString(locale)} ${esc(unit)}`;
}

// session user is remembered only for rendering the menu (no secrets)
const Session = {
  get: () => { try { return JSON.parse(sessionStorage.getItem('cb_user')); } catch { return null; } },
  set: (u) => { try { u ? sessionStorage.setItem('cb_user', JSON.stringify(u)) : sessionStorage.removeItem('cb_user'); } catch {} },
};

if (typeof window !== 'undefined') {
  Object.assign(window, {
    API_BASE, apiCall, newKey, Api, esc, $, showMsg, setBusy,
    STATUS_LABEL, statusBadge, todayLocal, formatClinicTimeOnly, formatClinicDateAr, money, Session,
  });
}
