// EmberNoirBG - Lightweight, zero-dependency, single-pass WebGL2 background runtime.
// Renders straight to a compact painterly pixel-art canvas (zero FBO, zero Pass 2,
// zero dummy textures, zero MRT outputs). Scroll-driven by default for 0% idle CPU/GPU.
(function (root) {
  'use strict';

  var VS_SRC = [
    '#version 300 es',
    'in vec2 a_pos;',
    'out vec2 v_uv;',
    'void main() {',
    '  v_uv = a_pos * 0.5 + 0.5;',
    '  gl_Position = vec4(a_pos, 0.0, 1.0);',
    '}'
  ].join('\n');

  function hexToRgb(hex) {
    var h = String(hex || '#000000').replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16) || 0;
    return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
  }

  function compileShader(gl, type, src, label) {
    var sh = gl.createShader(type);
    gl.shaderSource(sh, src);
    gl.compileShader(sh);
    if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
      var log = gl.getShaderInfoLog(sh) || 'compile error';
      gl.deleteShader(sh);
      throw new Error('EmberNoirBG ' + label + ': ' + log);
    }
    return sh;
  }

  function linkProgram(gl, vsSrc, fsSrc, label) {
    var vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc, label + ' VS');
    var fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc, label + ' FS');
    var prog = gl.createProgram();
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.bindAttribLocation(prog, 0, 'a_pos');
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      var log = gl.getProgramInfoLog(prog) || 'link error';
      gl.deleteProgram(prog);
      throw new Error('EmberNoirBG ' + label + ' link: ' + log);
    }
    return prog;
  }

  function resolveTarget(target) {
    return typeof target === 'string' ? document.querySelector(target) : (target || null);
  }

  function resolveMood(moods, mood) {
    if (typeof mood === 'number' && moods[mood]) return mood;
    var key = String(mood || '').toLowerCase();
    for (var i = 0; i < moods.length; i++) {
      if (moods[i].id === key) return i;
    }
    return 0;
  }

  function mountFallback2D(canvas, moods, opts) {
    var ctx = canvas.getContext('2d');
    var moodIdx = resolveMood(moods, opts.mood);
    var destroyed = false;
    var paused = !!opts.paused;

    function draw() {
      if (destroyed) return;
      var w = canvas.clientWidth || window.innerWidth || 1;
      var h = canvas.clientHeight || window.innerHeight || 1;
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      var pal = moods[moodIdx].colors;
      var g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0.0, pal[1]);
      g.addColorStop(0.35, pal[3]);
      g.addColorStop(0.56, pal[5]);
      g.addColorStop(0.67, pal[7]);
      g.addColorStop(0.69, pal[11]);
      g.addColorStop(1.0, pal[0]);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      if (opts.scrim > 0) {
        ctx.fillStyle = 'rgba(5,4,12,' + Math.min(0.85, Math.max(0, opts.scrim)) + ')';
        ctx.fillRect(0, 0, w, h);
      }
    }

    draw();
    window.addEventListener('resize', draw);
    return {
      backend: 'canvas2d',
      moods: moods.map(function (m) { return { id: m.id, name: m.name }; }),
      setMood: function (m) { moodIdx = resolveMood(moods, m); if (!paused) draw(); },
      getMood: function () { return moods[moodIdx].id; },
      setOptions: function (next) { Object.assign(opts, next || {}); draw(); },
      pulse: function () {},
      pause: function () { paused = true; },
      resume: function () { paused = false; draw(); },
      isPaused: function () { return paused; },
      destroy: function () { destroyed = true; window.removeEventListener('resize', draw); }
    };
  }

  function mount(target, userOpts) {
    var shaderData = (userOpts && userOpts.shader) || root.EMBER_NOIR_SHADER;
    if (!shaderData || !shaderData.glsl) {
      throw new Error('EmberNoirBG: neo_noir_shader.generated.js must be loaded before mount()');
    }
    var host = resolveTarget(target);
    if (!host) throw new Error('EmberNoirBG: target element not found');

    var ownsCanvas = host.tagName !== 'CANVAS';
    var canvas = ownsCanvas ? document.createElement('canvas') : host;
    if (ownsCanvas) {
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.cssText = 'display:block;width:100%;height:100%;image-rendering:pixelated;';
      host.appendChild(canvas);
    }

    var moods = shaderData.moods || [];
    var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var opts = Object.assign({
      mood: 'dusk',
      pixelScale: 7,
      maxPixels: 28000,
      targetFps: 12,
      idleFps: 3,
      burstFps: 15,
      idleAfter: 2.0,
      scrollDriven: true,
      scrollTimeRange: 18.0,
      interactivePointer: false,
      interactive: true,
      scrollParallax: 0.22,
      bloom: 0.28,
      vignette: 0.38,
      scrim: 0.0,
      grain: 0.0,
      paused: false,
      calm: mq ? mq.matches : false,
      onMoodChange: null
    }, userOpts || {});

    var gl = null;
    try {
      gl = canvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        depth: false,
        stencil: false,
        preserveDrawingBuffer: false,
        powerPreference: 'default'
      });
    } catch (_) {
      gl = null;
    }

    if (!gl) {
      return mountFallback2D(canvas, moods, opts);
    }

    var prog = null;
    try {
      prog = linkProgram(gl, VS_SRC, shaderData.glsl, 'NoirSinglePass');
    } catch (err) {
      if (typeof console !== 'undefined' && console.error) console.error(err);
      return mountFallback2D(canvas, moods, opts);
    }
    gl.useProgram(prog);

    var quadVao = gl.createVertexArray();
    var quadBuf = gl.createBuffer();
    gl.bindVertexArray(quadVao);
    gl.bindBuffer(gl.ARRAY_BUFFER, quadBuf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    var u = {
      res: gl.getUniformLocation(prog, 'u_res'),
      pal: gl.getUniformLocation(prog, 'u_pal'),
      t: gl.getUniformLocation(prog, 'u_t'),
      ptr: gl.getUniformLocation(prog, 'u_ptr'),
      scroll: gl.getUniformLocation(prog, 'u_scroll'),
      calm: gl.getUniformLocation(prog, 'u_calm'),
      star: gl.getUniformLocation(prog, 'u_star'),
      rip: gl.getUniformLocation(prog, 'u_rip'),
      vig: gl.getUniformLocation(prog, 'u_vig'),
      scrim: gl.getUniformLocation(prog, 'u_scrim')
    };

    var palTables = moods.map(function (m) {
      var arr = new Float32Array(48);
      for (var i = 0; i < 16; i++) {
        var rgb = hexToRgb(m.colors[i]);
        arr[i * 3 + 0] = rgb[0];
        arr[i * 3 + 1] = rgb[1];
        arr[i * 3 + 2] = rgb[2];
      }
      return arr;
    });
    var moodIdx = resolveMood(moods, opts.mood);
    var curPal = new Float32Array(palTables[moodIdx]);
    var targetPal = palTables[moodIdx];
    var ripBuf = new Float32Array([0.5, 0.78, -1, 0.5, 0.78, -1, 0.5, 0.78, -1, 0.5, 0.78, -1]);

    var nowMs = function () { return (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now(); };
    var pw = 160, ph = 90;
    var simTime = 0, scrollFrac = 0, scrollY = 0, lastRenderedFrac = -1;
    var px = 0.5, py = 0.42;
    var starX = 0.22, starY = 0.14, starT = -1, manualStar = false;
    var rslot = 0;
    var lastTs = 0, lastRenderMs = 0, lastPointerMs = 0;
    var paused = !!opts.paused;
    var inView = true, tabHidden = document.hidden, destroyed = false, contextLost = false;
    var dirtyStatic = true;
    var raf = 0, timerId = 0, scrollRaf = 0, scrollResumeTimer = 0;

    function cancelLoop() {
      if (timerId) { clearTimeout(timerId); timerId = 0; }
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      if (scrollRaf) { cancelAnimationFrame(scrollRaf); scrollRaf = 0; }
      if (scrollResumeTimer) { clearTimeout(scrollResumeTimer); scrollResumeTimer = 0; }
    }

    function resize() {
      var cw = Math.max(1, Math.round(canvas.clientWidth || host.clientWidth || window.innerWidth || 160));
      var ch = Math.max(1, Math.round(canvas.clientHeight || host.clientHeight || window.innerHeight || 90));
      var scale = Math.max(1, Math.min(8, Number(opts.pixelScale) || 7));
      var nextPw = Math.max(96, Math.round(cw / scale));
      var nextPh = Math.max(64, Math.round(ch / scale));
      var count = nextPw * nextPh;
      if (count > opts.maxPixels) {
        var shrink = Math.sqrt(opts.maxPixels / count);
        nextPw = Math.max(96, Math.round(nextPw * shrink));
        nextPh = Math.max(64, Math.round(nextPh * shrink));
      }
      pw = nextPw;
      ph = nextPh;
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      dirtyStatic = true;
    }

    function hasActiveTransient() {
      for (var i = 0; i < 4; i++) {
        if (ripBuf[i * 3 + 2] >= 0) return true;
      }
      if (manualStar && starT >= 0) return true;
      for (var k = 0; k < 48; k++) {
        if (Math.abs(targetPal[k] - curPal[k]) > 0.004) return true;
      }
      return false;
    }

    function applyScrollState() {
      var maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
      scrollFrac = Math.max(0, Math.min(1, (window.scrollY || 0) / maxScroll));
      scrollY = (scrollFrac - 0.15) * (Number(opts.scrollParallax) || 0) * 2.0;
      if (opts.scrollDriven) {
        simTime = scrollFrac * (Number(opts.scrollTimeRange) || 18.0);
        if (!manualStar) {
          if (scrollFrac >= 0.16 && scrollFrac <= 0.28) {
            starX = 0.14; starY = 0.10;
            starT = ((scrollFrac - 0.16) / 0.12) * 1.35;
          } else if (scrollFrac >= 0.58 && scrollFrac <= 0.70) {
            starX = 0.44; starY = 0.15;
            starT = ((scrollFrac - 0.58) / 0.12) * 1.35;
          } else {
            starT = -1;
          }
        }
      }
    }

    function renderFrame() {
      if (destroyed || contextLost) return;
      gl.viewport(0, 0, pw, ph);
      if (dirtyStatic) {
        if (u.res) gl.uniform2f(u.res, pw, ph);
        if (u.vig) gl.uniform1f(u.vig, opts.vignette);
        if (u.scrim) gl.uniform1f(u.scrim, opts.scrim);
        if (u.calm) gl.uniform1f(u.calm, opts.calm ? 1.0 : 0.0);
        dirtyStatic = false;
      }
      if (u.pal) gl.uniform3fv(u.pal, curPal);
      if (u.t) gl.uniform1f(u.t, simTime);
      if (u.ptr) gl.uniform2f(u.ptr, px, py);
      if (u.scroll) gl.uniform1f(u.scroll, scrollY);
      if (u.star) gl.uniform3f(u.star, starX, starY, starT);
      if (u.rip) gl.uniform3fv(u.rip, ripBuf);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      lastRenderMs = nowMs();
    }

    function scheduleTransient() {
      if (timerId || raf || destroyed || paused || opts.calm || tabHidden || !inView || contextLost) return;
      if (opts.scrollDriven && !hasActiveTransient()) return;
      var fps = Math.max(1, Number(opts.burstFps) || 12);
      var intervalMs = Math.round(1000 / fps);
      var delay = Math.max(0, intervalMs - (lastRenderMs ? nowMs() - lastRenderMs : intervalMs));
      if (delay <= 4) {
        raf = requestAnimationFrame(step);
      } else {
        timerId = setTimeout(function () {
          timerId = 0;
          if (!destroyed && !paused && !opts.calm && !tabHidden && inView && !contextLost) {
            raf = requestAnimationFrame(step);
          }
        }, delay);
      }
    }

    function step(ts) {
      raf = 0;
      if (destroyed || paused || opts.calm || tabHidden || !inView || contextLost) return;
      if (!lastTs) { lastTs = ts; scheduleTransient(); return; }
      var dt = Math.min(0.25, Math.max(0.001, (ts - lastTs) / 1000));
      lastTs = ts;
      if (!opts.scrollDriven) simTime += dt;

      var blend = 1 - Math.exp(-dt * 5.5);
      var palDelta = 0;
      for (var k = 0; k < 48; k++) {
        var diff = targetPal[k] - curPal[k];
        curPal[k] += diff * blend;
        palDelta += Math.abs(diff);
      }
      if (palDelta <= 0.02) curPal.set(targetPal);

      for (var i = 0; i < 4; i++) {
        var ti = i * 3 + 2;
        if (ripBuf[ti] >= 0) {
          ripBuf[ti] += dt;
          if (ripBuf[ti] > 3.2) ripBuf[ti] = -1;
        }
      }
      if (manualStar && starT >= 0) {
        starT += dt;
        if (starT > 1.35) { starT = -1; manualStar = false; }
      }

      renderFrame();
      if (opts.scrollDriven && !hasActiveTransient()) { lastTs = 0; return; }
      scheduleTransient();
    }

    function pulse(nx, ny) {
      var cx = Math.max(0.02, Math.min(0.98, typeof nx === 'number' ? nx : 0.5));
      var cy = Math.max(0.04, Math.min(0.98, typeof ny === 'number' ? ny : 0.78));
      var slot = (rslot % 4) * 3;
      ripBuf[slot + 0] = cx;
      ripBuf[slot + 1] = Math.max(0.68, Math.min(0.97, cy));
      ripBuf[slot + 2] = 0;
      rslot++;
      starX = Math.max(0.06, Math.min(0.58, cx - 0.14));
      starY = Math.max(0.06, Math.min(0.28, 0.08 + Math.random() * 0.18));
      starT = 0;
      manualStar = true;
      if (paused || opts.calm) { renderFrame(); return; }
      lastTs = 0;
      scheduleTransient();
    }

    function updateScroll() {
      if (paused || destroyed || contextLost || tabHidden) return;
      if (scrollRaf) return;
      scrollRaf = requestAnimationFrame(function () {
        scrollRaf = 0;
        if (paused || destroyed || contextLost || tabHidden) return;
        var prevFrac = lastRenderedFrac;
        applyScrollState();
        if (prevFrac >= 0 && Math.abs(scrollFrac - prevFrac) < 0.006) return;
        if (lastRenderMs && (nowMs() - lastRenderMs) < 48) {
          if (!scrollResumeTimer) {
            scrollResumeTimer = setTimeout(function () {
              scrollResumeTimer = 0;
              if (paused || destroyed || contextLost || tabHidden) return;
              applyScrollState();
              lastRenderedFrac = scrollFrac;
              renderFrame();
            }, 60);
          }
          return;
        }
        if (scrollResumeTimer) { clearTimeout(scrollResumeTimer); scrollResumeTimer = 0; }
        lastRenderedFrac = scrollFrac;
        renderFrame();
      });
    }

    function onPointerMove(e) {
      if (!opts.interactive || !opts.interactivePointer) return;
      var t = nowMs();
      if (t - lastPointerMs < 150) return;
      lastPointerMs = t;
      var rect = canvas.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) return;
      px = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
      py = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
      renderFrame();
    }

    function onPointerDown(e) {
      if (!opts.interactive) return;
      if (e.target && e.target.closest && e.target.closest('[data-noir-ui], a, button, input, select, textarea')) return;
      var rect = canvas.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1) return;
      pulse((e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height);
    }

    function onVisibility() {
      tabHidden = document.hidden;
      lastTs = 0;
      if (tabHidden) cancelLoop();
      else if (hasActiveTransient()) scheduleTransient();
    }

    function onReducedMotion(e) {
      opts.calm = !!e.matches;
      dirtyStatic = true;
      cancelLoop();
      renderFrame();
    }

    function onContextLost(e) { e.preventDefault(); contextLost = true; cancelLoop(); }
    function onContextRestored() { contextLost = false; dirtyStatic = true; resize(); renderFrame(); }

    var ro = typeof ResizeObserver === 'function'
      ? new ResizeObserver(function () { resize(); renderFrame(); })
      : null;
    if (ro) ro.observe(canvas);

    var io = typeof IntersectionObserver === 'function'
      ? new IntersectionObserver(function (entries) {
          inView = entries.some(function (en) { return en.isIntersecting; });
          if (!inView) cancelLoop();
          else if (hasActiveTransient()) scheduleTransient();
        }, { threshold: 0.01 })
      : null;
    if (io) io.observe(canvas);

    window.addEventListener('resize', resize);
    window.addEventListener('scroll', updateScroll, { passive: true });
    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    canvas.addEventListener('webglcontextlost', onContextLost);
    canvas.addEventListener('webglcontextrestored', onContextRestored);
    if (mq && mq.addEventListener) mq.addEventListener('change', onReducedMotion);

    resize();
    applyScrollState();
    lastRenderedFrac = scrollFrac;
    renderFrame();
    if (!opts.scrollDriven) scheduleTransient();

    return {
      backend: 'webgl2-singlepass',
      moods: moods.map(function (m) { return { id: m.id, name: m.name }; }),
      setMood: function (m) {
        moodIdx = resolveMood(moods, m);
        targetPal = palTables[moodIdx];
        if (typeof opts.onMoodChange === 'function') opts.onMoodChange(moods[moodIdx].id, moodIdx);
        if (paused || opts.calm) { curPal.set(targetPal); renderFrame(); }
        else { lastTs = 0; scheduleTransient(); }
      },
      getMood: function () { return moods[moodIdx].id; },
      setOptions: function (next) {
        var needResize = next && (next.pixelScale !== undefined || next.maxPixels !== undefined);
        Object.assign(opts, next || {});
        dirtyStatic = true;
        if (needResize) resize();
        applyScrollState();
        renderFrame();
      },
      pulse: pulse,
      pause: function () { paused = true; cancelLoop(); },
      resume: function () { paused = false; lastTs = 0; applyScrollState(); renderFrame(); },
      isPaused: function () { return paused; },
      destroy: function () {
        destroyed = true;
        cancelLoop();
        if (ro) ro.disconnect();
        if (io) io.disconnect();
        window.removeEventListener('resize', resize);
        window.removeEventListener('scroll', updateScroll);
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerdown', onPointerDown);
        document.removeEventListener('visibilitychange', onVisibility);
        canvas.removeEventListener('webglcontextlost', onContextLost);
        canvas.removeEventListener('webglcontextrestored', onContextRestored);
        if (mq && mq.removeEventListener) mq.removeEventListener('change', onReducedMotion);
        gl.deleteBuffer(quadBuf);
        gl.deleteVertexArray(quadVao);
        gl.deleteProgram(prog);
        if (ownsCanvas && canvas.parentNode) canvas.parentNode.removeChild(canvas);
      }
    };
  }

  root.EmberNoirBG = { mount: mount };
  if (typeof module === 'object' && module && module.exports) module.exports = root.EmberNoirBG;
})(typeof window !== 'undefined' ? window : globalThis);
