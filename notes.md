---
layout: default
title: Engineering Notes
description: Short commit-grounded post-mortems and build logs from Ember Lang, Ember Pocket, SixteenBit, and systems work.
permalink: /notes
---
<article class="notes-page">
  <header class="project-hero">
    <p class="eyebrow"><span aria-hidden="true">NOTES.</span> ENGINEERING LOG &amp; POST-MORTEMS</p>
    <h1>Engineering Notes</h1>
    <p class="project-lede">Short, commit-grounded write-ups of real bugs, ABI boundaries, reachability checks, byte-level encoding, and compiler dogfooding across <a href="{{ '/projects/ember-lang' | relative_url }}">Ember Lang</a>, <a href="{{ '/projects/ember-pocket' | relative_url }}">Ember Pocket</a>, and <a href="{{ '/projects/sixteenbit' | relative_url }}">SixteenBit</a>.</p>
    <div class="demo-actions">
      <a class="button button-primary" href="{{ '/projects/ember-lang' | relative_url }}">Explore Ember Lang <span aria-hidden="true">→</span></a>
      <a class="button button-quiet" href="{{ '/projects/ember-pocket' | relative_url }}">Play Ember Pocket <span aria-hidden="true">→</span></a>
      <a class="button button-quiet" href="{{ '/projects/sixteenbit' | relative_url }}">Try SixteenBit <span aria-hidden="true">→</span></a>
      <a class="button button-quiet" href="{{ '/now' | relative_url }}">What I'm working on <span aria-hidden="true">→</span></a>
    </div>
  </header>

  <section class="notes-list" aria-label="Engineering post-mortems">
    {% for note in site.data.notes %}
      <article class="note-card" id="{{ note.slug }}">
        <div class="note-meta">
          <span class="note-category">{{ note.category }}</span>
          <time datetime="{{ note.date }}">{{ note.date | date: '%b %-d, %Y' }}</time>
          <a class="note-commit" href="{{ note.commit_url }}" target="_blank" rel="noopener noreferrer">commit <code>{{ note.commit_sha }}</code> <span aria-hidden="true">↗</span><span class="sr-only"> (opens in a new tab)</span></a>
        </div>
        <h2>{{ note.title }}</h2>
        <p class="note-summary">{{ note.summary }}</p>
        <div class="note-points">
          <div class="note-point">
            <h3>Problem</h3>
            <p>{{ note.problem }}</p>
          </div>
          <div class="note-point">
            <h3>Fix</h3>
            <p>{{ note.fix }}</p>
          </div>
          <div class="note-point">
            <h3>Lesson</h3>
            <p>{{ note.lesson }}</p>
          </div>
        </div>
      </article>
    {% endfor %}
  </section>
</article>
