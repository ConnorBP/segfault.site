// Progressive-enhancement category filter for the project archive on index.html.
// Without JavaScript the filter bar stays hidden and every archive card is shown.
(() => {
  const container = document.querySelector(".archive-filters");
  const grid = document.querySelector(".archive-grid");
  if (!container || !grid) return;

  const cards = [...grid.querySelectorAll(".project-card")];
  const buttons = [...container.querySelectorAll(".filter-chip[data-filter]")];
  const status = container.querySelector(".filter-status");
  if (!cards.length || !buttons.length) return;

  const categories = {
    rust: ["rust"],
    games: ["game", "godot", "amethyst", "elo", "game server"],
    web: ["web", "react", "angular", "rest", "api", "backend", "serverless", "database", "typescript", "javascript", "go"],
    systems: ["embedded", "teensy", "systems", "osdev", "low level", "vm", "assembler", "usb", "c++"],
    security: ["security", "reverse engineering", "cryptography", "research"],
    tools: ["tools", "tooling", "library", "plugins", "plugin", "macros", "benchmarking", "automation", "pixel art", "input"],
  };

  const cardTags = new Map(cards.map(card => [
    card,
    (card.dataset.tags || "").split(",").map(tag => tag.trim().toLowerCase()).filter(Boolean),
  ]));

  const matches = (card, key) => {
    if (key === "all") return true;
    const needles = categories[key] || [key];
    const tags = cardTags.get(card) || [];
    return tags.some(tag => needles.includes(tag));
  };

  // Annotate counts and hide any category with zero matches.
  buttons.forEach(button => {
    const key = button.dataset.filter;
    const count = cards.filter(card => matches(card, key)).length;
    if (key !== "all" && count === 0) {
      button.hidden = true;
      return;
    }
    const badge = document.createElement("span");
    badge.className = "filter-count";
    badge.textContent = String(count);
    button.append(" ", badge);
  });

  const apply = key => {
    let visible = 0;
    cards.forEach(card => {
      const show = matches(card, key);
      card.hidden = !show;
      if (show) {
        visible += 1;
        card.classList.add("is-in");
      }
    });
    buttons.forEach(button => {
      const active = button.dataset.filter === key;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", String(active));
    });
    if (status) {
      status.textContent = key === "all"
        ? `Showing all ${visible} archived projects`
        : `Showing ${visible} of ${cards.length} archived projects`;
    }
  };

  buttons.forEach(button => {
    button.addEventListener("click", () => apply(button.dataset.filter));
  });

  container.hidden = false;
  if (status) status.textContent = `Showing all ${cards.length} archived projects`;
})();
