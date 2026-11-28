'use strict';

const fs = require('fs');
const path = require('path');
const http = require('http');
const https = require('https');
const net = require('net');
const assert = require('assert/strict');
const { spawn } = require('child_process');
const puppeteer = require('puppeteer-core');
const { createMockWebhookServer } = require('../mock_webhook_server');

const CANONICAL_PALETTE = {
  '--color-primary': '#0F766E',
  '--color-secondary': '#0D9488',
  '--color-info': '#1E40AF',
  '--color-soft-blue': '#DBEAFE',
  '--color-soft-mint': '#F0FDFA',
  '--color-bg': '#F8FAFC',
  '--color-surface': '#FFFFFF',
  '--color-text': '#102A43',
  '--color-muted': '#64748B',
  '--color-border': '#E2E8F0',
  '--color-success': '#15803D',
  '--color-warning': '#B45309',
  '--color-error': '#B91C1C',
};

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function findChromeExecutable() {
  if (process.env.CHROME) {
    if (fs.existsSync(process.env.CHROME)) return process.env.CHROME;
    throw new Error(`CHROME env var points to missing executable: ${process.env.CHROME}`);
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
      '/Applications/Chromium.app/Contents/MacOS/Chromium',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'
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

  for (const p of candidates) {
    if (p && fs.existsSync(p)) return p;
  }

  throw new Error(
    `Could not find Chrome/Chromium/Edge executable for platform "${process.platform}". Set CHROME=/path/to/chrome.`
  );
}

function allocateFreePort(host = '127.0.0.1') {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.unref();
    srv.on('error', reject);
    srv.listen(0, host, () => {
      const addr = srv.address();
      const port = addr && typeof addr === 'object' ? addr.port : 0;
      srv.close(err => (err ? reject(err) : resolve(port)));
    });
  });
}

function httpGetStatus(urlStr) {
  return new Promise((resolve, reject) => {
    const mod = urlStr.startsWith('https:') ? https : http;
    const req = mod.get(urlStr, res => {
      res.resume();
      resolve(res.statusCode);
    });
    req.on('error', reject);
    req.setTimeout(3000, () => {
      req.destroy(new Error(`Timeout fetching ${urlStr}`));
    });
  });
}

async function waitForHttpReady(urlStr, timeoutMs = 10000) {
  const deadline = Date.now() + timeoutMs;
  let lastErr = null;
  while (Date.now() < deadline) {
    try {
      const status = await httpGetStatus(urlStr);
      if (status === 200) return;
      lastErr = new Error(`Expected 200 from ${urlStr}, got ${status}`);
    } catch (e) {
      lastErr = e;
    }
    await sleep(100);
  }
  throw lastErr || new Error(`Timed out waiting for ${urlStr}`);
}

async function startEnvironment(options = {}) {
  const live = !!(options.live || process.argv.includes('--live'));
  if (live) {
    const baseUrl = (options.site || process.env.SITE || 'http://localhost:8080').replace(/\/+$/, '');
    return {
      live: true,
      baseUrl,
      mock: null,
      webPort: null,
      mockPort: null,
      async stop() {},
    };
  }

  const webPort = options.webPort || await allocateFreePort();
  const baseUrl = `http://localhost:${webPort}`;
  const mock = createMockWebhookServer({
    allowedOrigins: [baseUrl, `http://127.0.0.1:${webPort}`],
  });
  const { port: mockPort } = await mock.start(0, '127.0.0.1');

  const devServerPath = path.resolve(__dirname, '../../../04_Frontend/dev-server.js');
  const child = spawn(process.execPath, [devServerPath], {
    env: {
      ...process.env,
      PORT: String(webPort),
      N8N_URL: `http://127.0.0.1:${mockPort}`,
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let stdoutBuf = '';
  let stderrBuf = '';
  let exitedEarly = false;

  const readyPromise = new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`dev-server.js startup timed out.\nstdout: ${stdoutBuf}\nstderr: ${stderrBuf}`));
    }, 10000);

    child.stdout.on('data', chunk => {
      stdoutBuf += chunk.toString('utf8');
      if (stdoutBuf.includes('Website on http://localhost:')) {
        clearTimeout(timer);
        resolve();
      }
    });
    child.stderr.on('data', chunk => {
      stderrBuf += chunk.toString('utf8');
    });
    child.once('exit', (code, sig) => {
      exitedEarly = true;
      clearTimeout(timer);
      reject(new Error(`dev-server.js exited early (code=${code}, sig=${sig}).\nstderr: ${stderrBuf}`));
    });
  });

  let cleaned = false;
  const stop = async () => {
    if (cleaned) return;
    cleaned = true;
    if (!exitedEarly && !child.killed) {
      try {
        child.kill('SIGTERM');
      } catch {}
      await new Promise(resolve => {
        const force = setTimeout(() => {
          try { child.kill('SIGKILL'); } catch {}
          resolve();
        }, 1500);
        child.once('exit', () => {
          clearTimeout(force);
          resolve();
        });
      });
    }
    await mock.stop();
  };

  const onSig = () => { stop().finally(() => process.exit(1)); };
  const onExit = () => {
    if (!exitedEarly && !child.killed) {
      try { child.kill(); } catch {}
    }
  };
  process.once('SIGINT', onSig);
  process.once('SIGTERM', onSig);
  process.once('exit', onExit);

  try {
    await readyPromise;
    await waitForHttpReady(`${baseUrl}/index.html`, 10000);
  } catch (err) {
    await stop();
    throw err;
  }

  return {
    live: false,
    baseUrl,
    webPort,
    mockPort,
    mock,
    devServer: child,
    async stop() {
      process.removeListener('SIGINT', onSig);
      process.removeListener('SIGTERM', onSig);
      process.removeListener('exit', onExit);
      await stop();
    },
  };
}

