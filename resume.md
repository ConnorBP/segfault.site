---
layout: default
title: Resume
description: Print-ready engineering resume for Connor Postma — software engineer, security researcher, and IT technician building compilers, games, and low-level tools.
permalink: /resume
---
{% assign now_year = 'now' | date: '%Y' | plus: 0 %}
{% assign coding_years = now_year | minus: site.coding_since %}
{% assign github_years = now_year | minus: site.github_since %}
<article class="resume-page">
  <header class="resume-header">
    <div class="resume-identity">
      <p class="eyebrow"><span aria-hidden="true">01.</span> CURRICULUM VITAE</p>
      <h1>Connor Postma</h1>
      <p class="resume-tagline">Software Engineer · Security Researcher · IT Technician</p>
      <p class="resume-summary">
        {{ coding_years }}+ years coding ({{ github_years }}+ on GitHub) across native-JIT compilers, retro game engines, kernel/OS fundamentals, reverse engineering, Teensy hardware, and full-stack web services.
      </p>
    </div>
    <div class="resume-actions">
      <button type="button" class="button button-primary" data-print-page>Print / Save as PDF</button>
      <a class="button button-quiet" href="https://github.com/ConnorBP" target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></a>
      <a class="button button-quiet" href="https://www.linkedin.com/in/connor-postma/" target="_blank" rel="noopener noreferrer">LinkedIn <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></a>
    </div>
    <ul class="resume-contact" aria-label="Contact details">
      <li><a href="mailto:connor.postma@gmail.com">connor.postma@gmail.com</a></li>
      <li><a href="https://segfault.site" target="_blank" rel="noopener noreferrer">segfault.site <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></a></li>
      <li><a href="https://github.com/ConnorBP" target="_blank" rel="noopener noreferrer">github.com/ConnorBP <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></a></li>
      <li>Discord: <strong>@segfault1337</strong></li>
    </ul>
  </header>

  <section class="resume-section" aria-labelledby="resume-focus-title">
    <p class="eyebrow"><span aria-hidden="true">02.</span> FOCUS</p>
    <h2 id="resume-focus-title">Engineering focus</h2>
    <p>
      Open to roles spanning Software Engineering, Systems &amp; Compilers, Game Engine &amp; Developer Tools, and Security Research. Most comfortable where abstractions leak — compiler backends, memory layouts, deterministic networking, embedded firmware, and end-to-end backend/API reliability.
    </p>
  </section>

  <section class="resume-section" aria-labelledby="resume-projects-title">
    <p class="eyebrow"><span aria-hidden="true">03.</span> SELECTED WORK</p>
    <h2 id="resume-projects-title">Selected systems &amp; projects</h2>
    <div class="resume-projects">
      {% assign featured = site.data.projects | where: 'featured', true %}
      {% for project in featured %}
        <div class="resume-project-item">
          <div class="resume-project-head">
            <h3><a href="{{ project.page | relative_url }}">{{ project.title }}</a></h3>
            <span class="resume-project-tags">{{ project.tags | join: ' · ' }}</span>
          </div>
          <p>{{ project.description }}</p>
          <p class="resume-project-links">
            <a href="{{ project.repo }}" target="_blank" rel="noopener noreferrer">{{ project.repo | remove: 'https://' }} <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></a>
            {% if project.demo %} · <a href="{{ project.demo }}" target="_blank" rel="noopener noreferrer">Live demo <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></a>{% endif %}
          </p>
        </div>
      {% endfor %}
    </div>
  </section>

  <section class="resume-section" aria-labelledby="resume-skills-title">
    <p class="eyebrow"><span aria-hidden="true">04.</span> CAPABILITIES</p>
    <h2 id="resume-skills-title">Technical skills</h2>
    <div class="resume-skills-grid">
      {% for skill in site.data.skills %}
        <div class="resume-skill-group">
          <h3>{{ skill.title }}</h3>
          <p class="resume-skill-chips">{{ skill.chips | join: ' · ' }}</p>
        </div>
      {% endfor %}
    </div>
  </section>

  <section class="resume-section" aria-labelledby="resume-oss-title">
    <p class="eyebrow"><span aria-hidden="true">05.</span> COMMUNITY</p>
    <h2 id="resume-oss-title">Open-source contributions</h2>
    <ul class="resume-list">
      <li>
        <strong><a href="https://github.com/memflow/memflow" target="_blank" rel="noopener noreferrer">memflow <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></a></strong> — Contributor to the open-source physical memory introspection framework written in Rust.
      </li>
      <li>
        Active user and ecosystem builder around Rust, Bevy, Godot, WebAssembly, and Cloudflare Workers.
      </li>
    </ul>
  </section>

  <section class="resume-section" aria-labelledby="resume-notes-title">
    <p class="eyebrow"><span aria-hidden="true">06.</span> MORE</p>
    <h2 id="resume-notes-title">Links &amp; living notes</h2>
    <p>
      Read engineering post-mortems in <a href="{{ '/notes' | relative_url }}">Notes</a>, see what is actively in progress on <a href="{{ '/now' | relative_url }}">Now</a>, or browse all {{ site.data.projects.size }} portfolio repositories on the <a href="{{ '/#projects' | relative_url }}">home page</a>.
    </p>
    <p class="resume-footnote">
      Note: Print-ready public summary generated directly from live site metadata. Detailed work history, education, and references are available on request via email (or by dropping a static PDF at <code>assets/resume.pdf</code>).
    </p>
  </section>
</article>
