// Floating bilingual AI chat widget -> POST /webhook/v1/chat/message
// Keeps only the opaque chatSessionId in sessionStorage. Proposed changes are shown with
// Confirm / Reject buttons; nothing is booked until the patient presses Confirm.
(function () {
  'use strict';

  const EN_FALLBACK = {
    'chat.title': 'Clinic Assistant',
    'chat.subtitle': 'Booking & Clinic Info',
    'chat.toggle': 'Chat',
    'chat.openAria': 'Open clinic assistant',
    'chat.closeAria': 'Close chat',
    'chat.welcome': 'Hello! I can help you book, cancel or reschedule, and answer questions about prices, hours and preparation. I cannot give medical advice.',
    'chat.welcomeBooking': 'Hi! Need help choosing a slot or understanding your booking status?',
    'chat.welcomePortal': 'Welcome back! How can I help you manage your appointments?',
    'chat.placeholder': 'Type your message...',
    'chat.send': 'Send',
    'chat.disclaimer': 'For administrative and booking help only; does not provide medical advice.',
    'chat.urgentLabel': 'Urgent Alert — Human Support Needed',
    'chat.handoverLabel': 'Handed Over to Clinic Staff',
    'chat.proposalTitle': 'Proposed Change — Confirmation Required',
    'chat.confirm': 'Confirm',
    'chat.reject': 'Reject',
    'chat.qp.services': 'Services & prices?',
    'chat.qp.hours': 'Opening hours?',
    'chat.qp.howBook': 'How do I book?',
    'chat.qp.pending': 'What is pending sync?',
    'chat.qp.prep': 'Visit preparation notes?',
    'chat.qp.nextVisit': 'When is my next visit?',
    'chat.qp.reschedule': 'How to reschedule?',
    'chat.qp.confirm': 'How to confirm attendance?',
  };

  function tr(key) {
    if (window.I18n && typeof window.I18n.t === 'function') return window.I18n.t(key);
    return EN_FALLBACK[key] || key;
  }

  function pageContext() {
    const file = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    if (file === 'book.html') {
      return {
        welcomeKey: 'chat.welcomeBooking',
        chipKeys: ['chat.qp.pending', 'chat.qp.prep', 'chat.qp.hours'],
      };
    }
    if (file === 'my-appointments.html') {
      return {
        welcomeKey: 'chat.welcomePortal',
        chipKeys: ['chat.qp.nextVisit', 'chat.qp.reschedule', 'chat.qp.confirm'],
      };
    }
    return {
      welcomeKey: 'chat.welcome',
      chipKeys: ['chat.qp.services', 'chat.qp.hours', 'chat.qp.howBook', 'chat.qp.prep'],
    };
  }

  const ctx = pageContext();
  const CHAT_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>';
  const CLOSE_SVG = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
  const ALERT_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>';
  const STAFF_SVG = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';

  const box = document.createElement('div');
  box.className = 'chat';
  box.innerHTML = `
    <button type="button" class="chat-toggle" data-testid="chat-toggle" aria-expanded="false" aria-controls="cb-chat-panel" data-i18n-aria="chat.openAria" aria-label="${esc(tr('chat.openAria'))}">
      ${CHAT_SVG}
      <span data-i18n="chat.toggle">${esc(tr('chat.toggle'))}</span>
    </button>
    <div class="chat-panel" id="cb-chat-panel" data-testid="chat-panel" role="dialog" aria-modal="false" aria-labelledby="cb-chat-title" hidden>
      <div class="chat-head">
        <div class="chat-head-info">
          <span class="chat-head-icon">${CHAT_SVG}</span>
          <div>
            <div class="chat-head-title" id="cb-chat-title" data-i18n="chat.title">${esc(tr('chat.title'))}</div>
            <div class="chat-head-sub" data-i18n="chat.subtitle">${esc(tr('chat.subtitle'))}</div>
          </div>
        </div>
        <button type="button" class="link chat-close" data-testid="chat-close" data-i18n-aria="chat.closeAria" aria-label="${esc(tr('chat.closeAria'))}">${CLOSE_SVG}</button>
      </div>
      <div class="chat-chips" data-testid="chat-chips"></div>
      <div class="chat-log" data-testid="chat-log" aria-live="polite"></div>
      <form class="chat-form">
        <input data-testid="chat-input" maxlength="1000" data-i18n-placeholder="chat.placeholder" placeholder="${esc(tr('chat.placeholder'))}" required>
        <button type="submit" data-testid="chat-send" data-i18n="chat.send">${esc(tr('chat.send'))}</button>
      </form>
      <div class="chat-disclaimer" data-testid="chat-disclaimer" data-i18n="chat.disclaimer">${esc(tr('chat.disclaimer'))}</div>
    </div>`;
  document.body.append(box);

  const toggleBtn = $('.chat-toggle', box);
  const panel = $('.chat-panel', box);
  const closeBtn = $('.chat-close', box);
  const chipsBar = $('.chat-chips', box);
  const log = $('.chat-log', box);
  const form = $('.chat-form', box);
  const input = $('input', form);
  const sendBtn = $('button[type="submit"]', form);
  let sid = null;
  try { sid = sessionStorage.getItem('cb_chat') || null; } catch {}
  let busy = false;

  function renderChips() {
    chipsBar.innerHTML = ctx.chipKeys.map(k =>
      `<button type="button" class="chat-chip" data-key="${esc(k)}">${esc(tr(k))}</button>`
    ).join('');
    chipsBar.querySelectorAll('.chat-chip').forEach((btn) => {
      btn.onclick = () => sendMessage(btn.textContent.trim());
    });
  }

  renderChips();

  function add(who, html) {
    const d = document.createElement('div');
    d.className = 'bubble ' + who;
    d.innerHTML = html;
    log.append(d);
    log.scrollTop = log.scrollHeight;
    return d;
  }

  function formatReply(text) {
    return esc(text).replace(/\n/g, '<br>');
  }

  function render(data) {
    if (!data) return;
    if (data.chatSessionId) {
      sid = data.chatSessionId;
      try { sessionStorage.setItem('cb_chat', sid); } catch {}
    }

    let cls = 'bot';
    let prefix = '';
    if (data.urgent) {
      cls += ' urgent';
      prefix = `<div class="chat-alert-badge">${ALERT_SVG}<span>${esc(tr('chat.urgentLabel'))}</span></div>`;
    } else if (data.handover) {
      cls += ' handover';
      prefix = `<div class="chat-alert-badge">${STAFF_SVG}<span>${esc(tr('chat.handoverLabel'))}</span></div>`;
    }

    const b = add(cls, prefix + formatReply(data.reply || ''));

    if (data.result && data.result.ok === false && data.result.message) {
      const errNote = document.createElement('div');
      errNote.className = 'chat-action-error';
      const errMsg = (window.I18n && data.result.code)
        ? window.I18n.errorMessage(data.result.code, data.result.message)
        : data.result.message;
      errNote.textContent = errMsg;
      b.append(errNote);
    }

    if (data.pendingAction) {
      const act = document.createElement('div');
      act.className = 'chat-actions';
      act.innerHTML = `
        <div class="chat-proposal-title">${esc(tr('chat.proposalTitle'))}</div>
        <div class="pending">${esc(data.pendingAction.summary)}</div>
        <div class="chat-action-btns">
          <button type="button" class="btn small" data-d="confirm">${esc(tr('chat.confirm'))}</button>
          <button type="button" class="btn small ghost" data-d="reject">${esc(tr('chat.reject'))}</button>
        </div>`;
      b.append(act);
      act.querySelectorAll('button').forEach((btn) => {
        btn.onclick = async () => {
          if (busy) return;
          busy = true;
          const btns = act.querySelectorAll('button');
          btns.forEach((x) => { x.disabled = true; });
          let r;
          try {
            r = await Api.chat({
              chatSessionId: sid,
              actionId: data.pendingAction.actionId,
              decision: btn.dataset.d,
            });
          } finally {
            busy = false;
          }
          if (r && r.ok && r.data) {
            render(r.data);
          } else {
            add('bot', formatReply((r && r.message) || 'Sorry, something went wrong.'));
            const code = r && r.code;
            if (code !== 'ACTION_EXPIRED' && code !== 'NO_PENDING_ACTION') {
              btns.forEach((x) => { x.disabled = false; });
            }
          }
        };
      });
    }
  }

  function setOpen(open) {
    panel.hidden = !open;
    toggleBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      if (!log.children.length) {
        const welcomeHtml = window.I18n
          ? formatReply(tr(ctx.welcomeKey))
          : 'Hello! I can help you book, cancel or reschedule, and answer questions about prices, hours and preparation. I cannot give medical advice.<br>مرحباً! أقدر أساعدك في الحجز والأسعار والمواعيد.';
        add('bot', welcomeHtml);
      }
      input.focus();
    } else {
      toggleBtn.focus();
    }
  }

  async function sendMessage(text) {
    if (!text || busy) return;
    busy = true;
    add('me', esc(text));
    input.value = '';
    input.disabled = true;
    sendBtn.disabled = true;
    const typing = add('bot typing', '...');
    const r = await Api.chat({ chatSessionId: sid, message: text });
    typing.remove();
    busy = false;
    input.disabled = false;
    sendBtn.disabled = false;
    input.focus();
    if (r.ok && r.data) render(r.data);
    else add('bot', formatReply(r.message || 'Sorry, something went wrong.'));
  }

  toggleBtn.onclick = () => setOpen(panel.hidden);
  closeBtn.onclick = () => setOpen(false);

  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !panel.hidden) {
      e.preventDefault();
      setOpen(false);
    }
  });

  form.onsubmit = async (e) => {
    e.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    await sendMessage(text);
  };

  if (window.I18n) {
    window.I18n.translateDom(box);
  }

  document.addEventListener('cb:langchange', () => {
    if (window.I18n) window.I18n.translateDom(box);
    renderChips();
  });
})();