async function launchBrowser(options = {}) {
  const executablePath = options.executablePath || findChromeExecutable();
  return puppeteer.launch({
    executablePath,
    headless: options.headless !== undefined ? options.headless : true,
    args: ['--no-sandbox', '--disable-dev-shm-usage', ...(options.args || [])],
    defaultViewport: options.defaultViewport || { width: 1280, height: 900 },
  });
}

async function createPageSession(browser, options = {}) {
  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  if (options.viewport) {
    await page.setViewport(options.viewport);
  }

  const pageErrors = [];
  const consoleErrors = [];
  const requestFailed = [];
  const httpErrors = [];
  const allowedStatuses = new Set(options.allowedStatuses || []);
  const externalIgnoreRe = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//i;

  page.on('pageerror', err => {
    pageErrors.push(err.message || String(err));
  });

  page.on('console', msg => {
    if (msg.type() === 'error') {
      const txt = msg.text();
      const locUrl = (msg.location && msg.location().url) || '';
      if (
        options.includeFavicon !== true &&
        locUrl.endsWith('/favicon.ico') &&
        /status of 404/i.test(txt)
      ) {
        return;
      }
      const statusMatch = /responded with a status of (\d{3})/i.exec(txt);
      if (statusMatch && allowedStatuses.has(Number(statusMatch[1]))) {
        return;
      }
      consoleErrors.push(txt);
    }
  });

  page.on('requestfailed', req => {
    const url = req.url();
    if (externalIgnoreRe.test(url) && options.ignoreExternalFonts !== false) return;
    requestFailed.push({
      url,
      type: req.resourceType(),
      reason: req.failure() ? req.failure().errorText : 'failed',
    });
  });

  page.on('response', res => {
    const status = res.status();
    const url = res.url();
    const type = res.request().resourceType();
    if (
      options.includeFavicon !== true &&
      status === 404 &&
      url.endsWith('/favicon.ico') &&
      (type === 'other' || type === 'image')
    ) {
      return;
    }
    if (status >= 400 && !allowedStatuses.has(status)) {
      httpErrors.push({
        url,
        status,
        type,
      });
    }
  });

  return {
    context,
    page,
    pageErrors,
    consoleErrors,
    requestFailed,
    httpErrors,
    allowStatus(status) {
      allowedStatuses.add(status);
    },
    clearErrors() {
      pageErrors.length = 0;
      consoleErrors.length = 0;
      requestFailed.length = 0;
      httpErrors.length = 0;
    },
    assertNoErrors(opts = {}) {
      assert.equal(pageErrors.length, 0, `Unexpected pageerror(s): ${pageErrors.join(' | ')}`);
      if (!opts.allowConsoleErrors) {
        const filteredConsole = opts.ignoreStatusErrors
          ? consoleErrors.filter(t => !/Failed to load resource: the server responded with a status of/i.test(t))
          : consoleErrors;
        assert.equal(filteredConsole.length, 0, `Unexpected console.error(s): ${filteredConsole.join(' | ')}`);
      }
      if (!opts.allowRequestFailed) {
        assert.equal(requestFailed.length, 0, `Unexpected failed request(s): ${JSON.stringify(requestFailed)}`);
      }
      if (!opts.allowHttpErrors) {
        const filteredHttp = opts.allowedStatuses
          ? httpErrors.filter(e => !opts.allowedStatuses.includes(e.status))
          : httpErrors;
        assert.equal(filteredHttp.length, 0, `Unexpected HTTP >=400 responses: ${JSON.stringify(filteredHttp)}`);
      }
    },
    async close() {
      await context.close().catch(() => {});
    },
  };
}

