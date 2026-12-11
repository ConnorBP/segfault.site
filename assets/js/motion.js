// Scroll motion: reveals blocks as they arrive, counts the proof numbers up and
// scrambles section numbers into place.
//
// The page head adds html.js-motion only when motion is welcome (no reduced-motion
// preference, IntersectionObserver available), and removes it again if this file
// has not run within a few seconds, so content never stays hidden.
(() => {
  const root = document.documentElement;
  if (!root.classList.contains("js-motion")) return;
  window.motionReady = true;

  const onArrival = (elements, callback, rootMargin = "0px 0px -8% 0px") => {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        observer.unobserve(entry.target);
        callback(entry.target);
      }
    }, { rootMargin });
    elements.forEach(element => observer.observe(element));
  };

  // Blocks rise into place; neighbours in a grid follow each other by a beat.
  const blocks = [...document.querySelectorAll(".project-card, .section-heading, .proof-item, .case-step")];
  blocks.forEach(block => {
    const position = [...block.parentElement.children].indexOf(block);
    block.style.setProperty("--stagger", `${(position % 3) * 90}ms`);
  });
  onArrival(blocks, block => {
    block.classList.add("is-in");
    // Drop the stagger once revealed so hover transitions are not delayed.
    window.setTimeout(() => block.style.removeProperty("--stagger"), 1000);
  });

  // Whole numbers count up from zero.
  onArrival([...document.querySelectorAll("[data-count]")], counter => {
    const target = Number(counter.dataset.count);
    if (!Number.isFinite(target) || target <= 0) return;
    const started = performance.now();
    const duration = 1100;
    const tick = now => {
      const progress = Math.min(1, (now - started) / duration);
      counter.textContent = String(Math.round(target * (1 - Math.pow(1 - progress, 3))));
      if (progress < 1) window.requestAnimationFrame(tick);
    };
    counter.textContent = "0";
    window.requestAnimationFrame(tick);
  });

  // Section numbers ("02.") flicker through glyphs before settling.
  const glyphs = "!<>-_/[]{}=+*^?#01";
  onArrival([...document.querySelectorAll(".eyebrow > span[aria-hidden='true']")], label => {
    const final = label.textContent;
    const frames = 14;
    let frame = 0;
    const timer = window.setInterval(() => {
      frame += 1;
      label.textContent = [...final].map((character, index) => {
        const settled = frame > (frames * (index + 1)) / final.length;
        return settled || character === "." ? character : glyphs[Math.floor(Math.random() * glyphs.length)];
      }).join("");
      if (frame >= frames) {
        window.clearInterval(timer);
        label.textContent = final;
      }
    }, 40);
  }, "0px");
})();
