// Live GitHub metadata refresher: keeps committed creation/last-commit years
// and star counts up to date with ONE cached API request per 6 hours.
// Falls back silently to the committed static values if offline or rate-limited.
(() => {
  const CACHE_KEY = "segfault-gh-repos-v1";
  const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
  const OWNER = "ConnorBP";
  const API_URL = `https://api.github.com/users/${OWNER}/repos?per_page=100&sort=pushed`;

  const yearNodes = [...document.querySelectorAll("[data-repo-years]")];
  const starNodes = [...document.querySelectorAll("[data-repo-stars]")];
  const sortCards = [...document.querySelectorAll("[data-project-card]")];
  if (!yearNodes.length && !starNodes.length && !sortCards.length) return;

  const formatSpan = (createdYear, lastYear) => {
    if (!createdYear && !lastYear) return "";
    if (!createdYear) return String(lastYear);
    if (!lastYear || createdYear === lastYear) return String(createdYear);
    return `${createdYear}–${lastYear}`;
  };

  const applyRepos = repoMap => {
    for (const node of yearNodes) {
      const repoKey = (node.dataset.repoYears || "").toLowerCase();
      const repo = repoMap.get(repoKey);
      if (!repo) continue;
      const created = repo.createdYear;
      const last = repo.lastYear;
      if (!created || !last) continue;
      const span = formatSpan(created, last);
      node.textContent = span;
      node.title = `Created ${created} · Last updated ${last}`;
      node.setAttribute("aria-label", `Created ${created}, last commit ${last}`);
      node.dataset.createdYear = String(created);
      node.dataset.lastYear = String(last);
    }

    for (const node of starNodes) {
      const repoKey = (node.dataset.repoStars || "").toLowerCase();
      const repo = repoMap.get(repoKey);
      if (!repo || typeof repo.stars !== "number") continue;
      node.textContent = `${repo.stars} ★`;
    }

    for (const card of sortCards) {
      const repoKey = (card.dataset.repoName || "").toLowerCase();
      const repo = repoMap.get(repoKey);
      if (!repo) continue;
      if (repo.createdYear) card.dataset.created = String(repo.createdYear);
      if (repo.lastYear) card.dataset.updated = String(repo.lastYear);
      if (repo.pushedAt) card.dataset.pushed = repo.pushedAt;
      if (typeof repo.stars === "number") card.dataset.stars = String(repo.stars);
    }

    window.dispatchEvent(new CustomEvent("segfault:github-stats", { detail: repoMap }));
  };

  const normalize = list => {
    const map = new Map();
    for (const item of list) {
      if (!item || !item.name) continue;
      const createdYear = item.created_at ? Number(String(item.created_at).slice(0, 4)) : null;
      const pushedAt = item.pushed_at ? String(item.pushed_at) : "";
      const lastYear = pushedAt ? Number(pushedAt.slice(0, 4)) : createdYear;
      map.set(String(item.name).toLowerCase(), {
        createdYear: Number.isFinite(createdYear) ? createdYear : null,
        lastYear: Number.isFinite(lastYear) ? lastYear : null,
        pushedAt,
        stars: typeof item.stargazers_count === "number" ? item.stargazers_count : null,
      });
    }
    return map;
  };

  const readCache = () => {
    try {
      const raw = window.localStorage.getItem(CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.repos) || !parsed.savedAt) return null;
      if (Date.now() - parsed.savedAt > CACHE_TTL_MS) return null;
      return parsed.repos;
    } catch {
      return null;
    }
  };

  const writeCache = repos => {
    try {
      const compact = repos.map(r => ({
        name: r.name,
        created_at: r.created_at,
        pushed_at: r.pushed_at,
        stargazers_count: r.stargazers_count,
      }));
      window.localStorage.setItem(CACHE_KEY, JSON.stringify({ savedAt: Date.now(), repos: compact }));
    } catch {}
  };

  const cached = readCache();
  if (cached) {
    applyRepos(normalize(cached));
    return;
  }

  if (typeof window.fetch !== "function") return;
  const controller = typeof AbortController === "function" ? new AbortController() : null;
  const timer = controller ? window.setTimeout(() => controller.abort(), 5000) : 0;

  window.fetch(API_URL, {
    headers: { Accept: "application/vnd.github+json" },
    signal: controller ? controller.signal : undefined,
  })
    .then(res => (res.ok ? res.json() : null))
    .then(data => {
      if (!Array.isArray(data)) return;
      writeCache(data);
      applyRepos(normalize(data));
    })
    .catch(() => {})
    .finally(() => {
      if (timer) window.clearTimeout(timer);
    });
})();