async function assertNoHorizontalOverflow(page, label = '') {
  const info = await page.evaluate(() => {
    const docEl = document.documentElement;
    const sw = docEl.scrollWidth;
    const iw = window.innerWidth;
    const offenders = [];
    if (sw > iw) {
      for (const el of document.querySelectorAll('body *')) {
        const cs = getComputedStyle(el);
        if (cs.display === 'none' || cs.visibility === 'hidden') continue;
        const r = el.getBoundingClientRect();
        if (r.width === 0 && r.height === 0) continue;
        if (r.right > iw + 1 || r.left < -1) {
          offenders.push({
            tag: el.tagName.toLowerCase(),
            id: el.id || null,
            cls: el.className || null,
            left: Math.round(r.left),
            right: Math.round(r.right),
          });
          if (offenders.length >= 5) break;
        }
      }
    }
    return { scrollWidth: sw, innerWidth: iw, offenders };
  });

  assert.ok(
    info.scrollWidth <= info.innerWidth,
    `Horizontal overflow${label ? ` (${label})` : ''}: scrollWidth=${info.scrollWidth} > innerWidth=${info.innerWidth}. Offenders: ${JSON.stringify(info.offenders)}`
  );
}

async function assertRtlDefault(page) {
  const info = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    dir: document.documentElement.dir,
    computedDir: getComputedStyle(document.documentElement).direction,
  }));
  assert.equal(info.lang, 'ar', `Expected <html lang="ar"> by default, got "${info.lang}"`);
  assert.equal(info.dir, 'rtl', `Expected <html dir="rtl"> by default, got "${info.dir}"`);
  assert.equal(info.computedDir, 'rtl', `Expected computed direction "rtl", got "${info.computedDir}"`);
  return info;
}

async function toggleAndAssertLtr(page, opts = {}) {
  const toggleSel = '[data-testid="lang-toggle"], #langToggle';
  const btn = await page.$(toggleSel);
  assert.ok(btn, `Language toggle not found (${toggleSel})`);
  await btn.click();
  await page.waitForFunction(() => document.documentElement.dir === 'ltr', { timeout: 5000 });

  const ltr = await page.evaluate(() => ({
    lang: document.documentElement.lang,
    dir: document.documentElement.dir,
    computedDir: getComputedStyle(document.documentElement).direction,
    stored: localStorage.getItem('cb_lang'),
  }));
  assert.equal(ltr.lang, 'en', `Expected lang="en" after toggle, got "${ltr.lang}"`);
  assert.equal(ltr.dir, 'ltr', `Expected dir="ltr" after toggle, got "${ltr.dir}"`);
  assert.equal(ltr.computedDir, 'ltr', `Expected computed direction "ltr", got "${ltr.computedDir}"`);
  assert.equal(ltr.stored, 'en', `Expected localStorage.cb_lang === "en", got "${ltr.stored}"`);

  await assertNoHorizontalOverflow(page, 'LTR mode');

  if (opts.roundTrip !== false) {
    const btn2 = await page.$(toggleSel);
    assert.ok(btn2, `Language toggle missing after switch to LTR (${toggleSel})`);
    await btn2.click();
    await page.waitForFunction(() => document.documentElement.dir === 'rtl', { timeout: 5000 });

    const rtl = await page.evaluate(() => ({
      lang: document.documentElement.lang,
      dir: document.documentElement.dir,
      computedDir: getComputedStyle(document.documentElement).direction,
      stored: localStorage.getItem('cb_lang'),
    }));
    assert.equal(rtl.lang, 'ar', `Expected lang="ar" after round-trip, got "${rtl.lang}"`);
    assert.equal(rtl.dir, 'rtl', `Expected dir="rtl" after round-trip, got "${rtl.dir}"`);
    assert.equal(rtl.computedDir, 'rtl', `Expected computed direction "rtl" after round-trip`);
    assert.equal(rtl.stored, 'ar', `Expected localStorage.cb_lang === "ar" after round-trip`);
    await assertNoHorizontalOverflow(page, 'RTL round-trip');
  }
}

