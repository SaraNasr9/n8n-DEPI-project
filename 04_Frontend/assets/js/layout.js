// ---------------------------------------------------------------------------
// layout.js — Role-aware shared chrome (public, simplified, admin) + requireLogin
// Preserves 1-argument renderLayout(active) backwards compatibility for M1.
// ---------------------------------------------------------------------------
(function (global) {
  'use strict';

  const EN_FALLBACK = {
    'brand.defaultName': 'Integrated Care Clinic',
    'brand.subtitle': 'Medical Care & Continuous Follow-up',
    'brand.adminLabel': 'Admin Portal',
    'role.visitor': 'Visitor',
    'role.patient': 'Patient',
    'role.staff': 'Clinic Staff',
    'nav.home': 'Home',
    'nav.services': 'Services',
    'nav.howItWorks': 'How It Works',
    'nav.doctors': 'Doctors',
    'nav.faq': 'FAQs',
    'nav.book': 'Book Appointment',
    'nav.myAppointments': 'My Appointments',
    'nav.confirmLink': 'Confirm Attendance',
    'nav.feedbackLink': 'Visit Feedback',
    'nav.adminPortal': 'Admin Portal',
    'nav.login': 'Log in',
    'nav.logout': 'Log out',
    'nav.openMenu': 'Open menu',
    'nav.closeMenu': 'Close menu',
    'nav.skipToMain': 'Skip to main content',
    'nav.langSwitchAria': 'Switch language',
    'nav.langLabel': 'عربي',
    'nav.mainAria': 'Main navigation',
    'admin.nav.dashboard': 'Dashboard',
    'admin.nav.appointments': 'Appointments',
    'admin.nav.tasks': 'Staff Tasks',
    'admin.nav.feedback': 'Patient Feedback',
    'admin.nav.catalog': 'Clinic Catalog',
    'admin.breadcrumbRoot': 'Dashboard',
    'admin.todayLabel': 'Today',
    'admin.backToSite': 'Back to Public Site',
    'admin.sidebarAria': 'Admin portal navigation',
    'state.forbidden.title': 'Insufficient permissions',
    'state.forbidden.desc': 'You do not have access to this page.',
    'state.forbidden.portalCta': 'Go to My Appointments',
    'action.backHome': 'Back to Home',
    'footer.summary': 'Clear clinic booking and structured follow-up before and after your visit.',
    'footer.quickLinks': 'Quick Links',
    'footer.patientLinks': 'Patient Services',
    'footer.contactTitle': 'Contact & Emergency',
    'footer.disclaimer': 'This assistant does not give medical advice. In an emergency call',
    'footer.securityNote': 'Secure clinic portal protecting your privacy.',
    'footer.copyright': 'All rights reserved © {year}',
  };

  function tr(key, vars) {
    if (global.I18n && typeof global.I18n.t === 'function') {
      return global.I18n.t(key, vars);
    }
    let val = EN_FALLBACK[key] || key;
    if (vars) {
      val = val.replace(/\{([a-zA-Z0-9_]+)\}/g, (_, k) => (vars[k] != null ? String(vars[k]) : `{${k}}`));
    }
    return val;
  }

  function hasI18n() {
    return !!(global.I18n && typeof global.I18n.getLang === 'function');
  }

  function clinicNameFallback() {
    try {
      const saved = global.sessionStorage && global.sessionStorage.getItem('cb_clinic');
      if (saved) return saved;
    } catch {}
    return tr('brand.defaultName');
  }

  const LOGO_SVG = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  const MENU_SVG = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><line x1="4" y1="7" x2="20" y2="7"/><line x1="4" y1="12" x2="20" y2="12"/><line x1="4" y1="17" x2="20" y2="17"/></svg>';
  const CLOSE_SVG = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>';
  const GLOBE_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3.6 9h16.8M3.6 15h16.8M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/></svg>';

  const ADMIN_ICONS = {
    dash: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg>',
    appts: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>',
    tasks: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 11l3 3L22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/></svg>',
    fb: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>',
    catalog: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z"/><line x1="8" y1="8" x2="16" y2="8"/><line x1="8" y1="12" x2="16" y2="12"/><line x1="8" y1="16" x2="12" y2="16"/></svg>',
  };

  const ADMIN_TABS = [
    { id: 'dash', key: 'admin.nav.dashboard' },
    { id: 'appts', key: 'admin.nav.appointments' },
    { id: 'tasks', key: 'admin.nav.tasks' },
    { id: 'fb', key: 'admin.nav.feedback' },
    { id: 'catalog', key: 'admin.nav.catalog' },
  ];

  async function performLogout() {
    try {
      await Api.logout();
    } finally {
      Session.set(null);
      location.href = 'index.html';
    }
  }

  function langButtonHtml() {
    const show = hasI18n();
    return `<button type="button" class="lang-btn" id="langToggle" data-testid="lang-toggle" data-i18n-aria="nav.langSwitchAria" aria-label="${esc(tr('nav.langSwitchAria'))}"${show ? '' : ' hidden'}>
      ${GLOBE_SVG}<span data-i18n="nav.langLabel">${esc(tr('nav.langLabel'))}</span>
    </button>`;
  }

  function getRoleLinks(activePage, user) {
    const role = user && user.role ? user.role : 'visitor';
    if (role === 'patient') {
      return [
        { href: 'index.html', key: 'nav.home', active: activePage === 'index.html' },
        { href: 'book.html', key: 'nav.book', active: activePage === 'book.html' },
        { href: 'my-appointments.html', key: 'nav.myAppointments', active: activePage === 'my-appointments.html' },
      ];
    }
    if (role === 'staff') {
      return [
        { href: 'index.html', key: 'nav.home', active: activePage === 'index.html' },
        { href: 'book.html', key: 'nav.book', active: activePage === 'book.html' },
        { href: 'admin.html', key: 'nav.adminPortal', active: activePage === 'admin.html' },
      ];
    }
    const onIndex = activePage === 'index.html';
    return [
      { href: 'index.html', key: 'nav.home', active: onIndex },
      { href: onIndex ? '#services' : 'index.html#services', key: 'nav.services', active: false },
      { href: onIndex ? '#doctors' : 'index.html#doctors', key: 'nav.doctors', active: false },
      { href: onIndex ? '#faqs' : 'index.html#faqs', key: 'nav.faq', active: false },
    ];
  }

  function wireLangToggle(root) {
    const btn = $('#langToggle', root);
    if (!btn) return;
    btn.onclick = () => {
      if (!hasI18n()) return;
      const next = global.I18n.getLang() === 'ar' ? 'en' : 'ar';
      global.I18n.setLang(next);
    };
  }

  function ensureSkipLink() {
    if ($('.skip-link')) return;
    const main = $('main');
    if (main && !main.id) main.id = 'main-content';
    const skip = document.createElement('a');
    skip.className = 'skip-link';
    skip.href = '#' + (main ? main.id : 'main-content');
    skip.setAttribute('data-i18n', 'nav.skipToMain');
    skip.textContent = tr('nav.skipToMain');
    document.body.prepend(skip);
  }

  function buildPublicFooter(isCompact) {
    const f = document.createElement('footer');
    f.className = 'site-footer';
    const year = String(new Date().getFullYear());
    if (isCompact) {
      f.innerHTML = `<div class="footer-compact">
        <span><span data-i18n="footer.disclaimer">${esc(tr('footer.disclaimer'))}</span> <b id="emNum">123</b></span>
        <span><span data-i18n="footer.securityNote">${esc(tr('footer.securityNote'))}</span> · <a href="index.html" data-i18n="nav.home">${esc(tr('nav.home'))}</a></span>
      </div>`;
      return f;
    }
    f.innerHTML = `<div class="footer-inner">
      <div class="footer-grid">
        <div class="footer-col">
          <h3 id="footerClinicName">${esc(clinicNameFallback())}</h3>
          <p class="muted" data-i18n="footer.summary">${esc(tr('footer.summary'))}</p>
        </div>
        <div class="footer-col">
          <h3 data-i18n="footer.quickLinks">${esc(tr('footer.quickLinks'))}</h3>
          <ul class="footer-links">
            <li><a href="index.html" data-i18n="nav.home">${esc(tr('nav.home'))}</a></li>
            <li><a href="index.html#services" data-i18n="nav.services">${esc(tr('nav.services'))}</a></li>
            <li><a href="index.html#doctors" data-i18n="nav.doctors">${esc(tr('nav.doctors'))}</a></li>
            <li><a href="index.html#faqs" data-i18n="nav.faq">${esc(tr('nav.faq'))}</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h3 data-i18n="footer.patientLinks">${esc(tr('footer.patientLinks'))}</h3>
          <ul class="footer-links">
            <li><a href="book.html" data-i18n="nav.book">${esc(tr('nav.book'))}</a></li>
            <li><a href="my-appointments.html" data-i18n="nav.myAppointments">${esc(tr('nav.myAppointments'))}</a></li>
            <li><a href="login.html" data-i18n="nav.login">${esc(tr('nav.login'))}</a></li>
            <li><a href="confirm.html" data-i18n="nav.confirmLink">${esc(tr('nav.confirmLink'))}</a></li>
            <li><a href="feedback.html" data-i18n="nav.feedbackLink">${esc(tr('nav.feedbackLink'))}</a></li>
            <li><a href="admin.html" data-i18n="nav.adminPortal">${esc(tr('nav.adminPortal'))}</a></li>
          </ul>
        </div>
        <div class="footer-col">
          <h3 data-i18n="footer.contactTitle">${esc(tr('footer.contactTitle'))}</h3>
          <p class="footer-emergency-box"><span data-i18n="footer.disclaimer">${esc(tr('footer.disclaimer'))}</span> <b id="emNum">123</b></p>
        </div>
      </div>
      <div class="footer-bottom">
        <span data-i18n="footer.securityNote">${esc(tr('footer.securityNote'))}</span>
        <span data-i18n="footer.copyright" data-i18n-vars='${esc(JSON.stringify({ year }))}'>${esc(tr('footer.copyright', { year }))}</span>
      </div>
    </div>`;
    return f;
  }

  let standardChromeState = null;
  let adminChromeState = null;
  let langListenerBound = false;

  function cleanupStandardChrome() {
    if (!standardChromeState) return;
    if (standardChromeState.onDocKeydown) {
      document.removeEventListener('keydown', standardChromeState.onDocKeydown);
    }
    if (standardChromeState.backdrop && standardChromeState.backdrop.parentNode) {
      standardChromeState.backdrop.parentNode.removeChild(standardChromeState.backdrop);
    }
    if (standardChromeState.drawer && standardChromeState.drawer.parentNode) {
      standardChromeState.drawer.parentNode.removeChild(standardChromeState.drawer);
    }
    document.body.style.overflow = '';
  }

  function cleanupAdminChrome() {
    if (!adminChromeState) return;
    if (adminChromeState.onDocKeydown) {
      document.removeEventListener('keydown', adminChromeState.onDocKeydown);
    }
    if (adminChromeState.onResize && typeof window !== 'undefined' && window.removeEventListener) {
      window.removeEventListener('resize', adminChromeState.onResize);
    }
    adminChromeState = null;
  }

  function renderStandardChrome(activePage, mode, userOverride, isRebuild) {
    const u = userOverride !== undefined ? userOverride : Session.get();
    const role = u && u.role ? u.role : 'visitor';
    const isSimplified = mode === 'simplified';
    const links = isSimplified
      ? [{ href: 'index.html', key: 'nav.home', active: false }]
      : getRoleLinks(activePage, u);

    const oldHeader = isRebuild && standardChromeState ? standardChromeState.header : null;
    if (isRebuild) cleanupStandardChrome();

    const header = document.createElement('header');
    header.className = 'topbar site-header' + (isSimplified ? ' is-simplified' : '');
    const clinicTitle = clinicNameFallback();

    let desktopActions = '';
    if (isSimplified) {
      desktopActions = `
        <a href="index.html" data-i18n="nav.home">${esc(tr('nav.home'))}</a>
        ${langButtonHtml()}
      `;
    } else if (u) {
      desktopActions = `
        <span class="who header-desktop-only" id="headerWho">${esc(u.fullName)}</span>
        <button type="button" class="link logout-btn header-desktop-only" id="logoutBtn" data-i18n="nav.logout">${esc(tr('nav.logout'))}</button>
        ${langButtonHtml()}
        <button type="button" class="nav-toggle" id="menuBtn" data-testid="nav-toggle" aria-expanded="false" aria-controls="navDrawer" data-i18n-aria="nav.openMenu" aria-label="${esc(tr('nav.openMenu'))}">${MENU_SVG}</button>
      `;
    } else {
      desktopActions = `
        <a href="login.html" class="header-desktop-only ${activePage === 'login.html' ? 'active' : ''}" data-i18n="nav.login">${esc(tr('nav.login'))}</a>
        <a href="book.html" class="btn small header-desktop-only" data-i18n="nav.book">${esc(tr('nav.book'))}</a>
        ${langButtonHtml()}
        <button type="button" class="nav-toggle" id="menuBtn" data-testid="nav-toggle" aria-expanded="false" aria-controls="navDrawer" data-i18n-aria="nav.openMenu" aria-label="${esc(tr('nav.openMenu'))}">${MENU_SVG}</button>
      `;
    }

    header.innerHTML = `<div class="topbar-inner">
      <a class="brand" href="index.html">
        <span class="brand-mark">${LOGO_SVG}</span>
        <span class="brand-copy">
          <span class="brand-name" id="brandName">${esc(clinicTitle)}</span>
          <span class="brand-sub" data-i18n="brand.subtitle">${esc(tr('brand.subtitle'))}</span>
        </span>
      </a>
      ${isSimplified ? '' : `<nav class="nav-links" data-i18n-aria="nav.mainAria" aria-label="${esc(tr('nav.mainAria'))}">
        ${links.map(l => `<a href="${l.href}" class="${l.active ? 'active' : ''}" data-i18n="${l.key}">${esc(tr(l.key))}</a>`).join('')}
      </nav>`}
      <div class="header-actions">${desktopActions}</div>
    </div>`;

    if (oldHeader && oldHeader.parentNode) {
      oldHeader.replaceWith(header);
    } else {
      document.body.prepend(header);
    }

    // Mobile Drawer (non-simplified modes)
    let backdrop = null;
    let drawer = null;
    let onDocKeydown = null;
    if (!isSimplified) {
      backdrop = document.createElement('div');
      backdrop.className = 'drawer-backdrop';
      backdrop.hidden = true;

      drawer = document.createElement('aside');
      drawer.className = 'mobile-drawer';
      drawer.id = 'navDrawer';
      drawer.hidden = true;
      drawer.setAttribute('aria-hidden', 'true');
      drawer.setAttribute('role', 'dialog');
      drawer.setAttribute('aria-modal', 'true');
      drawer.setAttribute('data-i18n-aria', 'nav.mainAria');
      drawer.setAttribute('aria-label', tr('nav.mainAria'));

      drawer.innerHTML = `
        <div class="mobile-drawer-head">
          <span class="brand-name">${esc(clinicTitle)}</span>
          <button type="button" class="mobile-drawer-close" data-i18n-aria="nav.closeMenu" aria-label="${esc(tr('nav.closeMenu'))}">${CLOSE_SVG}</button>
        </div>
        <nav class="mobile-drawer-nav">
          ${links.map(l => `<a href="${l.href}" class="${l.active ? 'active' : ''}" data-i18n="${l.key}">${esc(tr(l.key))}</a>`).join('')}
          ${!u ? `<a href="book.html" class="${activePage === 'book.html' ? 'active' : ''}" data-i18n="nav.book">${esc(tr('nav.book'))}</a>` : ''}
        </nav>
        <div class="mobile-drawer-actions">
          ${u
            ? `<div class="who">${esc(u.fullName)}</div><button type="button" class="btn danger" data-action="logout" data-i18n="nav.logout">${esc(tr('nav.logout'))}</button>`
            : `<a href="login.html" class="btn ghost" data-i18n="nav.login">${esc(tr('nav.login'))}</a>`}
        </div>
      `;
      document.body.append(backdrop, drawer);

      const menuBtn = $('#menuBtn', header);
      const closeBtn = $('.mobile-drawer-close', drawer);
      const setDrawerOpen = (open) => {
        drawer.hidden = !open;
        drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
        backdrop.hidden = !open;
        if (menuBtn) menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
        document.body.style.overflow = open ? 'hidden' : '';
        if (open) closeBtn.focus();
        else if (menuBtn) menuBtn.focus();
      };

      if (menuBtn) menuBtn.onclick = () => setDrawerOpen(drawer.hidden);
      closeBtn.onclick = () => setDrawerOpen(false);
      backdrop.onclick = () => setDrawerOpen(false);
      drawer.querySelectorAll('a').forEach(a => a.addEventListener('click', () => setDrawerOpen(false)));
      onDocKeydown = (e) => {
        if (e.key === 'Escape' && drawer.isConnected && !drawer.hidden) {
          e.preventDefault();
          setDrawerOpen(false);
        }
      };
      document.addEventListener('keydown', onDocKeydown);
      const drawerLogout = $('[data-action="logout"]', drawer);
      if (drawerLogout) drawerLogout.onclick = performLogout;
    }

    if (!isRebuild) {
      const useCompactFooter = isSimplified || activePage === 'login.html' || activePage === 'book.html' || activePage === 'my-appointments.html' || activePage === 'admin.html';
      const footer = buildPublicFooter(useCompactFooter);
      document.body.append(footer);
    }

    wireLangToggle(header);
    const lb = $('#logoutBtn', header);
    if (lb) lb.onclick = performLogout;

    standardChromeState = {
      activePage,
      mode: mode || 'public',
      role,
      header,
      backdrop,
      drawer,
      onDocKeydown,
    };
  }

  function renderAdminChrome(options) {
    cleanupAdminChrome();
    const u = Session.get();
    const main = $('main');
    const clinicTitle = clinicNameFallback();
    let activeTab = options.activeAdminTab || 'dash';

    const shell = document.createElement('div');
    shell.className = 'admin-shell';

    const backdrop = document.createElement('div');
    backdrop.className = 'drawer-backdrop';
    backdrop.hidden = true;

    const sidebar = document.createElement('aside');
    sidebar.className = 'admin-sidebar';
    sidebar.id = 'adminSidebar';
    sidebar.setAttribute('data-i18n-aria', 'admin.sidebarAria');
    sidebar.setAttribute('aria-label', tr('admin.sidebarAria'));

    sidebar.innerHTML = `
      <div class="admin-sidebar-head">
        <a class="brand" href="index.html">
          <span class="brand-mark">${LOGO_SVG}</span>
          <span class="brand-copy">
            <span class="brand-name" id="brandName">${esc(clinicTitle)}</span>
            <span class="brand-sub" data-i18n="brand.adminLabel">${esc(tr('brand.adminLabel'))}</span>
          </span>
        </a>
        <button type="button" class="mobile-drawer-close admin-sidebar-close" data-i18n-aria="nav.closeMenu" aria-label="${esc(tr('nav.closeMenu'))}">${CLOSE_SVG}</button>
      </div>
      <nav class="admin-nav">
        ${ADMIN_TABS.map(tab => `<button type="button" class="admin-nav-btn${tab.id === activeTab ? ' active' : ''}" data-t="${tab.id}" ${tab.id === activeTab ? 'aria-current="page"' : ''}>
          ${ADMIN_ICONS[tab.id] || ''}
          <span data-i18n="${tab.key}">${esc(tr(tab.key))}</span>
        </button>`).join('')}
      </nav>
      <div class="admin-sidebar-footer">
        <div class="admin-staff-card">
          <div class="admin-staff-name" id="adminStaffName">${esc(u ? u.fullName : '')}</div>
          <div class="admin-staff-role" data-i18n="role.staff">${esc(tr('role.staff'))}</div>
        </div>
        <a href="index.html" class="btn small ghost" data-i18n="admin.backToSite">${esc(tr('admin.backToSite'))}</a>
        <button type="button" class="btn small danger" id="logoutBtn" data-i18n="nav.logout">${esc(tr('nav.logout'))}</button>
      </div>
    `;

    const workspace = document.createElement('div');
    workspace.className = 'admin-workspace';

    const topbar = document.createElement('header');
    topbar.className = 'admin-topbar';
    const formatToday = () => (hasI18n() ? global.I18n.formatDate(todayLocal()) : todayLocal());
    const activeTabObj = ADMIN_TABS.find(x => x.id === activeTab) || ADMIN_TABS[0];

    topbar.innerHTML = `
      <div class="admin-topbar-start">
        <button type="button" class="nav-toggle" id="menuBtn" data-testid="nav-toggle" aria-expanded="false" aria-controls="adminSidebar" data-i18n-aria="nav.openMenu" aria-label="${esc(tr('nav.openMenu'))}">${MENU_SVG}</button>
        <div class="admin-breadcrumb">
          <span class="muted" data-i18n="admin.breadcrumbRoot">${esc(tr('admin.breadcrumbRoot'))}</span>
          <span aria-hidden="true">/</span>
          <span id="adminCrumbCurrent" data-i18n="${activeTabObj.key}">${esc(tr(activeTabObj.key))}</span>
        </div>
      </div>
      <div class="admin-topbar-end">
        <span class="admin-date-chip tabular-nums" id="adminDateChip">${esc(formatToday())}</span>
        ${langButtonHtml()}
      </div>
    `;

    const footer = document.createElement('footer');
    footer.className = 'site-footer';
    footer.innerHTML = `<div class="footer-compact">
      <span><b id="adminClinicFooter">${esc(clinicTitle)}</b></span>
      <span class="muted"><span data-i18n="footer.disclaimer">${esc(tr('footer.disclaimer'))}</span> <b id="emNum">123</b></span>
    </div>`;

    if (main && main.parentNode) {
      main.parentNode.insertBefore(shell, main);
      shell.append(backdrop, sidebar, workspace);
      workspace.append(topbar, main, footer);
    } else {
      shell.append(backdrop, sidebar, workspace);
      workspace.append(topbar, footer);
      document.body.prepend(shell);
    }

    const menuBtn = $('#menuBtn', topbar);
    const closeBtn = $('.admin-sidebar-close', sidebar);
    const isMobileViewport = () => (typeof window !== 'undefined' && window.innerWidth <= 1024);
    const syncSidebarA11y = (open) => {
      if (isMobileViewport()) {
        sidebar.setAttribute('aria-hidden', open ? 'false' : 'true');
        if ('inert' in sidebar) sidebar.inert = !open;
      } else {
        sidebar.removeAttribute('aria-hidden');
        if ('inert' in sidebar) sidebar.inert = false;
      }
    };
    syncSidebarA11y(false);

    const setSidebarOpen = (open) => {
      sidebar.classList.toggle('open', open);
      backdrop.hidden = !open;
      syncSidebarA11y(open);
      if (menuBtn) menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open && closeBtn) closeBtn.focus();
      else if (!open && menuBtn && isMobileViewport()) menuBtn.focus();
    };

    if (menuBtn) menuBtn.onclick = () => setSidebarOpen(!sidebar.classList.contains('open'));
    if (closeBtn) closeBtn.onclick = () => setSidebarOpen(false);
    backdrop.onclick = () => setSidebarOpen(false);

    const onDocKeydown = (e) => {
      if (e.key === 'Escape' && sidebar.isConnected && sidebar.classList.contains('open')) {
        e.preventDefault();
        setSidebarOpen(false);
      }
    };
    const onResize = () => {
      if (!sidebar.isConnected) return;
      const open = sidebar.classList.contains('open');
      if (!isMobileViewport() && open) {
        sidebar.classList.remove('open');
        backdrop.hidden = true;
        if (menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
      }
      syncSidebarA11y(sidebar.classList.contains('open'));
    };
    document.addEventListener('keydown', onDocKeydown);
    if (typeof window !== 'undefined' && window.addEventListener) {
      window.addEventListener('resize', onResize);
    }
    adminChromeState = { sidebar, onDocKeydown, onResize };

    function selectAdminTab(tabId, notify) {
      activeTab = tabId;
      const tabObj = ADMIN_TABS.find(x => x.id === tabId) || ADMIN_TABS[0];
      sidebar.querySelectorAll('button[data-t]').forEach((btn) => {
        const isOn = btn.dataset.t === tabId;
        btn.classList.toggle('active', isOn);
        if (isOn) btn.setAttribute('aria-current', 'page');
        else btn.removeAttribute('aria-current');
      });
      const crumb = $('#adminCrumbCurrent', topbar);
      if (crumb) {
        crumb.setAttribute('data-i18n', tabObj.key);
        crumb.textContent = tr(tabObj.key);
      }
      if (notify) {
        if (typeof options.onAdminTabChange === 'function') {
          options.onAdminTabChange(tabId);
        }
        if (typeof CustomEvent === 'function') {
          document.dispatchEvent(new CustomEvent('cb:admintab', { bubbles: true, detail: { tab: tabId } }));
        }
      }
    }

    sidebar.querySelectorAll('button[data-t]').forEach((btn) => {
      btn.onclick = () => {
        selectAdminTab(btn.dataset.t, true);
        if (isMobileViewport()) setSidebarOpen(false);
      };
    });

    wireLangToggle(topbar);
    const lb = $('#logoutBtn', sidebar);
    if (lb) lb.onclick = performLogout;

    document.addEventListener('cb:langchange', () => {
      const chip = $('#adminDateChip', topbar);
      if (chip) chip.textContent = formatToday();
      const crumb = $('#adminCrumbCurrent', topbar);
      if (crumb) {
        const tabObj = ADMIN_TABS.find(x => x.id === activeTab) || ADMIN_TABS[0];
        crumb.textContent = tr(tabObj.key);
      }
    });

    return { selectAdminTab };
  }

  function renderLayout(activePage = '', options = {}) {
    const mode = options && options.mode ? options.mode : 'public';
    ensureSkipLink();

    let adminCtrl = null;
    if (mode === 'admin') {
      cleanupStandardChrome();
      standardChromeState = null;
      adminCtrl = renderAdminChrome(options);
    } else {
      cleanupAdminChrome();
      renderStandardChrome(activePage, mode, Session.get(), false);
    }

    if (hasI18n()) {
      global.I18n.translateDom(document);
    }

    if (!langListenerBound) {
      langListenerBound = true;
      document.addEventListener('cb:langchange', () => {
        if (hasI18n()) {
          global.I18n.translateDom(document);
        }
      });
    }

    return adminCtrl;
  }

  function syncSessionChrome(user) {
    if (standardChromeState && standardChromeState.mode === 'public') {
      const targetRole = user && user.role ? user.role : 'visitor';
      const hasHeaderWho = !!$('#headerWho', standardChromeState.header);
      const hasLogoutBtn = !!$('#logoutBtn', standardChromeState.header);
      const needsRebuild = user
        ? (standardChromeState.role !== targetRole || !hasHeaderWho || !hasLogoutBtn)
        : (standardChromeState.role !== 'visitor' || hasHeaderWho || hasLogoutBtn);
      if (needsRebuild) {
        renderStandardChrome(standardChromeState.activePage, standardChromeState.mode, user || null, true);
        if (hasI18n()) {
          if (standardChromeState.header) global.I18n.translateDom(standardChromeState.header);
          if (standardChromeState.drawer) global.I18n.translateDom(standardChromeState.drawer);
        }
        return;
      }
    }
    const headerWho = $('#headerWho');
    if (headerWho && user) headerWho.textContent = user.fullName;
    const drawerWho = standardChromeState && standardChromeState.drawer ? $('.who', standardChromeState.drawer) : null;
    if (drawerWho && user) drawerWho.textContent = user.fullName;
    const adminStaff = $('#adminStaffName');
    if (adminStaff && user) adminStaff.textContent = user.fullName;
  }

  function renderForbiddenCard(main, user) {
    const portalHref = user && user.role === 'staff' ? 'admin.html' : (user && user.role === 'patient' ? 'my-appointments.html' : 'index.html');
    const portalKey = user && user.role === 'staff' ? 'nav.adminPortal' : (user && user.role === 'patient' ? 'state.forbidden.portalCta' : 'action.backHome');
    main.innerHTML = `<section class="state-card state-error" role="alert" data-testid="forbidden-state">
      <div class="state-card-icon" aria-hidden="true">
        <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="4.9" y1="4.9" x2="19.1" y2="19.1"/></svg>
      </div>
      <h2 data-i18n="state.forbidden.title">${esc(tr('state.forbidden.title'))}</h2>
      <p class="msg error" data-i18n="state.forbidden.desc">${esc(tr('state.forbidden.desc'))}</p>
      <div class="state-card-actions">
        <a class="btn" href="${portalHref}" data-i18n="${portalKey}">${esc(tr(portalKey))}</a>
        <a class="btn ghost" href="index.html" data-i18n="action.backHome">${esc(tr('action.backHome'))}</a>
      </div>
    </section>`;
  }

  // Pages that need a login call this; it checks the server session (cookie) and returns the profile.
  async function requireLogin(role) {
    const r = await Api.me();
    if (!r.ok) {
      Session.set(null);
      const file = (location.pathname.split('/').pop() || 'index.html');
      location.href = 'login.html?next=' + encodeURIComponent(file);
      return null;
    }
    Session.set(r.data.user);
    syncSessionChrome(r.data.user);
    if (role && r.data.user.role !== role) {
      const main = document.querySelector('main');
      if (main) renderForbiddenCard(main, r.data.user);
      return null;
    }
    return r.data;
  }

  global.renderLayout = renderLayout;
  global.requireLogin = requireLogin;
})(typeof window !== 'undefined' ? window : globalThis);
