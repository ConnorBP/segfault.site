#!/usr/bin/env node
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { access, mkdtemp, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { extname, join, normalize, resolve } from "node:path";

// Run everything, or one part: node tests/browser_test.mjs [home|projects]. The parts can run at the same time.
const part = process.argv[2] || "all";
if (!["all", "home", "projects"].includes(part)) throw new Error(`unknown part: ${part}`);
const root = resolve("_site");
const artifacts = resolve("tmp/browser/results");
const chromeCandidates = process.platform === "win32" ? [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
] : ["google-chrome", "chromium", "chromium-browser", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"];
async function findBrowser() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  for (const candidate of chromeCandidates) {
    try { await access(candidate); return candidate; } catch {}
  }
  throw new Error(`No supported browser found. Set CHROME_PATH; checked: ${chromeCandidates.join(", ")}`);
}
const chrome = await findBrowser();
const mime = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json", ".wasm": "application/wasm" };
const sleep = ms => new Promise(resolvePromise => setTimeout(resolvePromise, ms));

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    let file = resolve(root, `.${normalize(pathname)}`);
    assert(file === root || file.startsWith(root + "\\") || file.startsWith(root + "/"), "unsafe path");
    // Like GitHub Pages: /page finds page.html, /page/ does not, /folder goes to /folder/, and a miss gets 404.html.
    if (!extname(file) && !pathname.endsWith("/")) file = await access(`${file}.html`).then(() => `${file}.html`, () => file);
    if ((await stat(file)).isDirectory()) {
      if (!pathname.endsWith("/")) { response.writeHead(301, { location: `${pathname}/` }); response.end(); return; }
      file = join(file, "index.html");
    }
    const body = await readFile(file);
    response.writeHead(200, { "content-type": mime[extname(file)] || "application/octet-stream" });
    response.end(body);
  } catch {
    response.writeHead(404, { "content-type": mime[".html"] });
    response.end(await readFile(join(root, "404.html")).catch(() => "not found"));
  }
});
await new Promise(resolvePromise => server.listen(0, "127.0.0.1", resolvePromise));
const siteUrl = `http://127.0.0.1:${server.address().port}`;
const profile = await mkdtemp(join(tmpdir(), "segfault-browser-"));
await mkdir(artifacts, { recursive: true });

const browser = spawn(chrome, [
  "--headless=new", "--no-sandbox", "--disable-gpu", "--disable-background-networking",
  "--disable-default-apps", "--disable-extensions", "--disable-sync", "--no-first-run",
  "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank",
], { stdio: ["ignore", "ignore", "pipe"] });
let browserErrors = "";
browser.stderr.on("data", chunk => { browserErrors += chunk; });