async function assertCairoFont(page) {
  const info = await page.evaluate(async () => {
    try { await document.fonts.ready; } catch {}
    const bodyFont = getComputedStyle(document.body).fontFamily || '';
    const h1 = document.querySelector('h1');
    const h1Font = h1 ? (getComputedStyle(h1).fontFamily || '') : null;
    const btn = document.querySelector('button');
    const btnFont = btn ? (getComputedStyle(btn).fontFamily || '') : null;
    const inp = document.querySelector('input, select, textarea');
    const inpFont = inp ? (getComputedStyle(inp).fontFamily || '') : null;

    const links = Array.from(document.querySelectorAll('link[rel="stylesheet"]')).map(l => l.href || '');
    const hasCairoLink = links.some(h => /cairo/i.test(h));

    let hasCairoFontFace = false;
    for (const sheet of document.styleSheets) {
      try {
        for (const rule of sheet.cssRules || []) {
          if (rule.type === CSSRule.FONT_FACE_RULE && /cairo/i.test(rule.style.fontFamily || '')) {
            hasCairoFontFace = true;
          }
        }
      } catch {
        // Cross-origin stylesheet read blocked (e.g. fonts.googleapis.com)
      }
    }

    const loadedCairo = Array.from(document.fonts || []).some(
      f => /cairo/i.test(f.family) && f.status === 'loaded'
    );

    return { bodyFont, h1Font, btnFont, inpFont, hasCairoLink, hasCairoFontFace, loadedCairo };
  });

  assert.match(info.bodyFont, /cairo/i, `Expected body fontFamily to include Cairo, got "${info.bodyFont}"`);
  if (info.h1Font !== null) {
    assert.match(info.h1Font, /cairo/i, `Expected h1 fontFamily to include Cairo, got "${info.h1Font}"`);
  }
  if (info.btnFont !== null) {
    assert.match(info.btnFont, /cairo/i, `Expected button fontFamily to include Cairo, got "${info.btnFont}"`);
  }
  if (info.inpFont !== null) {
    assert.match(info.inpFont, /cairo/i, `Expected input fontFamily to include Cairo, got "${info.inpFont}"`);
  }
  assert.ok(
    info.hasCairoLink || info.hasCairoFontFace || info.loadedCairo,
    `Expected Cairo <link> stylesheet or @font-face rule on page`
  );
  return info;
}

