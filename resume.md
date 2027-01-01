---
layout: default
title: Resume
description: "Print-ready engineering resume for Connor Postma: software engineer, security researcher, and IT technician building compilers, games, and low-level tools."
permalink: /resume
---
{% assign now_year = 'now' | date: '%Y' | plus: 0 %}
{% assign coding_years = now_year | minus: site.coding_since %}
{% assign github_years = now_year | minus: site.github_since %}
{% assign li = site.data.linkedin %}
{% assign has_experience = false %}
{% if li.experience and li.experience.size > 0 %}{% assign has_experience = true %}{% endif %}
{% assign has_education = false %}
{% if li.education and li.education.size > 0 %}{% assign has_education = true %}{% endif %}
{% assign sec_num = 1 %}
<article class="resume-page">
  <header class="resume-header">
    <div class="resume-identity">
      <p class="eyebrow"><span aria-hidden="true">0{{ sec_num }}.</span> CURRICULUM VITAE</p>
      <h1>{{ li.profile.name | default: 'Connor Postma' }}</h1>
      <p class="resume-tagline">{{ li.profile.headline | default: 'Software Engineer · Security Researcher · IT Technician' }}</p>
      <p class="resume-summary">
        {{ li.profile.summary | default: '' }}{% if li.profile.summary == nil or li.profile.summary == '' %}{{ coding_years }}+ years coding ({{ github_years }}+ on GitHub) across native-JIT compilers, retro game engines, kernel/OS fundamentals, reverse engineering, Teensy hardware, and full-stack web services.{% endif %}
      </p>
    </div>
    <div class="resume-actions">
      <button type="button" class="button button-primary" data-print-page>Print / Save as PDF</button>
      <a class="button button-quiet" href="https://github.com/ConnorBP" target="_blank" rel="noopener noreferrer">GitHub <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></a>
      <a class="button button-quiet" href="https://www.linkedin.com/in/connor-postma/" target="_blank" rel="noopener noreferrer">LinkedIn <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></a>
    </div>
    <ul class="resume-contact" aria-label="Contact details">
      <li><a href="mailto:connor.postma@gmail.com">connor.postma@gmail.com</a></li>
      {% if li.profile.location %}<li>{{ li.profile.location }}</li>{% endif %}
      <li><a href="https://segfault.site" target="_blank" rel="noopener noreferrer">segfault.site <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></a></li>
      <li><a href="https://github.com/ConnorBP" target="_blank" rel="noopener noreferrer">github.com/ConnorBP <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></a></li>
      <li>Discord: <strong>@segfault1337</strong></li>
    </ul>
  </header>

  {% assign sec_num = sec_num | plus: 1 %}
  <section class="resume-section" aria-labelledby="resume-focus-title">
    <p class="eyebrow"><span aria-hidden="true">0{{ sec_num }}.</span> FOCUS</p>
    <h2 id="resume-focus-title">Engineering focus</h2>
    <p>
      Open to roles spanning Software Engineering, Systems &amp; Compilers, Game Engine &amp; Developer Tools, and Security Research. Most comfortable where abstractions leak: compiler backends, memory layouts, deterministic networking, embedded firmware, and end-to-end backend/API reliability.
    </p>
  </section>

  {% if has_experience %}
    {% assign sec_num = sec_num | plus: 1 %}
    <section class="resume-section" aria-labelledby="resume-experience-title">
      <p class="eyebrow"><span aria-hidden="true">0{{ sec_num }}.</span> EXPERIENCE</p>
      <h2 id="resume-experience-title">Work experience</h2>
      <div class="resume-projects">
        {% for role in li.experience %}
          <div class="resume-project-item">
            <div class="resume-project-head">
              <h3>{{ role.title }}{% if role.company %} · {{ role.company }}{% endif %}</h3>
              <span class="resume-project-tags">{% if role.started %}{{ role.started }}{% if role.finished %} – {{ role.finished }}{% endif %}{% endif %}{% if role.location %} · {{ role.location }}{% endif %}</span>
            </div>
            {% if role.description and role.description != '' %}<p>{{ role.description }}</p>{% endif %}
          </div>
        {% endfor %}
      </div>
    </section>
  {% endif %}

  {% if has_education %}
    {% assign sec_num = sec_num | plus: 1 %}
    <section class="resume-section" aria-labelledby="resume-education-title">
      <p class="eyebrow"><span aria-hidden="true">0{{ sec_num }}.</span> EDUCATION</p>
      <h2 id="resume-education-title">Education</h2>
      <div class="resume-projects">
        {% for edu in li.education %}
          <div class="resume-project-item">
            <div class="resume-project-head">
              <h3>{{ edu.school }}</h3>
              <span class="resume-project-tags">{% if edu.started %}{{ edu.started }}{% if edu.finished %} – {{ edu.finished }}{% endif %}{% endif %}</span>
            </div>
            {% if edu.degree and edu.degree != '' %}<p>{{ edu.degree }}</p>{% endif %}
            {% if edu.field and edu.field != '' %}<p>{{ edu.field }}</p>{% endif %}
            {% if edu.notes and edu.notes != '' %}<p>{{ edu.notes }}</p>{% endif %}
          </div>
        {% endfor %}
      </div>
    </section>
  {% endif %}

  {% assign sec_num = sec_num | plus: 1 %}
  <section class="resume-section" aria-labelledby="resume-projects-title">
    <p class="eyebrow"><span aria-hidden="true">0{{ sec_num }}.</span> SELECTED WORK</p>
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

  {% assign sec_num = sec_num | plus: 1 %}
  <section class="resume-section" aria-labelledby="resume-skills-title">
    <p class="eyebrow"><span aria-hidden="true">0{{ sec_num }}.</span> CAPABILITIES</p>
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

  {% assign sec_num = sec_num | plus: 1 %}
  <section class="resume-section" aria-labelledby="resume-oss-title">
    <p class="eyebrow"><span aria-hidden="true">0{{ sec_num }}.</span> COMMUNITY</p>
    <h2 id="resume-oss-title">Open-source contributions</h2>
    <ul class="resume-list">
      <li>
        <strong><a href="https://github.com/memflow" target="_blank" rel="noopener noreferrer">memflow <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></a></strong>: contributor to the open-source memory introspection project, written in Rust. My work covers its PCILeech connector (macOS build, clearer errors, an FFI fix) and keyboard support for Windows 23H2 to 24H2.
      </li>
      <li>
        Active user and ecosystem builder around Rust, Bevy, Godot, WebAssembly, and Cloudflare Workers.
      </li>
    </ul>
  </section>

  {% assign sec_num = sec_num | plus: 1 %}
  <section class="resume-section" aria-labelledby="resume-notes-title">
    <p class="eyebrow"><span aria-hidden="true">0{{ sec_num }}.</span> MORE</p>
    <h2 id="resume-notes-title">Links &amp; living notes</h2>
    <p>
      Read engineering post-mortems in <a href="{{ '/notes' | relative_url }}">Notes</a>, see what is actively in progress on <a href="{{ '/now' | relative_url }}">Now</a>, or browse all {{ site.data.projects.size }} portfolio repositories on the <a href="{{ '/#projects' | relative_url }}">home page</a>.
    </p>
    <p class="resume-footnote">
      Note: Print-ready public summary generated directly from live site metadata{% if li.synced_at %} (LinkedIn synced {{ li.synced_at | date: '%b %-d, %Y' }}){% endif %}.{% unless has_experience and has_education %} Full work history and education can be baked in via <code>bin/sync_linkedin</code> or requested directly by email.{% endunless %}
    </p>
  </section>
</article>
