// Responsive + touch-target check across phone, tablet and desktop widths.
// Collects every failure, then exits 1 if there were any. Screenshots land in
// shots/responsive/. Requires API + worker (demo mode) + client + seeded demo user.
const fs = require('fs');
const puppeteer = require('puppeteer-core');
const path = require('path');

const SHOTS = path.join(__dirname, 'shots', 'responsive');
fs.rmSync(SHOTS, { recursive: true, force: true });
fs.mkdirSync(SHOTS, { recursive: true });
const APP = process.env.APP_URL || 'http://localhost:5173';
const API = process.env.API_URL || 'http://localhost:3001';
const CHROME =
  process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const WIDTHS = [360, 390, 768, 1280];
const MOBILE_BELOW = 768; // touch-target and input font rules apply under this
const COLLAPSE_BELOW = 1024; // file list is collapsible under this
const NAV_WIDTH = 390; // bottom nav, file toggle and reduced motion checks
const TOGGLE = 'button[aria-expanded][aria-controls]';
const DESKTOP_WIDTH = 1280; // keyboard focus check
// Temporary project name prefix; the full name is long with nothing to wrap on.
const TEMP_PREFIX = 'tmpResponsive';
const tempName = () => `${TEMP_PREFIX}${'UnbrokenProjectName'.repeat(4)}${Date.now()}`;

// Over 80 characters with nothing to wrap on.
const LONG_NAME = `src/${'veryLongUnbrokenModuleName'.repeat(4)}.js`;
const TEMP_FILES = [
  {
    filename: LONG_NAME,
    content:
      'const API_KEY = "sk_live_abc123def456";\n\n// TODO: remove debugging\nfunction run(input) {\n  console.log(input);\n  return eval(input);\n}\n\nmodule.exports = { run };\n',
  },
  // More than six files makes ProjectView render its file filter input.
  ...[1, 2, 3, 4, 5, 6].map((n) => ({
    filename: `src/helper${n}.js`,
    content: `export const value${n} = ${n};\n`,
  })),
];

const failures = [];
const fail = (type, width, page, detail) => failures.push({ type, width, page, detail });

