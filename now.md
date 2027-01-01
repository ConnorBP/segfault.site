---
layout: default
title: Now
description: What Connor Postma is actively building right now across Ember, Ember Pocket, SixteenBit, and segfault.site.
permalink: /now
---
{% assign spotlight = site.data.projects | where: 'spotlight', true | first %}
{% assign spotlight_repo = spotlight.repo | split: '/' | last %}
<article class="now-page">
  <header class="project-hero">
    <p class="eyebrow"><span aria-hidden="true">01.</span> NOW</p>
    <h1>What I’m building now</h1>
    <p class="project-lede">A short, living snapshot of active engineering work across my compiler, virtual handheld, on-chain pixel art, and portfolio.</p>
  </header>

  <section class="now-grid" aria-label="Current status">
    {%- comment -%} assets/js/live-details.js puts the newest commit in here. {%- endcomment -%}
    <div class="now-card now-card-featured" data-latest-commit="{{ spotlight_repo }}">
      <p class="eyebrow"><span aria-hidden="true">02.</span> LATEST COMMIT</p>
      <h2>{{ spotlight_repo }}</h2>
      <p class="now-commit-msg" data-commit-message>The newest work on {{ spotlight.title }} is in its commit history.</p>
      <p class="now-commit-meta">
        <span data-live-item hidden><time data-commit-date></time> · </span><a href="{{ spotlight.repo }}/commits" data-commit-link target="_blank" rel="noopener noreferrer">View on GitHub <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></a>
      </p>
    </div>

    <div class="now-card">
      <p class="eyebrow"><span aria-hidden="true">03.</span> COMPILER &amp; RUNTIME</p>
      <h2>Ember language</h2>
      <p>Hardening security boundaries across the packager, service worker, and market origin guards while keeping the 5 compiler backends (Win64, Linux x64, ARM64, ThinIR, AOT WASM), 29 unique IR passes, and GLSL <code>@shader</code> compiler green under CTest.</p>
      <p><a href="{{ '/projects/ember-lang' | relative_url }}">Explore Ember <span aria-hidden="true">→</span></a></p>
    </div>

    <div class="now-card">
      <p class="eyebrow"><span aria-hidden="true">04.</span> VIRTUAL CONSOLE</p>
      <h2>Ember Pocket</h2>
      <p>Refining the EP-16 / EP-16+ runtime, offline Web PWA IDE, and 27-game catalog (including Cairnlight, Ember Brawl, Romi’s Castle, Steamworks, and HOMEFIRE) plus native SDL2/PortMaster builds for RK3326 Linux handhelds.</p>
      <p><a href="{{ '/projects/ember-pocket' | relative_url }}">Open Ember Pocket <span aria-hidden="true">→</span></a></p>
    </div>

    <div class="now-card">
      <p class="eyebrow"><span aria-hidden="true">05.</span> ON-CHAIN PIXEL ART</p>
      <h2>SixteenBit</h2>
      <p>The v3 contracts are live on the Polygon Amoy testnet: 57 art layers in 812 bytes, including a Feet trait. Around them I’m building the Realm map, dungeon delves, and Relics at <a href="https://16bit.money" target="_blank" rel="noopener noreferrer">16bit.money<span class="sr-only"> (opens in a new tab)</span></a>, plus username avatars at <a href="https://avatars.16bit.money" target="_blank" rel="noopener noreferrer">avatars.16bit.money<span class="sr-only"> (opens in a new tab)</span></a>.</p>
      <p><a href="{{ '/projects/sixteenbit' | relative_url }}">Try the SixteenBit demos <span aria-hidden="true">→</span></a></p>
    </div>

    <div class="now-card">
      <p class="eyebrow"><span aria-hidden="true">06.</span> PORTFOLIO &amp; WRITING</p>
      <h2>segfault.site</h2>
      <p>Documenting real debugging stories and compiler trade-offs in <a href="{{ '/notes' | relative_url }}">Engineering Notes</a>, adding inline architecture diagrams, tightening HTTPS and link hygiene, and maintaining a print-ready <a href="{{ '/resume' | relative_url }}">Resume</a>.</p>
    </div>
  </section>

  <section class="now-links-section" aria-labelledby="now-explore-title">
    <p class="eyebrow"><span aria-hidden="true">07.</span> EXPLORE</p>
    <h2 id="now-explore-title">Where to go next</h2>
    <div class="demo-actions">
      <a class="button button-primary" href="{{ '/projects/ember-pocket' | relative_url }}">Play Ember Pocket <span aria-hidden="true">→</span></a>
      <a class="button button-quiet" href="{{ '/projects/sixteenbit' | relative_url }}">Explore SixteenBit <span aria-hidden="true">→</span></a>
      <a class="button button-quiet" href="{{ '/notes' | relative_url }}">Read Engineering Notes <span aria-hidden="true">→</span></a>
      <a class="button button-quiet" href="{{ '/resume' | relative_url }}">View Resume <span aria-hidden="true">→</span></a>
      <a class="button button-quiet" href="{{ '/#projects' | relative_url }}">Browse all projects <span aria-hidden="true">→</span></a>
    </div>
  </section>
</article>