function normalizeColorValue(val) {
  const s = String(val || '').trim();
  if (/^#[0-9a-f]{3}$/i.test(s)) {
    return ('#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3]).toUpperCase();
  }
  if (/^#[0-9a-f]{6}$/i.test(s)) return s.toUpperCase();
  const rgb = /^rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)$/i.exec(s);
  if (rgb) {
    return (
      '#' +
      [rgb[1], rgb[2], rgb[3]]
        .map(n => Number(n).toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase()
    );
  }
  return s.toUpperCase();
}

async function assertPaletteTokens(page) {
  const result = await page.evaluate(tokenNames => {
    const rootStyle = getComputedStyle(document.documentElement);
    const tokens = {};
    for (const name of tokenNames) {
      tokens[name] = rootStyle.getPropertyValue(name).trim();
    }
    const bodyStyle = getComputedStyle(document.body);
    return {
      tokens,
      bodyBg: bodyStyle.backgroundColor,
      bodyColor: bodyStyle.color,
    };
  }, Object.keys(CANONICAL_PALETTE));

  for (const [name, expected] of Object.entries(CANONICAL_PALETTE)) {
    const actual = normalizeColorValue(result.tokens[name]);
    assert.equal(actual, expected, `Token ${name}: expected ${expected}, got "${result.tokens[name]}"`);
  }
  assert.equal(result.bodyBg, 'rgb(248, 250, 252)', `Expected body backgroundColor rgb(248, 250, 252), got ${result.bodyBg}`);
  assert.equal(result.bodyColor, 'rgb(16, 42, 67)', `Expected body color rgb(16, 42, 67), got ${result.bodyColor}`);
  return result;
}

async function assertFocusVisible(page, selector) {
  if (selector) {
    const exists = await page.$(selector);
    assert.ok(exists, `assertFocusVisible: target selector "${selector}" not found`);

    // Try keyboard Tab traversal first so :focus-visible activates naturally
    let matched = false;
    for (let i = 0; i < 60; i++) {
      await page.keyboard.press('Tab');
      matched = await page.evaluate(sel => {
        const el = document.activeElement;
        return !!(el && el.matches(sel));
      }, selector);
      if (matched) break;
    }

    if (!matched) {
      // Fallback: trigger keyboard modality then focus target
      await page.keyboard.press('Shift');
      await page.evaluate(sel => {
        const el = document.querySelector(sel);
        if (el) {
          try { el.focus({ focusVisible: true }); } catch { el.focus(); }
        }
      }, selector);
    }
  } else {
    await page.keyboard.press('Tab');
  }

  const focusInfo = await page.evaluate(() => {
    const el = document.activeElement;
    if (!el || el === document.body || el === document.documentElement) {
      return { focused: false };
    }
    const cs = getComputedStyle(el);
    return {
      focused: true,
      tag: el.tagName.toLowerCase(),
      id: el.id || null,
      outlineStyle: cs.outlineStyle,
      outlineWidth: parseFloat(cs.outlineWidth) || 0,
      boxShadow: cs.boxShadow,
    };
  });

  assert.ok(focusInfo.focused, 'No element received keyboard focus');
  const hasOutline = focusInfo.outlineStyle !== 'none' && focusInfo.outlineWidth > 0;
  const hasShadow = focusInfo.boxShadow && focusInfo.boxShadow !== 'none';
  assert.ok(
    hasOutline || hasShadow,
    `Focused element <${focusInfo.tag}${focusInfo.id ? '#' + focusInfo.id : ''}> has no visible focus indicator (outlineStyle=${focusInfo.outlineStyle}, outlineWidth=${focusInfo.outlineWidth}, boxShadow=${focusInfo.boxShadow})`
  );
  return focusInfo;
}

function attachAssetTracker(page, baseUrl, options = {}) {
  const origin = new URL(baseUrl).origin;
  const seen = [];
  const failed = [];
  const ignoreFavicon = options.includeFavicon !== true;

  const isImplicitFavicon = (u, type) =>
    ignoreFavicon && u === `${origin}/favicon.ico` && (type === 'other' || type === 'image');

  const onResponse = res => {
    const u = res.url();
    if (!u.startsWith(origin)) return;
    if (u.startsWith(`${origin}/webhook/`)) return;
    const type = res.request().resourceType();
    if (isImplicitFavicon(u, type) && res.status() === 404) return;
    seen.push({ url: u, status: res.status(), type });
  };
  const onFailed = req => {
    const u = req.url();
    if (!u.startsWith(origin)) return;
    if (u.startsWith(`${origin}/webhook/`)) return;
    const type = req.resourceType();
    if (isImplicitFavicon(u, type)) return;
    failed.push({ url: u, type, reason: req.failure() ? req.failure().errorText : 'failed' });
  };

  page.on('response', onResponse);
  page.on('requestfailed', onFailed);

  return {
    seen,
    failed,
    detach() {
      page.off('response', onResponse);
      page.off('requestfailed', onFailed);
    },
  };
}

async function assertAssetsHttp200(page, baseUrl, options = {}) {
  const origin = new URL(baseUrl).origin;

  if (options.url) {
    const tracker = attachAssetTracker(page, baseUrl, options);
    try {
      await page.goto(options.url, { waitUntil: 'networkidle0' });
    } finally {
      tracker.detach();
    }
    assert.equal(tracker.failed.length, 0, `Same-origin asset request(s) failed: ${JSON.stringify(tracker.failed)}`);
    const bad = tracker.seen.filter(r => r.status !== 200 && r.status !== 304);
    assert.equal(bad.length, 0, `Non-200 same-origin asset(s): ${JSON.stringify(bad)}`);
    assert.ok(tracker.seen.length > 0, `No same-origin assets captured for ${options.url}`);
    return tracker.seen;
  }

  if (options.tracker) {
    assert.equal(options.tracker.failed.length, 0, `Same-origin asset request(s) failed: ${JSON.stringify(options.tracker.failed)}`);
    const bad = options.tracker.seen.filter(r => r.status !== 200 && r.status !== 304);
    assert.equal(bad.length, 0, `Non-200 same-origin asset(s): ${JSON.stringify(bad)}`);
    return options.tracker.seen;
  }

  // Fallback when already on a page: inspect all linked same-origin scripts/styles/images/links
  const assetUrls = await page.evaluate(orig => {
    const urls = new Set([location.href.split('#')[0]]);
    for (const s of document.querySelectorAll('script[src]')) {
      if (s.src.startsWith(orig)) urls.add(s.src);
    }
    for (const l of document.querySelectorAll('link[rel="stylesheet"][href], link[rel="icon"][href]')) {
      if (l.href.startsWith(orig)) urls.add(l.href);
    }
    for (const img of document.querySelectorAll('img[src]')) {
      if (img.src.startsWith(orig)) urls.add(img.src);
    }
    return Array.from(urls);
  }, origin);

  const results = [];
  for (const u of assetUrls) {
    if (u.startsWith(`${origin}/webhook/`)) continue;
    const status = await httpGetStatus(u);
    results.push({ url: u, status });
  }
  const bad = results.filter(r => r.status !== 200);
  assert.equal(bad.length, 0, `Non-200 same-origin asset(s): ${JSON.stringify(bad)}`);
  return results;
}

// Test registry
const _registry = [];

function registerTest(spec) {
  if (!spec || !spec.id || !spec.tier || !spec.feature || !spec.title || typeof spec.run !== 'function') {
    throw new Error(`Invalid test spec: ${JSON.stringify(spec)}`);
  }
  if (_registry.some(t => t.id === spec.id)) {
    throw new Error(`Duplicate test ID registered: ${spec.id}`);
  }
  _registry.push(spec);
  return spec;
}

function getRegisteredTests() {
  return [..._registry];
}

function clearRegisteredTests() {
  _registry.length = 0;
}

async function runTests(options = {}) {
  const tierOpt = options.tier ?? 'all';
  const dryRun = !!options.dryRun;
  const filter = options.filter ? String(options.filter).toLowerCase() : '';
  const tests = _registry.filter(t => {
    if (tierOpt !== 'all' && String(t.tier) !== String(tierOpt)) return false;
    if (filter && !t.id.toLowerCase().includes(filter) && !t.title.toLowerCase().includes(filter) && !String(t.feature).toLowerCase().includes(filter)) {
      return false;
    }
    return true;
  });

  const startedAt = Date.now();
  const results = [];

  if (dryRun) {
    for (const t of tests) {
      results.push({ id: t.id, tier: t.tier, feature: t.feature, title: t.title, ok: true, skipped: false, durationMs: 0, error: null });
    }
    return {
      dryRun: true,
      summary: { total: results.length, passed: results.length, failed: 0, durationMs: 0 },
      results,
    };
  }

  const env = await startEnvironment({ live: options.live, site: options.site });
  const browser = await launchBrowser({ executablePath: options.executablePath });

  try {
    for (const t of tests) {
      if (env.mock && options.resetBetweenTests !== false) {
        env.mock.resetState();
      }
      const session = await createPageSession(browser, options);
      const t0 = Date.now();
      let ok = false;
      let errMsg = null;
      try {
        await t.run({
          page: session.page,
          session,
          baseUrl: env.baseUrl,
          mock: env.mock,
          live: env.live,
          assert,
          helpers: {
            sleep,
            assertRtlDefault,
            toggleAndAssertLtr,
            assertNoHorizontalOverflow,
            assertCairoFont,
            assertPaletteTokens,
            assertFocusVisible,
            assertAssetsHttp200,
            attachAssetTracker,
          },
        });
        ok = true;
      } catch (err) {
        errMsg = err && err.stack ? err.stack : String(err);
      } finally {
        await session.close();
      }
      results.push({
        id: t.id,
        tier: t.tier,
        feature: t.feature,
        title: t.title,
        ok,
        durationMs: Date.now() - t0,
        error: errMsg,
      });
    }
  } finally {
    await browser.close().catch(() => {});
    await env.stop();
  }

  const passed = results.filter(r => r.ok).length;
  return {
    dryRun: false,
    summary: {
      total: results.length,
      passed,
      failed: results.length - passed,
      durationMs: Date.now() - startedAt,
    },
    results,
  };
}

module.exports = {
  CANONICAL_PALETTE,
  sleep,
  findChromeExecutable,
  allocateFreePort,
  startEnvironment,
  launchBrowser,
  createPageSession,
  assertRtlDefault,
  toggleAndAssertLtr,
  assertNoHorizontalOverflow,
  assertCairoFont,
  assertPaletteTokens,
  assertFocusVisible,
  attachAssetTracker,
  assertAssetsHttp200,
  registerTest,
  getRegisteredTests,
  clearRegisteredTests,
  runTests,
  assert,
};
