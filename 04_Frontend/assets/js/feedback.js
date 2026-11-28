// ---------------------------------------------------------------------------
// assets/js/feedback.js — Dedicated logic for Patient Feedback (P09)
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
  const formEl = $('#feedbackForm');
  const contextEl = $('#feedbackContext');
  const starsContainer = $('#stars');
  const ratingLabelEl = $('#ratingLabel');
  const commentEl = $('#commentInput');
  const sendBtn = $('#sendFeedbackBtn');

  let selectedRating = 0;

  const RATING_TEXTS = {
    1: 'feedback.rating1', // سيء جداً / Very poor
    2: 'feedback.rating2', // بحاجة لتحسين / Needs improvement
    3: 'feedback.rating3', // جيد / Good
    4: 'feedback.rating4', // جيد جداً / Very good
    5: 'feedback.rating5', // ممتاز / Excellent
  };

  async function initFeedback() {
    if (!token) {
      if (typeof showMsg === 'function') {
        showMsg(msgEl, tr('feedback.missingToken') || 'رابط التقييم غير صالح أو يفتقد رمز التحقق.', 'error');
      }
      return;
    }

    // Build star buttons
    starsContainer.innerHTML = [1, 2, 3, 4, 5].map(n => `
      <button type="button" class="star-btn" data-rating="${n}" aria-label="${n} من 5 نجوم">★</button>
    `).join('');

    const starBtns = starsContainer.querySelectorAll('.star-btn');

    starBtns.forEach(btn => {
      btn.addEventListener('mouseenter', () => {
        const n = parseInt(btn.dataset.rating, 10);
        updateStarsDisplay(n);
      });

      btn.addEventListener('mouseleave', () => {
        updateStarsDisplay(selectedRating);
      });

      btn.addEventListener('click', () => {
        selectedRating = parseInt(btn.dataset.rating, 10);
        updateStarsDisplay(selectedRating);
        sendBtn.disabled = false;
        const key = RATING_TEXTS[selectedRating];
        ratingLabelEl.textContent = tr(key) || `${selectedRating} / 5`;
      });
    });

    const r = await Api.token({ token, action: 'peek' });
    if (!r.ok) {
      if (typeof showMsg === 'function') {
        showMsg(msgEl, r.message || tr('feedback.invalidToken') || 'رابط التقييم منتهي الصلاحية أو غير صحيح.', 'error');
      }
      return;
    }

    if (r.data.used) {
      if (typeof showMsg === 'function') {
        showMsg(msgEl, tr('feedback.alreadySubmitted') || 'تم استلام تقييمك لهذه الزيارة مسبقاً. شكراً جزيلاً لمشاركتنا رأيك!', 'success');
      }
      return;
    }

    const a = r.data.appointment;
    contextEl.innerHTML = `
      <div style="font-weight:700; color:var(--color-text); margin-block-end:2px;">${esc(a.serviceName)}</div>
      <div class="muted">${esc(a.doctorName)} — <span dir="ltr">${esc(a.startsLocal)}</span></div>
    `;

    formEl.hidden = false;
  }

  function updateStarsDisplay(n) {
    const starBtns = starsContainer.querySelectorAll('.star-btn');
    starBtns.forEach(b => {
      const val = parseInt(b.dataset.rating, 10);
      b.classList.toggle('active', val <= n);
    });
  }

  if (formEl) {
    formEl.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!selectedRating) return;

      if (typeof setBusy === 'function') setBusy(sendBtn, true, 1);

      const comment = commentEl ? commentEl.value.trim() : '';
      const r = await Api.token({
        token,
        action: 'feedback',
        rating: selectedRating,
        comment
      });

      if (typeof setBusy === 'function') setBusy(sendBtn, false);

      if (typeof showMsg === 'function') {
        showMsg(msgEl, r.message, r.ok ? 'success' : 'error');
      }

      if (r.ok) {
        formEl.hidden = true;
      }
    });
  }

  document.addEventListener('DOMContentLoaded', initFeedback);
})();
