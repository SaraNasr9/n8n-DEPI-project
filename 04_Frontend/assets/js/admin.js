// ---------------------------------------------------------------------------
// assets/js/admin.js — Comprehensive Logic for Integrated Admin Portal (A01-A05)
// ---------------------------------------------------------------------------
(function () {
  'use strict';

  // Constants & Enums
  const DAYS_AR = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  const MONTHS_AR = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  const STATUS_CONFIG = {
    confirmed: { label: 'مؤكد', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200', icon: 'check_circle' },
    pending_calendar_sync: { label: 'قيد مزامنة التقويم', classes: 'bg-amber-50 text-amber-700 border-amber-200', icon: 'sync' },
    calendar_sync_failed: { label: 'فشل المزامنة', classes: 'bg-rose-50 text-rose-700 border-rose-200', icon: 'sync_problem' },
    completed: { label: 'اكتملت الزيارة', classes: 'bg-teal-50 text-teal-800 border-teal-200', icon: 'verified' },
    no_show: { label: 'لم يحضر', classes: 'bg-slate-100 text-slate-700 border-slate-200', icon: 'person_off' },
    cancelled: { label: 'ملغي', classes: 'bg-rose-50 text-rose-700 border-rose-200', icon: 'cancel' },
    cancelled_patient: { label: 'ملغي من قِبل المريض', classes: 'bg-rose-100 text-rose-800 border-rose-300 font-extrabold', icon: 'person_cancel' },
    cancelled_staff: { label: 'ملغي من إدارة العيادة', classes: 'bg-slate-100 text-slate-700 border-slate-300 font-bold', icon: 'admin_panel_settings' }
  };

  const TASK_TYPES = {
    urgent_message: { label: 'رسالة عاجلة', badgeCls: 'bg-rose-100 text-rose-700 border-rose-200', icon: 'emergency' },
    handover: { label: 'طلب تحويل لموظف', badgeCls: 'bg-amber-100 text-amber-700 border-amber-200', icon: 'person_add' },
    calendar_sync_failed: { label: 'فشل مزامنة التقويم', badgeCls: 'bg-blue-100 text-blue-700 border-blue-200', icon: 'sync_problem' },
    no_response: { label: 'عدم تأكيد الحضور', badgeCls: 'bg-purple-100 text-purple-700 border-purple-200', icon: 'contact_support' }
  };

  // State
  let currentTab = 'dashboard';
  let currentUser = null;
  let catalogCache = null;
  let appointmentsCache = [];
  let dashboardAppointmentsCache = [];
  let tasksCache = [];
  let feedbackCache = null;
  let activeAppointmentForAction = null;
  let activeStatusAction = null;
  let activeTaskFilter = 'all';

  function localDateStr(offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  // Helpers
  function formatClinicDate(isoOrDateStr) {
    if (!isoOrDateStr) return '—';
    try {
      const d = new Date(isoOrDateStr);
      if (isNaN(d.getTime())) return isoOrDateStr;
      const dayName = DAYS_AR[d.getDay()] || '';
      const day = d.getDate();
      const month = MONTHS_AR[d.getMonth()] || '';
      const year = d.getFullYear();
      return `${dayName}، ${day} ${month} ${year}`;
    } catch {
      return isoOrDateStr;
    }
  }

  function formatTime(isoOrTimeStr) {
    if (!isoOrTimeStr) return '—';
    if (isoOrTimeStr.length === 5 && isoOrTimeStr.includes(':')) return isoOrTimeStr;
    try {
      const d = new Date(isoOrTimeStr);
      if (isNaN(d.getTime())) return isoOrTimeStr;
      return d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit', hour12: true });
    } catch {
      return isoOrTimeStr;
    }
  }

  function formatTimeOnly(a) {
    if (typeof formatClinicTimeOnly === 'function') {
      return formatClinicTimeOnly(a && a.startsAt, (a && (a.startsLocal || a.time)) || '');
    }
    return formatTime((a && (a.startsAt || a.time)) || '');
  }

  function formatTodayLocal() {
    const d = new Date();
    const dayName = DAYS_AR[d.getDay()] || '';
    const day = d.getDate();
    const month = MONTHS_AR[d.getMonth()] || '';
    const year = d.getFullYear();
    return `${dayName}، ${day} ${month} ${year}`;
  }

  function getStatusMeta(status) {
    const key = String(status || '').toLowerCase();
    return STATUS_CONFIG[key] || { label: status || 'غير محدد', classes: 'bg-slate-100 text-slate-700 border-slate-200', icon: 'info' };
  }

  function effectiveStatus(a) {
    if (!a) return 'unknown';
    if (a.status === 'cancelled') {
      if (a.cancelledBy === 'patient') return 'cancelled_patient';
      if (a.cancelledBy === 'staff') return 'cancelled_staff';
      return 'cancelled';
    }
    if (['completed', 'no_show'].includes(a.status)) return a.status;
    if (a.status === 'calendar_sync_failed' && !a.patientConfirmed) return 'calendar_sync_failed';
    return a.patientConfirmed ? 'confirmed' : 'pending_calendar_sync';
  }

  function formatMoney(price, currency) {
    if (price == null || price === '') return '—';
    const unit = (!currency || currency === 'EGP') ? 'ج.م' : currency === 'SAR' ? 'ر.س' : currency;
    return `${Number(price).toLocaleString('ar-EG')} ${unit}`;
  }

  function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const toast = document.createElement('div');
    const colors = {
      success: 'bg-surface border-success/35 text-main-text',
      error: 'bg-surface border-error/35 text-main-text',
      warning: 'bg-surface border-warning/35 text-main-text'
    };
    const icons = {
      success: '<span class="w-8 h-8 rounded-lg bg-success-soft text-success flex items-center justify-center shrink-0"><span class="material-symbols-outlined text-lg">check_circle</span></span>',
      error: '<span class="w-8 h-8 rounded-lg bg-error-soft text-error flex items-center justify-center shrink-0"><span class="material-symbols-outlined text-lg">error</span></span>',
      warning: '<span class="w-8 h-8 rounded-lg bg-warning-soft text-warning flex items-center justify-center shrink-0"><span class="material-symbols-outlined text-lg">warning</span></span>'
    };

    toast.className = `pointer-events-auto rounded-xl border shadow-lg p-3.5 flex items-center gap-3 animate-fade-up ${colors[type] || colors.success}`;
    toast.innerHTML = `
      ${icons[type] || icons.success}
      <span class="text-xs sm:text-sm font-bold flex-1 leading-snug">${esc(message)}</span>
      <button type="button" class="text-secondary-text hover:text-main-text p-1 cursor-pointer">
        <span class="material-symbols-outlined text-base">close</span>
      </button>
    `;
    toast.querySelector('button').addEventListener('click', () => toast.remove());
    container.appendChild(toast);
    setTimeout(() => { if (toast.parentElement) toast.remove(); }, 4500);
  }

  function showAccessGuard(code = 401) {
    const guard = document.getElementById('access-guard-screen');
    const appShell = document.getElementById('admin-app-shell');
    if (appShell) appShell.classList.add('hidden');
    if (guard) {
      guard.classList.remove('hidden');
      const title = document.getElementById('guard-title');
      const desc = document.getElementById('guard-desc');
      if (code === 403) {
        if (title) title.textContent = 'صلاحيات غير كافية للوصول للوحة الإدارة';
        if (desc) desc.textContent = 'هذه البوابة مخصصة لطاقم العيادة الطبي والإداري المعتمد فقط.';
      }
    }
  }

  // ==================== DRAWER & MODAL MANAGERS ====================
  function openDrawer(drawerId) {
    const backdrop = document.getElementById('drawer-backdrop');
    const drawer = document.getElementById(drawerId);
    if (backdrop) backdrop.classList.add('open');
    if (drawer) drawer.classList.add('open');
    document.body.classList.add('overflow-hidden');
  }

  function closeAllDrawers() {
    const backdrop = document.getElementById('drawer-backdrop');
    if (backdrop) backdrop.classList.remove('open');
    document.querySelectorAll('.slide-drawer').forEach(d => d.classList.remove('open'));
    document.body.classList.remove('overflow-hidden');
  }

  function openModal(modalId) {
    const modal = document.getElementById(modalId);
    if (modal) {
      modal.classList.add('open');
      document.body.classList.add('overflow-hidden');
    }
  }

  function closeAllModals() {
    document.querySelectorAll('.modal-overlay').forEach(m => {
      if (m.id !== 'drawer-backdrop') m.classList.remove('open');
    });
    document.body.classList.remove('overflow-hidden');
  }

  // ==================== TAB SWITCHING & ROUTING ====================
  const TABS_INFO = {
    dashboard: { label: 'لوحة التحكم', breadcrumb: 'نظرة عامة' },
    appointments: { label: 'المواعيد', breadcrumb: 'إدارة وتتبع المواعيد' },
    tasks: { label: 'مهام الموظفين', breadcrumb: 'متابعة وحل المهام' },
    feedback: { label: 'تقييمات المرضى', breadcrumb: 'تحليل رضا المرضى' },
    catalog: { label: 'إدارة العيادة', breadcrumb: 'الخدمات والأطباء' }
  };

  function switchTab(tabKey, pushHash = true) {
    if (!TABS_INFO[tabKey]) tabKey = 'dashboard';
    currentTab = tabKey;

    if (pushHash && window.location.hash !== '#' + tabKey) {
      window.location.hash = '#' + tabKey;
    }

    // Update Sidebar Navigation
    document.querySelectorAll('.sidebar-nav-link').forEach(link => {
      const isTarget = link.dataset.tab === tabKey;
      link.classList.toggle('active', isTarget);
      link.classList.toggle('bg-white/[0.11]', isTarget);
      link.classList.toggle('text-white', isTarget);
      link.classList.toggle('font-bold', isTarget);
      link.classList.toggle('text-sidebar-muted', !isTarget);

      const ind = link.querySelector('.active-indicator');
      if (ind) ind.classList.toggle('hidden', !isTarget);

      const icon = link.querySelector('.material-symbols-outlined');
      if (icon) {
        if (isTarget) {
          icon.classList.add('text-sidebar-accent');
          icon.style.fontVariationSettings = "'FILL' 1";
        } else {
          icon.classList.remove('text-sidebar-accent');
          icon.style.fontVariationSettings = "'FILL' 0";
        }
      }
    });

    // Update Breadcrumb
    const bcCurrent = document.getElementById('breadcrumb-current');
    if (bcCurrent) bcCurrent.textContent = TABS_INFO[tabKey].breadcrumb;

    // Show View
    document.querySelectorAll('.admin-view').forEach(v => {
      v.classList.toggle('hidden', v.id !== `view-${tabKey}`);
    });

    // Close mobile sidebar if open
    closeMobileSidebar();

    // Scroll to top
    window.scrollTo({ top: 0, behavior: 'smooth' });

    // Load data
    if (tabKey === 'dashboard') loadDashboard();
    else if (tabKey === 'appointments') loadAppointments();
    else if (tabKey === 'tasks') loadTasks();
    else if (tabKey === 'feedback') loadFeedback();
    else if (tabKey === 'catalog') loadCatalog();
  }

  function closeMobileSidebar() {
    const sidebar = document.getElementById('admin-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    if (sidebar) sidebar.classList.add('translate-x-full');
    if (backdrop) backdrop.classList.add('hidden');
  }

  function openMobileSidebar() {
    const sidebar = document.getElementById('admin-sidebar');
    const backdrop = document.getElementById('sidebar-backdrop');
    if (sidebar) sidebar.classList.remove('translate-x-full');
    if (backdrop) backdrop.classList.remove('hidden');
  }

  // ==================== 1. DASHBOARD CONTROLLER (A01) ====================
  async function loadDashboard() {
    const skeleton = document.getElementById('kpi-skeleton');
    const ribbon = document.getElementById('kpi-ribbon');
    const grid = document.getElementById('kpi-ribbon-grid');
    const alertBox = document.getElementById('dashboard-global-alert');

    if (skeleton) skeleton.classList.remove('hidden');
    if (ribbon) ribbon.classList.add('hidden');
    if (alertBox) alertBox.classList.add('hidden');

    const res = await Api.admin('dashboard');
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) return showAccessGuard(res.status);
      if (skeleton) skeleton.classList.add('hidden');
      if (alertBox) alertBox.classList.remove('hidden');
      return;
    }

    const d = res.data || {};
    if (skeleton) skeleton.classList.add('hidden');
    if (ribbon) ribbon.classList.remove('hidden');

    const metaSpan = document.getElementById('kpi-updated-meta');
    if (metaSpan) metaSpan.textContent = `تم التحديث: ${new Date().toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}`;

    // Build KPI Cards
    const kpiMetrics = [
      {
        label: 'مواعيد اليوم',
        value: d.todayAppointments ?? 0,
        sub: 'مواعيد مجدولة لتاريخ اليوم',
        icon: 'today',
        iconBox: 'bg-soft-mint text-primary',
        valCls: 'text-primary'
      },
      {
        label: 'مواعيد غير مؤكدة',
        value: d.upcomingUnconfirmed ?? 0,
        sub: 'قادمة في انتظار تأكيد الحضور',
        icon: 'pending_actions',
        iconBox: 'bg-amber-50 text-amber-600',
        valCls: 'text-amber-600'
      },
      {
        label: 'مهام الموظفين المفتوحة',
        value: d.openTasks ?? 0,
        sub: d.urgentOpen > 0 ? `${d.urgentOpen} منها رسائل عاجلة` : 'تتطلب متابعة من الطاقم',
        icon: 'assignment',
        iconBox: d.urgentOpen > 0 ? 'bg-rose-50 text-error' : 'bg-rail-bg text-secondary-text',
        valCls: d.urgentOpen > 0 ? 'text-error' : 'text-main-text'
      },
      {
        label: 'متوسط رضا المرضى',
        value: d.avgRating30Days ? `${d.avgRating30Days} ★` : '—',
        sub: 'خلال آخر 30 يوماً',
        icon: 'star',
        iconBox: 'bg-amber-50 text-amber-600',
        valCls: 'text-amber-600'
      }
    ];

    if (grid) {
      grid.innerHTML = kpiMetrics.map(item => `
        <div class="p-5 flex flex-col justify-between gap-3 transition-colors hover:bg-main-bg/50">
          <div class="flex items-center justify-between gap-2">
            <span class="text-xs sm:text-sm font-semibold text-secondary-text">${esc(item.label)}</span>
            <span class="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${item.iconBox}">
              <span class="material-symbols-outlined text-xl">${item.icon}</span>
            </span>
          </div>
          <div class="flex items-baseline gap-1.5">
            <span class="text-2xl sm:text-[2rem] font-extrabold tabular-nums leading-none ${item.valCls}">${esc(item.value)}</span>
          </div>
          <span class="text-[11px] sm:text-xs text-secondary-text">${esc(item.sub)}</span>
        </div>
      `).join('');
    }

    // Sync task indicators
    syncTasksBadge(d.openTasks || 0);

    // Load Appointments for today on Dashboard
    loadDashboardAppointments();

    // Load Tasks on Dashboard
    loadDashboardTasks();

    // Load Feedback on Dashboard
    loadDashboardFeedback();
  }

  async function loadDashboardAppointments() {
    const today = localDateStr(0);
    const r = await Api.admin('appointments', { date: today });
    const skel = document.getElementById('dash-appts-skeleton');
    const tableWrap = document.getElementById('dash-appts-table-wrap');
    const tableBody = document.getElementById('dash-appts-table-body');
    const mobileCards = document.getElementById('dash-appts-mobile-cards');
    const empty = document.getElementById('dash-appts-empty');

    if (skel) skel.classList.add('hidden');
    dashboardAppointmentsCache = r.ok && Array.isArray(r.data) ? r.data : [];

    if (!r.ok || !r.data || !r.data.length) {
      if (tableBody) tableBody.innerHTML = '';
      if (mobileCards) mobileCards.innerHTML = '';
      if (tableWrap) tableWrap.classList.add('hidden');
      if (mobileCards) mobileCards.classList.add('hidden');
      if (empty) { empty.classList.remove('hidden'); empty.classList.add('flex'); }
      return;
    }

    if (empty) { empty.classList.add('hidden'); empty.classList.remove('flex'); }
    if (tableWrap) tableWrap.classList.remove('hidden');
    if (mobileCards) mobileCards.classList.remove('hidden');

    const appts = r.data.slice(0, 6);

    if (tableBody) {
      tableBody.innerHTML = appts.map(a => {
        const st = getStatusMeta(effectiveStatus(a));
        return `
          <tr class="hover:bg-main-bg/75 transition-colors">
            <td class="py-3.5 px-5 font-bold text-main-text tabular-nums whitespace-nowrap" dir="ltr">${esc(formatTimeOnly(a))}</td>
            <td class="py-3.5 px-4 font-semibold text-main-text">${esc(a.patientName || 'مريض')}</td>
            <td class="py-3.5 px-4">
              <span class="font-semibold text-main-text block">${esc(a.serviceName || '—')}</span>
              <span class="text-xs text-secondary-text block">${esc(a.doctorName || '—')}</span>
            </td>
            <td class="py-3.5 px-4 whitespace-nowrap">
              <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-bold ${st.classes}">
                <span class="material-symbols-outlined text-[15px]">${st.icon}</span>
                <span>${esc(st.label)}</span>
              </span>
            </td>
            <td class="py-3.5 px-5 text-left whitespace-nowrap">
              <button type="button" class="btn-inspect-appt inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline cursor-pointer" data-appt-id="${esc(a.id)}">
                <span>التفاصيل</span>
                <span class="material-symbols-outlined text-sm">arrow_back</span>
              </button>
            </td>
          </tr>
        `;
      }).join('');
    }

    if (mobileCards) {
      mobileCards.innerHTML = appts.map(a => {
        const st = getStatusMeta(effectiveStatus(a));
        return `
          <div class="rounded-xl border border-border-subtle bg-surface p-3.5 flex flex-col gap-2">
            <div class="flex items-center justify-between gap-2">
              <span class="font-bold text-main-text text-xs tabular-nums" dir="ltr">${esc(formatTimeOnly(a))}</span>
              <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${st.classes}">
                <span class="material-symbols-outlined text-[13px]">${st.icon}</span>
                <span>${esc(st.label)}</span>
              </span>
            </div>
            ${(a.status === 'cancelled' && a.cancelReason) ? `
              <div class="text-xs font-bold text-rose-800/90 mt-0.5">
                السبب: ${esc(a.cancelReason)}
              </div>
            ` : ''}
            <div>
              <span class="font-bold text-main-text block text-sm">${esc(a.patientName || 'مريض')}</span>
              <span class="text-xs text-secondary-text block">${esc(a.serviceName || '')} — ${esc(a.doctorName || '')}</span>
            </div>
            <div class="pt-2 border-t border-border-subtle flex justify-end">
              <button type="button" class="btn-inspect-appt inline-flex items-center gap-1 text-xs font-bold text-primary cursor-pointer" data-appt-id="${esc(a.id)}">
                <span>عرض التفاصيل</span>
                <span class="material-symbols-outlined text-sm">arrow_back</span>
              </button>
            </div>
          </div>
        `;
      }).join('');
    }

    wireApptInspectButtons();
  }

  async function loadDashboardTasks() {
    const r = await Api.admin('tasks');
    const skel = document.getElementById('dash-tasks-skeleton');
    const list = document.getElementById('dash-tasks-list');
    const empty = document.getElementById('dash-tasks-empty');
    const countPill = document.getElementById('dash-tasks-count');

    if (skel) skel.classList.add('hidden');

    if (!r.ok || !r.data || !r.data.length) {
      if (list) list.classList.add('hidden');
      if (empty) empty.classList.remove('hidden');
      if (countPill) countPill.classList.add('hidden');
      return;
    }

    if (empty) empty.classList.add('hidden');
    if (list) list.classList.remove('hidden');
    if (countPill) {
      countPill.classList.remove('hidden');
      countPill.textContent = r.data.length;
    }

    const tasks = r.data.slice(0, 4);
    if (list) {
      list.innerHTML = tasks.map(t => {
        const typeInfo = TASK_TYPES[t.kind] || { label: t.kind, badgeCls: 'bg-slate-100 text-slate-700 border-slate-200', icon: 'task' };
        const isUrgent = t.kind === 'urgent_message';
        return `
          <div class="rounded-xl border ${isUrgent ? 'border-error/35 bg-error-soft/30' : 'border-border-subtle bg-surface'} p-3.5 flex flex-col gap-2.5 transition-all shadow-xs">
            <div class="flex items-center justify-between gap-2">
              <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border text-[11px] font-extrabold ${typeInfo.badgeCls}">
                <span class="material-symbols-outlined text-[13px]">${typeInfo.icon}</span>
                <span>${esc(typeInfo.label)}</span>
              </span>
              <span class="text-[11px] text-secondary-text tabular-nums" dir="ltr">${esc(t.createdLocal || '—')}</span>
            </div>
            <p class="text-xs text-main-text font-semibold leading-relaxed line-clamp-2">${esc(t.details || '—')}</p>
            <div class="pt-2 border-t border-border-subtle flex items-center justify-between gap-2">
              <span class="text-[11px] text-secondary-text truncate">${esc(t.patientName || 'محادثة عامة')}</span>
              <button type="button" class="btn-resolve-task px-3 py-1 rounded-lg bg-primary hover:bg-primary-hover text-white text-[11px] font-bold transition-colors cursor-pointer" data-task-id="${esc(t.id)}">
                حل المهمة ✓
              </button>
            </div>
          </div>
        `;
      }).join('');
    }

    wireTaskResolveButtons();
  }

  async function loadDashboardFeedback() {
    const r = await Api.admin('feedback', { days: 30 });
    if (!r.ok || !r.data) return;

    const s = r.data.summary || {};
    const items = r.data.items || [];

    const avgVal = document.getElementById('fb-average-value');
    if (avgVal) avgVal.textContent = s.averageRating ? Number(s.averageRating).toFixed(1) : '—';

    const starsRow = document.getElementById('fb-stars-row');
    if (starsRow && s.averageRating) {
      const rounded = Math.round(Number(s.averageRating));
      starsRow.innerHTML = Array.from({ length: 5 }, (_, i) => `
        <span class="material-symbols-outlined text-lg" style="font-variation-settings: 'FILL' ${i < rounded ? 1 : 0};">star</span>
      `).join('');
    }

    const totalResp = document.getElementById('fb-total-responses');
    if (totalResp) totalResp.textContent = `بناءً على ${s.responses ?? items.length} تقييم`;

    // Distribution
    const distContainer = document.getElementById('fb-distribution-bars');
    if (distContainer) {
      const counts = [0, 0, 0, 0, 0];
      items.forEach(it => {
        const rating = Math.min(5, Math.max(1, parseInt(it.rating, 10) || 5));
        counts[rating - 1]++;
      });
      const total = items.length || 1;

      distContainer.innerHTML = [5, 4, 3, 2, 1].map(stars => {
        const count = counts[stars - 1];
        const pct = Math.round((count / total) * 100);
        return `
          <div class="flex items-center gap-2.5 text-xs">
            <span class="w-12 font-bold text-main-text tabular-nums text-left">${stars} نجوم</span>
            <div class="flex-1 h-2 rounded-full bg-rail-bg overflow-hidden">
              <div class="h-full rounded-full bg-primary progress-fill" style="width: ${pct}%;"></div>
            </div>
            <span class="w-8 text-[11px] font-bold text-secondary-text tabular-nums text-right">${pct}%</span>
          </div>
        `;
      }).join('');
    }

    // Recent comments
    const commentsList = document.getElementById('dash-comments-list');
    if (commentsList) {
      const withComments = items.filter(x => x.comment && x.comment.trim()).slice(0, 3);
      if (!withComments.length) {
        commentsList.innerHTML = '<span class="text-xs text-secondary-text text-center py-4">لا توجد ملاحظات نصية مسجلة بعد.</span>';
      } else {
        commentsList.innerHTML = withComments.map(c => `
          <div class="p-2.5 rounded-xl bg-surface/70 border border-primary/10 flex flex-col gap-1 text-xs">
            <div class="flex items-center justify-between gap-1">
              <span class="font-bold text-primary">${esc(c.serviceName || 'خدمة طبية')}</span>
              <span class="text-amber-500 font-bold">${'★'.repeat(c.rating)}</span>
            </div>
            <p class="text-main-text font-medium leading-relaxed">${esc(c.comment)}</p>
          </div>
        `).join('');
      }
    }
  }

  function syncTasksBadge(count) {
    const sidebarBadge = document.getElementById('sidebar-tasks-badge');
    const topbarIndicator = document.getElementById('topbar-tasks-indicator');
    const topbarCount = document.getElementById('topbar-tasks-count');

    if (sidebarBadge) {
      sidebarBadge.classList.toggle('hidden', count <= 0);
      sidebarBadge.textContent = count;
    }
    if (topbarIndicator) {
      topbarIndicator.classList.toggle('hidden', count <= 0);
      topbarIndicator.classList.toggle('inline-flex', count > 0);
    }
    if (topbarCount) topbarCount.textContent = count;
  }

  // ==================== 2. APPOINTMENTS CONTROLLER (A02) ====================
  async function loadAppointments() {
    await ensureDoctorsFilter();

    const dateVal = document.getElementById('appt-filter-date')?.value || '';
    const statusVal = document.getElementById('appt-filter-status')?.value || '';
    const doctorVal = document.getElementById('appt-filter-doctor')?.value || '';

    const skel = document.getElementById('appointments-skeleton');
    const tableWrap = document.getElementById('appointments-table-wrap');
    const tableBody = document.getElementById('appointments-table-body');
    const mobileCards = document.getElementById('appointments-mobile-cards');
    const empty = document.getElementById('appointments-empty');

    if (skel) skel.classList.remove('hidden');
    if (tableBody) tableBody.innerHTML = '';
    if (mobileCards) mobileCards.innerHTML = '';
    if (tableWrap) tableWrap.classList.add('hidden');
    if (mobileCards) mobileCards.classList.add('hidden');
    if (empty) { empty.classList.add('hidden'); empty.classList.remove('flex'); }

    const params = {};
    if (dateVal) params.date = dateVal;
    if (statusVal) params.status = statusVal;

    const res = await Api.admin('appointments', params);
    if (skel) skel.classList.add('hidden');

    if (!res.ok) {
      appointmentsCache = [];
      if (res.status === 401 || res.status === 403) return showAccessGuard(res.status);
      showToast(res.message || 'تعذر تحميل المواعيد', 'error');
      return;
    }

    let list = res.data || [];
    appointmentsCache = list;

    // Filter by doctor in memory if selected
    if (doctorVal) {
      list = list.filter(a => a.doctorId === doctorVal || (a.doctorName && a.doctorName.includes(doctorVal)));
    }

    if (!list.length) {
      if (tableBody) tableBody.innerHTML = '';
      if (mobileCards) mobileCards.innerHTML = '';
      if (tableWrap) tableWrap.classList.add('hidden');
      if (mobileCards) mobileCards.classList.add('hidden');
      if (empty) { empty.classList.remove('hidden'); empty.classList.add('flex'); }
      return;
    }

    if (tableWrap) tableWrap.classList.remove('hidden');
    if (mobileCards) mobileCards.classList.remove('hidden');

    // Desktop Table
    if (tableBody) {
      tableBody.innerHTML = list.map(a => {
        const st = getStatusMeta(effectiveStatus(a));
        const canOperate = ['confirmed', 'pending_calendar_sync', 'calendar_sync_failed'].includes(a.status);

        return `
          <tr class="hover:bg-main-bg/75 transition-colors">
            <td class="py-3.5 px-5 whitespace-nowrap">
              <span class="font-extrabold text-main-text tabular-nums block" dir="ltr">${esc(formatTimeOnly(a))}</span>
              <span class="text-xs text-secondary-text tabular-nums block">${esc(formatClinicDate(a.startsAt || a.date))}</span>
            </td>
            <td class="py-3.5 px-4">
              <span class="font-bold text-main-text block">${esc(a.patientName || 'مريض')}</span>
              <span class="text-xs text-secondary-text block tabular-nums" dir="ltr">${esc(a.patientPhone || '')}</span>
            </td>
            <td class="py-3.5 px-4">
              <span class="font-semibold text-main-text block">${esc(a.serviceName || '—')}</span>
              <span class="text-xs text-primary font-bold block tabular-nums">${esc(formatMoney(a.price, a.currency))}${a.paymentMethod ? ` • ${esc(a.paymentMethod)}` : ''}</span>
            </td>
            <td class="py-3.5 px-4 text-secondary-text font-medium">${esc(a.doctorName || '—')}</td>
            <td class="py-3.5 px-4 whitespace-nowrap">
              <span class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-bold ${st.classes}">
                <span class="material-symbols-outlined text-[15px]">${st.icon}</span>
                <span>${esc(st.label)}</span>
              </span>
              ${a.syncError ? `<div class="text-[10px] text-error mt-0.5 max-w-[150px] truncate" title="${esc(a.syncError)}">${esc(a.syncError)}</div>` : ''}
              ${(a.status === 'cancelled' && a.cancelReason) ? `
                <div class="text-[11px] font-bold text-rose-800/90 mt-1 max-w-[170px] truncate" title="${esc(a.cancelReason)}">
                  السبب: ${esc(a.cancelReason)}
                </div>
              ` : ''}
            </td>
            <td class="py-3.5 px-5 text-left whitespace-nowrap">
              <div class="flex items-center justify-end gap-1.5">
                <button type="button" class="btn-inspect-appt px-2.5 py-1.5 rounded-lg border border-border-subtle bg-surface hover:bg-rail-bg text-main-text text-xs font-bold transition-colors cursor-pointer" data-appt-id="${esc(a.id)}" title="عرض التفاصيل">
                  التفاصيل
                </button>
                ${canOperate ? `
                  <button type="button" class="btn-status-action px-2.5 py-1.5 rounded-lg bg-soft-mint text-primary hover:bg-primary hover:text-white text-xs font-bold transition-colors cursor-pointer" data-op="completed" data-appt-id="${esc(a.id)}" title="تسجيل اكتمال الزيارة">
                    اكتملت
                  </button>
                  <button type="button" class="btn-status-action px-2 py-1.5 rounded-lg border border-border-subtle hover:bg-rail-bg text-secondary-text hover:text-main-text text-xs font-bold transition-colors cursor-pointer" data-op="no_show" data-appt-id="${esc(a.id)}" title="تسجيل عدم الحضور">
                    لم يحضر
                  </button>
                  <button type="button" class="btn-cancel-action px-2.5 py-1.5 rounded-lg bg-error-soft text-error hover:bg-error hover:text-white text-xs font-bold transition-colors cursor-pointer" data-appt-id="${esc(a.id)}" title="إلغاء الموعد">
                    إلغاء
                  </button>
                ` : ''}
              </div>
            </td>
          </tr>
        `;
      }).join('');
    }

    // Mobile Stacked Cards
    if (mobileCards) {
      mobileCards.innerHTML = list.map(a => {
        const st = getStatusMeta(effectiveStatus(a));
        const canOperate = ['confirmed', 'pending_calendar_sync', 'calendar_sync_failed'].includes(a.status);

        return `
          <div class="rounded-xl border border-border-subtle bg-surface p-4 flex flex-col gap-3 shadow-xs">
            <div class="flex items-center justify-between gap-2">
              <span class="font-bold text-main-text text-xs tabular-nums" dir="ltr">${esc(formatTimeOnly(a))} • ${esc(formatClinicDate(a.startsAt || a.date))}</span>
              <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${st.classes}">
                <span class="material-symbols-outlined text-[13px]">${st.icon}</span>
                <span>${esc(st.label)}</span>
              </span>
            </div>
            ${(a.status === 'cancelled' && a.cancelReason) ? `
              <div class="text-xs font-bold text-rose-800/90 mt-0.5">
                السبب: ${esc(a.cancelReason)}
              </div>
            ` : ''}
            <div>
              <span class="font-extrabold text-main-text block text-sm">${esc(a.patientName || 'مريض')}</span>
              <span class="text-xs text-secondary-text block tabular-nums" dir="ltr">${esc(a.patientPhone || '')}</span>
              <span class="text-xs text-primary font-bold block mt-1">${esc(a.serviceName || '')} — د. ${esc(a.doctorName || '')}</span>
            </div>
            <div class="pt-2.5 border-t border-border-subtle flex flex-wrap items-center justify-between gap-2">
              <button type="button" class="btn-inspect-appt text-xs font-bold text-primary cursor-pointer hover:underline" data-appt-id="${esc(a.id)}">
                عرض التفاصيل
              </button>
              ${canOperate ? `
                <div class="flex items-center gap-1.5">
                  <button type="button" class="btn-status-action px-2.5 py-1 rounded-lg bg-soft-mint text-primary text-xs font-bold cursor-pointer" data-op="completed" data-appt-id="${esc(a.id)}">اكتملت</button>
                  <button type="button" class="btn-status-action px-2 py-1 rounded-lg border border-border-subtle text-secondary-text text-xs font-bold cursor-pointer" data-op="no_show" data-appt-id="${esc(a.id)}">لم يحضر</button>
                  <button type="button" class="btn-cancel-action px-2.5 py-1 rounded-lg bg-error-soft text-error text-xs font-bold cursor-pointer" data-appt-id="${esc(a.id)}">إلغاء</button>
                </div>
              ` : ''}
            </div>
          </div>
        `;
      }).join('');
    }

    wireApptInspectButtons();
    wireApptActionButtons();
  }

  async function ensureDoctorsFilter() {
    const docSelect = document.getElementById('appt-filter-doctor');
    if (!docSelect || docSelect.options.length > 1) return;

    if (!catalogCache) {
      const cr = await Api.admin('catalog');
      if (cr.ok) catalogCache = cr.data;
    }

    if (catalogCache && Array.isArray(catalogCache.doctors)) {
      docSelect.innerHTML = '<option value="">جميع الأطباء (عرض شامل)</option>' +
        catalogCache.doctors.map(d => `<option value="${d.id}">${esc(d.fullName)} (${esc(d.specialty || '')})</option>`).join('');
    }
  }

  function wireApptInspectButtons() {
    document.querySelectorAll('.btn-inspect-appt').forEach(btn => {
      btn.onclick = () => {
        const apptId = btn.dataset.apptId;
        const appt = appointmentsCache.find(x => x.id === apptId) || dashboardAppointmentsCache.find(x => x.id === apptId);
        if (!appt) return;
        renderAppointmentDrawer(appt);
        openDrawer('appointment-drawer');
      };
    });
  }

  function renderAppointmentDrawer(a) {
    const refEl = document.getElementById('drawer-appt-ref');
    const bodyEl = document.getElementById('drawer-appt-body');
    const footerEl = document.getElementById('drawer-appt-footer');
    if (refEl) refEl.textContent = `معرف الموعد: ${a.id || '—'}`;

    const st = getStatusMeta(effectiveStatus(a));
    const canOperate = ['confirmed', 'pending_calendar_sync', 'calendar_sync_failed'].includes(a.status);
    const acctName = a.accountName || a.patientName || 'مريض';
    const acctPhone = a.accountPhone || a.patientPhone || '';
    const acctEmail = a.accountEmail || a.patientEmail || '';
    const bookName = a.contactName || a.patientName || 'مريض';
    const bookPhone = a.contactPhone || a.patientPhone || '';
    const bookEmail = a.contactEmail || a.patientEmail || '';

    if (bodyEl) {
      bodyEl.innerHTML = `
        <div class="flex items-center justify-between p-3.5 rounded-xl bg-main-bg border border-border-subtle">
          <span class="text-xs font-bold text-secondary-text">حالة الموعد:</span>
          <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold ${st.classes}">
            <span class="material-symbols-outlined text-[15px]">${st.icon}</span>
            <span>${esc(st.label)}</span>
          </span>
        </div>

        <div class="flex flex-col gap-1.5">
          <span class="text-xs font-bold text-secondary-text">حساب المريض:</span>
          <div class="p-3.5 rounded-xl bg-main-bg/60 border border-border-subtle flex flex-col gap-1.5">
            <span class="text-sm font-extrabold text-main-text">${esc(acctName)}</span>
            <div class="flex items-center gap-2 text-xs text-secondary-text">
              <span class="material-symbols-outlined text-base text-primary">phone</span>
              <a href="tel:${esc(acctPhone)}" class="tabular-nums hover:underline" dir="ltr">${esc(acctPhone || 'غير مسجل')}</a>
            </div>
            <div class="flex items-center gap-2 text-xs text-secondary-text">
              <span class="material-symbols-outlined text-base text-primary">mail</span>
              <a href="mailto:${esc(acctEmail)}" class="hover:underline" dir="ltr">${esc(acctEmail || 'غير مسجل')}</a>
            </div>
          </div>
        </div>

        <div class="flex flex-col gap-1.5">
          <span class="text-xs font-bold text-secondary-text">بيانات المريض (المُرسلة في الحجز):</span>
          <div class="p-3.5 rounded-xl bg-surface border border-border-subtle flex flex-col gap-1.5">
            <span class="text-sm font-extrabold text-main-text">${esc(bookName)}</span>
            <div class="flex items-center gap-2 text-xs text-secondary-text">
              <span class="material-symbols-outlined text-base text-primary">phone</span>
              <a href="tel:${esc(bookPhone)}" class="tabular-nums hover:underline" dir="ltr">${esc(bookPhone || 'غير مسجل')}</a>
            </div>
            <div class="flex items-center gap-2 text-xs text-secondary-text">
              <span class="material-symbols-outlined text-base text-primary">mail</span>
              <a href="mailto:${esc(bookEmail)}" class="hover:underline" dir="ltr">${esc(bookEmail || 'غير مسجل')}</a>
            </div>
          </div>
        </div>

        <div class="flex flex-col gap-1.5">
          <span class="text-xs font-bold text-secondary-text">تفاصيل الحجز:</span>
          <div class="p-3.5 rounded-xl bg-surface border border-border-subtle flex flex-col gap-2">
            <div class="flex justify-between text-xs">
              <span class="text-secondary-text">الخدمة الطبية:</span>
              <span class="font-bold text-main-text">${esc(a.serviceName || '—')}</span>
            </div>
            <div class="flex justify-between text-xs">
              <span class="text-secondary-text">الطبيب المعالج:</span>
              <span class="font-bold text-main-text">${esc(a.doctorName || '—')}</span>
            </div>
            <div class="flex justify-between text-xs">
              <span class="text-secondary-text">التاريخ:</span>
              <span class="font-bold text-main-text tabular-nums">${esc(formatClinicDate(a.startsAt || a.date))}</span>
            </div>
            <div class="flex justify-between text-xs">
              <span class="text-secondary-text">الوقت المحدد:</span>
              <span class="font-bold text-primary tabular-nums" dir="ltr">${esc(formatTimeOnly(a))}</span>
            </div>
            ${a.visitType ? `
              <div class="flex justify-between text-xs">
                <span class="text-secondary-text">نوع الزيارة:</span>
                <span class="font-bold text-main-text">${esc(a.visitType)}</span>
              </div>
            ` : ''}
            <div class="flex justify-between text-xs pt-1.5 border-t border-border-subtle/70">
              <span class="text-secondary-text">المبلغ:</span>
              <span class="font-extrabold text-primary tabular-nums">${esc(formatMoney(a.price, a.currency))}</span>
            </div>
            <div class="flex justify-between text-xs">
              <span class="text-secondary-text">طريقة الدفع / التأمين:</span>
              <span class="font-bold text-main-text">${esc(a.paymentMethod || 'دفع مباشر بالعيادة')}</span>
            </div>
          </div>
        </div>

        <div class="p-3.5 rounded-xl ${a.notes ? 'bg-soft-mint/60 border-primary/20' : 'bg-main-bg border-border-subtle'} border flex flex-col gap-1">
          <span class="text-xs font-bold ${a.notes ? 'text-primary' : 'text-secondary-text'} flex items-center gap-1">
            <span class="material-symbols-outlined text-base">notes</span>
            ملاحظات المريض للطبيب
          </span>
          <span class="text-xs ${a.notes ? 'text-main-text' : 'text-secondary-text'} leading-relaxed whitespace-pre-line">${esc(a.notes || 'لا توجد ملاحظات')}</span>
        </div>

        ${a.syncError ? `
          <div class="p-3.5 rounded-xl bg-error-soft/60 border border-error/25 flex flex-col gap-1">
            <span class="text-xs font-bold text-error flex items-center gap-1">
              <span class="material-symbols-outlined text-base">warning</span>
              خطأ في مزامنة Google Calendar
            </span>
            <span class="text-xs text-main-text/80 leading-relaxed">${esc(a.syncError)}</span>
          </div>
        ` : ''}

        ${(a.cancelReason || a.status === 'cancelled') ? `
          <div class="p-3.5 rounded-xl ${a.cancelledBy === 'patient' ? 'bg-rose-50/90 border-2 border-rose-200' : 'bg-slate-100 border border-border-subtle'} flex flex-col gap-2 shadow-xs">
            <div class="flex items-center justify-between">
              <span class="text-xs font-extrabold ${a.cancelledBy === 'patient' ? 'text-rose-800' : 'text-slate-800'} flex items-center gap-1.5">
                <span class="material-symbols-outlined text-[17px] ${a.cancelledBy === 'patient' ? 'text-rose-700' : 'text-slate-600'}">${a.cancelledBy === 'patient' ? 'person_cancel' : 'admin_panel_settings'}</span>
                <span>${a.cancelledBy === 'patient' ? 'قام المستخدم (المريض) بإلغاء هذا الموعد' : (a.cancelledBy === 'staff' ? 'تم إلغاء الموعد بواسطة إدارة العيادة' : 'تفاصيل إلغاء الموعد')}</span>
              </span>
              <span class="px-2 py-0.5 rounded text-[10px] font-black ${a.cancelledBy === 'patient' ? 'bg-rose-200 text-rose-900 border border-rose-300' : 'bg-slate-200 text-slate-800 border border-slate-300'}">
                ${a.cancelledBy === 'patient' ? 'إلغاء من المريض' : 'إلغاء من الإدارة'}
              </span>
            </div>
            <div class="p-2.5 rounded-lg bg-surface border border-border-subtle/80 flex flex-col gap-1 text-xs">
              <span class="text-secondary-text font-bold">سبب الإلغاء المدخل:</span>
              <span class="font-extrabold text-main-text whitespace-pre-line leading-relaxed text-sm">${esc(a.cancelReason || (a.cancelledBy === 'patient' ? 'تم الإلغاء من قبل المريض دون إدخال سبب إضافي' : 'تم الإلغاء بدون ذكر سبب'))}</span>
            </div>
          </div>
        ` : ''}
      `;
    }

    if (footerEl) {
      if (canOperate) {
        footerEl.innerHTML = `
          <button type="button" class="btn-status-action flex-1 min-h-[40px] px-3 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold shadow-xs transition-colors cursor-pointer" data-op="completed" data-appt-id="${esc(a.id)}">
            اكتملت الزيارة ✓
          </button>
          <button type="button" class="btn-status-action min-h-[40px] px-3.5 py-2 rounded-xl border border-border-subtle bg-surface hover:bg-rail-bg text-main-text text-xs font-bold transition-colors cursor-pointer" data-op="no_show" data-appt-id="${esc(a.id)}">
            لم يحضر
          </button>
          <button type="button" class="btn-cancel-action min-h-[40px] px-3.5 py-2 rounded-xl bg-error-soft text-error hover:bg-error hover:text-white text-xs font-bold transition-colors cursor-pointer" data-appt-id="${esc(a.id)}">
            إلغاء الموعد
          </button>
        `;
      } else {
        footerEl.innerHTML = `
          <span class="text-xs text-secondary-text">هذا الموعد بحالة نهائية ولا يتطلب إجراءات إضافية.</span>
          <button type="button" class="drawer-close-btn px-4 py-2 rounded-xl border border-border-subtle bg-surface hover:bg-rail-bg text-xs font-bold text-main-text cursor-pointer">
            إغلاق
          </button>
        `;
      }
    }

    wireApptActionButtons();
  }

  function wireApptActionButtons() {
    // Status Buttons (completed / no_show)
    document.querySelectorAll('.btn-status-action').forEach(btn => {
      btn.onclick = () => {
        const apptId = btn.dataset.apptId;
        const op = btn.dataset.op;
        activeAppointmentForAction = apptId;
        activeStatusAction = op;

        const title = document.getElementById('status-modal-title');
        const desc = document.getElementById('status-modal-desc');
        const icon = document.getElementById('status-modal-icon');
        const iconWrap = document.getElementById('status-modal-icon-wrap');

        if (op === 'completed') {
          if (title) title.textContent = 'تأكيد اكتمال الزيارة الطبية';
          if (desc) desc.textContent = 'سيتم تحديث حالة الموعد إلى "مكتمل" وإيقاف أي تذكيرات متبقية للمريض.';
          if (icon) icon.textContent = 'verified';
          if (iconWrap) iconWrap.className = 'w-10 h-10 rounded-xl bg-soft-mint text-primary flex items-center justify-center shrink-0';
        } else {
          if (title) title.textContent = 'تسجيل عدم حضور المريض (No Show)';
          if (desc) desc.textContent = 'سيتم تحديث السجل بأن المريض لم يحضر في الموعد المحدد.';
          if (icon) icon.textContent = 'person_off';
          if (iconWrap) iconWrap.className = 'w-10 h-10 rounded-xl bg-amber-50 text-warning flex items-center justify-center shrink-0';
        }

        openModal('status-modal');
      };
    });

    // Cancel Button
    document.querySelectorAll('.btn-cancel-action').forEach(btn => {
      btn.onclick = () => {
        const apptId = btn.dataset.apptId;
        activeAppointmentForAction = apptId;
        const reasonInput = document.getElementById('cancel-reason-input');
        if (reasonInput) reasonInput.value = '';
        openModal('cancel-modal');
      };
    });
  }

  // Handle Confirm Status Action
  const confirmStatusBtn = document.getElementById('confirm-status-btn');
  if (confirmStatusBtn) {
    confirmStatusBtn.addEventListener('click', async () => {
      if (!activeAppointmentForAction || !activeStatusAction) return;
      confirmStatusBtn.disabled = true;
      confirmStatusBtn.textContent = 'جاري التحديث...';

      const r = await Api.admin('set_status', {
        appointmentId: activeAppointmentForAction,
        status: activeStatusAction
      });

      confirmStatusBtn.disabled = false;
      confirmStatusBtn.textContent = 'تأكيد';
      closeAllModals();
      closeAllDrawers();

      if (r.ok) {
        showToast(activeStatusAction === 'completed' ? 'تم تسجيل اكتمال الموعد بنجاح' : 'تم تسجيل عدم حضور المريض بنجاح', 'success');
        loadAppointments();
        loadDashboard();
      } else {
        showToast(r.message || 'تعذر تحديث حالة الموعد', 'error');
      }
    });
  }

  // Handle Confirm Cancel Action
  const confirmCancelBtn = document.getElementById('confirm-cancel-btn');
  if (confirmCancelBtn) {
    confirmCancelBtn.addEventListener('click', async () => {
      if (!activeAppointmentForAction) return;
      const reasonInput = document.getElementById('cancel-reason-input');
      const reason = reasonInput ? reasonInput.value.trim() : 'إلغاء من قبل إدارة العيادة';

      confirmCancelBtn.disabled = true;
      confirmCancelBtn.textContent = 'جاري الإلغاء...';

      const r = await Api.admin('cancel', {
        appointmentId: activeAppointmentForAction,
        idempotencyKey: typeof newKey === 'function' ? newKey() : 'adm_cnc_' + Date.now(),
        reason: reason || 'إلغاء من قبل إدارة العيادة'
      });

      confirmCancelBtn.disabled = false;
      confirmCancelBtn.textContent = 'تأكيد الإلغاء الآن';
      closeAllModals();
      closeAllDrawers();

      if (r.ok) {
        showToast('تم إلغاء الموعد بنجاح وإرسال إشعار للمريض', 'success');
        loadAppointments();
        loadDashboard();
      } else {
        showToast(r.message || 'تعذر إلغاء الموعد', 'error');
      }
    });
  }

  // ==================== 3. TASKS CONTROLLER (A03) ====================
  async function loadTasks() {
    const skel = document.getElementById('tasks-skeleton');
    const list = document.getElementById('tasks-triage-list');
    const empty = document.getElementById('tasks-empty');

    if (skel) skel.classList.remove('hidden');
    if (list) list.classList.add('hidden');
    if (empty) empty.classList.add('hidden');

    const res = await Api.admin('tasks');
    if (skel) skel.classList.add('hidden');

    if (!res.ok) {
      if (res.status === 401 || res.status === 403) return showAccessGuard(res.status);
      showToast(res.message || 'تعذر تحميل المهام', 'error');
      return;
    }

    const tasks = res.data || [];
    tasksCache = tasks;

    // Update Telemetry
    const totalEl = document.getElementById('telemetry-total-tasks');
    const urgentEl = document.getElementById('telemetry-urgent-tasks');
    const handoverEl = document.getElementById('telemetry-handover-tasks');
    const syncEl = document.getElementById('telemetry-sync-tasks');

    const urgentCount = tasks.filter(t => t.kind === 'urgent_message').length;
    const handoverCount = tasks.filter(t => t.kind === 'handover').length;
    const syncCount = tasks.filter(t => t.kind === 'calendar_sync_failed').length;

    if (totalEl) totalEl.textContent = tasks.length;
    if (urgentEl) urgentEl.textContent = urgentCount;
    if (handoverEl) handoverEl.textContent = handoverCount;
    if (syncEl) syncEl.textContent = syncCount;

    syncTasksBadge(tasks.length);

    renderTasksList();
  }

  function renderTasksList() {
    const list = document.getElementById('tasks-triage-list');
    const empty = document.getElementById('tasks-empty');

    let filtered = tasksCache;
    if (activeTaskFilter !== 'all') {
      filtered = tasksCache.filter(t => t.kind === activeTaskFilter);
    }

    if (!filtered.length) {
      if (list) list.classList.add('hidden');
      if (empty) empty.classList.remove('hidden');
      return;
    }

    if (empty) empty.classList.add('hidden');
    if (list) {
      list.classList.remove('hidden');
      list.innerHTML = filtered.map(t => {
        const typeInfo = TASK_TYPES[t.kind] || { label: t.kind, badgeCls: 'bg-slate-100 text-slate-700 border-slate-200', icon: 'assignment' };
        const isUrgent = t.kind === 'urgent_message';

        return `
          <article class="rounded-2xl border ${isUrgent ? 'border-error/35 bg-error-soft/20' : 'border-border-subtle bg-surface'} p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-xs transition-all hover:shadow-sm">
            <div class="flex items-start gap-4 flex-1">
              <span class="w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${isUrgent ? 'bg-error text-white' : 'bg-soft-mint text-primary'}">
                <span class="material-symbols-outlined text-2xl">${typeInfo.icon}</span>
              </span>
              <div class="flex flex-col gap-1.5 flex-1 min-w-0">
                <div class="flex flex-wrap items-center gap-2">
                  <span class="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full border text-xs font-extrabold ${typeInfo.badgeCls}">
                    <span>${esc(typeInfo.label)}</span>
                  </span>
                  <span class="text-xs text-secondary-text tabular-nums" dir="ltr">${esc(t.createdLocal || '—')}</span>
                </div>
                <h3 class="text-sm font-extrabold text-main-text leading-relaxed">${esc(t.details || '—')}</h3>
                <div class="flex flex-wrap items-center gap-3 text-xs text-secondary-text pt-1">
                  <span class="font-bold text-main-text">${esc(t.patientName || 'محادثة عامة')}</span>
                  ${t.patientPhone ? `<span dir="ltr">${esc(t.patientPhone)}</span>` : ''}
                  ${t.patientEmail ? `<span dir="ltr">${esc(t.patientEmail)}</span>` : ''}
                  ${t.appointment ? `<span class="text-primary font-bold">• موعد: ${esc(t.appointment.serviceName || '')} (${esc(t.appointment.startsLocal || '')})</span>` : ''}
                </div>
              </div>
            </div>

            <div class="flex items-center gap-2.5 shrink-0 self-end md:self-center">
              <button type="button" class="btn-resolve-task min-h-[40px] px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs sm:text-sm font-bold shadow-xs transition-colors flex items-center gap-1.5 cursor-pointer" data-task-id="${esc(t.id)}">
                <span class="material-symbols-outlined text-base">check</span>
                <span>حل المهمة</span>
              </button>
            </div>
          </article>
        `;
      }).join('');
    }

    wireTaskResolveButtons();
  }

  function wireTaskResolveButtons() {
    document.querySelectorAll('.btn-resolve-task').forEach(btn => {
      btn.onclick = async () => {
        const taskId = parseInt(btn.dataset.taskId, 10);
        btn.disabled = true;
        btn.textContent = 'جاري الحل...';

        const r = await Api.admin('resolve_task', { taskId });
        btn.disabled = false;
        btn.textContent = 'حل المهمة ✓';

        if (r.ok) {
          showToast('تم حل المهمة التشغيلية بنجاح', 'success');
          loadTasks();
          loadDashboard();
        } else {
          showToast(r.message || 'تعذر حل المهمة', 'error');
        }
      };
    });
  }

  // Filter chips in Tasks view
  document.querySelectorAll('.task-chip-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.task-chip-btn').forEach(b => {
        b.classList.remove('active', 'bg-primary', 'text-white');
        b.classList.add('bg-surface', 'border', 'border-border-subtle', 'text-secondary-text');
      });
      btn.classList.add('active', 'bg-primary', 'text-white');
      btn.classList.remove('bg-surface', 'border', 'border-border-subtle', 'text-secondary-text');
      activeTaskFilter = btn.dataset.taskFilter;
      renderTasksList();
    });
  });

  // ==================== 4. FEEDBACK CONTROLLER (A04) ====================
  async function loadFeedback() {
    const daysSelect = document.getElementById('period-days-select');
    const daysVal = daysSelect ? daysSelect.value : '30';
    const params = daysVal ? { days: parseInt(daysVal, 10) } : {};

    const res = await Api.admin('feedback', params);
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) return showAccessGuard(res.status);
      showToast(res.message || 'تعذر تحميل التقييمات', 'error');
      return;
    }

    feedbackCache = res.data || { summary: {}, items: [] };
    const s = feedbackCache.summary || {};
    const items = feedbackCache.items || [];

    // Average value
    const avgVal = document.getElementById('metric-avg-value');
    if (avgVal) avgVal.textContent = s.averageRating ? Number(s.averageRating).toFixed(1) : '—';

    // Stars
    const starsEl = document.getElementById('metric-avg-stars');
    if (starsEl && s.averageRating) {
      const rounded = Math.round(Number(s.averageRating));
      starsEl.innerHTML = Array.from({ length: 5 }, (_, i) => `
        <span class="material-symbols-outlined text-xl" style="font-variation-settings: 'FILL' ${i < rounded ? 1 : 0};">star</span>
      `).join('');
    }

    // Total responses
    const totalResp = document.getElementById('metric-total-responses');
    if (totalResp) totalResp.textContent = `بناءً على ${s.responses ?? items.length} تقييم مسجل`;

    // High positive rating percentage (ratings 4 & 5)
    const positiveCount = items.filter(x => x.rating >= 4).length;
    const positivePct = items.length ? Math.round((positiveCount / items.length) * 100) : 0;
    const positiveEl = document.getElementById('metric-positive-percent');
    if (positiveEl) positiveEl.textContent = `${positivePct}%`;

    const commentsCount = items.filter(x => x.comment && x.comment.trim()).length;
    const commentsEl = document.getElementById('metric-with-comments');
    if (commentsEl) commentsEl.textContent = `${commentsCount}`;

    // Distribution Bars
    const distBars = document.getElementById('rating-dist-bars');
    if (distBars) {
      const counts = [0, 0, 0, 0, 0];
      items.forEach(it => {
        const rating = Math.min(5, Math.max(1, parseInt(it.rating, 10) || 5));
        counts[rating - 1]++;
      });
      const total = items.length || 1;

      distBars.innerHTML = [5, 4, 3, 2, 1].map(stars => {
        const count = counts[stars - 1];
        const pct = Math.round((count / total) * 100);
        return `
          <div class="flex items-center gap-3 text-xs sm:text-sm">
            <span class="w-16 font-bold text-main-text tabular-nums text-left">${stars} نجوم</span>
            <div class="flex-1 h-3 rounded-full bg-rail-bg overflow-hidden">
              <div class="h-full rounded-full bg-primary progress-fill" style="width: ${pct}%;"></div>
            </div>
            <span class="w-16 text-xs font-bold text-secondary-text tabular-nums text-right">${count} (${pct}%)</span>
          </div>
        `;
      }).join('');
    }

    // Low-rating attention strip
    const lowRatings = items.filter(x => x.rating < 3);
    const lowStrip = document.getElementById('low-rating-attention-strip');
    const lowText = document.getElementById('low-rating-attention-text');
    if (lowStrip) {
      if (lowRatings.length > 0) {
        lowStrip.classList.remove('hidden');
        if (lowText) lowText.textContent = `يوجد ${lowRatings.length} تقييم منخفض (أقل من 3 نجوم) يحتاج لمتابعة الجودة مع الطاقم.`;
      } else {
        lowStrip.classList.add('hidden');
      }
    }

    renderFeedbackComments(items);
  }

  function renderFeedbackComments(items) {
    const container = document.getElementById('feedback-comments-list');
    const empty = document.getElementById('feedback-empty');
    if (!container) return;

    const searchTerm = (document.getElementById('feedback-search-input')?.value || '').toLowerCase().trim();
    let filtered = items;

    if (searchTerm) {
      filtered = filtered.filter(x =>
        (x.comment && x.comment.toLowerCase().includes(searchTerm)) ||
        (x.serviceName && x.serviceName.toLowerCase().includes(searchTerm)) ||
        (x.doctorName && x.doctorName.toLowerCase().includes(searchTerm))
      );
    }

    if (!filtered.length) {
      container.classList.add('hidden');
      if (empty) empty.classList.remove('hidden');
      return;
    }

    if (empty) empty.classList.add('hidden');
    container.classList.remove('hidden');

    container.innerHTML = filtered.map(f => {
      const isLow = f.rating < 3;
      return `
        <article class="p-4 rounded-xl border ${isLow ? 'border-warning/30 bg-warning-soft/20' : 'border-border-subtle bg-surface'} flex flex-col gap-2.5 transition-colors">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <span class="text-amber-500 font-extrabold text-sm tracking-widest">${'★'.repeat(f.rating)}${'☆'.repeat(5 - f.rating)}</span>
              <span class="text-xs font-bold text-secondary-text tabular-nums">(${f.rating}/5)</span>
            </div>
            <span class="text-xs text-secondary-text tabular-nums" dir="ltr">${esc(f.submittedLocal || '—')}</span>
          </div>

          <p class="text-sm text-main-text font-medium leading-relaxed">
            ${f.comment ? esc(f.comment) : '<span class="text-secondary-text italic text-xs">لا توجد ملاحظة مكتوبة من المريض.</span>'}
          </p>

          <div class="pt-2 border-t border-border-subtle/80 flex items-center justify-between text-xs text-secondary-text">
            <span>الخدمة: <strong class="text-main-text">${esc(f.serviceName || '—')}</strong></span>
            <span>الطبيب: <strong class="text-main-text">د. ${esc(f.doctorName || '—')}</strong></span>
          </div>
        </article>
      `;
    }).join('');
  }

  // Filter low ratings button
  const filterLowBtn = document.getElementById('filter-low-ratings-btn');
  if (filterLowBtn) {
    filterLowBtn.addEventListener('click', () => {
      if (!feedbackCache || !feedbackCache.items) return;
      const lowOnes = feedbackCache.items.filter(x => x.rating < 3);
      renderFeedbackComments(lowOnes);
      showToast(`تم عرض ${lowOnes.length} تقييم منخفض`, 'warning');
    });
  }

  // Search input in comments
  const fbSearch = document.getElementById('feedback-search-input');
  if (fbSearch) {
    fbSearch.addEventListener('input', () => {
      if (feedbackCache && feedbackCache.items) renderFeedbackComments(feedbackCache.items);
    });
  }

  // Period select
  const fbPeriod = document.getElementById('period-days-select');
  if (fbPeriod) {
    fbPeriod.addEventListener('change', loadFeedback);
  }

  // ==================== 5. CATALOG CONTROLLER (A05) ====================
  async function loadCatalog() {
    const res = await Api.admin('catalog');
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) return showAccessGuard(res.status);
      showToast(res.message || 'تعذر تحميل كتالوج العيادة', 'error');
      return;
    }

    catalogCache = res.data || { doctors: [], services: [] };

    // Update counts
    const sCount = document.getElementById('tab-count-services');
    const dCount = document.getElementById('tab-count-doctors');
    if (sCount) sCount.textContent = catalogCache.services.length;
    if (dCount) dCount.textContent = catalogCache.doctors.length;

    renderServicesTable(catalogCache.services || []);
    renderDoctorsTable(catalogCache.doctors || []);
  }

  function renderServicesTable(services) {
    const tbody = document.getElementById('services-table-body');
    if (!tbody) return;

    const searchTerm = (document.getElementById('services-search-input')?.value || '').toLowerCase().trim();
    let list = services;
    if (searchTerm) {
      list = list.filter(s => s.name && s.name.toLowerCase().includes(searchTerm));
    }

    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="6" class="p-8 text-center text-secondary-text text-sm">لا توجد خدمات مطابقة للبحث.</td></tr>';
      return;
    }

    tbody.innerHTML = list.map(s => `
      <tr class="hover:bg-main-bg/75 transition-colors">
        <td class="py-3.5 px-5 font-bold text-main-text">${esc(s.name)}</td>
        <td class="py-3.5 px-4 font-bold text-primary tabular-nums">${esc(s.price)} ${esc(s.currency || 'EGP')}</td>
        <td class="py-3.5 px-4 tabular-nums text-secondary-text">${esc(s.durationMinutes)} دقيقة</td>
        <td class="py-3.5 px-4 text-xs">
          ${s.preparation ? `
            <button type="button" class="btn-view-prep text-primary hover:underline font-semibold flex items-center gap-1 cursor-pointer" data-prep="${esc(s.preparation)}" data-name="${esc(s.name)}">
              <span class="material-symbols-outlined text-sm">visibility</span>
              <span>عرض التعليمات</span>
            </button>
          ` : '<span class="text-secondary-text">—</span>'}
        </td>
        <td class="py-3.5 px-4 whitespace-nowrap">
          ${s.active
            ? '<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">✓ مفعلة</span>'
            : '<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-xs font-bold">معطلة</span>'
          }
        </td>
        <td class="py-3.5 px-5 text-left whitespace-nowrap">
          <button type="button" class="btn-edit-service px-3 py-1.5 rounded-lg border border-border-subtle bg-surface hover:bg-rail-bg text-main-text text-xs font-bold transition-colors cursor-pointer" data-service-id="${esc(s.id)}">
            تعديل
          </button>
        </td>
      </tr>
    `).join('');

    // Wire edit buttons
    tbody.querySelectorAll('.btn-edit-service').forEach(btn => {
      btn.onclick = () => {
        const sid = btn.dataset.serviceId;
        const s = catalogCache.services.find(x => x.id === sid);
        if (!s) return;
        populateServiceDrawer(s);
        openDrawer('service-drawer');
      };
    });

    // Wire view prep buttons
    tbody.querySelectorAll('.btn-view-prep').forEach(btn => {
      btn.onclick = () => {
        const prep = btn.dataset.prep;
        const name = btn.dataset.name;
        const title = document.getElementById('prep-modal-title');
        const body = document.getElementById('prep-modal-body');
        if (title) title.textContent = `تعليمات التحضير: ${name}`;
        if (body) body.textContent = prep;
        openModal('prep-modal');
      };
    });
  }

  function renderDoctorsTable(doctors) {
    const tbody = document.getElementById('doctors-table-body');
    if (!tbody) return;

    const searchTerm = (document.getElementById('doctors-search-input')?.value || '').toLowerCase().trim();
    let list = doctors;
    if (searchTerm) {
      list = list.filter(d =>
        (d.fullName && d.fullName.toLowerCase().includes(searchTerm)) ||
        (d.specialty && d.specialty.toLowerCase().includes(searchTerm))
      );
    }

    if (!list.length) {
      tbody.innerHTML = '<tr><td colspan="5" class="p-8 text-center text-secondary-text text-sm">لا يوجد أطباء مطابقين للبحث.</td></tr>';
      return;
    }

    tbody.innerHTML = list.map(d => {
      const hoursText = (d.workingHours && d.workingHours.length)
        ? d.workingHours.map(w => `<span class="inline-block px-2 py-0.5 rounded bg-rail-bg text-[11px] font-semibold text-main-text m-0.5">${DAYS_AR[w.weekday] || w.weekday} ${w.start}-${w.end}</span>`).join(' ')
        : '<span class="text-secondary-text text-xs">غير محدد</span>';

      return `
        <tr class="hover:bg-main-bg/75 transition-colors">
          <td class="py-3.5 px-5 font-bold text-main-text">د. ${esc(d.fullName)}</td>
          <td class="py-3.5 px-4 font-semibold text-primary text-xs sm:text-sm">${esc(d.specialty || '—')}</td>
          <td class="py-3.5 px-4 max-w-xs">${hoursText}</td>
          <td class="py-3.5 px-4 whitespace-nowrap">
            ${d.active
              ? '<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">✓ نشط</span>'
              : '<span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200 text-xs font-bold">غير نشط</span>'
            }
          </td>
          <td class="py-3.5 px-5 text-left whitespace-nowrap">
            <button type="button" class="btn-edit-doctor px-3 py-1.5 rounded-lg border border-border-subtle bg-surface hover:bg-rail-bg text-main-text text-xs font-bold transition-colors cursor-pointer" data-doctor-id="${esc(d.id)}">
              تعديل
            </button>
          </td>
        </tr>
      `;
    }).join('');

    // Wire edit doctor buttons
    tbody.querySelectorAll('.btn-edit-doctor').forEach(btn => {
      btn.onclick = () => {
        const did = btn.dataset.doctorId;
        const d = catalogCache.doctors.find(x => x.id === did);
        if (!d) return;
        populateDoctorDrawer(d);
        openDrawer('doctor-drawer');
      };
    });
  }

  // Catalog Dual Tab Navigation
  const tabBtnServices = document.getElementById('tab-btn-services');
  const tabBtnDoctors = document.getElementById('tab-btn-doctors');
  const panelServices = document.getElementById('panel-services');
  const panelDoctors = document.getElementById('panel-doctors');

  if (tabBtnServices && tabBtnDoctors) {
    tabBtnServices.onclick = () => {
      tabBtnServices.classList.add('bg-surface', 'sm:bg-soft-mint/85', 'border-primary', 'sm:border-2');
      tabBtnServices.classList.remove('bg-transparent', 'border-transparent');
      tabBtnServices.setAttribute('aria-selected', 'true');

      tabBtnDoctors.classList.remove('bg-surface', 'sm:bg-soft-mint/85', 'border-primary', 'sm:border-2');
      tabBtnDoctors.classList.add('bg-transparent', 'border-transparent');
      tabBtnDoctors.setAttribute('aria-selected', 'false');

      panelServices.classList.remove('hidden');
      panelDoctors.classList.add('hidden');
    };

    tabBtnDoctors.onclick = () => {
      tabBtnDoctors.classList.add('bg-surface', 'sm:bg-soft-mint/85', 'border-primary', 'sm:border-2');
      tabBtnDoctors.classList.remove('bg-transparent', 'border-transparent');
      tabBtnDoctors.setAttribute('aria-selected', 'true');

      tabBtnServices.classList.remove('bg-surface', 'sm:bg-soft-mint/85', 'border-primary', 'sm:border-2');
      tabBtnServices.classList.add('bg-transparent', 'border-transparent');
      tabBtnServices.setAttribute('aria-selected', 'false');

      panelDoctors.classList.remove('hidden');
      panelServices.classList.add('hidden');
    };
  }

  // Search in catalog
  document.getElementById('services-search-input')?.addEventListener('input', () => {
    if (catalogCache && catalogCache.services) renderServicesTable(catalogCache.services);
  });
  document.getElementById('doctors-search-input')?.addEventListener('input', () => {
    if (catalogCache && catalogCache.doctors) renderDoctorsTable(catalogCache.doctors);
  });

  // Service Drawer Handlers
  function populateServiceDrawer(s = null) {
    const title = document.getElementById('service-drawer-title');
    const idEl = document.getElementById('service-id');
    const nameEl = document.getElementById('service-name');
    const priceEl = document.getElementById('service-price');
    const durEl = document.getElementById('service-duration');
    const prepEl = document.getElementById('service-prep');
    const descEl = document.getElementById('service-desc');
    const activeEl = document.getElementById('service-active');

    if (s) {
      if (title) title.textContent = 'تعديل الخدمة الطبية';
      if (idEl) idEl.value = s.id || '';
      if (nameEl) nameEl.value = s.name || '';
      if (priceEl) priceEl.value = s.price || '';
      if (durEl) durEl.value = s.durationMinutes || 30;
      if (prepEl) prepEl.value = s.preparation || '';
      if (descEl) descEl.value = s.description || '';
      if (activeEl) activeEl.checked = !!s.active;
    } else {
      if (title) title.textContent = 'إضافة خدمة طبية جديدة';
      if (idEl) idEl.value = '';
      if (nameEl) nameEl.value = '';
      if (priceEl) priceEl.value = '';
      if (durEl) durEl.value = '30';
      if (prepEl) prepEl.value = '';
      if (descEl) descEl.value = '';
      if (activeEl) activeEl.checked = true;
    }
  }

  document.getElementById('open-add-service-btn')?.addEventListener('click', () => {
    populateServiceDrawer(null);
    openDrawer('service-drawer');
  });

  document.getElementById('service-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('save-service-btn');
    if (btn) { btn.disabled = true; btn.textContent = 'جاري الحفظ...'; }

    const payload = {
      id: document.getElementById('service-id')?.value || null,
      name: document.getElementById('service-name')?.value.trim(),
      price: parseFloat(document.getElementById('service-price')?.value) || 0,
      durationMinutes: parseInt(document.getElementById('service-duration')?.value, 10) || 30,
      preparation: document.getElementById('service-prep')?.value.trim() || '',
      description: document.getElementById('service-desc')?.value.trim() || '',
      active: !!document.getElementById('service-active')?.checked
    };

    const r = await Api.admin('upsert_service', payload);
    if (btn) { btn.disabled = false; btn.textContent = 'حفظ بيانات الخدمة'; }

    if (r.ok) {
      showToast('تم حفظ الخدمة الطبية بنجاح', 'success');
      closeAllDrawers();
      loadCatalog();
    } else {
      showToast(r.message || 'تعذر حفظ الخدمة الطبية', 'error');
    }
  });

  // Doctor Drawer Handlers
  function populateDoctorDrawer(d = null) {
    const title = document.getElementById('doctor-drawer-title');
    const idEl = document.getElementById('doctor-id');
    const nameEl = document.getElementById('doctor-name');
    const specEl = document.getElementById('doctor-specialty');
    const bioEl = document.getElementById('doctor-bio');
    const activeEl = document.getElementById('doctor-active');

    if (d) {
      if (title) title.textContent = 'تعديل بيانات الطبيب';
      if (idEl) idEl.value = d.id || '';
      if (nameEl) nameEl.value = d.fullName || '';
      if (specEl) specEl.value = d.specialty || '';
      if (bioEl) bioEl.value = d.bio || '';
      if (activeEl) activeEl.checked = !!d.active;
    } else {
      if (title) title.textContent = 'إضافة طبيب جديد';
      if (idEl) idEl.value = '';
      if (nameEl) nameEl.value = '';
      if (specEl) specEl.value = '';
      if (bioEl) bioEl.value = '';
      if (activeEl) activeEl.checked = true;
    }
  }

  document.getElementById('open-add-doctor-btn')?.addEventListener('click', () => {
    populateDoctorDrawer(null);
    openDrawer('doctor-drawer');
  });

  document.getElementById('doctor-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('save-doctor-btn');
    if (btn) { btn.disabled = true; btn.textContent = 'جاري الحفظ...'; }

    const payload = {
      id: document.getElementById('doctor-id')?.value || null,
      fullName: document.getElementById('doctor-name')?.value.trim(),
      specialty: document.getElementById('doctor-specialty')?.value.trim(),
      bio: document.getElementById('doctor-bio')?.value.trim() || '',
      active: !!document.getElementById('doctor-active')?.checked
    };

    const r = await Api.admin('upsert_doctor', payload);
    if (btn) { btn.disabled = false; btn.textContent = 'حفظ بيانات الطبيب'; }

    if (r.ok) {
      showToast('تم حفظ بيانات الطبيب بنجاح', 'success');
      closeAllDrawers();
      loadCatalog();
    } else {
      showToast(r.message || 'تعذر حفظ بيانات الطبيب', 'error');
    }
  });

  // ==================== GLOBAL CONTROLS & LISTENERS ====================
  function setupGlobalControls() {
    // Sidebar Collapse (Desktop)
    const toggleDesktop = document.getElementById('toggle-desktop-sidebar');
    if (toggleDesktop) {
      toggleDesktop.addEventListener('click', () => {
        document.body.classList.toggle('sidebar-collapsed');
      });
    }

    // Sidebar Mobile
    document.getElementById('open-mobile-sidebar')?.addEventListener('click', openMobileSidebar);
    document.getElementById('close-mobile-sidebar')?.addEventListener('click', closeMobileSidebar);
    document.getElementById('sidebar-backdrop')?.addEventListener('click', closeMobileSidebar);

    // Profile Dropdown
    const profileBtn = document.getElementById('topbar-profile-btn');
    const profileMenu = document.getElementById('topbar-profile-menu');
    if (profileBtn && profileMenu) {
      profileBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        profileMenu.classList.toggle('hidden');
      });
      document.addEventListener('click', (e) => {
        if (!profileBtn.contains(e.target) && !profileMenu.contains(e.target)) {
          profileMenu.classList.add('hidden');
        }
      });
    }

    // Navigation Tab clicks
    document.querySelectorAll('[data-nav]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        const tab = el.dataset.nav;
        switchTab(tab);
      });
    });

    document.querySelectorAll('[data-tab]').forEach(el => {
      el.addEventListener('click', (e) => {
        e.preventDefault();
        const tab = el.dataset.tab;
        switchTab(tab);
      });
    });

    // Hash navigation listener
    window.addEventListener('hashchange', () => {
      const hash = window.location.hash.replace('#', '');
      if (hash && TABS_INFO[hash]) {
        switchTab(hash, false);
      }
    });

    // Close Drawers & Modals (delegated so dynamically rendered footer buttons work too)
    document.addEventListener('click', (e) => {
      if (e.target.closest('.drawer-close-btn')) closeAllDrawers();
      if (e.target.closest('.modal-cancel-btn')) closeAllModals();
    });
    document.getElementById('drawer-backdrop')?.addEventListener('click', closeAllDrawers);

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        closeAllDrawers();
        closeAllModals();
        closeMobileSidebar();
      }
    });

    // Refresh buttons
    document.querySelectorAll('[data-action="refresh-active"]').forEach(btn => {
      btn.addEventListener('click', () => switchTab(currentTab, false));
    });
    document.querySelectorAll('[data-action="refresh-dashboard"]').forEach(btn => {
      btn.addEventListener('click', loadDashboard);
    });
    document.querySelectorAll('[data-action="refresh-appointments"]').forEach(btn => {
      btn.addEventListener('click', loadAppointments);
    });
    document.querySelectorAll('[data-action="refresh-tasks"]').forEach(btn => {
      btn.addEventListener('click', loadTasks);
    });
    document.querySelectorAll('[data-action="refresh-feedback"]').forEach(btn => {
      btn.addEventListener('click', loadFeedback);
    });
    document.querySelectorAll('[data-action="refresh-catalog"]').forEach(btn => {
      btn.addEventListener('click', loadCatalog);
    });

    // Logout actions
    document.querySelectorAll('[data-action="logout"]').forEach(btn => {
      btn.addEventListener('click', async () => {
        try {
          await Api.logout();
        } catch {}
        window.location.href = 'index.html';
      });
    });

    // Appointments filter buttons
    document.getElementById('appt-filter-btn')?.addEventListener('click', loadAppointments);
    document.getElementById('appt-filter-date')?.addEventListener('change', loadAppointments);
    document.getElementById('appt-filter-status')?.addEventListener('change', loadAppointments);
    document.getElementById('appt-filter-doctor')?.addEventListener('change', loadAppointments);

    document.getElementById('quick-date-today')?.addEventListener('click', () => {
      const dateInp = document.getElementById('appt-filter-date');
      if (dateInp) dateInp.value = localDateStr(0);
      loadAppointments();
    });

    document.getElementById('quick-date-tomorrow')?.addEventListener('click', () => {
      const dateInp = document.getElementById('appt-filter-date');
      if (dateInp) dateInp.value = localDateStr(1);
      loadAppointments();
    });

    document.getElementById('quick-date-all')?.addEventListener('click', () => {
      const dateInp = document.getElementById('appt-filter-date');
      if (dateInp) dateInp.value = '';
      loadAppointments();
    });

    document.getElementById('appt-reset-btn')?.addEventListener('click', () => {
      const dateInp = document.getElementById('appt-filter-date');
      const docInp = document.getElementById('appt-filter-doctor');
      const stInp = document.getElementById('appt-filter-status');
      if (dateInp) dateInp.value = localDateStr(0);
      if (docInp) docInp.value = '';
      if (stInp) stInp.value = '';
      loadAppointments();
    });
  }

  // ==================== INITIALIZATION ====================
  async function initAdmin() {
    const todayStr = formatTodayLocal();
    const dateLabels = ['topbar-date-label', 'intro-date-label', 'appts-header-date', 'tasks-header-date'];
    dateLabels.forEach(id => {
      const el = document.getElementById(id);
      if (el) el.textContent = todayStr;
    });

    const dateFilter = document.getElementById('appt-filter-date');
    if (dateFilter) dateFilter.value = localDateStr(0);

    setupGlobalControls();

    // Verify session
    let meRes = null;
    try {
      meRes = await Api.me();
    } catch (e) {
      meRes = { ok: false, status: 0 };
    }

    if (!meRes.ok) {
      const fallbackUser = typeof Session !== 'undefined' ? Session.get() : null;
      if (fallbackUser && fallbackUser.role === 'staff') {
        currentUser = fallbackUser;
      } else {
        showAccessGuard(meRes.status === 403 ? 403 : 401);
        return;
      }
    } else {
      currentUser = (meRes.data && meRes.data.user) ? meRes.data.user : meRes.data;
      if (!currentUser || currentUser.role !== 'staff') {
        showAccessGuard(403);
        return;
      }
      if (typeof Session !== 'undefined') {
        Session.set(currentUser);
      }

      // Populate Staff Identity
      if (currentUser) {
        const staffName = currentUser.fullName || 'موظف الإدارة';
        const staffRole = currentUser.role === 'staff' ? 'فريق إدارة العيادة' : currentUser.role;
        const initials = staffName.split(' ').map(w => w[0]).filter(Boolean).slice(0, 2).join(' ') || 'م إ';

        const nameEls = ['sidebar-staff-name', 'topbar-staff-name', 'menu-staff-name'];
        nameEls.forEach(id => { const el = document.getElementById(id); if (el) el.textContent = staffName; });

        const roleEls = ['sidebar-staff-role', 'topbar-staff-role', 'menu-staff-role'];
        roleEls.forEach(id => { const el = document.getElementById(id); if (el) el.textContent = staffRole; });

        const avatarEls = ['sidebar-staff-avatar', 'topbar-staff-avatar'];
        avatarEls.forEach(id => { const el = document.getElementById(id); if (el) el.textContent = initials; });
      }
    }

    // Hash tab routing
    const initialHash = window.location.hash.replace('#', '');
    if (initialHash && TABS_INFO[initialHash]) {
      switchTab(initialHash, false);
    } else {
      switchTab('dashboard', false);
    }
  }

  document.addEventListener('DOMContentLoaded', initAdmin);
})();
