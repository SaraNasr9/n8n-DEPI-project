// ---------------------------------------------------------------------------
// assets/js/login.js — Dedicated logic for Login & Registration (P03)
// ---------------------------------------------------------------------------
(function () {
  'use strict';

  function tr(key, vars) {
    if (window.I18n && typeof window.I18n.t === 'function') {
      return window.I18n.t(key, vars);
    }
    return key;
  }

  renderLayout('login.html');

  const nextParam = new URLSearchParams(location.search).get('next');
  const msgEl = $('#msg');
  const tLogin = $('#tabLogin');
  const tReg = $('#tabReg');
  const loginForm = $('#loginForm');
  const regForm = $('#regForm');

  function go(user) {
    if (typeof Session !== 'undefined' && Session.set) {
      Session.set(user);
    }
    if (nextParam && /^[a-z0-9_-]+\.html(\?[^#]*)?$/i.test(nextParam)) {
      location.href = nextParam;
    } else {
      location.href = (user && user.role === 'staff') ? 'admin.html' : 'my-appointments.html';
    }
  }

  function setMode(mode) {
    if (mode === 'register') {
      tReg.classList.add('active');
      tLogin.classList.remove('active');
      loginForm.hidden = true;
      regForm.hidden = false;
    } else {
      tLogin.classList.add('active');
      tReg.classList.remove('active');
      loginForm.hidden = false;
      regForm.hidden = true;
    }
    if (msgEl) msgEl.hidden = true;
  }

  if (tLogin && tReg) {
    tLogin.addEventListener('click', () => setMode('login'));
    tReg.addEventListener('click', () => setMode('register'));
  }

  if (location.hash === '#register') {
    setMode('register');
  }

  // Password visibility toggle
  document.querySelectorAll('.toggle-pwd-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const targetId = btn.dataset.target;
      const input = document.getElementById(targetId);
      if (!input) return;
      if (input.type === 'password') {
        input.type = 'text';
        btn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
      } else {
        input.type = 'password';
        btn.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>';
      }
    });
  });

  // Demo credentials autofill
  document.querySelectorAll('.demo-pill').forEach(pill => {
    pill.addEventListener('click', () => {
      const role = pill.dataset.demo;
      setMode('login');
      if (role === 'staff') {
        $('#le').value = 'staff@clinic.local';
        $('#lp').value = 'StaffDemo#2026';
      } else if (role === 'patient') {
        $('#le').value = 'patient@clinic.local';
        $('#lp').value = 'PatientDemo#2026';
      } else if (role === 'patient2') {
        $('#le').value = 'omared12zxs23@gmail.com';
        $('#lp').value = 'PatientDemo#2026';
      }
    });
  });

  // Handle Login submission
  if (loginForm) {
    loginForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = e.submitter || $('#loginBtn');
      if (typeof setBusy === 'function') setBusy(submitBtn, true, 1);

      const email = $('#le').value.trim();
      const password = $('#lp').value;

      const r = await Api.login({ email, password });
      if (typeof setBusy === 'function') setBusy(submitBtn, false);

      if (r.ok) {
        go(r.data.user);
      } else {
        if (typeof showMsg === 'function') {
          showMsg(msgEl, r.message || tr('login.error'), 'error');
        }
      }
    });
  }

  // Handle Register submission
  if (regForm) {
    regForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const submitBtn = e.submitter || $('#regBtn');
      if (typeof setBusy === 'function') setBusy(submitBtn, true, 1);

      const fullName = $('#rn').value.trim();
      const email = $('#re').value.trim();
      const phone = $('#rph').value.trim();
      const password = $('#rp').value;
      const consent = $('#rc').checked;

      const r = await Api.register({ fullName, email, phone, password, consent });
      if (typeof setBusy === 'function') setBusy(submitBtn, false);

      if (r.ok) {
        go(r.data.user);
      } else {
        if (typeof showMsg === 'function') {
          showMsg(msgEl, r.message || tr('register.error'), 'error');
        }
      }
    });
  }
})();
