// Live thumbnail embeds (projects.yml: thumbnail_embed).
//
// Each .project-embed holds an iframe whose page URL waits in data-src. Once the
// card nears the viewport the iframe loads at a desktop-sized viewport (or the
// card's data-viewport, WxH, from projects.yml thumbnail_viewport) and is
// scaled down to the card, then fades in over the poster image and becomes
// playable (pointer input reaches the demo; the card title and Overview link
// still go to the project page). Small screens, reduced motion and data-saver
// keep the poster only, so nothing heavy loads.
(() => {
  const DEFAULT_VIEWPORT = [1280, 720]; // keep in step with EMBED_VIEWPORT in bin/refresh_projects
  const embeds = [...document.querySelectorAll(".project-embed")];
  if (!embeds.length) return;

  const roomy = window.matchMedia("(min-width: 621px) and (prefers-reduced-motion: no-preference)");
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  if (!roomy.matches || saveData || !("IntersectionObserver" in window)) return;

  const viewport = embed => {
    const match = /^(\d{3,4})x(\d{3,4})$/.exec(embed.dataset.viewport || "");
    return match ? [Number(match[1]), Number(match[2])] : DEFAULT_VIEWPORT;
  };
  const fit = embed => {
    const [width, height] = viewport(embed);
    const scale = embed.clientWidth / width;
    embed.style.setProperty("--embed-scale", String(scale));
    // A box taller than the viewport's shape (the spotlight card) gets a taller page, not an empty strip.
    const frame = embed.querySelector("iframe");
    if (frame && scale > 0) frame.style.height = `${Math.max(height, Math.ceil(embed.clientHeight / scale))}px`;
  };
  const resize = "ResizeObserver" in window ? new ResizeObserver(entries => entries.forEach(entry => fit(entry.target))) : null;

  const start = embed => {
    const frame = embed.querySelector("iframe[data-src]");
    if (!frame) return;
    const [width, height] = viewport(embed);
    frame.width = String(width);
    frame.height = String(height);
    frame.style.width = `${width}px`;
    frame.style.height = `${height}px`;
    fit(embed);
    resize?.observe(embed);
    frame.addEventListener("load", () => {
      // Give the page a moment to paint its first frame before revealing it.
      window.setTimeout(() => embed.classList.add("is-live"), 400);
    }, { once: true });
    frame.src = frame.dataset.src;
    frame.removeAttribute("data-src");
  };

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      start(entry.target);
    }
  }, { rootMargin: "200px 0px" });
  embeds.forEach(embed => observer.observe(embed));
})();
