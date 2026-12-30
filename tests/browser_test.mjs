#!/usr/bin/env node
import { spawn } from "node:child_process";
import { constants } from "node:fs";
import { createServer } from "node:http";
import { access, mkdtemp, mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, extname, join, normalize, resolve } from "node:path";

const root = resolve("_site");
const artifacts = resolve("tmp/browser/results");
const chromeCandidates = process.platform === "win32" ? [
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
] : process.platform === "darwin" ? [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "google-chrome",
  "chromium",
  "chromium-browser",
] : [
  "google-chrome",
  "chromium",
  "chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
];
async function resolveBrowserCandidate(candidate) {
  const mode = process.platform === "win32" ? constants.F_OK : constants.X_OK;
  if (candidate.includes("/") || candidate.includes("\\")) {
    try { await access(candidate, mode); return candidate; } catch { return null; }
  }
  const pathDirs = (process.env.PATH || "").split(delimiter).filter(Boolean);
  for (const dir of pathDirs) {
    const fullPath = join(dir, candidate);
    try { await access(fullPath, mode); return fullPath; } catch {}
  }
  return null;
}
async function findBrowser() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;
  for (const candidate of chromeCandidates) {
    const resolved = await resolveBrowserCandidate(candidate);
    if (resolved) return resolved;
  }
  throw new Error(`No supported browser found. Set CHROME_PATH; checked: ${chromeCandidates.join(", ")}`);
}
async function loadProjects() {
  const text = await readFile(resolve("_data/projects.yml"), "utf8");
  const projects = [];
  let current = null;
  for (const raw of text.split(/\r?\n/)) {
    const slugMatch = raw.match(/^- slug:\s*["']?([^"']+?)["']?\s*$/);
    if (slugMatch) {
      if (current) projects.push(current);
      current = { slug: slugMatch[1] };
      continue;
    }
    if (!current) continue;
    const fieldMatch = raw.match(/^  ([a-z_]+):\s*(.*?)\s*$/);
    if (!fieldMatch) continue;
    const [, key, rawValue] = fieldMatch;
    if (rawValue.startsWith("[") && rawValue.endsWith("]")) {
      current[key] = rawValue.slice(1, -1).split(",").map(s => s.trim()).filter(Boolean);
    } else if (rawValue === "true" || rawValue === "false") {
      current[key] = rawValue === "true";
    } else {
      current[key] = rawValue.replace(/^["']|["']$/g, "");
    }
  }
  if (current) projects.push(current);
  return projects;
}
const projects = await loadProjects();
const expectedFeatured = projects.filter(p => p.featured).length;
const expectedArchived = projects.filter(p => !p.featured).length;
const chrome = await findBrowser();
const mime = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
  ".xml": "application/xml",
  ".json": "application/json",
};
const sleep = ms => new Promise(resolvePromise => setTimeout(resolvePromise, ms));

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
    let file = resolve(root, `.${normalize(pathname)}`);
    assert(file === root || file.startsWith(root + "\\") || file.startsWith(root + "/"), "unsafe path");
    if ((await stat(file)).isDirectory()) file = join(file, "index.html");
    const body = await readFile(file);
    response.writeHead(200, { "content-type": mime[extname(file)] || "application/octet-stream" });
    response.end(body);
  } catch {
    response.writeHead(404); response.end("not found");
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
  await Promise.all([send("Page.enable"), send("Runtime.enable"), send("Network.enable")]);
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
    const deadline = Date.now() + 30_000;
    while (Date.now() < deadline) {
      const images = await send("Runtime.evaluate", { expression: "[...document.images].every(i => i.complete && i.naturalWidth)", returnByValue: true });
      if (images.result.value) break;
      await send("Runtime.evaluate", { expression: "scrollTo(0, document.body.scrollHeight)" });
      await sleep(150);
    }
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
  assert(desktop.featured === expectedFeatured && desktop.archived === expectedArchived, `desktop project counts are wrong: got ${desktop.featured} featured / ${desktop.archived} archived, expected ${expectedFeatured} / ${expectedArchived}`);
  assert(desktop.featuredColumns === 2 && desktop.archiveColumns === 3, "desktop grid columns are wrong");
  assert(desktop.brokenImages.length === 0, `broken desktop images: ${desktop.brokenImages.join(", ")}`);
  const embed = await evaluate(`(() => {
    const wrapper = document.querySelector('.project-embed');
    const frame = wrapper && wrapper.querySelector('iframe');
    return { present: Boolean(frame), src: frame ? frame.getAttribute('src') : null, viewport: frame ? frame.getAttribute('width') + 'x' + frame.getAttribute('height') : null, scale: wrapper ? Number(wrapper.style.getPropertyValue('--embed-scale')) : 0, width: frame ? frame.getBoundingClientRect().width : 0, card: wrapper ? wrapper.clientWidth : 0 };
  })()`);
  assert(embed.present && embed.src && embed.src.startsWith("https://"), "desktop thumbnail embed did not start loading");
  assert(embed.viewport === "960x540", `the code-view thumbnail should render at its own viewport: ${JSON.stringify(embed)}`);
  assert(embed.scale > 0 && Math.abs(embed.width - embed.card) <= 2, `thumbnail embed is not scaled to its card: ${JSON.stringify(embed)}`);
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
    const navLinks = document.querySelector('.nav-links');
    const navRect = navLinks ? navLinks.getBoundingClientRect() : { width: 0, height: 0 };
    const navLinkCount = navLinks ? navLinks.querySelectorAll('a').length : 0;
    return {
      width: document.documentElement.scrollWidth,
      navVisible: Boolean(navLinks) && getComputedStyle(navLinks).display !== 'none' && navRect.width > 0 && navRect.height > 0 && navLinkCount >= 3,
      featuredColumns: getComputedStyle(document.querySelector('.featured-grid')).gridTemplateColumns.split(' ').length,
      archiveColumns: getComputedStyle(document.querySelector('.archive-grid')).gridTemplateColumns.split(' ').length,
      meme: [Math.round(meme.width), Math.round(meme.height)],
      brokenImages: [...document.images].filter(i => !i.complete || !i.naturalWidth).map(i => i.src)
    };
  })()`);
  assert(mobile.width <= 390, `mobile horizontal overflow: ${mobile.width}px`);
  assert(mobile.navVisible, "mobile navigation must remain visible and accessible");
  assert(mobile.featuredColumns === 1 && mobile.archiveColumns === 1, "mobile grids did not collapse");
  assert(mobile.meme[0] <= 56 && mobile.meme[1] <= 72, `meme too large: ${mobile.meme.join("x")}`);
  assert(mobile.brokenImages.length === 0, `broken mobile images: ${mobile.brokenImages.join(", ")}`);
  const mobileEmbed = await evaluate(`[...document.querySelectorAll('.project-embed iframe')].map(f => f.getAttribute('src'))`);
  assert(mobileEmbed.length > 0 && mobileEmbed.every(src => !src), "thumbnail embeds must not load on phones");
  await screenshot("mobile-full.png");

  await navigate("/ghost.html", 1280, 900);
  const ghost = await evaluate(`(() => ({ title: document.title, h1: document.querySelector('h1')?.textContent.trim(), iframe: Boolean(document.querySelector('iframe[title]')), width: document.documentElement.scrollWidth }))()`);
  assert(ghost.title.includes("WASM Battle Arena") && ghost.h1 === "WASM Battle Arena", "ghost project page did not render");
  assert(ghost.iframe && ghost.width <= 1280, "ghost page iframe or layout failed");
  await screenshot("ghost-full.png");

  await navigate("/projects/ember-lang.html", 1280, 900);
  const ember = await evaluate(`(() => ({ h1: document.querySelector('h1')?.textContent.trim(), iframe: document.querySelector('iframe.game-frame')?.getAttribute('src'), highlights: document.querySelectorAll('.highlight-list > div').length, width: document.documentElement.scrollWidth }))()`);
  assert(ember.h1 === "Ember" && (ember.iframe || "").includes("ember.segfault.site"), "Ember project page did not render its live demo");
  assert(ember.highlights === 4 && ember.width <= 1280, "Ember highlights or layout failed");
  const steps = await evaluate(`(async () => {
    for (let y = 0; y < document.body.scrollHeight; y += Math.round(innerHeight * 0.6)) { scrollTo({ top: y, behavior: "instant" }); await new Promise(r => setTimeout(r, 120)); }
    await new Promise(r => setTimeout(r, 1200));
    return [...document.querySelectorAll('.case-step')].map(el => Number(getComputedStyle(el).opacity));
  })()`);
  assert(steps.length === 3 && steps.every(opacity => opacity > 0.99), `case-study steps must be visible after scrolling: ${JSON.stringify(steps)}`);
  await screenshot("ember-full.png");

  const emberChildren = projects.filter(p => p.part_of === "ember-lang");
  assert(emberChildren.length > 0, "expected at least one Ember child project in _data/projects.yml");
  for (const child of emberChildren) {
    const pagePath = child.page.endsWith(".html") ? child.page : `${child.page}.html`;
    await navigate(pagePath, 1280, 900);
    const cart = await evaluate(`(() => ({ h1: document.querySelector('h1')?.textContent.trim(), iframe: document.querySelector('iframe.game-frame')?.getAttribute('src'), parent: document.querySelector('.parent-link')?.getAttribute('href'), demoFirst: document.querySelector('#demo-title').compareDocumentPosition(document.querySelector('#overview-title')) & Node.DOCUMENT_POSITION_FOLLOWING, width: document.documentElement.scrollWidth }))()`);
    assert(cart.h1 === child.title && (cart.iframe || "").includes("embed=1") && (cart.iframe || "").includes("shell=1") && (cart.iframe || "").includes("muted=0") && cart.parent === "/projects/ember-lang", `${child.slug} page did not render: ${JSON.stringify(cart)}`);
    assert(cart.demoFirst && cart.width <= 1280, `${child.slug} demo order or layout failed`);
    await screenshot(`${child.slug}-full.png`);
  }

  const localFailures = failures.filter(failure => failure.includes(siteUrl) || failure.startsWith("exception:") || failure.startsWith("console:"));
  assert(localFailures.length === 0, `browser failures:\n${localFailures.join("\n")}`);
  console.log(`Browser validation passed: desktop, mobile, embeds, embed clicks, scroll reveals, ghost, Ember, ${emberChildren.map(c => c.title).join(", ")} pages, images, grids, overflow, console/network.`);
} finally {
  try { socket?.close(); } catch {}
  browser.kill();
  await new Promise(resolvePromise => browser.once("exit", resolvePromise));
  server.close();
  for (let attempt = 0; attempt < 20; attempt++) {
    try { await rm(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 }); break; }
    catch (error) { if (attempt === 19) console.warn(`Could not remove temporary browser profile: ${error.message}`); await sleep(100); }
  }
  if (browserErrors && /FATAL|uncaught/i.test(browserErrors)) console.error(browserErrors);
}
