// ---------------------------------------------------------------------------
// assets/js/my-appointments.js — Dedicated logic for Patient Portal (P06, P07)
// Table & Card Views, Day Filtering, Name Search, Reschedule & Actions
// ---------------------------------------------------------------------------
(function () {
  'use strict';

  function tr(key, vars) {
    if (window.I18n && typeof window.I18n.t === 'function') {
      return window.I18n.t(key, vars);
    }
    return key;
  }

  renderLayout('my-appointments.html');

  let appts = [];
  let currentReschedAppt = null;
  let newReschedSlot = null;
  let reschedIdempotencyKey = null;

  const filters = {
    status: 'all',
    date: '',
    search: '',
    view: 'table',
  };

  const msgEl = $('#msg');
  const container = $('#appointmentsContainer');
  const searchInput = $('#apptSearch');
  const clearSearchBtn = $('#clearSearchBtn');
  const dateInput = $('#apptDateFilter');
  const todayFilterBtn = $('#todayFilterBtn');
  const clearDateBtn = $('#clearDateBtn');
  const resultsMeta = $('#resultsMeta');

  const reschedPanel = $('#resched');
  const reschedInfo = $('#rsInfo');
  const reschedDay = $('#rsDay');
  const reschedSlotsBox = $('#rsSlots');
  const reschedSaveBtn = $('#rsSave');
  const reschedCancelBtn = $('#rsCancel');

  function apptDateKey(a) {
    if (!a || !a.startsAt) return '';
    const d = new Date(a.startsAt);
    if (isNaN(d.getTime())) return String(a.startsAt).slice(0, 10);
    const local = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
    return local.toISOString().slice(0, 10);
  }

  function isUpcomingAppt(a, nowMs) {
    const t = a.startsAt ? new Date(a.startsAt).getTime() : 0;
    return t > nowMs && a.status !== 'cancelled' && a.status !== 'completed' && a.status !== 'no_show';
  }

  function isPendingAppt(a) {
    return a.status === 'pending_calendar_sync' || a.status === 'calendar_sync_failed' || (a.status === 'confirmed' && !a.patientConfirmed);
  }

  async function loadPatientPortal() {
    const data = await requireLogin('patient');
    if (!data) return;

    const user = data.user;
    appts = data.appointments || [];

    const welcomeName = $('#welcomeName');
    if (welcomeName) welcomeName.textContent = (user && user.fullName) ? user.fullName : '';

    updateKPIs();
    renderAppointments();

    // Auto-refresh if any appointment is still synchronizing with calendar
    const hasPendingSync = appts.some(a => a.status === 'pending_calendar_sync');
    if (hasPendingSync) {
      setTimeout(loadPatientPortal, 15000);
    }
  }

  function updateKPIs() {
    const nowMs = Date.now();
    const total = appts.length;
    const upcoming = appts.filter(a => isUpcomingAppt(a, nowMs)).length;
    const pending = appts.filter(a => isUpcomingAppt(a, nowMs) && isPendingAppt(a)).length;
    const past = total - upcoming;

    if ($('#kpiTotal')) $('#kpiTotal').textContent = total;
    if ($('#kpiUpcoming')) $('#kpiUpcoming').textContent = upcoming;
    if ($('#kpiPending')) $('#kpiPending').textContent = pending;
    if ($('#kpiPast')) $('#kpiPast').textContent = past;

    if ($('#cntAll')) $('#cntAll').textContent = total;
    if ($('#cntUpcoming')) $('#cntUpcoming').textContent = upcoming;
    if ($('#cntPending')) $('#cntPending').textContent = pending;
    if ($('#cntPast')) $('#cntPast').textContent = past;
  }

  function getFilteredAppointments() {
    const nowMs = Date.now();
    const q = filters.search.trim().toLowerCase();
    const dFilter = filters.date;

    return appts
      .filter(a => {
        if (filters.status === 'upcoming' && !isUpcomingAppt(a, nowMs)) return false;
        if (filters.status === 'pending' && !(isUpcomingAppt(a, nowMs) && isPendingAppt(a))) return false;
        if (filters.status === 'past' && isUpcomingAppt(a, nowMs)) return false;

        if (dFilter && apptDateKey(a) !== dFilter) return false;

        if (q) {
          const haystack = [
            a.doctorName,
            a.serviceName,
            a.id,
            a.reference,
            a.startsLocal,
          ].filter(Boolean).join(' ').toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const aUp = isUpcomingAppt(a, nowMs);
        const bUp = isUpcomingAppt(b, nowMs);
        if (aUp !== bUp) return aUp ? -1 : 1;
        return aUp
          ? String(a.startsAt).localeCompare(String(b.startsAt))
          : String(b.startsAt).localeCompare(String(a.startsAt));
      });
  }

  function renderActionButtons(a, nowMs) {
    const upcoming = isUpcomingAppt(a, nowMs);
    if (!upcoming || !a.canChange) {
      return `<span class="muted" style="font-size:var(--text-xs);">—</span>`;
    }
    return `
      ${!a.patientConfirmed ? `
        <button type="button" class="btn small primary" data-action="confirm" data-id="${esc(a.id)}">
          ${tr('patient.actionConfirm') || 'تأكيد الحضور'}
        </button>
      ` : ''}
      <button type="button" class="btn small ghost" data-action="move" data-id="${esc(a.id)}">
        ${tr('patient.actionMove') || 'تعديل / نقل'}
      </button>
      <button type="button" class="btn small danger" data-action="cancel" data-id="${esc(a.id)}">
        ${tr('patient.actionCancel') || 'إلغاء'}
      </button>
    `;
  }

  function renderAppointments() {
    if (!container) return;

    const nowMs = Date.now();
    const list = getFilteredAppointments();

    if (clearSearchBtn) clearSearchBtn.hidden = !filters.search;
    if (clearDateBtn) clearDateBtn.hidden = !filters.date;

    const todayStr = typeof todayLocal === 'function' ? todayLocal() : new Date().toISOString().slice(0, 10);
    if (todayFilterBtn) {
      todayFilterBtn.classList.toggle('primary', filters.date === todayStr);
      todayFilterBtn.classList.toggle('ghost', filters.date !== todayStr);
    }

    if (resultsMeta) {
      resultsMeta.textContent = `عرض ${list.length} من أصل ${appts.length}`;
    }

    if (!appts.length) {
      container.innerHTML = `
        <div class="appt-empty-state">
          <div class="appt-empty-icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="3"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          </div>
          <h3>لا توجد مواعيد مسجلة حالياً</h3>
          <p>${tr('patient.noUpcoming') || 'لم تقم بحجز أي موعد بعد. يمكنك استعراض التخصصات المتاحة وحجز موعدك الأول في خطوات بسيطة.'}</p>
          <a class="btn primary" href="book.html">${tr('nav.book') || 'احجز موعدك الآن'}</a>
        </div>
      `;
      return;
    }

    if (!list.length) {
      container.innerHTML = `
        <div class="appt-empty-state">
          <div class="appt-empty-icon" aria-hidden="true">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          </div>
          <h3>لا توجد مواعيد مطابقة للبحث أو التاريخ المحدد</h3>
          <p>جرّب اختيار يوم آخر، مسح فلتر التاريخ، أو البحث باسم مختلف.</p>
          <button type="button" class="btn small ghost" id="resetFiltersBtn">إعادة ضبط الفلاتر</button>
        </div>
      `;
      const resetBtn = $('#resetFiltersBtn');
      if (resetBtn) resetBtn.addEventListener('click', resetAllFilters);
      return;
    }

    if (filters.view === 'table') {
      container.innerHTML = renderTableView(list, nowMs);
    } else {
      container.innerHTML = renderCardsView(list, nowMs);
    }

    container.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        handleAppointmentAction(btn.dataset.action, btn.dataset.id, btn);
      });
    });
  }

  function renderTableView(list, nowMs) {
    return `
      <div class="appt-table-wrap">
        <table class="appt-table">
          <thead>
            <tr>
              <th>الخدمة الطبية</th>
              <th>الطبيب</th>
              <th>التاريخ والوقت</th>
              <th>الحالة</th>
              <th>الإجراءات</th>
            </tr>
          </thead>
          <tbody>
            ${list.map(a => {
              const badge = typeof statusBadge === 'function' ? statusBadge(a.status) : `<span class="badge">${esc(a.status)}</span>`;
              const isPendingSync = a.status === 'pending_calendar_sync';
              return `
                <tr id="appt-row-${esc(a.id)}">
                  <td class="cell-service">
                    <strong>${esc(a.serviceName)}</strong>
                    ${a.preparation ? `<span class="cell-prep">${esc(a.preparation)}</span>` : ''}
                  </td>
                  <td class="cell-doctor">${esc(a.doctorName)}</td>
                  <td>
                    <div class="cell-datetime">
                      <b dir="ltr">${esc(a.startsLocal || apptDateKey(a))}</b>
                    </div>
                  </td>
                  <td>
                    <div class="cell-status">
                      ${badge}
                      ${a.patientConfirmed ? `<span class="confirmed-tag">✓ ${tr('status.patientConfirmed') || 'تم تأكيد الحضور'}</span>` : ''}
                      ${isPendingSync ? `<span class="sync-note-inline">جاري المزامنة مع التقويم</span>` : ''}
                    </div>
                  </td>
                  <td>
                    <div class="cell-actions">${renderActionButtons(a, nowMs)}</div>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderCardsView(list, nowMs) {
    return `
      <div class="appt-cards-grid">
        ${list.map(a => {
          const badge = typeof statusBadge === 'function' ? statusBadge(a.status) : `<span class="badge">${esc(a.status)}</span>`;
          const isPendingSync = a.status === 'pending_calendar_sync';
          const upcoming = isUpcomingAppt(a, nowMs);
          return `
            <article class="appt-card" id="appt-${esc(a.id)}">
              <div class="appt-card-top">
                <div>
                  <h3 class="appt-service-name">${esc(a.serviceName)}</h3>
                  <span class="appt-doc-name">${esc(a.doctorName)}</span>
                </div>
                <div style="text-align:end;">
                  ${badge}
                  ${a.patientConfirmed ? `<div class="confirmed-tag" style="margin-block-start:4px;">✓ ${tr('status.patientConfirmed') || 'تم تأكيد الحضور'}</div>` : ''}
                </div>
              </div>

              <div class="appt-details-row">
                <div class="appt-detail-item">
                  <svg class="ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                  <span dir="ltr"><b>${esc(a.startsLocal)}</b></span>
                </div>
                ${a.preparation ? `
                  <div class="appt-detail-item">
                    <svg class="ico" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>
                    <span><b>${tr('service.prepLabel') || 'تحضير'}:</b> ${esc(a.preparation)}</span>
                  </div>
                ` : ''}
              </div>

              ${isPendingSync ? `
                <div class="state-card state-warning" style="font-size:var(--text-xs); padding:var(--space-2) var(--space-3);">
                  ${tr('booking.pendingSyncNote') || 'الموعد قيد المزامنة التلقائية مع التقويم، سيتم تحديث حالته فوراً.'}
                </div>
              ` : ''}

              ${upcoming && a.canChange ? `
                <div class="appt-actions-bar">
                  ${renderActionButtons(a, nowMs)}
                </div>
              ` : ''}
            </article>
          `;
        }).join('')}
      </div>
    `;
  }

  function resetAllFilters() {
    filters.status = 'all';
    filters.date = '';
    filters.search = '';
    if (searchInput) searchInput.value = '';
    if (dateInput) dateInput.value = '';
    document.querySelectorAll('.status-pill').forEach(p => {
      const on = p.dataset.filter === 'all';
      p.classList.toggle('active', on);
      p.setAttribute('aria-selected', on ? 'true' : 'false');
    });
    renderAppointments();
  }

  async function handleAppointmentAction(action, id, btn) {
    const a = appts.find(x => x.id === id);
    if (!a) return;

    if (action === 'move') {
      currentReschedAppt = a;
      reschedIdempotencyKey = null;
      newReschedSlot = null;

      reschedPanel.hidden = false;
      reschedInfo.textContent = `${a.serviceName} — ${a.doctorName} (${a.startsLocal})`;
      reschedDay.min = typeof todayLocal === 'function' ? todayLocal() : new Date().toISOString().slice(0, 10);
      reschedDay.value = apptDateKey(a) || reschedDay.min;

      loadRescheduleSlots();
      reschedPanel.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    if (action === 'cancel') {
      const confirmPrompt = tr('patient.cancelConfirmPrompt', { name: a.serviceName, time: a.startsLocal }) ||
        `هل أنت متأكد من رغبتك في إلغاء موعد "${a.serviceName}" بتاريخ ${a.startsLocal}؟`;
      if (!confirm(confirmPrompt)) return;
    }

    if (typeof setBusy === 'function') setBusy(btn, true, 1);

    const r = await Api.apptAction({
      appointmentId: id,
      action: action,
      reason: action === 'cancel' ? 'cancelled by patient' : undefined
    });

    if (typeof setBusy === 'function') setBusy(btn, false);

    if (typeof showMsg === 'function') {
      showMsg(msgEl, r.message, r.ok ? 'success' : 'error');
    }

    loadPatientPortal();
  }

  async function loadRescheduleSlots() {
    newReschedSlot = null;
    reschedSaveBtn.disabled = true;

    if (!currentReschedAppt) return;
    reschedSlotsBox.innerHTML = `<p class="muted" style="font-size:var(--text-sm);">جاري تحميل الأوقات المتاحة...</p>`;

    const r = await Api.availability({
      serviceId: currentReschedAppt.serviceId,
      doctorId: currentReschedAppt.doctorId,
      date: reschedDay.value
    });

    if (!r.ok) {
      reschedSlotsBox.innerHTML = `<span class="msg error">${esc(r.message)}</span>`;
      return;
    }

    const slots = r.data.slots || [];
    if (!slots.length) {
      reschedSlotsBox.innerHTML = `<p class="muted">${tr('state.noSlots.desc') || 'لا توجد أوقات شاغرة في هذا اليوم.'}</p>`;
      return;
    }

    reschedSlotsBox.innerHTML = `
      <div class="slots-container">
        ${slots.map((s, i) => `
          <button type="button" class="slot-btn" data-index="${i}">
            <span class="slot-time">${esc(s.time)}</span>
          </button>
        `).join('')}
      </div>
    `;

    reschedSlotsBox.querySelectorAll('.slot-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        reschedSlotsBox.querySelectorAll('.slot-btn').forEach(b => b.classList.remove('selected'));
        btn.classList.add('selected');

        const idx = parseInt(btn.dataset.index, 10);
        newReschedSlot = slots[idx];
        reschedIdempotencyKey = typeof newKey === 'function' ? newKey() : 'rs_' + Date.now();
        reschedSaveBtn.disabled = false;
      });
    });
  }

  // Bind Toolbar Controls
  if (searchInput) {
    searchInput.addEventListener('input', () => {
      filters.search = searchInput.value;
      renderAppointments();
    });
  }
  if (clearSearchBtn) {
    clearSearchBtn.addEventListener('click', () => {
      filters.search = '';
      searchInput.value = '';
      searchInput.focus();
      renderAppointments();
    });
  }
  if (dateInput) {
    dateInput.addEventListener('change', () => {
      filters.date = dateInput.value;
      renderAppointments();
    });
  }
  if (todayFilterBtn) {
    todayFilterBtn.addEventListener('click', () => {
      const todayStr = typeof todayLocal === 'function' ? todayLocal() : new Date().toISOString().slice(0, 10);
      filters.date = filters.date === todayStr ? '' : todayStr;
      if (dateInput) dateInput.value = filters.date;
      renderAppointments();
    });
  }
  if (clearDateBtn) {
    clearDateBtn.addEventListener('click', () => {
      filters.date = '';
      if (dateInput) dateInput.value = '';
      renderAppointments();
    });
  }

  document.querySelectorAll('.status-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.status-pill').forEach(p => {
        const on = p === pill;
        p.classList.toggle('active', on);
        p.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      filters.status = pill.dataset.filter;
      renderAppointments();
    });
  });

  document.querySelectorAll('.view-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.view-btn').forEach(b => {
        const on = b === btn;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
      filters.view = btn.dataset.view;
      renderAppointments();
    });
  });

  if (reschedDay) reschedDay.addEventListener('change', loadRescheduleSlots);
  if (reschedCancelBtn) reschedCancelBtn.addEventListener('click', () => { reschedPanel.hidden = true; });

  if (reschedSaveBtn) {
    reschedSaveBtn.addEventListener('click', async () => {
      if (!currentReschedAppt || !newReschedSlot) return;

      if (typeof setBusy === 'function') setBusy(reschedSaveBtn, true, 1);

      const r = await Api.apptAction({
        appointmentId: currentReschedAppt.id,
        action: 'reschedule',
        newStartsAt: newReschedSlot.startsAt
      }, reschedIdempotencyKey);

      if (typeof setBusy === 'function') setBusy(reschedSaveBtn, false);

      if (typeof showMsg === 'function') {
        showMsg(msgEl, r.message, r.ok ? 'success' : 'error');
      }

      if (r.ok) {
        reschedPanel.hidden = true;
      } else if (r.code === 'SLOT_UNAVAILABLE') {
        loadRescheduleSlots();
      }

      loadPatientPortal();
    });
  }

  loadPatientPortal();
})();
