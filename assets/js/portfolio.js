// Progressive-enhancement interactivity for the portfolio:
// 1. Scroll progress hairline
// 2. Project domain filter, role-specific "Start Here" lenses (?role=), search & sort
// 3. Interactive Ember Pocket cartridge switcher & genre filter
// 4. Copy-to-clipboard buttons (email, Discord, shareable role link) & print trigger
(() => {
  // 1. Scroll progress bar
  const progress = document.getElementById("scroll-progress");
  if (progress) {
    let ticking = false;
    const update = () => {
      const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      const pct = Math.min(1, Math.max(0, window.scrollY / max));
      progress.style.transform = `scaleX(${pct})`;
      ticking = false;
    };
    window.addEventListener("scroll", () => {
      if (!ticking) {
        ticking = true;
        window.requestAnimationFrame(update);
      }
    }, { passive: true });
    update();
  }

  // 2. Home page project filter, search & sort
  const toolbar = document.getElementById("project-controls");
  const allCards = [...document.querySelectorAll("[data-project-card]")];
  if (toolbar && allCards.length) {
    const filterButtons = [...toolbar.querySelectorAll("[data-filter]")];
    const searchInput = document.getElementById("project-search");
    const sortSelect = document.getElementById("project-sort");
    const countLabel = document.getElementById("project-count");
    const defaultCount = countLabel ? countLabel.textContent : "";
    const emptyState = document.getElementById("project-empty");
    const resetBtn = document.getElementById("project-reset");
    const featuredSection = document.getElementById("projects");
    const archiveSection = document.getElementById("archive-section");
    const featuredGrid = featuredSection ? featuredSection.querySelector(".featured-grid") : null;
    const archiveGrid = archiveSection ? archiveSection.querySelector(".archive-grid") : null;

    const roleButtons = [...document.querySelectorAll("[data-role]")];
    const roleBanner = document.getElementById("role-banner");
    const roleBannerCopy = document.getElementById("role-banner-copy");
    const roleResetBtn = document.querySelector("[data-role-reset]");
    const copyRoleLinkBtn = document.querySelector("[data-copy-role-link]");

    const ROLE_DEFS = {
      systems: {
        label: "Systems / Compilers",
        summary: "4 picked builds for systems, compiler, and VM roles: Ember, BioBox, Bob OS & BenchMe.",
        slugs: new Set(["ember-lang", "biobox", "bob-os", "benchme"]),
      },
      games: {
        label: "Games & Engines",
        summary: "4 picked builds for game engine & gameplay roles: Ember Pocket, Crossy Cars, WASM Battle Arena & Super Marble Battle.",
        slugs: new Set(["ember-pocket", "crossy-cars", "wasm-battle-arena", "super-marble-battle"]),
      },
      security: {
        label: "Security & RE",
        summary: "4 picked builds for security & reverse-engineering roles: Lychee, License Auth, 0x1337 & USB Host Passthrough.",
        slugs: new Set(["lychee", "segfault-license-auth", "0x1337", "usb-host-passthrough"]),
      },
      fullstack: {
        label: "Full-Stack & AI",
        summary: "5 picked builds for full-stack, API & AI roles: License Auth, Pixel Intelligence, Swarm for Pi, Gemini AI God & Angular Shop.",
        slugs: new Set(["segfault-license-auth", "pixel-intelligence", "swarm-pi", "gemini-god-plugin", "angular-shop"]),
      },
    };

    const PATH_TO_SLUG = {
      "/car": "crossy-cars",
      "/ghost": "wasm-battle-arena",
    };

    const cardSlug = card => {
      if (card.dataset.slug) return card.dataset.slug.toLowerCase();
      const link = card.querySelector("h3 a, a.project-image");
      if (!link) return "";
      try {
        const path = new URL(link.getAttribute("href") || "", window.location.origin).pathname.replace(/\/+$/, "");
        if (PATH_TO_SLUG[path]) return PATH_TO_SLUG[path];
        const parts = path.split("/").filter(Boolean);
        return (parts[parts.length - 1] || "").toLowerCase();
      } catch {
        return "";
      }
    };

    // Remember original order and resolved slug for sorting & role lenses
    allCards.forEach((card, i) => {
      card.dataset.origOrder = String(i);
      card.dataset.resolvedSlug = cardSlug(card);
    });

    let activeRole = "";
    let activeFilter = "all";
    let searchTerm = "";
    let activeYear = 0;
    let activeSort = "default";

    const syncUrl = () => {
      try {
        const url = new URL(window.location.href);
        if (activeRole && ROLE_DEFS[activeRole]) url.searchParams.set("role", activeRole);
        else url.searchParams.delete("role");
        if (!activeRole && activeFilter !== "all") url.searchParams.set("filter", activeFilter);
        else url.searchParams.delete("filter");
        if (!activeRole && activeYear > 0) url.searchParams.set("year", String(activeYear));
        else url.searchParams.delete("year");
        window.history.replaceState({}, "", url);
      } catch {}
    };

    const matches = card => {
      if (activeRole && ROLE_DEFS[activeRole]) {
        if (!ROLE_DEFS[activeRole].slugs.has(card.dataset.resolvedSlug || "")) return false;
      } else {
        const cat = (card.dataset.category || "").toLowerCase();
        const cats = cat.split(/\s+/).filter(Boolean);
        const filterOk = activeFilter === "all" || cats.includes(activeFilter) || (activeFilter === "live" && card.dataset.live === "true");
        if (!filterOk) return false;
        if (activeYear) {
          const c = Number(card.dataset.created || 0);
          const l = Number(card.dataset.updated || c);
          if (!(c <= activeYear && activeYear <= l)) return false;
        }
      }
      if (!searchTerm) return true;
      const { search = "", created = "", updated = "" } = card.dataset;
      const haystack = `${search} ${created}–${updated}`.toLowerCase();
      return haystack.includes(searchTerm);
    };

    const compare = (a, b) => {
      if (activeSort === "newest") {
        const dp = (b.dataset.pushed || "").localeCompare(a.dataset.pushed || "");
        if (dp !== 0) return dp;
        return Number(b.dataset.updated || 0) - Number(a.dataset.updated || 0);
      }
      if (activeSort === "oldest") {
        const dc = Number(a.dataset.created || 9999) - Number(b.dataset.created || 9999);
        if (dc !== 0) return dc;
        return Number(a.dataset.origOrder) - Number(b.dataset.origOrder);
      }
      if (activeSort === "span") {
        const spanA = Number(a.dataset.updated || 0) - Number(a.dataset.created || 0);
        const spanB = Number(b.dataset.updated || 0) - Number(b.dataset.created || 0);
        if (spanB !== spanA) return spanB - spanA;
        return Number(b.dataset.stars || 0) - Number(a.dataset.stars || 0);
      }
      if (activeSort === "stars") {
        const ds = Number(b.dataset.stars || 0) - Number(a.dataset.stars || 0);
        if (ds !== 0) return ds;
        return Number(b.dataset.updated || 0) - Number(a.dataset.updated || 0);
      }
      return Number(a.dataset.origOrder) - Number(b.dataset.origOrder);
    };

    const apply = (shouldSyncUrl = true) => {
      let visibleCount = 0;
      const roleActive = Boolean(activeRole && ROLE_DEFS[activeRole]);
      const filtering = roleActive || activeFilter !== "all" || searchTerm.length > 0 || activeYear > 0;
      const featuredVisible = [];
      const archiveVisible = [];

      for (const card of allCards) {
        const ok = matches(card);
        card.hidden = !ok;
        if (ok) {
          visibleCount += 1;
          card.classList.add("is-in");
          if (card.closest(".featured-grid")) featuredVisible.push(card);
          else archiveVisible.push(card);
        }
      }

      if (featuredGrid) {
        [...featuredGrid.querySelectorAll("[data-project-card]")]
          .sort((a, b) => (a.classList.contains("project-spotlight") && activeSort === "default" ? -1 : b.classList.contains("project-spotlight") && activeSort === "default" ? 1 : compare(a, b)))
          .forEach(node => featuredGrid.appendChild(node));
      }
      if (archiveGrid) {
        [...archiveGrid.querySelectorAll("[data-project-card]")]
          .sort(compare)
          .forEach(node => archiveGrid.appendChild(node));
      }

      if (archiveSection) archiveSection.classList.toggle("is-dimmed", visibleCount > 0 && archiveVisible.length === 0 && filtering);
      if (countLabel) {
        if (roleActive) {
          countLabel.textContent = `Role: ${ROLE_DEFS[activeRole].label} · ${visibleCount} picked`;
        } else {
          countLabel.textContent = filtering
            ? `Showing ${visibleCount} of ${allCards.length} projects`
            : defaultCount;
        }
      }
      if (emptyState) emptyState.hidden = visibleCount > 0;
      filterButtons.forEach(btn => {
        const active = !roleActive && btn.dataset.filter === activeFilter;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
      roleButtons.forEach(btn => {
        const targetRole = btn.dataset.role || "all";
        const active = roleActive ? targetRole === activeRole : targetRole === "all";
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
      if (roleBanner) {
        roleBanner.hidden = !roleActive;
        if (roleActive && roleBannerCopy) roleBannerCopy.textContent = ROLE_DEFS[activeRole].summary;
      }

      document.querySelectorAll("[data-range-filter]").forEach(tile => {
        tile.classList.toggle("is-active", !roleActive && tile.dataset.rangeFilter === activeFilter);
      });
      document.querySelectorAll("[data-year-filter]").forEach(chip => {
        chip.classList.toggle("is-active", !roleActive && Number(chip.dataset.yearFilter || 0) === activeYear);
      });
      if (shouldSyncUrl) syncUrl();
    };

    const resetAll = () => {
      activeRole = "";
      activeFilter = "all";
      searchTerm = "";
      activeYear = 0;
      activeSort = "default";
      if (searchInput) searchInput.value = "";
      if (sortSelect) sortSelect.value = "default";
      apply();
    };

    roleButtons.forEach(btn => {
      btn.addEventListener("click", () => {
        const target = btn.dataset.role || "all";
        if (target === "all" || !ROLE_DEFS[target]) {
          activeRole = "";
          activeFilter = "all";
        } else {
          activeRole = target;
          activeFilter = "all";
          activeYear = 0;
          searchTerm = "";
          if (searchInput) searchInput.value = "";
        }
        apply();
      });
    });

    if (roleResetBtn) roleResetBtn.addEventListener("click", resetAll);

    filterButtons.forEach(btn => {
      btn.addEventListener("click", () => {
        activeRole = "";
        activeFilter = btn.dataset.filter || "all";
        apply();
      });
    });

    if (searchInput) {
      searchInput.addEventListener("input", () => {
        searchTerm = searchInput.value.trim().toLowerCase();
        if (searchTerm) activeRole = "";
        if (!searchTerm) activeYear = 0;
        apply();
      });
    }

    if (sortSelect) {
      sortSelect.addEventListener("change", () => {
        activeSort = sortSelect.value;
        apply(false);
      });
    }

    if (resetBtn) resetBtn.addEventListener("click", resetAll);

    // Discipline Range Matrix tiles jump & filter
    document.querySelectorAll("[data-range-filter]").forEach(tile => {
      tile.addEventListener("click", e => {
        e.preventDefault();
        activeRole = "";
        activeFilter = tile.dataset.rangeFilter || "all";
        activeYear = 0;
        apply();
        if (featuredSection) featuredSection.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    // Timeline year chips filter by active span (created <= year <= last_commit)
    // The listener is on the strip because live-details.js can add a year later.
    document.querySelectorAll(".timeline-years").forEach(strip => {
      strip.addEventListener("click", event => {
        const chip = event.target.closest("[data-year-filter]");
        if (!chip) return;
        const yr = Number(chip.dataset.yearFilter || 0);
        activeRole = "";
        activeYear = activeYear === yr ? 0 : yr;
        activeFilter = "all";
        searchTerm = "";
        if (searchInput) searchInput.value = "";
        apply();
        if (featuredSection) featuredSection.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    // Copy shareable role link
    if (copyRoleLinkBtn) {
      const origLabel = copyRoleLinkBtn.textContent;
      copyRoleLinkBtn.addEventListener("click", () => {
        const done = () => {
          copyRoleLinkBtn.textContent = "Link copied!";
          window.setTimeout(() => {
            copyRoleLinkBtn.textContent = origLabel;
          }, 1600);
        };
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(window.location.href).then(done).catch(() => {});
        }
      });
    }

    // Sort and filter again when live GitHub dates and stars arrive
    window.addEventListener("segfault:github-stats", () => {
      if (activeSort !== "default" || activeYear || searchTerm) apply(false);
    });

    // Restore ?role=, ?filter=, or ?year= from URL on initial arrival
    try {
      const params = new URLSearchParams(window.location.search);
      const qRole = (params.get("role") || "").toLowerCase();
      const qFilter = (params.get("filter") || "").toLowerCase();
      const qYear = Number(params.get("year") || 0);
      if (qRole && ROLE_DEFS[qRole]) {
        activeRole = qRole;
      } else {
        if (qFilter && filterButtons.some(b => b.dataset.filter === qFilter)) activeFilter = qFilter;
        if (document.querySelector(`[data-year-filter="${qYear}"]`)) activeYear = qYear;
      }
    } catch {}

    apply(false);
  }

  // 3. Interactive Ember Pocket cartridge switcher
  const cartCatalog = document.getElementById("ember-game-catalog");
  const cartFrame = document.querySelector(".project-demo iframe.game-frame");
  if (cartCatalog && cartFrame) {
    const genreButtons = [...cartCatalog.querySelectorAll("[data-cart-genre]")];
    const cartCards = [...cartCatalog.querySelectorAll("[data-cart-id]")];
    const cartSearch = document.getElementById("cart-search");
    const cartCount = document.getElementById("cart-count");
    const nowPlaying = document.getElementById("now-playing-cart");
    const fullscreenLink = document.querySelector(".fullscreen-link");
    const demoFullscreenLink = document.querySelector(".project-demo-head a[target='_blank']");

    let genre = "all";
    let term = "";

    const filterCarts = () => {
      let shown = 0;
      for (const card of cartCards) {
        const g = (card.dataset.genre || "").toLowerCase();
        const text = (card.dataset.search || "").toLowerCase();
        const ok = (genre === "all" || g === genre) && (!term || text.includes(term));
        card.hidden = !ok;
        if (ok) shown += 1;
      }
      if (cartCount) cartCount.textContent = `${shown} of ${cartCards.length} carts`;
      genreButtons.forEach(btn => {
        const active = btn.dataset.cartGenre === genre;
        btn.classList.toggle("is-active", active);
        btn.setAttribute("aria-pressed", String(active));
      });
    };

    const loadCart = (id, title) => {
      const embedUrl = `https://ember.segfault.site/?embed=1&cart=${encodeURIComponent(id)}&shell=1&view=code&muted=0`;
      const fullUrl = `https://ember.segfault.site/?cart=${encodeURIComponent(id)}`;
      cartFrame.src = embedUrl;
      cartFrame.title = `${title} running on Ember Pocket`;
      if (nowPlaying) nowPlaying.textContent = title;
      if (fullscreenLink) fullscreenLink.href = fullUrl;
      if (demoFullscreenLink) demoFullscreenLink.href = fullUrl;
      cartCards.forEach(c => c.classList.toggle("is-playing", c.dataset.cartId === id));
      try {
        const url = new URL(window.location.href);
        url.searchParams.set("cart", id);
        window.history.replaceState({}, "", url);
      } catch {}
    };

    genreButtons.forEach(btn => {
      btn.addEventListener("click", () => {
        genre = (btn.dataset.cartGenre || "all").toLowerCase();
        filterCarts();
      });
    });

    if (cartSearch) {
      cartSearch.addEventListener("input", () => {
        term = cartSearch.value.trim().toLowerCase();
        filterCarts();
      });
    }

    cartCatalog.querySelectorAll("[data-load-cart]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.loadCart;
        const title = btn.dataset.loadTitle || id;
        loadCart(id, title);
        const demoEl = document.getElementById("demo-title");
        if (demoEl) demoEl.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    // Honor ?cart=<id> query param on arrival
    try {
      const requested = new URLSearchParams(window.location.search).get("cart");
      if (requested) {
        const match = cartCards.find(c => c.dataset.cartId === requested);
        if (match) loadCart(requested, match.dataset.cartTitle || requested);
      }
    } catch {}

    filterCarts();
  }

  // 4. Copy-to-clipboard buttons & print trigger
  document.querySelectorAll("[data-copy]").forEach(btn => {
    const label = btn.textContent;
    btn.addEventListener("click", () => {
      const value = btn.dataset.copy || "";
      const done = () => {
        btn.textContent = "Copied!";
        btn.classList.add("is-copied");
        window.setTimeout(() => {
          btn.textContent = label;
          btn.classList.remove("is-copied");
        }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(value).then(done).catch(() => {});
      }
    });
  });

  document.querySelectorAll("[data-print-page]").forEach(btn => {
    btn.addEventListener("click", () => {
      window.print();
    });
  });
})();