let token;
async function api(method, url, body) {
  const res = await fetch(`${API}${url}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`${method} ${url} -> ${res.status}`);
  return res.status === 204 ? null : res.json();
}

async function waitForAudit(auditId) {
  const deadline = Date.now() + 60000;
  while (Date.now() < deadline) {
    const audit = await api('GET', `/api/audits/${auditId}`);
    if (audit.status === 'completed') return audit;
    if (audit.status === 'failed') throw new Error(`audit failed: ${audit.errorMessage}`);
    await new Promise((r) => setTimeout(r, 1000));
  }
  throw new Error('audit did not complete in 60s');
}

// The seeded project: any project of the demo account with files and a completed
// audit, excluding temporary ones left behind by an interrupted run.
async function findSeeded() {
  const projects = await api('GET', '/api/projects');
  for (const p of projects) {
    if (p.name.startsWith(TEMP_PREFIX)) continue;
    const audit = (p.audits || []).find((a) => a.status === 'completed');
    if (!audit || !p._count?.files) continue;
    const full = await api('GET', `/api/projects/${p.id}`);
    const files = full.files.map((f) => f.filename);
    const history = await api('GET', `/api/projects/${p.id}/audits`);
    const completed = history.filter((a) => a.status === 'completed').length;
    return { label: 'seeded', id: p.id, auditId: audit.id, file: files[0], files, completed };
  }
  throw new Error('no seeded project with files and a completed audit (run `npm run seed`)');
}

// --- in-page helpers ------------------------------------------------------

// Recharts draws lines from JavaScript: dots appear only once a line has been
// drawn, and until then a long dash gap hides the rest of the path.
function chartState() {
  return [...document.querySelectorAll('.recharts-line')].map((line) => {
    const path = line.querySelector('.recharts-line-curve');
    const dash = (path?.getAttribute('stroke-dasharray') || '').split(/[\s,]+/).map(parseFloat);
    const gaps = dash.filter((v, i) => i % 2 === 1);
    return {
      dots: line.querySelectorAll('.recharts-line-dots circle').length,
      hidden: Math.round(Math.max(0, ...gaps)),
    };
  });
}
const chartDrawn = (lines) => lines.every((l) => l.dots > 0 && l.hidden <= 6);

// Loading is done and every finite entry animation/transition has finished.
async function settle(page) {
  await page.waitForNetworkIdle({ idleTime: 250, timeout: 15000 });
  await page.evaluate(() => document.fonts.ready.then(() => true));
  await page.waitForFunction(
    () =>
      document
        .getAnimations()
        .every(
          (a) => a.playState !== 'running' || a.effect.getComputedTiming().iterations === Infinity
        ),
    { timeout: 10000 }
  );
  await page.waitForFunction(`(${chartDrawn})((${chartState})())`, { timeout: 10000 });
}

async function checkOverflow(page, width, name) {
  const result = await page.evaluate(() => {
    const root = document.documentElement;
    // clientWidth excludes a classic scrollbar, which would otherwise hide overflow.
    const limit = Math.min(window.innerWidth, root.clientWidth);
    if (root.scrollWidth <= limit) return null;
    const culprits = [...document.body.querySelectorAll('*')].filter((el) => {
      if (el.getBoundingClientRect().right <= limit + 0.5) return false;
      // Skip content that an ancestor scrolls or clips.
      for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
        if (getComputedStyle(a).overflowX !== 'visible') return false;
      }
      return true;
    });
    // Innermost offenders are the useful ones.
    const inner = culprits.filter((el) => !culprits.some((o) => o !== el && el.contains(o)));
    return {
      scrollWidth: root.scrollWidth,
      limit,
      who: inner.slice(0, 4).map((el) => {
        const text = el.textContent.trim().slice(0, 40);
        return `<${el.tagName.toLowerCase()} class="${(el.getAttribute('class') || '').slice(0, 60)}"> "${text}" right=${Math.round(el.getBoundingClientRect().right)}`;
      }),
    };
  });
  if (result) {
    fail(
      'overflow',
      width,
      name,
      `scrollWidth ${result.scrollWidth} > ${result.limit}; ${result.who.join(' | ')}`
    );
  }
}

// The modal overlay is fixed, so its overflow never widens the document.
async function checkSheetOverflow(page, width, name, scope) {
  const sheet = await page.$eval(`${scope} > div`, (el) => ({
    scrollWidth: el.scrollWidth,
    clientWidth: el.clientWidth,
  }));
  if (sheet.scrollWidth > sheet.clientWidth) {
    fail('overflow', width, name, `modal sheet scrollWidth ${sheet.scrollWidth} > ${sheet.clientWidth}`);
  }
}

// `scope` limits the check to a modal so the page behind it is not re-reported.
async function checkTargets(page, width, name, scope) {
  if (width >= MOBILE_BELOW) return;
  const found = await page.evaluate((scope) => {
    const root = scope ? document.querySelector(scope) : document.body;
    const textInput =
      'input:not([type]), input[type=text], input[type=email], input[type=password], input[type=search], input[type=url], input[type=tel], input[type=number], textarea';
    const selector = `button, select, summary, nav a, a.btn-ghost, a.btn-primary, label:has(input[type=checkbox]), ${textInput}`;
    const out = [];
    for (const el of root.querySelectorAll(selector)) {
      if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
      const r = el.getBoundingClientRect();
      if (r.width <= 1 || r.height <= 1) continue; // zero-size or visually hidden
      const tag = el.tagName.toLowerCase();
      const label = (
        el.getAttribute('aria-label') ||
        (tag === 'select' ? '' : el.textContent.trim()) ||
        el.getAttribute('title') ||
        el.getAttribute('placeholder') ||
        el.getAttribute('type') ||
        ''
      )
        .replace(/\s+/g, ' ')
        .slice(0, 50);
      const id = `${tag} "${label}"`;
      const size = `${+r.width.toFixed(1)}x${+r.height.toFixed(1)}`;
      if (r.height < 43.5) out.push(['tap-height', `${id} is ${size}, height < 44`]);
      if (tag === 'button' && r.width < 43.5) {
        out.push(['tap-width', `${id} is ${size}, width < 44`]);
      }
      if (el.matches(textInput)) {
        const px = parseFloat(getComputedStyle(el).fontSize);
        if (px < 16) out.push(['font-size', `${id} font-size ${px}px < 16`]);
      }
    }
    return out;
  }, scope || null);
  found.forEach(([type, detail]) => fail(type, width, name, detail));
}

async function checkMotion(page, width, name) {
  if (width !== NAV_WIDTH) return;
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  const found = await page.evaluate(() => {
    const seconds = (list) =>
      Math.max(...list.split(',').map((v) => parseFloat(v) / (v.trim().endsWith('ms') ? 1000 : 1)));
    const out = [];
    for (const el of document.querySelectorAll('*')) {
      for (const pseudo of [null, '::before', '::after']) {
        const s = getComputedStyle(el, pseudo);
        if (pseudo && ['none', 'normal'].includes(s.content)) continue;
        const anim = seconds(s.animationDuration);
        const trans = seconds(s.transitionDuration);
        if (anim > 0.01 || trans > 0.01) {
          out.push(
            `<${el.tagName.toLowerCase()}${pseudo || ''} class="${(el.getAttribute('class') || '').slice(0, 60)}"> animation ${anim}s transition ${trans}s`
          );
        }
      }
    }
    return out;
  });
  found.forEach((detail) => fail('reduced-motion', width, name, detail));
  await page.emulateMediaFeatures([]);
}

// Bottom nav contents, and the end of the page clearing the bar once scrolled.
async function checkBottomNav(page, width, name) {
  if (width !== NAV_WIDTH) return;
  await page.evaluate(() =>
    window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' })
  );
  const result = await page.evaluate(() => {
    const nav = document.querySelector('nav[aria-label="Primary"]');
    if (!nav || !nav.checkVisibility()) return { problems: ['no visible nav[aria-label="Primary"]'] };
    const problems = [];
    const has = (sel, text) =>
      [...nav.querySelectorAll(sel)].some(
        (e) => e.checkVisibility() && e.textContent.trim() === text
      );
    if (!has('a', 'Dashboard')) problems.push('bottom nav has no Dashboard link');
    if (!has('a', 'Settings')) problems.push('bottom nav has no Settings link');
    if (!has('button', 'Sign out')) problems.push('bottom nav has no Sign out button');

    // Lowest painted point of main content, clipped to any scrolling ancestor.
    let lowest = 0;
    let what = '';
    const main = document.querySelector('main');
    for (const el of main.querySelectorAll('*')) {
      if (!el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) continue;
      const ownText = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!ownText && !el.matches('button, input, textarea, select, a, svg')) continue;
      let bottom = el.getBoundingClientRect().bottom;
      for (let a = el.parentElement; a && a !== main; a = a.parentElement) {
        if (getComputedStyle(a).overflowY !== 'visible') {
          bottom = Math.min(bottom, a.getBoundingClientRect().bottom);
        }
      }
      if (bottom > lowest) {
        lowest = bottom;
        what = `<${el.tagName.toLowerCase()}> "${el.textContent.trim().slice(0, 40)}"`;
      }
    }
    const top = nav.getBoundingClientRect().top;
    const covered = lowest > top + 0.5 ? `${what} ends at ${lowest.toFixed(1)}, bar top ${top.toFixed(1)}` : null;
    return { problems, covered };
  });
  result.problems.forEach((p) => fail('bottom-nav', width, name, p));
  if (result.covered) fail('bottom-clearance', width, name, result.covered);
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
}

async function runChecks(page, width, name, scope) {
  await checkOverflow(page, width, name);
  if (scope) await checkSheetOverflow(page, width, name, scope);
  await checkTargets(page, width, name, scope);
  await checkMotion(page, width, name);
  await page.screenshot({ path: `${SHOTS}/${width}-${name}.png`, fullPage: true });
}

async function clickText(page, selector, text) {
  const clicked = await page.evaluate(
    ({ selector, text }) => {
      const el = [...document.querySelectorAll(selector)].find(
        (e) => e.checkVisibility() && e.textContent.trim().includes(text)
      );
      el?.click();
      return Boolean(el);
    },
    { selector, text }
  );
  if (!clicked) throw new Error(`no visible ${selector} with text "${text}"`);
}

// --- page flows -----------------------------------------------------------

// A page that fails to load or drive is one failure; the rest still run.
async function step(width, name, fn) {
  try {
    await fn();
  } catch (err) {
    fail('load', width, name, err.message.split('\n')[0]);
  }
}

async function open(page, url, readyText, readySelector) {
  await page.goto(`${APP}${url}`, { waitUntil: 'networkidle0' });
  await page.waitForFunction(
    ({ text, selector }) =>
      document.body.textContent.includes(text) && Boolean(document.querySelector(selector)),
    { timeout: 15000 },
    { text: readyText, selector: readySelector }
  );
  await settle(page);
}

const fileButton = (filename) => `button[title="${filename}"]`;

const listState = (page, filename) =>
  page.evaluate(
    ({ toggle, file }) => {
      const t = document.querySelector(toggle);
      if (!t || !t.checkVisibility()) return null;
      return {
        expanded: t.getAttribute('aria-expanded'),
        listVisible: Boolean(document.querySelector(file)?.checkVisibility()),
      };
    },
    { toggle: TOGGLE, file: fileButton(filename) }
  );

// Without this, a page with no issue cards would pass the size checks silently.
async function checkIssueCards(page, width, name) {
  const visible = await page.$$eval('button', (buttons) =>
    buttons.some((b) => b.textContent.trim() === 'Mark resolved' && b.checkVisibility())
  );
  if (!visible) fail('issue-cards', width, name, 'no visible "Mark resolved" button');
}

// For widths where the list is not collapsible: the row must simply be on screen.
async function checkRowVisible(page, width, name, filename, when) {
  const visible = await page.evaluate((selector) => {
    const el = document.querySelector(selector);
    if (!el?.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true })) return false;
    const r = el.getBoundingClientRect();
    return r.width > 1 && r.height > 1;
  }, fileButton(filename));
  if (!visible) fail('file-toggle', width, name, `file row not visible ${when} opening a file`);
}

async function checkSeverityFilters(page, width, name) {
  const read = () =>
    page.$$eval('main button', (buttons) =>
      buttons
        .map((b) => ({
          match: b.textContent.trim().match(/^([^A-Za-z]*)(critical|high|medium|low)$/i),
          pressed: b.getAttribute('aria-pressed'),
          visible: b.checkVisibility(),
        }))
        .filter((b) => b.match && b.visible)
        .map((b) => ({ glyph: b.match[1].trim(), label: b.match[2].toLowerCase(), pressed: b.pressed }))
    );
  const chips = await read();
  if (chips.length !== 4) {
    fail('severity-filter', width, name, `found ${chips.length} of 4 labelled severity filters`);
    return;
  }
  for (const c of chips) {
    if (!['true', 'false'].includes(c.pressed)) {
      fail('severity-filter', width, name, `"${c.label}" has no aria-pressed`);
    }
    if (!/[\u25cf\u25b2\u25c6\u25cb]/.test(c.glyph)) {
      fail('severity-filter', width, name, `"${c.label}" shows no glyph`);
    }
  }
  // aria-pressed must follow the click, then go back.
  for (const want of ['true', 'false']) {
    await page.$$eval('main button[aria-pressed]', (buttons) =>
      buttons.find((b) => /critical$/i.test(b.textContent.trim()))?.click()
    );
    await settle(page);
    const got = (await read()).find((c) => c.label === 'critical')?.pressed;
    if (got !== want) {
      fail('severity-filter', width, name, `after click "critical" aria-pressed=${got}, wanted ${want}`);
    }
  }
}

// Delete buttons may be revealed on hover; keyboard users must see them too.
async function checkDeleteFocus(page, width, name, filename) {
  await page.focus(fileButton(filename));
  await page.keyboard.press('Tab'); // real key press, so :focus-visible applies
  await settle(page);
  const result = await page.evaluate((selector) => {
    const el = document.activeElement;
    const row = document.querySelector(selector)?.parentElement;
    const isDelete = row?.contains(el) && /delete/i.test(el.getAttribute('aria-label') || el.title);
    let opacity = 1;
    for (let a = el; a; a = a.parentElement) opacity *= parseFloat(getComputedStyle(a).opacity);
    return { isDelete, opacity };
  }, fileButton(filename));
  if (!result.isDelete) {
    fail('focus-visible', width, name, 'Tab from the file name did not reach its delete button');
  } else if (result.opacity < 0.999) {
    fail('focus-visible', width, name, `focused delete button has opacity ${+result.opacity.toFixed(2)}`);
  }
  await page.evaluate(() => document.activeElement.blur());
}

// Resolves one issue to raise a toast, measures it against the bar, then reopens.
async function checkToast(page, width, name) {
  await clickText(page, 'button', 'Mark resolved');
  const message = 'Issue marked resolved';
  await page.waitForFunction((t) => document.body.textContent.includes(t), { timeout: 10000 }, message);
  await settle(page);
  const result = await page.evaluate((text) => {
    const toast = [...document.querySelectorAll('div')].find(
      (d) => d.children.length === 0 && d.textContent.trim() === text
    );
    const nav = document.querySelector('nav[aria-label="Primary"]');
    if (!toast?.checkVisibility() || !nav?.checkVisibility()) return null;
    const t = toast.getBoundingClientRect();
    return { top: t.top, bottom: t.bottom, bar: nav.getBoundingClientRect().top };
  }, message);
  await page.screenshot({ path: `${SHOTS}/${width}-${name}-toast.png` });
  if (!result) {
    fail('toast', width, name, 'toast or bottom nav not visible');
  } else if (result.bottom > result.bar + 0.5 || result.top < 0) {
    fail('toast', width, name, `toast spans ${result.top.toFixed(1)}-${result.bottom.toFixed(1)}, bar top ${result.bar.toFixed(1)}`);
  }
  await clickText(page, 'button', 'Reopen');
  await settle(page);
}

// With reduced motion the chart must be complete from the moment it renders.
async function checkChartMotion(page, width, project) {
  const name = `timeline-${project.label}-reduced`;
  await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
  try {
    await page.goto(`${APP}/projects/${project.id}/timeline`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(
      () => document.querySelectorAll('.recharts-line-curve').length === 2,
      { timeout: 15000, polling: 'mutation' }
    );
    // The first frame looks complete even when an animation is about to start,
    // so watch for a while and keep the worst state of each line.
    const lines = await page.evaluate(`new Promise((resolve) => {
      const worst = (${chartState})();
      const end = performance.now() + 600;
      const sample = () => {
        (${chartState})().forEach((l, i) => {
          worst[i].dots = Math.min(worst[i].dots, l.dots);
          worst[i].hidden = Math.max(worst[i].hidden, l.hidden);
        });
        if (performance.now() < end) requestAnimationFrame(sample);
        else resolve(worst);
      };
      requestAnimationFrame(sample);
    })`);
    if (lines.some((l) => l.dots !== project.completed || l.hidden > 6)) {
      fail(
        'reduced-motion',
        width,
        name,
        `chart drawn progressively: ${lines
          .map((l) => `${l.dots}/${project.completed} dots, ${l.hidden}px of path hidden`)
          .join('; ')}`
      );
    }
  } finally {
    await page.emulateMediaFeatures([]);
  }
}

async function projectView(page, width, project) {
  const name = `project-${project.label}`;
  await open(page, `/projects/${project.id}`, 'Run audit', 'h1');
  const collapsible = width < COLLAPSE_BELOW;
  const before = collapsible ? await listState(page, project.file) : null;
  if (collapsible) {
    if (!before) {
      fail('file-toggle', width, name, `no visible ${TOGGLE} for the file list`);
    } else {
      if (before.expanded !== 'true' || !before.listVisible) {
        fail('file-toggle', width, name, `list not open by default (aria-expanded=${before.expanded}, visible=${before.listVisible})`);
      }
      const missing = await page.evaluate(
        ({ toggle, rows }) => {
          const id = document.querySelector(toggle).getAttribute('aria-controls');
          const list = document.getElementById(id);
          return rows.filter((row) => !list?.contains(document.querySelector(row))).length;
        },
        { toggle: TOGGLE, rows: project.files.map(fileButton) }
      );
      if (missing) {
        fail('file-toggle', width, name, `aria-controls element does not contain ${missing} of ${project.files.length} file rows`);
      }
    }
  }
  if (!collapsible) await checkRowVisible(page, width, name, project.file, 'before');
  // Measure with the list open, then with a file open.
  await runChecks(page, width, `${name}-list`);

  if (!(await page.$(fileButton(project.file)))) throw new Error(`no file button for ${project.file}`);
  if (before && !before.listVisible) await page.click(TOGGLE);
  await page.$eval(fileButton(project.file), (el) => el.click());
  await page.waitForSelector('pre code', { timeout: 10000 });
  await settle(page);
  await runChecks(page, width, name);
  await checkSeverityFilters(page, width, name);
  if (width === DESKTOP_WIDTH) await checkDeleteFocus(page, width, name, project.file);
  if (project.label === 'long-name') await checkIssueCards(page, width, name);
  if (!collapsible) await checkRowVisible(page, width, name, project.file, 'after');

  if (collapsible && before) {
    const after = await listState(page, project.file);
    if (!after || after.expanded !== 'false' || after.listVisible) {
      fail('file-toggle', width, name, `list did not collapse after opening a file (${JSON.stringify(after)})`);
    }
    // The button must work in both directions.
    let previous = after;
    for (let i = 0; i < 2 && previous; i++) {
      await page.click(TOGGLE);
      await settle(page);
      const next = await listState(page, project.file);
      const want = previous.expanded === 'true' ? 'false' : 'true';
      if (!next || next.expanded !== want || next.listVisible !== (want === 'true')) {
        fail('file-toggle', width, name, `clicking toggle gave ${JSON.stringify(next)}, wanted aria-expanded=${want}`);
      }
      previous = next;
    }
  }
  await checkBottomNav(page, width, name);
  if (width === NAV_WIDTH && project.label === 'long-name') await checkToast(page, width, name);
}

async function modals(page, width, project) {
  const dialog = 'div.fixed.inset-0';
  await step(width, 'modal-new-project', async () => {
    await open(page, '/', 'Projects', 'a[href^="/projects/"]');
    await clickText(page, 'button', 'New project');
    await page.waitForSelector(`${dialog} form`);
    await settle(page);
    await runChecks(page, width, 'modal-new-project', dialog);
  });
  // Opened only, never submitted: submitting would call GitHub.
  await step(width, 'modal-import-github', async () => {
    await open(page, `/projects/${project.id}`, 'Run audit', 'h1');
    await clickText(page, 'button', 'Import GitHub');
    await page.waitForSelector(`${dialog} form`);
    await settle(page);
    await runChecks(page, width, 'modal-import-github', dialog);
  });
  await step(width, 'modal-add-files', async () => {
    await open(page, `/projects/${project.id}`, 'Run audit', 'h1');
    await clickText(page, 'button', '+ Add');
    await page.waitForSelector(`${dialog} textarea`);
    for (const tab of ['Paste', 'Upload', 'From URL']) {
      await clickText(page, `${dialog} button`, tab);
      await settle(page);
      await runChecks(page, width, `modal-add-files-${tab.toLowerCase().replace(' ', '-')}`, dialog);
    }
  });
}

async function runWidth(browser, width, session, projects) {
  const viewport = { width, height: width < MOBILE_BELOW ? 800 : 900 };

  const anonContext = await browser.createBrowserContext();
  const anon = await anonContext.newPage();
  await anon.setViewport(viewport);
  for (const [name, url, ready] of [
    ['login', '/login', 'input#email'],
    ['register', '/register', 'input#name'],
  ]) {
    await step(width, name, async () => {
      await open(anon, url, '', ready);
      await runChecks(anon, width, name);
    });
  }
  await anonContext.close();

  const context = await browser.createBrowserContext();
  const page = await context.newPage();
  await page.setViewport(viewport);
  // Same keys AuthContext persists.
  await page.evaluateOnNewDocument((s) => {
    localStorage.setItem('codelens_token', s.token);
    localStorage.setItem('codelens_user', JSON.stringify(s.user));
  }, session);

  const visit = (name, url, text, selector) =>
    step(width, name, async () => {
      await open(page, url, text, selector);
      await runChecks(page, width, name);
      await checkBottomNav(page, width, name);
      if (name === 'report-long-name') await checkIssueCards(page, width, name);
    });

  await visit('dashboard', '/', 'Projects', 'a[href^="/projects/"]');
  for (const p of projects) {
    await step(width, `project-${p.label}`, () => projectView(page, width, p));
    await visit(`report-${p.label}`, `/audits/${p.auditId}`, 'Audit report', 'h1');
    await visit(`timeline-${p.label}`, `/projects/${p.id}/timeline`, 'Audit history', '.recharts-line');
  }
  if (width === NAV_WIDTH) {
    await step(width, 'timeline-seeded-reduced', () => checkChartMotion(page, width, projects[0]));
  }
  await visit('settings', '/settings', 'Queue waiting', 'input[disabled]');
  await modals(page, width, projects[0]);
  await context.close();
}

function report() {
  const counts = new Map();
  for (const f of failures) {
    const line = `[${f.type}] ${f.width}px ${f.page}: ${f.detail}`;
    counts.set(line, (counts.get(line) || 0) + 1);
  }
  for (const [line, n] of counts) console.log(n > 1 ? `${line} (x${n})` : line);
  const byType = {};
  failures.forEach((f) => (byType[f.type] = (byType[f.type] || 0) + 1));
  console.log(`\n${failures.length} failure(s)`, failures.length ? byType : '');
}

(async () => {
  const session = await api('POST', '/api/auth/login', {
    email: 'demo@codelens.dev',
    password: 'codelens-demo',
  });
  token = session.token;
  const seeded = await findSeeded();

  let tempId;
  let browser;
  try {
    const temp = await api('POST', '/api/projects', { name: tempName() });
    tempId = temp.id;
    await api('POST', `/api/projects/${tempId}/files`, TEMP_FILES);
    const { auditId } = await api('POST', `/api/projects/${tempId}/audits`, { incremental: false });
    const audit = await waitForAudit(auditId);
    if (!audit.issues.length) throw new Error('temporary audit produced no issues');

    browser = await puppeteer.launch({
      executablePath: CHROME,
      headless: 'new',
      args: ['--no-sandbox'],
    });
    const files = TEMP_FILES.map((f) => f.filename);
    const projects = [seeded, { label: 'long-name', id: tempId, auditId, file: LONG_NAME, files }];
    for (const width of WIDTHS) {
      await runWidth(browser, width, session, projects);
      console.log(`checked ${width}px`);
    }
  } finally {
    if (browser) await browser.close();
    if (tempId) {
      await api('DELETE', `/api/projects/${tempId}`);
      console.log('temporary project deleted');
    }
  }
  report();
  console.log(`screenshots: ${SHOTS}`);
  process.exit(failures.length ? 1 : 0);
})().catch((err) => {
  console.error('RESPONSIVE CHECK FAILED:', err.message);
  if (failures.length) report();
  process.exit(1);
});
