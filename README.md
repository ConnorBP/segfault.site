## ConnorBP / segfault
![this is fine dog comic](/thisisfine.png "this is fine....")
### Projects

Take a look at some of my favourite publicly listed projects :)

- [ember: native-JIT embedded scripting language with 5 compiler backends, 29 IR passes, GPU @shaders, and VST3 audio plugins](https://github.com/ConnorBP/ember-lang)  ( [LIVE DEMO](https://ember.segfault.site) )
  - [Ember Pocket: a retro fantasy-console game engine (EP-16 / EP-16+) with 27 playable games including Cairnlight, Ember Brawl, Romi's Castle, Steamworks, HOMEFIRE, Room 404, and Last Ember](/projects/ember-pocket)
- [sixteenbit: on-chain 16x16 pixel-art platform across Rust, Solidity, and React (live at 16bit.money)](https://github.com/ConnorBP/sixteenbit) ( [LIVE DEMO](https://16bit.money) )
- [pixel intelligence: Retro art image editor with advanced K-Means image processing and stable diffusion image generation FOR FREE](https://github.com/ConnorBP/pixel-intelligence)  ( [LIVE DEMO](https://229-pixelai.netlify.app) )
- [segfault license auth: a multi-service software licensing platform, with Cloudflare Workers APIs, a Rust onboarding service and a C++ auth client](https://github.com/ConnorBP/segfault_license_auth)
- [lychee: advanced GPU shader based DMA hacking software](https://github.com/ConnorBP/lychee)
- [wasm-battle-arena: rustlang p2p WASM game with ghosties and lasers!](https://github.com/ConnorBP/wasm_battle_arena) ( [LIVE DEMO](/ghost) )
- [angular 17 web-store demo](https://github.com/ConnorBP/angular_shop) ( [LIVE DEMO](https://angular.segfault.site) )
- [inputflow: input control plugin abstraction library](https://github.com/ConnorBP/inputflow)
- [internal game hack proof of concept](https://github.com/ConnorBP/0x1337)
- [proof of concept caesarean cypher malware dropper source](https://github.com/ConnorBP/dropper)
- [teensy 4 mouse input emulation and pass-through device](https://github.com/ConnorBP/usb_host_passthrough)
- [golang utils for serverless REST apis](https://github.com/ConnorBP/go-webapi-utils)
- [rust benchmarking macros](https://github.com/ConnorBP/benchme)
- [pokemon git tracker utility](https://github.com/ConnorBP/pokemon-git-tracker)
- [game server elo system plugin](https://github.com/ConnorBP/segfault-ranks)
- [database for elo system](https://github.com/ConnorBP/segfault_database)
- [operating system POC](https://github.com/ConnorBP/Bob-OS)
- [rustlang virtual machine and assembler](https://github.com/ConnorBP/biobox)
- [amethyst engine pong](https://segfault.site/projects/nerd-simulator)
- [a rusty teensy-weensy-micro controller](https://github.com/ConnorBP/Rusted-Teensy-Base)
- [godot engine marble game](https://github.com/ConnorBP/SuperMarbleBattle)
- [gemini ai god for minecraft servers](https://github.com/ConnorBP/minecraft-gemini-ai-god-plugin)
- [binary ninja plugins](https://github.com/ConnorBP/binary-ninja-plugins)
- [react-js tic-tac-toe](https://github.com/ConnorBP/react-tictactoe)

### Tests

After a build, run these. The two browser halves are independent and can run at the same time; leave out the name to run both.

```bash
python3 tests/test_site.py
node tests/sixteenbit_test.mjs
node tests/browser_test.mjs home
node tests/browser_test.mjs projects
```

### Refresh project metadata

Project descriptions, repository file previews, creation years (`created_year`), and suitable README images are committed for deterministic GitHub Pages builds. Refresh them explicitly with `python bin/refresh_projects` (set `GITHUB_TOKEN` to avoid anonymous API limits). Use `--no-screenshots` to skip website screenshot fallbacks. Normal Jekyll builds never perform network requests. Whatever keeps changing on GitHub (the latest commit and release, last-active years, stars, the home page timeline) is not committed: `assets/js/live-details.js` asks the GitHub API in the visitor's browser and keeps each answer for 15 to 60 minutes. Without an answer, pages show the creation year and a link to the commits. A private repository is the exception: its `last_commit_date` and `last_commit_year` stay in `_data/project_details.yml`.

### Sync LinkedIn data for `/resume`

`bin/sync_linkedin` bakes profile data into `_data/linkedin.yml` (never storing OAuth tokens or secrets) so `/resume` renders deterministically on GitHub Pages with zero network calls:

1. **OAuth 2.0 / OpenID Connect flow** (create an app at [LinkedIn Developers](https://www.linkedin.com/developers/), enable *Sign In with LinkedIn using OpenID Connect*, and add `http://127.0.0.1:8765/callback` as an Authorized Redirect URL):
   ```bash
   LINKEDIN_CLIENT_ID=... LINKEDIN_CLIENT_SECRET=... python3 bin/sync_linkedin
   ```
   *(Note: LinkedIn's self-serve OIDC scopes `openid profile email` only expose basic identity: name, email, and picture. Pass `--include-positions` only if your app has been approved for restricted Partner/Enterprise scopes.)*
2. **Official LinkedIn Data Export importer** (includes full Experience & Education): download your archive from LinkedIn **Settings → Data privacy → Get a copy of your data**, then run:
   ```bash
   python3 bin/sync_linkedin --from-export ~/Downloads/Basic_LinkedInDataExport.zip
   ```

### Neo-Noir Sunset shader background

The site runs the Neo-Noir Sunset WebGL2 background from `ember-lang`'s `feat/portfolio-neo-noir-sunset` branch (`assets/js/neo_noir_shader.generated.js` and `assets/js/noir_bg_runtime.js`, initialized by `assets/js/noir-init.js`). The fragment shader is compiled verbatim from `neo_noir_sunset.ember` by Ember's own GLSL `@shader` backend and includes 4 cross-fading moods (`dusk`, `rain`, `rose`, `dawn`), pointer parallax, water wake ripples, shooting stars, auto-pause when hidden, `prefers-reduced-motion` support, and a Canvas 2D fallback.

### Icons, share image and private repositories

`favicon.ico`, `assets/images/icon-192.png` and `assets/images/apple-touch-icon.png` are crops of the Segfault logo; `assets/images/share-card.jpg` is the preview that LinkedIn, Discord and others show for a shared link. The home page shows "Private source" instead of a link for a project whose entry in `_data/project_details.yml` has `available: false`; a `source_links` item in `_data/project_notes.yml` without a `url` is listed as a private repo. A `thumbnail:` in `_data/projects.yml` overrides the card picture that `bin/refresh_projects` picks. The refresh stores README PNGs and GIFs over 400 KB as WebP when `cwebp` and `gif2webp` are installed.

### Live thumbnail embeds

A project card can show a live, scaled-down view of a web page instead of a still image. Add `thumbnail_embed: https://…` to the project in `_data/projects.yml`. `assets/js/embeds.js` loads it once the card nears the viewport, renders it at 1280×720 (or at `thumbnail_viewport: WxH`, for pages with small text such as a code view) and scales it to fit the card. Once loaded, the embed is playable right in the card. Phones, reduced-motion users, data-saver mode and visitors without JavaScript see the poster image instead. `bin/refresh_projects` captures that poster from the same URL as `assets/images/projects/<slug>/embed-preview.png`.

Hand-written project page copy (lede, overview, highlight stats, live-demo heading) lives in `_data/project_notes.yml` and overrides the generated text in `_data/project_details.yml`. A `fullscreen:` URL in a project page's front matter embeds the demo on that page and is the target of its "Open full screen" link; add `embed:` when the page should frame a different URL. Ember Pocket project pages frame embed mode with the full console, the code view and sound on (`?embed=1&cart=<name>&shell=1&view=code&muted=0`). `shell=1` shows the whole handheld (body, logo, D-pad and buttons) instead of the bare screen; until Ember Pocket ships it, the parameter is ignored and the page shows the screen and editor.

The home page leads with a proof strip of headline numbers and a flagship card for the project marked `spotlight: true` in `_data/projects.yml`; it shows that project's highlights and links the entries that are `part_of` it. A `case_study` (challenge, what was built, result) in `_data/project_notes.yml` adds a case-study section to a project page. The hero terminal's `git log -1` and the Now page show that project's newest commit, live from GitHub.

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

### SixteenBit demos

The two "how it works" sections on the SixteenBit page run on `assets/js/sixteenbit-codec.js`, a port of the Mirror-RLE v3 codec and of the contract's `renderSvg`. `assets/js/sixteenbit-explain.js` is the interface. The art comes from `assets/data/sixteenbit-art.json`, which `bin/refresh_sixteenbit path/to/SixteenbitArt.sol` writes. The demos show the newest art (v3, with Feet). Loading a live hero reads its DNA from Polygon Amoy and says whether the contract that is live draws it the same way. When the contract's art changes, run that script, bring the backdrop and mask SVG in the codec in line, replace the two `tests/fixtures/sixteenbit_*.json` files with what the new contract returns (`_shifts` holds one hero for every way the contract can shift the picture), and update the figures in `_data/project_notes.yml`.
