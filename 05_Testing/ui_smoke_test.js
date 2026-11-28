// UI smoke test in a real (headless) Chrome:  node 05_Testing/ui_smoke_test.js
// Env: SITE=http://localhost:8080  CHROME=<auto-detected>  SHOTS=./05_Testing/screenshots
// Walks the main patient journey + admin login and saves screenshots.
const path = require('path');
const fs = require('fs');
const puppeteer = require(require.resolve('puppeteer-core', { paths: [__dirname, path.join(__dirname, 'e2e')] }));

function findChrome() {
  if (process.env.CHROME) {
    if (fs.existsSync(process.env.CHROME)) return process.env.CHROME;
    throw new Error(`CHROME env var does not exist: ${process.env.CHROME}`);
  }
  const candidates = [];
  if (process.platform === 'win32') {
    const pf = process.env['PROGRAMFILES'] || 'C:\\Program Files';
    const pf86 = process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)';
    const localApp = process.env.LOCALAPPDATA || '';
    candidates.push(
      path.join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      path.join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
      localApp ? path.join(localApp, 'Google', 'Chrome', 'Application', 'chrome.exe') : '',
      path.join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
      path.join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe')
    );
  } else if (process.platform === 'darwin') {
    candidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Chromium.app/Contents/MacOS/Chromium'
    );
  } else {
    candidates.push(
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/snap/bin/chromium'
    );
  }
  for (const c of candidates) {
    if (c && fs.existsSync(c)) return c;
  }
  throw new Error(`Chrome executable not found for platform ${process.platform}. Set CHROME env var.`);
}

