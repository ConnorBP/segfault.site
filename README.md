## ConnorBP / segfault
![this is fine dog comic](/thisisfine.png "this is fine....")
### Projects

Take a look at some of my favourite publicly listed projects :)

- [ember: embeddable native-JIT scripting language, with Ember Pocket, a live-coding handheld that runs it in the browser](https://github.com/ConnorBP/ember-lang)  ( [LIVE DEMO](https://ember.segfault.site) )
  - [HOMEFIRE: a cozy isometric life sim written in Ember](/projects/homefire) and [Last Ember: an endless runner written in Ember](/projects/last-ember), both playable and editable live on Ember Pocket
- [pixel intelligence: Retro art image editor with advanced K-Means image processing and stable diffusion image generation FOR FREE](https://github.com/ConnorBP/pixel-intelligence)  ( [LIVE DEMO](https://229-pixelai.netlify.app) )
- [segfault license auth: a multi-service software licensing platform, with Cloudflare Workers APIs, a Rust onboarding service and a C++ auth client](https://github.com/ConnorBP/segfault_license_auth)
- [lychee: advanced GPU shader based DMA hacking software](https://github.com/ConnorBP/lychee)
- [wasm-battle-arena: rustlang p2p WASM game with ghosties and lasers!](https://github.com/ConnorBP/wasm_battle_arena) ( [LIVE DEMO](/ghost) )
- [angular 17 web-store demo](https://github.com/ConnorBP/angular_shop) ( [LIVE DEMO](https://angular.segfault.site) )
- [inputflow: input control plugin abstraction library](https://github.com/ConnorBP/inputflow)
- [sixteenbit: pixel-art editor and RLE encoding utility](https://github.com/ConnorBP/sixteenbit)
- [internal game hack proof of concept](https://github.com/ConnorBP/0x1337)
- [react-js tic-tac-toe](https://github.com/ConnorBP/react-tictactoe)
- [proof of concept caesarean cypher malware dropper source](https://github.com/ConnorBP/dropper)
- [teensy 4 mouse input emulation and pass-through device](https://github.com/ConnorBP/usb_host_passthrough)
- [golang utils for serverless REST apis](https://github.com/ConnorBP/go-webapi-utils)
- [rust benchmarking macros](https://github.com/ConnorBP/benchme)
- [pokemon git tracker utility](https://github.com/ConnorBP/pokemon-git-tracker)
- [game server elo system plugin](https://github.com/ConnorBP/segfault-ranks)
- [database for elo system](https://github.com/ConnorBP/segfault_database)
- [operating system POC](https://github.com/ConnorBP/Bob-OS)
- [rustlang virtual machine and assembler](https://github.com/ConnorBP/biobox)
- [amethyst engine pong](https://github.com/ConnorBP/NerdSimulator)
- [a rusty rocket web-service](https://github.com/ConnorBP/rocket-web-service)
- [a rusty teensy-weensy-micro controller](https://github.com/ConnorBP/Rusted-Teensy-Base)
- [godot engine marble game](https://github.com/ConnorBP/SuperMarbleBattle)

### Refresh project metadata

Project descriptions, repository stats/file previews, and suitable README images are committed for deterministic GitHub Pages builds. Refresh them explicitly with `python bin/refresh_projects` (set `GITHUB_TOKEN` to avoid anonymous API limits). Use `--no-screenshots` to skip website screenshot fallbacks. Normal Jekyll builds never perform network requests.

### Live thumbnail embeds

A project card can show a live, scaled-down view of a web page instead of a still image. Add `thumbnail_embed: https://…` to the project in `_data/projects.yml`. `assets/js/embeds.js` loads it once the card nears the viewport, renders it at 1280×720 (or at `thumbnail_viewport: WxH`, for pages with small text such as a code view) and scales it to fit the card. Once loaded, the embed is playable right in the card. Phones, reduced-motion users, data-saver mode and visitors without JavaScript see the poster image instead. `bin/refresh_projects` captures that poster from the same URL as `assets/images/projects/<slug>/embed-preview.png`.

Hand-written project page copy (lede, overview, highlight stats, live-demo heading) lives in `_data/project_notes.yml` and overrides the generated text in `_data/project_details.yml`. A `fullscreen:` URL in a project page's front matter embeds the demo on that page and is the target of its "Open full screen" link; add `embed:` when the page should frame a different URL. Ember Pocket project pages frame embed mode with the full console, the code view and sound on (`?embed=1&cart=<name>&shell=1&view=code&muted=0`). `shell=1` shows the whole handheld (body, logo, D-pad and buttons) instead of the bare screen; until Ember Pocket ships it, the parameter is ignored and the page shows the screen and editor.

The home page leads with a proof strip of headline numbers and a flagship card for the project marked `spotlight: true` in `_data/projects.yml`; it shows that project's highlights and links the entries that are `part_of` it. A `case_study` (challenge, what was built, result) in `_data/project_notes.yml` adds a case-study section to a project page. `bin/refresh_projects` also writes `_data/now.yml`, the spotlight repository's newest commit on any branch, which the hero terminal shows under `git log -1`.

Motion lives in `assets/js/motion.js` (scroll reveals, count-up numbers, scrambled section numbers) and in CSS (the typing terminal, a hover glitch on card titles). It is opt-in: the page head enables it only without a reduced-motion preference, and the content is complete without it.

Ember Pocket has an embed mode: `https://ember.segfault.site/?embed=1&cart=<hello|homefire|last_ember>` shows one cart, `view=code` adds the live editor, `link=0` hides its "Open in Ember Pocket" link (card frames cannot open new tabs), `muted=0` turns sound on and `muted=1` keeps it silent. Embeds are moving from muted to sound on by default, so each URL says which it wants: project pages set `muted=0`, card thumbnails set `muted=1`. Browsers play nothing until the visitor clicks, taps or presses a key in the frame. Without `embed=1`, `?cart=<name>` opens that cart in the full app, which is where the cart pages' full-screen and demo links go. An entry with `part_of: <slug>` shares that project's repository: its page links back to the parent, and `bin/refresh_projects` skips the shared README's images for it.

### Some things I like

- [Shadertoy](https://www.shadertoy.com/view/WdSSRd) little ray-marching shader I made on shadertoy

### Open source I back

Not my projects, but community tools I contribute to or build with and cheer on:

- [memflow](https://memflow.io/) memory introspection plugin framework, **contributor**
- [Godot](https://github.com/godotengine/godot) _an open source game engine_, fan
- [Bevy](https://bevyengine.org/) _a data-driven game engine in Rust_, fan

### Contact

hmmmmmmmmmmm... how _shooould_ people contact me?

I can usually be found in one of these places:

- **LinkedIn** [connor-postma](https://www.linkedin.com/in/connor-postma/)
- **Discord** `@segfault1337`
- **Email** [connor.postma@gmail.com](mailto:connor.postma@gmail.com)
- Taking the last cup of coffee

#########################################################################
