// Live details: everything here changes on GitHub (or with the calendar) after a
// page is built, so the pages do not store it. They ship facts that stay true (the
// year a repository was created, a link to its commits) and this fills in the rest:
//
//   data-repo-years="repo"      "2023" becomes "2023–2027"
//   data-repo-stars="repo"      star count
//   data-latest-commit="repo"   newest non-merge commit: data-commit-message, -date, -link
//   data-latest-release="repo"  newest release
//   data-years-since="2010"     whole years since then
//
// Anything inside [data-live-item][hidden] appears once its value arrives. If GitHub
// cannot be reached, the last answer this browser saw is used, or the page stays as it is.
(() => {
  const OWNER = "ConnorBP";
  const API = "https://api.github.com";
  const PREFIX = "segfault-live-v1:";
  const MINUTE = 60 * 1000;
  const REPOS_TTL = 60 * MINUTE;
  const COMMIT_TTL = 15 * MINUTE;
  const all = (selector, root = document) => [...root.querySelectorAll(selector)];

  const thisYear = new Date().getFullYear();
  for (const node of all("[data-years-since]")) {
    const years = thisYear - Number(node.dataset.yearsSince);
    if (!(years > 0)) continue;
    node.textContent = String(years);
    if (node.dataset.count) node.dataset.count = String(years);
  }
  for (const node of all("[data-this-year]")) node.textContent = String(thisYear);

  // Anonymous visitors get 60 GitHub requests an hour, so every answer is kept for a while.
  const load = async (key, ttl, request) => {
    let saved = null;
    try {
      saved = JSON.parse(window.localStorage.getItem(PREFIX + key));
    } catch {}
    if (saved && Date.now() - saved.savedAt < ttl) return saved.value;
    try {
      const value = await request();
      try {
        window.localStorage.setItem(PREFIX + key, JSON.stringify({ savedAt: Date.now(), value }));
      } catch {}
      return value;
    } catch {
      return saved ? saved.value : null;
    }
  };

  const getJson = async path => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 8000);
    try {
      const response = await window.fetch(API + path, { headers: { Accept: "application/vnd.github+json" }, signal: controller.signal });
      if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
      return await response.json();
    } finally {
      window.clearTimeout(timer);
    }
  };

  const reveal = node => {
    const item = node.closest("[data-live-item]");
    if (item) item.hidden = false;
  };
  const formatDate = iso => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const formatSpan = (created, last) => (last > created ? `${created}–${last}` : String(created));

  // 1. Years and stars, for every project at once.
  const fetchRepos = async () => {
    const repos = [];
    for (let page = 1; page <= 5; page += 1) {
      const list = await getJson(`/users/${OWNER}/repos?per_page=100&sort=pushed&page=${page}`);
      repos.push(...list.map(repo => ({ name: repo.name, created: repo.created_at, pushed: repo.pushed_at, stars: repo.stargazers_count })));
      if (list.length < 100) break;
    }
    return repos;
  };

  // Recount the home page's timeline from the cards, adding years that began after the build.
  const updateTimeline = () => {
    const strip = document.querySelector(".timeline-years");
    if (!strip) return;
    const cards = all("[data-project-card]").map(card => [Number(card.dataset.created), Number(card.dataset.updated)]);
    const chips = all("[data-year-filter]", strip);
    if (!chips.length) return;
    const first = Number(chips[0].dataset.yearFilter);
    const final = Math.max(Number(chips[chips.length - 1].dataset.yearFilter), ...cards.map(([, last]) => last));
    for (let year = first + chips.length; year <= final; year += 1) {
      const chip = chips[0].cloneNode(true);
      chip.classList.remove("is-active");
      chip.dataset.yearFilter = String(year);
      chip.querySelector("b").textContent = String(year);
      strip.appendChild(chip);
      chips.push(chip);
    }
    for (const chip of chips) {
      const year = Number(chip.dataset.yearFilter);
      const count = cards.filter(([created, last]) => created <= year && year <= last).length;
      chip.title = `${count} active project${count === 1 ? "" : "s"} in ${year}`;
      chip.querySelector("small").textContent = String(count);
      chip.querySelector(".timeline-bar").style.setProperty("--h", `${Math.min(100, count * 11)}%`);
    }
    strip.style.setProperty("--years", String(chips.length));
    strip.parentElement.setAttribute("aria-label", `Project timeline from ${first} to ${final}`);
  };

  const applyRepos = repos => {
    const byName = new Map(repos.map(repo => [repo.name.toLowerCase(), repo]));
    const find = name => byName.get((name || "").toLowerCase());
    for (const node of all("[data-repo-years]")) {
      const repo = find(node.dataset.repoYears);
      if (!repo) continue;
      const created = Number(repo.created.slice(0, 4));
      const last = Number(repo.pushed.slice(0, 4));
      node.textContent = formatSpan(created, last);
      node.title = `Created ${created} · Last updated ${last}`;
      if (node.tagName === "TIME") {
        node.dateTime = repo.pushed.slice(0, 10);
        node.setAttribute("aria-label", `Created ${created}, last updated ${last}`);
      }
    }
    for (const node of all("[data-repo-stars]")) {
      const repo = find(node.dataset.repoStars);
      if (!repo) continue;
      node.textContent = `${repo.stars} ★`;
      node.hidden = false;
      reveal(node);
    }
    for (const card of all("[data-project-card]")) {
      const repo = find(card.dataset.repoName);
      if (!repo) continue;
      card.dataset.created = repo.created.slice(0, 4);
      card.dataset.updated = repo.pushed.slice(0, 4);
      card.dataset.pushed = repo.pushed;
      card.dataset.stars = String(repo.stars);
    }
    updateTimeline();
    window.dispatchEvent(new CustomEvent("segfault:github-stats"));
  };

  if (document.querySelector("[data-repo-years], [data-repo-stars], [data-project-card]")) {
    load("repos", REPOS_TTL, fetchRepos).then(repos => repos && applyRepos(repos));
  }

  // 2. The newest commit that is not a merge, on the repository's default branch.
  const fetchCommit = async repo => {
    const list = await getJson(`/repos/${OWNER}/${repo}/commits?per_page=30`);
    const newest = list.find(item => item.parents.length < 2) || list[0];
    return { sha: newest.sha, date: newest.commit.committer.date, message: newest.commit.message.split("\n")[0].trim() };
  };

  const grouped = attribute => {
    const groups = new Map();
    for (const node of all(`[${attribute}]`)) {
      const repo = node.getAttribute(attribute);
      if (!/^[\w.-]+$/.test(repo)) continue;
      groups.set(repo, [...(groups.get(repo) || []), node]);
    }
    return groups;
  };
  const within = (node, selector) => [...(node.matches(selector) ? [node] : []), ...all(selector, node)];

  for (const [repo, nodes] of grouped("data-latest-commit")) {
    load(`commit:${repo}`, COMMIT_TTL, () => fetchCommit(repo)).then(commit => {
      if (!commit || !/^[0-9a-f]{40}$/.test(commit.sha)) return;
      for (const node of nodes) {
        for (const link of within(node, "[data-commit-link]")) {
          link.href = `https://github.com/${OWNER}/${repo}/commit/${commit.sha}`;
          link.title = commit.message;
        }
        for (const text of within(node, "[data-commit-message]")) {
          const limit = Number(text.dataset.commitMessage) || 200;
          text.textContent = commit.message.length > limit ? `${commit.message.slice(0, limit - 1).trimEnd()}…` : commit.message;
        }
        for (const date of within(node, "[data-commit-date]")) {
          date.textContent = formatDate(commit.date);
          if (date.tagName === "TIME") date.dateTime = commit.date;
        }
        for (const item of within(node, "[data-live-item]")) item.hidden = false;
      }
    });
  }

  // 3. The newest release.
  for (const [repo, nodes] of grouped("data-latest-release")) {
    load(`release:${repo}`, REPOS_TTL, async () => {
      const release = await getJson(`/repos/${OWNER}/${repo}/releases/latest`);
      return { tag: release.tag_name };
    }).then(release => {
      if (!release) return;
      for (const node of nodes) {
        node.textContent = release.tag;
        reveal(node);
      }
    });
  }
})();