const SITE = (process.env.SITE || 'http://localhost:8080').replace(/\/+$/, '');
const SHOTS = process.env.SHOTS || path.join(__dirname, 'screenshots');
fs.mkdirSync(SHOTS, { recursive: true });
const results = [];
const check = (id, title, ok, info = '') => {
  results.push({ id, title, ok: !!ok, info });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${id} ${title} ${info}`);
};
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({
    executablePath: findChrome(),
    headless: true,
    args: ['--no-sandbox', '--disable-dev-shm-usage'],
    defaultViewport: { width: 1280, height: 900 },
  });

  try {
    const page = await browser.newPage();
    const consoleErrors = [];
    page.on('pageerror', e => consoleErrors.push(e.message));
    const shot = name => page.screenshot({ path: path.join(SHOTS, `${name}.png`), fullPage: true });

    // UI-01: Home page shows services (+ optional RTL/LTR toggle check if present)
    await page.goto(SITE + '/index.html', { waitUntil: 'networkidle0' });
    await page.waitForFunction(() => document.querySelectorAll('#services .card').length > 0, { timeout: 15000 });
    const svcCount = await page.$$eval('#services .card', x => x.length);
    let rtlInfo = '';
    const langToggle = await page.$('[data-testid="lang-toggle"], #langToggle');
    const langActive = langToggle
      ? await page.evaluate(el => !el.hidden && !!window.I18n && getComputedStyle(el).display !== 'none', langToggle)
      : false;
    if (langActive) {
      const initDir = await page.evaluate(() => document.documentElement.dir);
      await langToggle.click();
      await page.waitForFunction(d => document.documentElement.dir !== d, { timeout: 5000 }, initDir);
      const toggledDir = await page.evaluate(() => document.documentElement.dir);
      await (await page.$('[data-testid="lang-toggle"], #langToggle')).click();
      await page.waitForFunction(d => document.documentElement.dir === d, { timeout: 5000 }, initDir);
      rtlInfo = initDir === 'rtl' && toggledDir === 'ltr' ? '' : `unexpected dir flow ${initDir}->${toggledDir}`;
    }
    check('UI-01', 'home page shows services from n8n', svcCount > 0 && !rtlInfo, rtlInfo);
    await shot('01_home');

    // UI-02: Register redirects to My appointments
    const email = `ui_${Date.now()}@example.com`;
    await page.goto(SITE + '/login.html#register', { waitUntil: 'networkidle0' });
    await page.waitForSelector('#rn', { timeout: 10000 });
    await page.type('#rn', 'UI Test Patient');
    await page.type('#re', email);
    await page.type('#rp', 'Password#123');
    await page.click('#rc');
    await shot('02_register');
    const regSubmitSel = '#regForm button[type="submit"], #regForm button:not([type="button"])';
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 20000 }),
      page.click(regSubmitSel),
    ]);
    check('UI-02', 'register redirects to My appointments', page.url().includes('my-appointments.html'), page.url());

    // UI-03: Session cookie is HttpOnly
    const cookies = await page.cookies();
    const sid = cookies.find(c => c.name === 'cb_sid');
    check(
      'UI-03',
      'session cookie is HttpOnly (not readable by JavaScript)',
      sid && sid.httpOnly && !(await page.evaluate(() => document.cookie)).includes('cb_sid')
    );

    // UI-04: Booking page shows free time slots
    await page.goto(SITE + '/book.html', { waitUntil: 'networkidle0' });
    await page.waitForFunction(() => document.querySelectorAll('#svc option').length > 1, { timeout: 15000 });
    const pickedSvc = await page.$$eval('#svc option', opts => {
      const match =
        opts.find(x => /General Consultation|كشف عام|استشارة/i.test(x.textContent)) ||
        opts.find(x => x.value);
      if (!match) return { value: '', name: '' };
      const cleanName = (match.textContent.split(/\s+[-—–]\s+/)[0] || match.textContent).trim();
      return { value: match.value, name: cleanName };
    });
    await page.select('#svc', pickedSvc.value);

    let found = false;
    for (let d = 1; d <= 10 && !found; d++) {
      const day = new Date(Date.now() + d * 86400000).toISOString().slice(0, 10);
      await page.$eval(
        '#day',
        (el, v) => {
          el.value = v;
          el.dispatchEvent(new Event('change', { bubbles: true }));
        },
        day
      );
      await page.waitForFunction(() => document.querySelectorAll('.slot').length > 0, { timeout: 2000 }).catch(() => {});
      found = (await page.$$('.slot')).length > 0;
    }
    check('UI-04', 'booking page shows free time slots', found);

    // UI-05: Booking accepted (pending confirmation)
    const slots = await page.$$('.slot');
    await slots[Math.min(2, slots.length - 1)].click();
    await sleep(300);

    const reviewBtn = await page.$('[data-testid="to-review"], #toReviewBtn');
    if (reviewBtn) {
      const isVisible = await page.evaluate(el => {
        const cs = getComputedStyle(el);
        return !el.hidden && cs.display !== 'none' && cs.visibility !== 'hidden' && el.offsetParent !== null;
      }, reviewBtn);
      const confirmVisible = await page.evaluate(() => {
        const c = document.querySelector('#confirmBtn');
        if (!c) return false;
        const cs = getComputedStyle(c);
        return !c.hidden && cs.display !== 'none' && cs.visibility !== 'hidden' && c.offsetParent !== null;
      });
      if (isVisible && !confirmVisible) {
        await reviewBtn.click();
        await sleep(250);
      }
    }

    await page.waitForSelector('#confirmBtn', { visible: true, timeout: 10000 });
    await shot('03_book_summary');
    await page.click('#confirmBtn');

    await page.waitForFunction(() => {
      const m = document.querySelector('#msg');
      const msgReady = m && !m.hidden && m.textContent.trim().length > 0;
      const resReady = !!document.querySelector('[data-status="pending_calendar_sync"], [data-testid="booking-result"]');
      return msgReady || resReady;
    }, { timeout: 20000 });

    const bookStatus = await page.evaluate(() => {
      const m = document.querySelector('#msg');
      const msg = m && !m.hidden ? m.textContent.trim() : '';
      const badge = document.querySelector('[data-status="pending_calendar_sync"], [data-testid="booking-result"]');
      const hasPendingAttr = !!document.querySelector('[data-status="pending_calendar_sync"]');
      const text = msg || (badge ? badge.textContent.trim() : '');
      const ok =
        hasPendingAttr ||
        /Booking received|Pending confirmation|pending_calendar_sync|تم استلام|بانتظار|قيد/i.test(text);
      return { ok, text };
    });
    check('UI-05', 'booking accepted (pending confirmation)', bookStatus.ok, bookStatus.text);
    await shot('04_book_done');

    // UI-06: My appointments lists the new booking
    if (!page.url().includes('my-appointments.html')) {
      await page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 4000 }).catch(() => {});
    }
    if (!page.url().includes('my-appointments.html')) {
      const portalLink = await page.$('a[href*="my-appointments.html"]');
      if (portalLink) {
        await Promise.all([
          page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 15000 }).catch(() => {}),
          portalLink.click(),
        ]);
      }
    }
    if (!page.url().includes('my-appointments.html')) {
      await page.goto(SITE + '/my-appointments.html', { waitUntil: 'networkidle0' });
    }
    await page.waitForSelector('#list table, #list [data-testid="appt-card"], #list .appt-card, #list .card', { timeout: 15000 });
    const listText = await page.$eval('#list', e => e.textContent);
    const hasBookedSvc =
      (pickedSvc.name && listText.includes(pickedSvc.name)) ||
      /General Consultation|كشف عام|استشارة/i.test(listText);
    check('UI-06', 'My appointments lists the new booking', hasBookedSvc);
    await shot('05_my_appointments');

    // UI-07 & UI-08: Chat assistant
    await page.click('.chat-toggle');
    await page.waitForSelector('.chat-form input', { visible: true, timeout: 10000 });
    await page.type('.chat-form input', 'I have chest pain');
    const chatSubmitSel = '.chat-form button[type="submit"], .chat-form button:not([type="button"])';
    await page.click(chatSubmitSel);
    await page.waitForSelector('.bubble.urgent', { timeout: 30000 });
    check('UI-07', 'chat shows emergency message for urgent text', true);

    const beforeBotCount = await page.$$eval('.bubble.bot:not(.typing)', els => els.length);
    await page.type('.chat-form input', 'What time do you open?');
    await page.click(chatSubmitSel);
    await page.waitForFunction(
      prev => document.querySelectorAll('.bubble.bot:not(.typing)').length > prev,
      { timeout: 60000 },
      beforeBotCount
    );
    check('UI-08', 'chat answers a normal question', true);
    await shot('06_chat');

    // UI-09: Patient cancels from portal (supports native dialog AND accessible HTML modal)
    page.on('dialog', d => d.accept());
    await page.goto(SITE + '/my-appointments.html', { waitUntil: 'networkidle0' });
    await page.waitForSelector('button[data-a="cancel"]', { timeout: 15000 });
    await page.click('button[data-a="cancel"]');

    const cancelModalSel =
      '[data-testid="confirm-cancel-btn"], #cancelConfirmBtn, [role="dialog"] button[data-action="confirm-cancel"], .modal button.danger, .modal [data-confirm]';
    const modalBtn = await page.waitForSelector(cancelModalSel, { visible: true, timeout: 1500 }).catch(() => null);
    if (modalBtn) {
      await modalBtn.click();
    }

    await page.waitForFunction(() => {
      const m = document.querySelector('#msg');
      const msgOk = m && !m.hidden && /cancelled|إلغاء|ملغي|ملغى/i.test(m.textContent);
      const badgeOk = !!document.querySelector('#list [data-status="cancelled"], #list .st-cancelled');
      return msgOk || badgeOk;
    }, { timeout: 20000 });
    check('UI-09', 'patient cancels from portal', true);

    // UI-10: Staff logout + login -> admin dashboard
    await page.click('#logoutBtn');
    await page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 5000 }).catch(() => {});
    await sleep(500);
    await page.goto(SITE + '/login.html', { waitUntil: 'networkidle0' });
    await page.waitForSelector('#le', { timeout: 10000 });
    await page.type('#le', process.env.STAFF_EMAIL || 'staff@clinic.local');
    await page.type('#lp', process.env.STAFF_PASSWORD || 'StaffDemo#2026');
    const loginSubmitSel = '#loginForm button[type="submit"], #loginForm button:not([type="button"])';
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'networkidle0', timeout: 20000 }),
      page.click(loginSubmitSel),
    ]);
    await page.waitForSelector('#kpis .kpi', { timeout: 15000 });
    check('UI-10', 'staff login opens admin dashboard with KPIs', page.url().includes('admin.html'));
    await shot('07_admin_dashboard');

    // UI-11: Admin sees urgent task from chat
    await page.click('button[data-t="tasks"], [data-testid="admin-tab-tasks"]');
    await page.waitForSelector('#tlist table, #tlist [data-kind], #tlist .task-card', { timeout: 15000 });
    const hasUrgentTask = await page.evaluate(() => {
      const text = (document.querySelector('#tlist') || {}).textContent || '';
      const attrMatch = !!document.querySelector('#tlist [data-kind="urgent_message"], #tlist .urgent-row');
      return attrMatch || /URGENT|عاجل/i.test(text);
    });
    check('UI-11', 'admin sees urgent task from chat', hasUrgentTask);
    await shot('08_admin_tasks');

    // UI-12: Admin appointments tab + zero JS errors
    await page.click('button[data-t="appts"], [data-testid="admin-tab-appts"]');
    await sleep(500);
    await page.$eval('#ad', e => { e.value = ''; });
    await page.click('#aload');
    await page.waitForSelector('#alist table, #alist [data-testid="appt-row"], #alist .appt-card, #alist .card', { timeout: 15000 });
    await shot('09_admin_appointments');
    check('UI-12', 'no JavaScript errors on pages', consoleErrors.length === 0, consoleErrors.join(' | '));
  } finally {
    await browser.close().catch(() => {});
  }

  const passed = results.filter(r => r.ok).length;
  console.log(`\n${passed}/${results.length} passed`);
  fs.writeFileSync(path.join(__dirname, 'last_ui_results.json'), JSON.stringify(results, null, 1));
  process.exit(passed === results.length ? 0 : 1);
})().catch(e => {
  console.error(e);
  process.exit(1);
});
