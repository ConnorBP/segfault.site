#!/usr/bin/env python3
"""Deterministic validation for the built portfolio. Run after Jekyll builds _site."""

from __future__ import annotations

import datetime
import html
import re
import sys
import unittest
import urllib.parse
import xml.etree.ElementTree as ET
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / "_site"
PROJECT_ART = ROOT / "assets" / "images" / "projects"
EXPECTED_REPOS = {
    "pixel-intelligence", "lychee", "wasm_battle_arena", "angular_shop", "inputflow",
    "sixteenbit", "0x1337", "react-tictactoe", "dropper", "usb_host_passthrough",
    "go-webapi-utils", "benchme", "pokemon-git-tracker", "segfault-ranks",
    "segfault_database", "Bob-OS", "biobox", "minecraft-gemini-ai-god-plugin", "binary-ninja-plugins",
    "Rusted-Teensy-Base", "SuperMarbleBattle", "crossy_cars", "ember-lang", "swarm-pi",
    "segfault_license_auth",
}

# Private repositories 404 for visitors, so nothing on the site may link to them.
PRIVATE_REPOS = ("NerdSimulator", "sixteenbit-eth", "sixteenbit-react")
PRIVATE_PROJECTS = {"nerd-simulator"}


class DocumentParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.tags: list[tuple[str, dict[str, str | None]]] = []
        self.stack: list[str] = []
        self.ids: list[str] = []
        self.links: list[dict[str, str | None]] = []
        self.images: list[dict[str, str | None]] = []
        self.iframes: list[dict[str, str | None]] = []
        self.headings: list[int] = []
        self.text_parts: list[str] = []
        self.title = ""
        self._in_title = False

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        values = dict(attrs)
        self.tags.append((tag, values))
        self.stack.append(tag)
        if values.get("id"):
            self.ids.append(values["id"] or "")
        if tag == "a": self.links.append(values)
        if tag == "img": self.images.append(values)
        if tag == "iframe": self.iframes.append(values)
        if re.fullmatch(r"h[1-6]", tag): self.headings.append(int(tag[1]))
        if tag == "title": self._in_title = True

    def handle_startendtag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        self.handle_starttag(tag, attrs)
        self.handle_endtag(tag)

    def handle_endtag(self, tag: str) -> None:
        if tag == "title": self._in_title = False
        if tag in self.stack:
            self.stack.reverse(); self.stack.remove(tag); self.stack.reverse()

    def handle_data(self, data: str) -> None:
        if self._in_title: self.title += data
        if data.strip(): self.text_parts.append(data.strip())


def parse_html(path: Path) -> DocumentParser:
    parser = DocumentParser()
    parser.feed(path.read_text(encoding="utf-8"))
    return parser


def local_target(source: Path, raw_url: str) -> tuple[Path, str] | None:
    parsed = urllib.parse.urlsplit(raw_url)
    if parsed.scheme or parsed.netloc or raw_url.startswith(("mailto:", "tel:")):
        return None
    path = urllib.parse.unquote(parsed.path)
    if not path:
        return source, parsed.fragment
    candidate = SITE / path.lstrip("/") if path.startswith("/") else source.parent / path
    if candidate.is_dir(): candidate /= "index.html"
    if not candidate.exists() and not candidate.suffix:
        html_candidate = candidate.with_suffix(".html")
        index_candidate = candidate / "index.html"
        candidate = html_candidate if html_candidate.exists() else index_candidate
    return candidate.resolve(), parsed.fragment


class BuildOutputTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        # assets/ holds the embedded SixteenBit studio build, which is a framed app and not a page of the site.
        cls.html_paths = sorted(path for path in SITE.rglob("*.html") if SITE / "assets" not in path.parents)
        cls.docs = {path: parse_html(path) for path in cls.html_paths}

    def test_standard_required_build_outputs_exist(self) -> None:
        for relative in ("index.html", "ghost.html", "assets/css/style.css"):
            path = SITE / relative
            self.assertTrue(path.is_file(), f"missing build output: {relative}")
            self.assertGreater(path.stat().st_size, 100, f"empty build output: {relative}")

    def test_standard_document_metadata_and_landmarks(self) -> None:
        self.assertGreaterEqual(len(self.docs), 2)
        titles = []
        for path, doc in self.docs.items():
            tags = doc.tags
            html_tags = [attrs for tag, attrs in tags if tag == "html"]
            self.assertEqual(html_tags[0].get("lang"), "en", str(path))
            self.assertTrue(any(tag == "meta" and (attrs.get("charset") or "").lower() == "utf-8" for tag, attrs in tags), str(path))
            self.assertTrue(any(tag == "meta" and attrs.get("name") == "viewport" and attrs.get("content") for tag, attrs in tags), str(path))
            self.assertTrue(any(tag == "meta" and attrs.get("name") == "description" and attrs.get("content") for tag, attrs in tags), str(path))
            self.assertEqual(sum(tag == "main" for tag, _ in tags), 1, str(path))
            self.assertEqual(doc.headings.count(1), 1, str(path))
            self.assertTrue(doc.title.strip(), str(path))
            titles.append(doc.title.strip())
        self.assertEqual(len(titles), len(set(titles)), "page titles must be unique")

    def test_should_fail_unsafe_or_empty_urls_are_rejected(self) -> None:
        for path, doc in self.docs.items():
            for tag, attrs in doc.tags:
                for name, value in attrs.items():
                    self.assertFalse(name.lower().startswith("on"), f"inline handler in {path}: {name}")
                for attr in ("href", "src"):
                    if attr in attrs:
                        value = (attrs[attr] or "").strip()
                        self.assertTrue(value, f"empty {attr} in {path}")
                        self.assertNotEqual(value, "#", f"placeholder {attr} in {path}")
                        self.assertFalse(value.lower().startswith("javascript:"), f"unsafe URL in {path}")

    def test_edge_duplicate_ids_heading_order_and_fragments(self) -> None:
        for path, doc in self.docs.items():
            duplicates = [item for item, count in Counter(doc.ids).items() if count > 1]
            self.assertFalse(duplicates, f"duplicate IDs in {path}: {duplicates}")
            for before, after in zip(doc.headings, doc.headings[1:]):
                self.assertLessEqual(after, before + 1, f"heading level skipped in {path}: h{before} to h{after}")
            for link in doc.links:
                href = (link.get("href") or "").strip()
                target = local_target(path, href)
                if not target: continue
                target_path, fragment = target
                self.assertTrue(target_path.exists(), f"broken local link in {path}: {href}")
                if fragment:
                    target_doc = self.docs.get(target_path) or (parse_html(target_path) if target_path.suffix == ".html" else None)
                    self.assertIsNotNone(target_doc, f"fragment points outside HTML: {href}")
                    self.assertIn(urllib.parse.unquote(fragment), target_doc.ids, f"missing fragment in {href}")

    def test_standard_local_assets_exist(self) -> None:
        for path, doc in self.docs.items():
            for tag, attrs in doc.tags:
                for attr in ({"img": "src", "script": "src", "link": "href"}.get(tag),):
                    if not attr or not attrs.get(attr): continue
                    target = local_target(path, attrs[attr] or "")
                    if target: self.assertTrue(target[0].exists(), f"missing {tag} asset in {path}: {attrs[attr]}")
            icons = [attrs for tag, attrs in doc.tags if tag == "link" and "icon" in (attrs.get("rel") or "").split()]
            self.assertEqual([icon.get("href") for icon in icons], ["/favicon.ico", "/assets/images/icon-192.png"], f"missing favicon in {path}")
            meta = {attrs.get("property"): attrs.get("content") for tag, attrs in doc.tags if tag == "meta"}
            self.assertTrue((meta.get("og:image") or "").startswith("https://segfault.site/"), f"share image must be an absolute URL in {path}")
            self.assertTrue((SITE / urllib.parse.urlsplit(meta["og:image"]).path.lstrip("/")).is_file(), f"missing share image in {path}")

    def test_accessibility_images_iframes_and_skip_link(self) -> None:
        for path, doc in self.docs.items():
            skip_links = [a for a in doc.links if "skip-link" in (a.get("class") or "").split()]
            self.assertEqual([a.get("href") for a in skip_links], ["#main-content"], str(path))
            for image in doc.images:
                self.assertIn("alt", image, f"missing image alt in {path}")
                self.assertTrue(image.get("width") and image.get("height"), f"missing image dimensions in {path}")
            for iframe in doc.iframes:
                self.assertTrue((iframe.get("title") or "").strip(), f"untitled iframe in {path}")
        index = self.docs[SITE / "index.html"]
        artworks = [img for img in index.images if "/projects/" in (img.get("src") or "")]
        self.assertTrue(all(img.get("alt") == "" for img in artworks), "project artwork must remain decorative")
        meme = [img for img in index.images if (img.get("src") or "").endswith("thisisfine.webp")]
        self.assertEqual(len(meme), 1)
        self.assertTrue((meme[0].get("alt") or "").strip())

    def test_standard_project_pages_and_card_links(self) -> None:
        index_path = SITE / "index.html"
        index = self.docs[index_path]
        card_images = [a for a in index.links if "project-image" in (a.get("class") or "").split()]
        project_pages = sorted(SITE.glob("projects/*.html")) + [SITE / "car.html", SITE / "ghost.html"]
        self.assertEqual(len(project_pages), 27)
        self.assertEqual(len(card_images), 27)
        self.assertTrue(all((a.get("href") or "").startswith(("/projects/", "/car", "/ghost")) for a in card_images))
        for path in project_pages:
            doc = self.docs[path]
            self.assertTrue(any("project-page" in (attrs.get("class") or "").split() for tag, attrs in doc.tags if tag == "article"), str(path))
            source_links = [a for a in doc.links if "source-link" in (a.get("class") or "").split()]
            if path.stem in PRIVATE_PROJECTS:
                self.assertEqual(source_links, [], f"a private repository must not be linked in {path}")
                self.assertIn("Private source", doc.text_parts, str(path))
                continue
            self.assertEqual(len(source_links), 1, f"missing source link in {path}")
            self.assertRegex(source_links[0].get("href") or "", r"^https://github\.com/ConnorBP/[^/]+$")
            self.assertTrue(any("project-overview" in (attrs.get("class") or "").split() for tag, attrs in doc.tags if tag == "div"), f"missing overview in {path}")
            self.assertTrue(any("repo-card" in (attrs.get("class") or "").split() for tag, attrs in doc.tags), f"missing repository card in {path}")
            if any("project-gallery" in (attrs.get("class") or "").split() for tag, attrs in doc.tags):
                self.assertTrue(any(attrs.get("aria-label") == "Repository files" for tag, attrs in doc.tags if tag == "ul"), f"gallery must retain repository files in {path}")

    def test_regression_game_pages_combine_overview_and_demo(self) -> None:
        for page, title, host in (
            ("car.html", "Crossy Cars", "car.segfault.site"),
            ("ghost.html", "WASM Battle Arena", "ghost.segfault.site"),
            ("projects/ember-lang.html", "Ember", "ember.segfault.site"),
            ("projects/ember-pocket.html", "Ember Pocket", "ember.segfault.site"),
        ):
            path = SITE / page
            doc = self.docs[path]
            self.assertEqual(len(doc.iframes), 1, str(path))
            self.assertIn(host, doc.iframes[0].get("src") or "")
            fullscreen = [a for a in doc.links if "fullscreen-link" in (a.get("class") or "").split()]
            self.assertEqual(len(fullscreen), 1, str(path))
            self.assertIn(host, fullscreen[0].get("href") or "")
            self.assertIn(title, " ".join(doc.text_parts))

    def test_regression_project_catalog_is_complete_and_featured(self) -> None:
        index_path = SITE / "index.html"
        source = index_path.read_text(encoding="utf-8")
        doc = self.docs[index_path]
        cards = [attrs for tag, attrs in doc.tags if tag == "article" and "project-card" in (attrs.get("class") or "").split()]
        artwork_urls = [img.get("src") for img in doc.images if "/projects/" in (img.get("src") or "")]
        repo_names = set(re.findall(r'https://github\.com/ConnorBP/([^"/#?]+)', source))
        self.assertEqual(len(cards), 27)
        self.assertEqual(len(artwork_urls), 27)
        self.assertEqual(len(set(artwork_urls)), 27)
        self.assertEqual(repo_names, EXPECTED_REPOS)
        featured_end = source.index('<section class="section archive"')
        featured_source = source[:featured_end]
        for repo in ("crossy_cars", "ember-lang", "sixteenbit", "swarm-pi"):
            self.assertIn(f"https://github.com/ConnorBP/{repo}", featured_source)
        order = re.findall(r'<h3><a href="(/[^"]+)">', featured_source[featured_source.index("featured-grid"):])
        self.assertEqual(order[:3], ["/projects/ember-lang", "/projects/ember-pocket", "/projects/sixteenbit"], "SixteenBit follows the Ember projects")
        archive = re.findall(r'<h3><a href="(/[^"]+)">', source[featured_end:])
        self.assertEqual(archive[-1], "/projects/react-tictactoe", "the tutorial project stays last")

    def test_regression_thumbnail_embeds_are_lazy_inert_and_postered(self) -> None:
        projects = (ROOT / "_data" / "projects.yml").read_text(encoding="utf-8")
        configured = re.findall(r"^  thumbnail_embed:\s*(\S+)\s*$", projects, re.M)
        self.assertIn("https://ember.segfault.site/?embed=1&cart=hello&view=code&link=0&muted=1", configured)
        for url in configured:
            query = urllib.parse.parse_qs(urllib.parse.urlsplit(url).query)
            if urllib.parse.urlsplit(url).netloc == "ember.segfault.site":
                self.assertEqual(query.get("embed"), ["1"], f"Ember Pocket cards use embed mode: {url}")
                self.assertEqual(query.get("link"), ["0"], f"card frames cannot open tabs, so hide the open link: {url}")
                self.assertTrue(query.get("cart"), f"Ember Pocket cards pick a cart: {url}")
                self.assertEqual(query.get("muted"), ["1"], f"Ember Pocket embeds play sound by default, so cards ask for silence: {url}")
        index_path = SITE / "index.html"
        doc = self.docs[index_path]
        cards = [attrs for tag, attrs in doc.tags if tag == "article" and "has-embed" in (attrs.get("class") or "").split()]
        self.assertEqual(len(cards), len(configured), "every thumbnail_embed renders exactly one embed card")
        wrappers = [attrs for tag, attrs in doc.tags if tag == "div" and "project-embed" in (attrs.get("class") or "").split()]
        self.assertEqual(len(wrappers), len(configured))
        self.assertFalse(any("inert" in attrs for attrs in wrappers), "live embeds must stay playable")
        frames = [frame for frame in doc.iframes if frame.get("data-src")]
        self.assertEqual(sorted(html.unescape(frame.get("data-src") or "") for frame in frames), sorted(configured))
        viewports = [attrs.get("data-viewport") for attrs in wrappers if attrs.get("data-viewport")]
        self.assertEqual(viewports, ["960x540"], "the code-view thumbnail renders at a smaller viewport so its text stays legible")
        for frame in frames:
            self.assertNotIn("src", frame, "embeds load from JavaScript only, never eagerly")
            self.assertEqual(frame.get("tabindex"), "-1")
            self.assertEqual(frame.get("sandbox"), "allow-scripts allow-same-origin")
            self.assertNotIn("aria-hidden", frame, "an interactive embed must not be hidden from assistive tech")
            self.assertTrue((frame.get("title") or "").strip())
        scripts = [attrs.get("src") for tag, attrs in doc.tags if tag == "script"]
        self.assertIn("/assets/js/embeds.js", scripts)
        self.assertTrue((SITE / "assets/js/embeds.js").is_file())
        for slug in ("ember-lang", "ember-pocket"):
            poster = [img for img in doc.images if (img.get("src") or "").endswith(f"/{slug}/embed-preview.png")]
            self.assertEqual(len(poster), 1, f"embed card {slug} keeps a poster image under the live view")

    def test_regression_external_demo_links_open_in_new_tab(self) -> None:
        projects = (ROOT / "_data" / "projects.yml").read_text(encoding="utf-8")
        demo_hosts = {urllib.parse.urlsplit(url).netloc for url in re.findall(r"^  demo:\s*(\S+)\s*$", projects, re.M)}
        self.assertIn("ember.segfault.site", demo_hosts)
        checked = 0
        for path, doc in self.docs.items():
            for link in doc.links:
                href = link.get("href") or ""
                if urllib.parse.urlsplit(href).netloc in demo_hosts:
                    checked += 1
                    self.assertEqual(link.get("target"), "_blank", f"demo link must open a new tab in {path}: {href}")
                    self.assertIn("noopener", (link.get("rel") or "").split(), f"new-tab link needs rel=noopener in {path}: {href}")
        self.assertGreater(checked, 0)
        index = self.docs[SITE / "index.html"]
        self.assertIn("https://www.linkedin.com/in/connor-postma/", [a.get("href") for a in index.links])

    def test_regression_live_demo_sits_above_overview(self) -> None:
        for page in ("car.html", "ghost.html", "projects/ember-lang.html", "projects/ember-pocket.html"):
            source = (SITE / page).read_text(encoding="utf-8")
            self.assertLess(source.index('id="demo-title"'), source.index('id="overview-title"'), f"demo must come before the overview in {page}")

    def test_regression_project_notes_override_generated_copy(self) -> None:
        doc = self.docs[SITE / "projects/ember-lang.html"]
        text = " ".join(doc.text_parts)
        self.assertIn("Ember Pocket", text)
        self.assertIn("x86_64", text, "underscores in identifiers must survive metadata cleanup")
        self.assertNotIn("x8664", text)
        highlights = [attrs for tag, attrs in doc.tags if tag == "dl" and "highlight-list" in (attrs.get("class") or "").split()]
        self.assertEqual(len(highlights), 1)
        self.assertIn("clipboard-write", doc.iframes[0].get("allow") or "")

    def test_regression_ember_carts_embed_their_own_cart(self) -> None:
        for page, cart in (("projects/ember-lang.html", "hello"), ("projects/ember-pocket.html", "homefire")):
            doc = self.docs[SITE / page]
            query = urllib.parse.parse_qs(urllib.parse.urlsplit(html.unescape(doc.iframes[0].get("src") or "")).query)
            # Project pages frame embed mode with the full console, the editor and sound on; card thumbnails ask for muted=1 instead.
            self.assertEqual(query.get("embed"), ["1"], page)
            self.assertEqual(query.get("cart"), [cart], page)
            self.assertEqual(query.get("shell"), ["1"], f"project pages show the full console, not the bare screen: {page}")
            self.assertEqual(query.get("view"), ["code"], page)
            self.assertEqual(query.get("muted"), ["0"], f"project pages play sound: {page}")
            self.assertIn("autoplay", doc.iframes[0].get("allow") or "", page)
        ember = self.docs[SITE / "projects/ember-lang.html"]
        fullscreen = [a for a in ember.links if "fullscreen-link" in (a.get("class") or "").split()]
        self.assertEqual(fullscreen[0].get("href"), "https://ember.segfault.site", "Ember's full-screen link opens the whole Ember Pocket app")
        pocket_doc = self.docs[SITE / "projects/ember-pocket.html"]
        fullscreen = [a.get("href") for a in pocket_doc.links if "fullscreen-link" in (a.get("class") or "").split()]
        self.assertEqual(fullscreen, ["https://ember.segfault.site/?cart=homefire"])
        parent = [a for a in pocket_doc.links if "parent-link" in (a.get("class") or "").split()]
        self.assertEqual([a.get("href") for a in parent], ["/projects/ember-lang"])
        pocket_html = (SITE / "projects/ember-pocket.html").read_text(encoding="utf-8")
        self.assertEqual(pocket_html.count("data-cart-id="), 29, "Ember Pocket page lists all 29 carts (27 games + 2 built-in tools)")
        terminal = (SITE / "index.html").read_text(encoding="utf-8").split('terminal-links')[1].split("</p>")[0]
        self.assertNotIn("embed=1", terminal, "the terminal lists sites, not cart embeds")

    def test_regression_spotlight_proof_and_case_studies(self) -> None:
        index = (SITE / "index.html").read_text(encoding="utf-8")
        doc = self.docs[SITE / "index.html"]
        spotlights = [attrs for tag, attrs in doc.tags if tag == "article" and "project-spotlight" in (attrs.get("class") or "").split()]
        self.assertEqual(len(spotlights), 1, "exactly one flagship spotlight")
        featured = index[index.index('featured-grid'):index.index('<section class="section archive"')]
        self.assertLess(featured.index("project-spotlight"), featured.index('class="project-card featured'), "the spotlight leads the featured grid")
        self.assertIn('href="/projects/ember-pocket"', featured.split("spotlight-family")[1].split("</p>")[0], "the spotlight links Ember Pocket")
        self.assertIn('class="spotlight-stats"', featured)
        proof = index[index.index('class="proof-strip"'):index.index('id="projects"')]
        self.assertEqual(proof.count('class="proof-item"'), 4)
        for value in re.findall(r'data-count="([^"]*)"[^>]*>([^<]*)<', proof):
            self.assertRegex(value[0], r"^\d+$", "count-up targets are whole numbers")
            self.assertEqual(value[0], value[1], "the real number is in the page before any animation")
        self.assertLess(index.index('class="proof-strip"'), index.index('id="projects"'), "proof strip sits between the hero and the work")
        years = re.search(r'data-years-since="\d+">\d+</span>\+</strong><span>(years coding.*?)</span><span class="sr-only">', proof)
        self.assertTrue(years and "my own" in years.group(1) and "Ember" not in years.group(1), "the years stat is about Connor's own work, not Ember")
        page_title = index.split("<title>")[1].split("</title>")[0]
        lede = index.split('class="hero-lede">')[1].split("</p>")[0]
        for role in ("Software Engineer", "Security Researcher", "IT Technician"):
            self.assertIn(role, page_title, f"the page title lists every role: {role}")
            self.assertIn(role.lower(), lede.lower(), f"the hero lists every role: {role}")
        config = (ROOT / "_config.yml").read_text(encoding="utf-8")
        coding_since = int(re.search(r"^coding_since:\s*(\d{4})", config, re.M).group(1))
        github_since = int(re.search(r"^github_since:\s*(\d{4})", config, re.M).group(1))
        built = int(re.search(r'data-count="(\d+)" data-years-since="\d+">\d+</span>\+</strong><span>years coding', proof).group(1))
        self.assertEqual(built, datetime.date.today().year - coding_since, "years coding comes from coding_since in _config.yml")
        self.assertIn(f'data-years-since="{github_since}">{datetime.date.today().year - github_since}</span>+ of them', years.group(1), "the GitHub years come from github_since")
        for page in ("projects/ember-lang.html", "car.html", "ghost.html", "projects/pixel-intelligence.html"):
            source = (SITE / page).read_text(encoding="utf-8")
            self.assertEqual(source.count('class="case-step"'), 3, page)
            if 'id="demo-title"' in source:
                self.assertLess(source.index('id="demo-title"'), source.index('id="case-study-title"'), f"the demo stays first in {page}")
            self.assertLess(source.index('id="case-study-title"'), source.index('id="overview-title"'), page)
            numbers = re.findall(r'<p class="eyebrow"><span aria-hidden="true">(\d+)\.</span>', source)
            self.assertEqual(numbers, [f"{n:02d}" for n in range(1, len(numbers) + 1)], f"section numbers count up in {page}")

    def test_regression_motion_is_optional_and_terminal_is_complete(self) -> None:
        doc = self.docs[SITE / "index.html"]
        scripts = [attrs.get("src") for tag, attrs in doc.tags if tag == "script" and attrs.get("src")]
        self.assertIn("/assets/js/motion.js", scripts)
        head = (SITE / "index.html").read_text(encoding="utf-8").split("</head>")[0]
        self.assertIn("prefers-reduced-motion: no-preference", head, "motion is opt-in from the head")
        self.assertIn("motionReady", head, "a failed motion script must not leave content hidden")
        text = " ".join(doc.text_parts)
        for command in ("whoami", "cat focus.txt", "ls ~/live", "git log -1", "uptime"):
            self.assertIn(command, text, "typed commands are real text in the page")
        self.assertIn("/assets/js/live-details.js", scripts)
        css = (SITE / "assets/css/style.css").read_text(encoding="utf-8")
        reduced = css.split("@media (prefers-reduced-motion: reduce)")[1]
        self.assertIn(".type", reduced)
        self.assertIn(".term-line", reduced)

    def test_regression_linkedin_in_hero_and_community_is_labelled(self) -> None:
        index = (SITE / "index.html").read_text(encoding="utf-8")
        hero = index.split('class="hero-actions"')[1].split("</div>")[0]
        self.assertIn("https://www.linkedin.com/in/connor-postma/", hero, "LinkedIn is reachable from the hero")
        community = index.split('id="community-title"')[1].split("</ul>")[0]
        self.assertIn("Not my projects", community, "third-party projects must not read as Connor's own")
        for name, role in (("memflow", "Contributor"), ("Godot", "Fan"), ("Bevy", "Fan")):
            self.assertRegex(community, rf"{name} <small>{role}</small>", f"{name} is labelled {role}")

    def test_regression_svg_catalog_is_safe_and_complete(self) -> None:
        svgs = sorted(PROJECT_ART.glob("*.svg"))
        self.assertEqual(len(svgs), 27)
        rendered = [img for img in self.docs[SITE / "index.html"].images if "/projects/" in (img.get("src") or "")]
        self.assertEqual(len(rendered), 27)
        self.assertEqual(len({img.get("src") for img in rendered}), 27)
        for image in rendered:
            self.assertTrue(local_target(SITE / "index.html", image.get("src") or "")[0].is_file())
        for path in svgs:
            root = ET.parse(path).getroot()
            self.assertEqual(root.attrib.get("viewBox"), "0 0 1000 562", str(path))
            self.assertGreater(len(list(root.iter())), 10, str(path))
            for element in root.iter():
                for name, value in element.attrib.items():
                    if name.endswith("href"):
                        self.assertFalse(urllib.parse.urlsplit(value).scheme, f"external SVG resource in {path}")

    def test_regression_private_repositories_are_never_linked(self) -> None:
        for path, doc in self.docs.items():
            for link in doc.links:
                repo = re.match(r"https://github\.com/ConnorBP/([^/?#]+)", link.get("href") or "")
                self.assertFalse(repo and repo.group(1) in PRIVATE_REPOS, f"link to a private repository in {path}: {link.get('href')}")

    def test_regression_sitemap_lists_pages_only(self) -> None:
        namespace = "{http://www.sitemaps.org/schemas/sitemap/0.9}"
        urls = [loc.text or "" for loc in ET.parse(SITE / "sitemap.xml").getroot().iter(f"{namespace}loc")]
        self.assertIn("https://segfault.site/", urls)
        self.assertIn("https://segfault.site/resume", urls)
        self.assertEqual(len(urls), len(self.docs) - 1, "every page but the 404 is in the sitemap once")
        self.assertFalse([url for url in urls if "/assets/" in url], "embedded builds are not pages")
        self.assertIn("Sitemap: https://segfault.site/sitemap.xml", (SITE / "robots.txt").read_text(encoding="utf-8"))

    def test_regression_live_github_details_are_not_baked_in(self) -> None:
        details = (ROOT / "_data" / "project_details.yml").read_text(encoding="utf-8")
        self.assertNotIn("  stars:", details)
        for entry in re.split(r'(?m)^(?="[^"]+":$)', details):
            if "  available: true" in entry:
                self.assertNotIn("last_commit", entry, "live-details.js asks GitHub for the last commit")
        for path, doc in self.docs.items():
            if path.name == "notes.html":
                continue  # the write-ups cite the commits they are about
            for link in doc.links:
                self.assertNotRegex(link.get("href") or "", r"github\.com/ConnorBP/[^/]+/commit/", f"baked-in commit in {path}")
        for page in ("index.html", "now.html", "projects/ember-lang.html"):
            live = [attrs for tag, attrs in self.docs[SITE / page].tags if attrs.get("data-latest-commit") == "ember-lang"]
            self.assertEqual(len(live), 1, f"{page} shows the newest Ember commit")
            fallback = [a for a in self.docs[SITE / page].links if "data-commit-link" in a]
            self.assertEqual([a.get("href") for a in fallback], ["https://github.com/ConnorBP/ember-lang/commits"], f"without GitHub's answer {page} links the commits")

    def test_regression_one_address_per_page(self) -> None:
        for path, doc in self.docs.items():
            if path.name == "404.html":
                continue
            address = "https://segfault.site/" + str(path.relative_to(SITE)).removesuffix(".html").removesuffix("index")
            canonical = [attrs.get("href") for tag, attrs in doc.tags if tag == "link" and attrs.get("rel") == "canonical"]
            shared = [attrs.get("content") for tag, attrs in doc.tags if tag == "meta" and attrs.get("property") == "og:url"]
            self.assertEqual((canonical, shared), ([address], [address]), str(path))
            self.assertIn(f"<loc>{address}</loc>", (SITE / "sitemap.xml").read_text(encoding="utf-8"))

    def test_regression_timeline_follows_the_project_data(self) -> None:
        details = (ROOT / "_data" / "project_details.yml").read_text(encoding="utf-8")
        years = [int(year) for year in re.findall(r"^  created_year: (\d{4})$", details, re.M)]
        index = (SITE / "index.html").read_text(encoding="utf-8")
        shown = [int(year) for year in re.findall(r'data-year-filter="(\d+)"', index)]
        self.assertEqual(shown, list(range(min(years), datetime.date.today().year + 1)))
        self.assertIn(f"projects since {min(years)}<", index)

    def test_regression_responsive_and_accessible_css(self) -> None:
        css = (SITE / "assets/css/style.css").read_text(encoding="utf-8")
        for token in ("@media (max-width: 900px)", "@media (max-width: 620px)", "prefers-reduced-motion", ":focus-visible", ".featured-grid", ".archive-grid", ".meme-signoff img", ".project-embed", "#noir-bg", ".shader-dock", ".project-years"):
            self.assertIn(token, css)
        self.assertRegex(css, r"(?s)@media \(max-width: 620px\).*?\.featured-grid,\s*\.archive-grid\s*\{\s*grid-template-columns:\s*1fr", "mobile grids must collapse to one column")
        self.assertRegex(css, r"\.meme-signoff img\s*\{[^}]*width:\s*56px;[^}]*height:\s*72px", "meme image must remain compact")
        self.assertRegex(css, r"(?s)@media \(max-width: 620px\).*?\.project-embed\s*\{\s*display:\s*none", "embeds must fall back to the poster on phones")


if __name__ == "__main__":
    suite = unittest.defaultTestLoader.loadTestsFromTestCase(BuildOutputTests)
    result = unittest.TextTestRunner(verbosity=2).run(suite)
    sys.exit(not result.wasSuccessful())
