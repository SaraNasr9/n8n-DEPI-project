// ---------------------------------------------------------------------------
// assets/js/confirm.js — Dedicated logic for Attendance Confirmation (P08)
// ---------------------------------------------------------------------------
(function () {
  'use strict';

  function tr(key, vars) {
    if (window.I18n && typeof window.I18n.t === 'function') {
      return window.I18n.t(key, vars);
    }
    return key;
  }

  renderLayout('');

  const token = new URLSearchParams(location.search).get('token') || '';
  const msgEl = $('#msg');
  const boxEl = $('#confirmBox');
  const detailsEl = $('#details');
  const confirmBtn = $('#confirmActionBtn');
  const helperText = $('#helperText');

  async function initConfirm() {
    if (!token) {
      if (typeof showMsg === 'function') {
        showMsg(msgEl, tr('confirm.missingToken') || 'رابط التأكيد غير صالح أو يفتقد رمز التحقق (Token). يرجى مراجعة الرابط المرسل في بريدك الإلكتروني.', 'error');
      }
      return;
    }

    const r = await Api.token({ token, action: 'peek' });
    if (!r.ok) {
      if (typeof showMsg === 'function') {
        showMsg(msgEl, r.message || tr('confirm.invalidToken') || 'رابط التأكيد منتهي الصلاحية أو غير صحيح.', 'error');
      }
      return;
    }

    const a = r.data.appointment;
    const badge = typeof statusBadge === 'function' ? statusBadge(a.status) : `<span class="badge">${esc(a.status)}</span>`;

    detailsEl.innerHTML = `
      <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-block-end:var(--space-3);">
        <div>
          <h3 style="margin-bottom:2px;">${esc(a.serviceName)}</h3>
          <span class="muted">${esc(a.doctorName)}</span>
        </div>
        <div>${badge}</div>
      </div>
      <div style="font-size:var(--text-body); margin-block-end:var(--space-2);">
        <b>${tr('booking.dateLabel') || 'الموعد'}:</b> <span dir="ltr">${esc(a.startsLocal)}</span>
      </div>
      ${a.preparation ? `<div class="muted" style="font-size:var(--text-sm);"><b>${tr('service.prepLabel') || 'تعليمات'}:</b> ${esc(a.preparation)}</div>` : ''}
    `;

    boxEl.hidden = false;

    if (a.patientConfirmed) {
      confirmBtn.hidden = true;
      helperText.textContent = tr('confirm.alreadyConfirmed') || 'تم تسجيل تأكيد حضورك مسبقاً. شكراً لك وننتظرك في الموعد!';
      if (typeof showMsg === 'function') {
        showMsg(msgEl, tr('confirm.alreadyConfirmed') || 'تم تسجيل تأكيد حضورك مسبقاً. شكراً لك!', 'success');
      }
    }
  }

  if (confirmBtn) {
    confirmBtn.addEventListener('click', async (e) => {
      if (typeof setBusy === 'function') setBusy(confirmBtn, true, 1);

      const r = await Api.token({ token, action: 'confirm' });
      if (typeof setBusy === 'function') setBusy(confirmBtn, false);

      if (typeof showMsg === 'function') {
        showMsg(msgEl, r.message, r.ok ? 'success' : 'error');
      }

      if (r.ok) {
        confirmBtn.hidden = true;
        helperText.textContent = tr('confirm.successNote') || 'تم تأكيد حضورك بنجاح. نتمنى لك دوام الصحة والعافية.';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', initConfirm);
})();