let socket;
try {
  const portFile = join(profile, "DevToolsActivePort");
  let debugPort;
  for (let attempt = 0; attempt < 100; attempt++) {
    try { debugPort = Number((await readFile(portFile, "utf8")).split(/\r?\n/)[0]); break; } catch { await sleep(100); }
  }
  assert(debugPort, "Chrome DevTools port did not become available");
  console.log(`Browser started on DevTools port ${debugPort}.`);
  let targets;
  for (let attempt = 0; attempt < 50; attempt++) {
    try { targets = await (await fetch(`http://127.0.0.1:${debugPort}/json/list`)).json(); break; } catch { await sleep(100); }
  }
  const target = targets?.find(item => item.type === "page");
  assert(target?.webSocketDebuggerUrl, "Chrome page target unavailable");
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolvePromise, reject) => { socket.addEventListener("open", resolvePromise, { once: true }); socket.addEventListener("error", reject, { once: true }); });
  console.log("DevTools WebSocket connected.");

  let nextId = 0;
  const pending = new Map();
  const listeners = new Map();
  socket.addEventListener("message", event => {
    const message = JSON.parse(event.data);
    if (message.id) {
      const handler = pending.get(message.id); pending.delete(message.id);
      if (message.error) handler?.reject(new Error(message.error.message)); else handler?.resolve(message.result);
    } else for (const handler of listeners.get(message.method) || []) handler(message.params);
  });
  const send = (method, params = {}) => new Promise((resolvePromise, reject) => {
    const id = ++nextId; pending.set(id, { resolve: resolvePromise, reject }); socket.send(JSON.stringify({ id, method, params }));
  });
  const once = method => new Promise(resolvePromise => {
    const handler = params => { listeners.set(method, (listeners.get(method) || []).filter(item => item !== handler)); resolvePromise(params); };
    listeners.set(method, [...(listeners.get(method) || []), handler]);
  });
  const failures = [];
  listeners.set("Network.loadingFailed", [event => { if (event.type !== "Other" && !event.canceled) failures.push(`network: ${event.errorText}`); }]);
  listeners.set("Network.responseReceived", [event => { if (event.response.status >= 400 && event.response.url.startsWith(siteUrl)) failures.push(`${event.response.status}: ${event.response.url}`); }]);
  listeners.set("Runtime.exceptionThrown", [event => failures.push(`exception: ${event.exceptionDetails.text}`)]);
  listeners.set("Runtime.consoleAPICalled", [event => { if (event.type === "error") failures.push(`console: ${event.args.map(arg => arg.value || arg.description).join(" ")}`); }]);
  // GitHub's answers are made up here, so the live details are the same on every run and use up no request limit.
  // The newest commit is a merge, which the site skips; the pushes are in a year after this one, which the timeline must add.
  let githubUp = true;
  const nextYear = new Date().getFullYear() + 1;
  const liveCommit = { sha: "a".repeat(40), parents: [{}], commit: { committer: { date: `${nextYear}-02-03T12:00:00Z` }, message: "Teach <b>Ember</b> a new trick\n\nDetails" } };
  const repo = (name, created, pushed, stars) => ({ name, created_at: `${created}-01-02T00:00:00Z`, pushed_at: `${pushed}-02-03T12:00:00Z`, stargazers_count: stars });
  const github = path => {
    if (path.startsWith("/users/")) {
      // The first page is full, so the second one must be asked for too.
      if (path.includes("&page=1")) return [repo("ember-lang", 2026, nextYear, 41), ...Array.from({ length: 99 }, (_, i) => repo(`other-${i}`, 2020, 2020, 0))];
      return [repo("benchme", 2019, 2020, 99)];
    }
    if (path.includes("/commits")) return [{ ...liveCommit, sha: "b".repeat(40), parents: [{}, {}], commit: { ...liveCommit.commit, message: "Merge pull request" } }, liveCommit];
    return { tag_name: "v9.8.7" };
  };
  listeners.set("Fetch.requestPaused", [({ requestId, request }) => {
    const { pathname, search } = new URL(request.url);
    const body = githubUp ? github(pathname + search) : { message: "API rate limit exceeded" };
    send("Fetch.fulfillRequest", {
      requestId, responseCode: githubUp ? 200 : 403, body: Buffer.from(JSON.stringify(body)).toString("base64"),
      responseHeaders: [{ name: "access-control-allow-origin", value: "*" }, { name: "content-type", value: "application/json" }],
    }).catch(() => {}); // the page can be gone by now
  }]);
  await Promise.all([send("Page.enable"), send("Runtime.enable"), send("Network.enable"), send("Fetch.enable", { patterns: [{ urlPattern: "https://api.github.com/*" }] })]);
  console.log("DevTools domains enabled.");

  async function navigate(path, width, height) {
    console.log(`Navigating ${path} at ${width}x${height}.`);
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: width < 600 });
    console.log("Metrics set.");
    await send("Page.navigate", { url: `${siteUrl}${path}` });
    console.log("Navigate command returned.");
    for (let attempt = 0; attempt < 200; attempt++) {
      const state = await send("Runtime.evaluate", { expression: "document.readyState", returnByValue: true });
      if (state.result.value === "complete") break;
      await sleep(50);
    }
    // Lazy images load only near the viewport, so ask for them all and wait. A broken one is reported by the page's own check.
    await send("Runtime.evaluate", { awaitPromise: true, expression: `Promise.race([
      Promise.all([...document.images].map(image => { image.loading = "eager"; return image.decode().catch(() => {}); })),
      new Promise(done => setTimeout(done, 30000)),
    ]).then(() => true)` });
    await send("Runtime.evaluate", { expression: "scrollTo(0, 0)" });
  }
  async function evaluate(expression) {
    const result = await send("Runtime.evaluate", { expression: `(async () => JSON.stringify(await (${expression})))()`, awaitPromise: true, returnByValue: true });
    return JSON.parse(result.result.value);
  }
  async function screenshot(name) {
    const metrics = await send("Page.getLayoutMetrics");
    const { width, height } = metrics.cssContentSize;
    const result = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: 0, width, height, scale: 1 } });
    await writeFile(join(artifacts, name), Buffer.from(result.data, "base64"));
  }

  // What a page shows of GitHub, once wanted(page) says it has settled.
  const liveDetails = async wanted => {
    let shown;
    for (let attempt = 0; attempt < 50; attempt++) {
      shown = await evaluate(`(() => {
        const text = selector => document.querySelector(selector)?.innerText.trim();
        const visible = selector => { const el = document.querySelector(selector); return Boolean(el && el.getClientRects().length); };
        const benchme = document.querySelector('[data-repo-name="benchme"]');
        return {
          link: document.querySelector('[data-commit-link]')?.href, message: document.querySelector('[data-commit-message]')?.textContent, date: text('[data-commit-date]'), dateShown: visible('[data-commit-date]'),
          years: text('[data-repo-years="ember-lang"]'), stars: text('[data-repo-stars="ember-lang"]'), starsShown: visible('[data-repo-stars="ember-lang"]'),
          release: text('[data-latest-release]'), releaseShown: visible('[data-latest-release]'),
          lastYear: text('.timeline-year:last-child b'), lastCount: text('.timeline-year:last-child small'), lastTitle: document.querySelector('.timeline-year:last-child')?.title, benchme: benchme?.dataset.stars,
        };
      })()`);
      if (wanted(shown)) return shown;
      await sleep(100);
    }
    throw new Error(`live details did not settle: ${JSON.stringify(shown)}`);
  };
  const forget = () => evaluate("(localStorage.clear(), true)");
  const commits = "https://github.com/ConnorBP/ember-lang/commits";
  const isLive = shown => shown.link === `https://github.com/ConnorBP/ember-lang/commit/${liveCommit.sha}` && shown.date === `Feb 3, ${nextYear}` && shown.dateShown;

  if (part !== "projects") {
  await navigate("/", 1440, 1000);
  // Live: the newest real commit as plain text, years and stars from both pages of repositories, and next year on the timeline.
  const thisYear = nextYear - 1;
  await liveDetails(shown => isLive(shown) && shown.message === "Teach <b>Ember</b> a new trick" && shown.years === `2026–${nextYear}` && shown.benchme === "99" && shown.lastYear === String(nextYear) && shown.lastCount === "2");
  const picked = await evaluate(`(() => {
    document.querySelector('.timeline-year:last-child').click();
    const shown = [...document.querySelectorAll('[data-project-card]')].filter(card => !card.hidden).map(card => card.dataset.repoName);
    document.querySelector('.timeline-year:last-child').click();
    return shown;
  })()`);
  assert(picked.length === 2 && picked.every(name => name === "ember-lang"), `a year added to the timeline must filter like the others: ${picked}`);
  await navigate("/now", 1280, 900);
  await liveDetails(shown => isLive(shown) && shown.message === "Teach <b>Ember</b> a new trick");
  // GitHub down: an earlier answer still shows. Without one, the page says only what is always true.
  githubUp = false;
  await evaluate(`(() => { for (const key of Object.keys(localStorage)) if (key.startsWith("segfault-live")) localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)), savedAt: 0 })); return true; })()`);
  await navigate("/now", 1280, 900);
  await liveDetails(isLive);
  await forget();
  await navigate("/now", 1280, 900);
  await sleep(500);
  await liveDetails(shown => shown.link === commits && !shown.dateShown);
  await screenshot("now-offline.png");
  await navigate("/", 1440, 1000);
  await sleep(500);
  await liveDetails(shown => shown.link === commits && shown.message === "See the newest commits" && !shown.dateShown && shown.years === "2026" && shown.lastYear === String(thisYear) && shown.lastTitle.includes("started"));
  githubUp = true;
  await navigate("/", 1440, 1000);
  console.log("Desktop page loaded.");
  const desktop = await evaluate(`(() => ({
    title: document.title,
    width: document.documentElement.scrollWidth,
    featured: document.querySelectorAll('.featured-grid .project-card').length,
    archived: document.querySelectorAll('.archive-grid .project-card').length,
    featuredColumns: getComputedStyle(document.querySelector('.featured-grid')).gridTemplateColumns.split(' ').length,
    archiveColumns: getComputedStyle(document.querySelector('.archive-grid')).gridTemplateColumns.split(' ').length,
    brokenImages: [...document.images].filter(i => !i.complete || !i.naturalWidth).map(i => i.src)
  }))()`);
  assert(desktop.title.includes("Software Engineer"), `wrong desktop page: ${desktop.title}`);
  assert(desktop.width <= 1440, `desktop horizontal overflow: ${desktop.width}px`);
  assert(desktop.featured === 9 && desktop.archived === 18, "desktop project counts are wrong");
  assert(desktop.featuredColumns === 2 && desktop.archiveColumns === 3, "desktop grid columns are wrong");
  assert(desktop.brokenImages.length === 0, `broken desktop images: ${desktop.brokenImages.join(", ")}`);
  // Embeds load as their card nears the viewport, so go there and wait for it.
  const embed = await evaluate(`(async () => {
    const wrapper = document.querySelector('.project-embed');
    const frame = wrapper && wrapper.querySelector('iframe');
    if (wrapper) wrapper.scrollIntoView({ block: "center", behavior: "instant" });
    for (let i = 0; i < 100 && frame && !frame.getAttribute('src'); i++) await new Promise(r => setTimeout(r, 100));
    return { present: Boolean(frame), src: frame ? frame.getAttribute('src') : null, viewport: frame ? frame.getAttribute('width') + 'x' + frame.getAttribute('height') : null, scale: wrapper ? Number(wrapper.style.getPropertyValue('--embed-scale')) : 0, width: frame ? frame.getBoundingClientRect().width : 0, card: wrapper ? wrapper.clientWidth : 0 };
  })()`);
  assert(embed.present && embed.src && embed.src.startsWith("https://"), "desktop thumbnail embed did not start loading");
  assert(embed.viewport === "960x540", `the code-view thumbnail should render at its own viewport: ${JSON.stringify(embed)}`);
  assert(embed.scale > 0 && Math.abs(embed.width - embed.card) <= 2, `thumbnail embed is not scaled to its card: ${JSON.stringify(embed)}`);
  const spotlight = await evaluate(`(() => {
    const wrapper = document.querySelector('.project-spotlight .project-embed');
    return { gap: wrapper.getBoundingClientRect().bottom - wrapper.querySelector('iframe').getBoundingClientRect().bottom, image: wrapper.getBoundingClientRect().bottom - document.querySelector('.project-spotlight .project-image').getBoundingClientRect().bottom, spill: document.querySelector('.project-spotlight .project-image').getBoundingClientRect().right - wrapper.getBoundingClientRect().right };
  })()`);
  assert(spotlight.gap <= 1 && Math.abs(spotlight.image) <= 1 && Math.abs(spotlight.spill) <= 1, `the spotlight picture and live view must fill their column: ${JSON.stringify(spotlight)}`);
  const badge = await evaluate(`(() => {
    const media = document.querySelector('.project-embed').parentElement.getBoundingClientRect();
    const badge = document.querySelector('.project-embed').parentElement.querySelector('.live-badge').getBoundingClientRect();
    return { top: badge.top - media.top, bottom: media.bottom - badge.bottom, right: media.right - badge.right, height: media.height };
  })()`);
  assert(badge.top > badge.height / 2 && badge.bottom < 30 && badge.right < 30, `the live badge on an embed card must sit bottom-right, clear of the demo's toolbar: ${JSON.stringify(badge)}`);
  // A loaded card embed is playable: a click lands in the demo instead of opening the project page.
  const clickTarget = await evaluate(`(async () => {
    const wrapper = document.querySelector('.project-spotlight .project-embed');
    wrapper.scrollIntoView({ block: "center", behavior: "instant" });
    for (let i = 0; i < 100 && !wrapper.classList.contains('is-live'); i++) await new Promise(r => setTimeout(r, 100));
    wrapper.scrollIntoView({ block: "center", behavior: "instant" });
    await new Promise(r => setTimeout(r, 1000));
    const r = wrapper.getBoundingClientRect();
    return [r.x + r.width / 2, r.y + r.height / 2, location.href];
  })()`);
  await send("Input.dispatchMouseEvent", { type: "mousePressed", x: clickTarget[0], y: clickTarget[1], button: "left", clickCount: 1 });
  await send("Input.dispatchMouseEvent", { type: "mouseReleased", x: clickTarget[0], y: clickTarget[1], button: "left", clickCount: 1 });
  await new Promise(resolvePromise => setTimeout(resolvePromise, 600));
  const clicked = await evaluate(`[document.activeElement && document.activeElement.tagName, location.href]`);
  assert(clicked[0] === "IFRAME" && clicked[1] === clickTarget[2], `a click on the live spotlight embed must reach the demo: ${JSON.stringify(clicked)}`);
  // Scroll reveals must never leave content invisible: walk the page, then every block is shown.
  const hidden = await evaluate(`(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += Math.round(innerHeight * 0.6)) { scrollTo({ top: y, behavior: "instant" }); await new Promise(r => setTimeout(r, 120)); }
    await new Promise(r => setTimeout(r, 1200));
    return [...document.querySelectorAll('.project-card, .proof-item, .section-heading')].filter(el => Number(getComputedStyle(el).opacity) < 0.99).map(el => el.className);
  })()`);
  assert(hidden.length === 0, `blocks left hidden after scrolling: ${hidden.join(", ")}`);
  await screenshot("desktop-full.png");

  await navigate("/", 390, 844);
  const mobile = await evaluate(`(() => {
    const meme = document.querySelector('.meme-signoff img').getBoundingClientRect();
    return {
      width: document.documentElement.scrollWidth,
      navHidden: getComputedStyle(document.querySelector('.nav-links')).display === 'none',
      featuredColumns: getComputedStyle(document.querySelector('.featured-grid')).gridTemplateColumns.split(' ').length,
      archiveColumns: getComputedStyle(document.querySelector('.archive-grid')).gridTemplateColumns.split(' ').length,
      meme: [Math.round(meme.width), Math.round(meme.height)],
      brokenImages: [...document.images].filter(i => !i.complete || !i.naturalWidth).map(i => i.src)
    };
  })()`);
  assert(mobile.width <= 390, `mobile horizontal overflow: ${mobile.width}px`);
  assert(mobile.navHidden, "mobile navigation did not collapse");
  assert(mobile.featuredColumns === 1 && mobile.archiveColumns === 1, "mobile grids did not collapse");
  assert(mobile.meme[0] <= 56 && mobile.meme[1] <= 72, `meme too large: ${mobile.meme.join("x")}`);
  assert(mobile.brokenImages.length === 0, `broken mobile images: ${mobile.brokenImages.join(", ")}`);
  const mobileEmbed = await evaluate(`[...document.querySelectorAll('.project-embed iframe')].map(f => f.getAttribute('src'))`);
  assert(mobileEmbed.length > 0 && mobileEmbed.every(src => !src), "thumbnail embeds must not load on phones");
  await screenshot("mobile-full.png");

  }
  if (part !== "home") {
  await navigate("/ghost.html", 1280, 900);
  const ghost = await evaluate(`(() => ({ title: document.title, h1: document.querySelector('h1')?.textContent.trim(), iframe: Boolean(document.querySelector('iframe[title]')), width: document.documentElement.scrollWidth }))()`);
  assert(ghost.title.includes("WASM Battle Arena") && ghost.h1 === "WASM Battle Arena", "ghost project page did not render");
  assert(ghost.iframe && ghost.width <= 1280, "ghost page iframe or layout failed");
  await screenshot("ghost-full.png");

  await navigate("/projects/ember-lang.html", 1280, 900);
  const ember = await evaluate(`(() => ({ h1: document.querySelector('h1')?.textContent.trim(), iframe: document.querySelector('iframe.game-frame')?.getAttribute('src'), highlights: document.querySelectorAll('.highlight-list > div').length, width: document.documentElement.scrollWidth }))()`);
  assert(ember.h1 === "Ember" && (ember.iframe || "").includes("ember.segfault.site"), "Ember project page did not render its live demo");
  assert(ember.highlights === 4 && ember.width <= 1280, "Ember highlights or layout failed");
  await liveDetails(shown => isLive(shown) && shown.starsShown && shown.stars === "41 ★" && shown.releaseShown && shown.release === "v9.8.7" && shown.years === `2026–${nextYear}`);
  const steps = await evaluate(`(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += Math.round(innerHeight * 0.6)) { scrollTo({ top: y, behavior: "instant" }); await new Promise(r => setTimeout(r, 120)); }
    await new Promise(r => setTimeout(r, 1200));
    return [...document.querySelectorAll('.case-step')].map(el => Number(getComputedStyle(el).opacity));
  })()`);
  assert(steps.length === 3 && steps.every(opacity => opacity > 0.99), `case-study steps must be visible after scrolling: ${JSON.stringify(steps)}`);
  await screenshot("ember-full.png");

  githubUp = false;
  await forget();
  await navigate("/projects/ember-lang", 1280, 900);
  await sleep(500);
  await liveDetails(shown => shown.link === commits && shown.date === "On GitHub" && !shown.starsShown && !shown.releaseShown && shown.years === "2026");
  githubUp = true;

  await navigate("/projects/ember-pocket.html", 1280, 900);
  const pocket = await evaluate(`(() => ({ h1: document.querySelector('h1')?.textContent.trim(), iframe: document.querySelector('iframe.game-frame')?.getAttribute('src'), parent: document.querySelector('.parent-link')?.getAttribute('href'), carts: document.querySelectorAll('[data-cart-id]').length, demoFirst: document.querySelector('#demo-title').compareDocumentPosition(document.querySelector('#overview-title')) & Node.DOCUMENT_POSITION_FOLLOWING, width: document.documentElement.scrollWidth }))()`);
  assert(pocket.h1 === "Ember Pocket" && (pocket.iframe || "").includes("embed=1") && (pocket.iframe || "").includes("shell=1") && (pocket.iframe || "").includes("muted=0") && pocket.parent === "/projects/ember-lang", `ember-pocket page did not render: ${JSON.stringify(pocket)}`);
  assert(pocket.carts === 29 && pocket.demoFirst && pocket.width <= 1280, `ember-pocket catalog or layout failed: ${JSON.stringify(pocket)}`);
  await screenshot("ember-pocket-full.png");

  // The SixteenBit demos work without the network, and an address with a trailing slash still reaches the page.
  await send("Page.navigate", { url: `${siteUrl}/projects/sixteenbit/` });
  let landed = "";
  for (let attempt = 0; attempt < 100 && landed !== "/projects/sixteenbit"; attempt++) {
    await sleep(100);
    landed = await evaluate("location.pathname").catch(() => ""); // the page can be replaced while it answers
  }
  assert(landed === "/projects/sixteenbit", `a trailing slash must lead to the project page: ${landed}`);
  for (let attempt = 0; attempt < 100 && await evaluate("document.readyState") !== "complete"; attempt++) await sleep(100); // or its load counts below
  // A folder with no page of its own must settle on the 404 page, not bounce between /projects and /projects/.
  let loads = 0;
  const countLoad = () => { loads++; };
  listeners.set("Page.loadEventFired", [...(listeners.get("Page.loadEventFired") || []), countLoad]);
  await send("Page.navigate", { url: `${siteUrl}/projects/` });
  await sleep(1500);
  assert(loads === 1 && (await evaluate("document.querySelector('h1').textContent")) === "Page not found", `/projects/ must show the 404 page once: ${loads} loads`);
  await navigate("/projects/sixteenbit", 1280, 900);
  const demos = await evaluate(`(async () => {
    const $ = s => document.querySelector(s), wait = ms => new Promise(r => setTimeout(r, ms));
    for (let i = 0; i < 100 && !($('#sx-genes select') && $('#sb-wasm-badge').dataset.ready); i++) await wait(100);
    const bytes = () => [...document.querySelectorAll('#sx-bytes button')].map(b => b.lastChild.textContent).join('');
    const out = { wasm: $('#sb-wasm-badge').dataset.ready, crown: bytes() };
    $('#sx-bytes button').click();
    out.header = $('#sx-detail').textContent;
    $('#sx-next').click();
    out.run = $('#sx-detail').textContent;
    out.pressed = document.querySelectorAll('#sx-bytes [aria-pressed="true"]').length;
    $('#sb-preset').value = 'wizard'; $('#sb-preset').dispatchEvent(new Event('change'));
    $('#sb-explain').click();
    out.studio = bytes() === $('#sb-hex-out').textContent;
    $('#sb-flip').click();
    out.follows = bytes() === $('#sb-hex-out').textContent;
    $('[data-sx-scope="all"]').click();
    for (let i = 0; i < 50 && !$('#sx-compare').textContent.includes('812 bytes'); i++) await wait(100);
    out.stages = [...document.querySelectorAll('#sx-stages .sx-bar-value')].map(n => n.textContent);
    out.compare = $('#sx-compare').textContent;
    out.dna = $('#sx-number').textContent;
    const before = $('#sx-hero').src;
    $('[aria-label="Bit 0, Palette"]').click();
    out.flipped = $('#sx-number').textContent;
    out.redrawn = $('#sx-hero').src !== before;
    $('#sx-gene-hat').value = '0'; $('#sx-gene-hat').dispatchEvent(new Event('change'));
    out.hat = $('#sx-layers li:nth-child(5)').textContent;
    out.feet = [$('#sx-layers li:nth-child(2)').textContent, document.querySelectorAll('#sx-bits button').length, $('#sx-gene-feet').options.length];
    await $('#sx-hero').decode();
    return out;
  })()`);
  assert(demos.crown === "bae001e5c0e080" && demos.header.includes("11 + 10 = 21") && demos.run.includes("Draw 1 pixel") && demos.pressed === 1, `the byte breakdown is wrong: ${JSON.stringify(demos)}`);
  assert(demos.wasm === "true" && demos.studio && demos.follows, `the breakdown must show the Rust encoder's own bytes for the studio drawing: ${JSON.stringify(demos)}`);
  assert(demos.stages.join() === "5,472 B,1,451 B,1,339 B,1,171 B,905 B,812 B" && demos.compare.includes("5,472 bytes"), `the savings are wrong: ${JSON.stringify(demos)}`);
  assert(demos.dna.includes("4,182,844,558") && demos.flipped.includes("4,182,844,559") && demos.redrawn && demos.hat.includes("None") && demos.feet.join().startsWith("FeetGolden Sabatons") && demos.feet[1] === 32 && demos.feet[2] === 4, `the DNA demo did not respond: ${JSON.stringify(demos)}`);
  // Dark art must show in the breakdown whatever the palette: each edge of a layer has a line that stands out from the background.
  const hidden = await evaluate(`(async () => {
    const codec = window.SixteenBit, get = path => fetch(path).then(r => r.json()), bad = [];
    const art = await get('/assets/data/sixteenbit-art.json');
    const light = ([r, g, b]) => [r, g, b].map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
    const set = (key, value) => { const select = document.querySelector('#sx-gene-' + key); select.value = value; select.dispatchEvent(new Event('change')); };
    let edges = 0;
    for (let palette = 0; palette < 16; palette++) for (let eyes = 0; eyes < art.slots.eyes.length; eyes++) {
      set('palette', palette); set('eyes', eyes);
      const canvas = document.querySelector('#sx-layers li:nth-child(4) canvas'), cell = canvas.width / 16;
      const ground = light(getComputedStyle(canvas).backgroundColor.match(/[0-9]+/g).map(Number));
      const image = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data;
      const layer = codec.composite([codec.heroLayers(art, codec.pack({ palette, backdrop: 0, head: 0, hat: 0, eyes, body: 0, item: 0, mask: 0, eyeDir: Number(document.querySelector('#sx-gene-eyeDir').value), mirror: 0, feet: 0 })).find(l => l.key === 'eyes')]);
      layer.forEach((color, i) => {
        if (!color || layer[i + 1]) return;
        edges++;
        const at = ((((i >> 4) + .5) * cell | 0) * canvas.width + (i % 16 + 1) * cell + 1) * 4;
        if (image[at + 3] < 255 || (light([...image.slice(at, at + 3)]) + .05) / (ground + .05) < 3) bad.push([palette, eyes, i]);
      });
    }
    return { edges, bad: bad.slice(0, 5) };
  })()`);
  assert(hidden.edges > 200 && hidden.bad.length === 0, `eyes vanish into the breakdown background: ${JSON.stringify(hidden)}`);
  const presets = await evaluate(`[...document.querySelectorAll('#sb-preset option')].filter(o => o.value).map(o => { const s = document.querySelector('#sb-preset'); s.value = o.value; s.dispatchEvent(new Event('change')); return document.querySelector('#sixteenbit-workbench').sixteenbitCanvas.pixels.join(''); })`);
  assert(presets.length === 9 && new Set(presets).size === 9, 'every studio preset must load its own picture');
  // The studio reads heroes back out of the contract's SVG, so it must undo the contract's shift and flip. The network is faked.
  const loaded = await evaluate(`(async () => {
    const codec = window.SixteenBit, get = path => fetch(path).then(r => r.json());
    const [art, palettes] = await Promise.all([get('/assets/data/sixteenbit-art.json'), get('/assets/data/sixteenbit-palettes.json')]);
    const shifts = ${JSON.stringify(JSON.parse(await readFile("tests/fixtures/sixteenbit_shifts.json", "utf8")).map(shift => shift.dna))};
    const realFetch = window.fetch, wrong = [];
    for (const dna of shifts) {
      const genes = codec.unpack(dna);
      const meta = { name: 'Test ' + dna, image: 'data:image/svg+xml;base64,' + btoa(codec.renderSvg(art, palettes, dna)), attributes: [{ trait_type: 'Palette', value: palettes[genes.palette].name }, { trait_type: 'Backdrop', value: art.backdrops[genes.backdrop] }] };
      const uri = 'data:application/json;base64,' + btoa(JSON.stringify(meta)), word = n => n.toString(16).padStart(64, '0');
      const result = '0x' + word(32) + word(uri.length) + [...uri].map(c => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
      window.fetch = async () => new Response(JSON.stringify({ result }));
      document.querySelector('#sb-hero-load').click();
      for (let i = 0; i < 50 && !document.querySelector('#sb-hero-status').textContent.includes('Test ' + dna); i++) await new Promise(r => setTimeout(r, 20));
      const expected = codec.center(codec.composite(codec.heroLayers(art, dna)), genes.mirror === 1).pixels;
      if (document.querySelector('#sixteenbit-workbench').sixteenbitCanvas.pixels.join() !== expected.join()) wrong.push(dna);
    }
    window.fetch = realFetch;
    return { checked: shifts.length, wrong };
  })()`);
  assert(loaded.checked === 14 && loaded.wrong.length === 0, `the studio misplaces heroes it loads: ${JSON.stringify(loaded)}`);
  await screenshot("sixteenbit-full.png");
  await navigate("/projects/sixteenbit", 390, 844);
  const narrow = await evaluate(`document.documentElement.scrollWidth`);
  assert(narrow <= 390, `SixteenBit page overflows on phones: ${narrow}px`);
  await screenshot("sixteenbit-mobile.png");
  }

  const localFailures = failures.filter(failure => ![`404: ${siteUrl}/projects/sixteenbit/`, `404: ${siteUrl}/projects/`].includes(failure)).filter(failure => failure.includes(siteUrl) || failure.startsWith("exception:") || failure.startsWith("console:"));
  assert(localFailures.length === 0, `browser failures:\n${localFailures.join("\n")}`);
  const covered = { home: "desktop, mobile, embeds, embed clicks, scroll reveals", projects: "ghost, Ember, Ember Pocket (29 carts), SixteenBit demos, trailing slashes" };
  console.log(`Browser validation passed: ${part === "all" ? Object.values(covered).join(", ") : covered[part]}, images, overflow, console/network.`);
} finally {
  try { socket?.close(); } catch {}
  browser.kill();
  await new Promise(resolvePromise => browser.once("exit", resolvePromise));
  browser.stderr.destroy(); // a Chrome helper can outlive the browser and hold this pipe, which would keep Node running
  server.close();
  server.closeAllConnections();
  for (let attempt = 0; attempt < 20; attempt++) {
    try { await rm(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }); break; }
    catch (error) { if (attempt === 19) console.warn(`Could not remove temporary browser profile: ${error.message}`); await sleep(100); }
  }
  if (browserErrors && /FATAL|uncaught/i.test(browserErrors)) console.error(browserErrors);
}
