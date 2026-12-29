// GENERATED FILE -- do not edit by hand.
// Built from neo_noir_sunset.ember by examples/portfolio_shader/build_glsl.cjs
// using Ember Pocket's real compiler (web/console/ember_console.js).
(function (root) {
  'use strict';
  var data = {
  "source": "examples/portfolio_shader/neo_noir_sunset.ember",
  "shaderName": "noir_dusk",
  "glslBytes": 28388,
  "flags": 4,
  "costNs": 2888,
  "steps": 2714,
  "uniforms": [
    {
      "name": "e_sw",
      "key": "sw",
      "kind": 0
    },
    {
      "name": "e_sh",
      "key": "sh",
      "kind": 0
    },
    {
      "name": "e_py",
      "key": "py",
      "kind": 0
    },
    {
      "name": "e_scroll_y",
      "key": "scroll_y",
      "kind": 0
    },
    {
      "name": "e_px",
      "key": "px",
      "kind": 0
    },
    {
      "name": "e_t",
      "key": "t",
      "kind": 0
    },
    {
      "name": "e_calm",
      "key": "calm",
      "kind": 0
    },
    {
      "name": "e_pwarm",
      "key": "pwarm",
      "kind": 0
    },
    {
      "name": "e_star_t",
      "key": "star_t",
      "kind": 0
    },
    {
      "name": "e_star_x",
      "key": "star_x",
      "kind": 0
    },
    {
      "name": "e_star_y",
      "key": "star_y",
      "kind": 0
    },
    {
      "name": "e_r1x",
      "key": "r1x",
      "kind": 0
    },
    {
      "name": "e_r1y",
      "key": "r1y",
      "kind": 0
    },
    {
      "name": "e_r1t",
      "key": "r1t",
      "kind": 0
    },
    {
      "name": "e_r2x",
      "key": "r2x",
      "kind": 0
    },
    {
      "name": "e_r2y",
      "key": "r2y",
      "kind": 0
    },
    {
      "name": "e_r2t",
      "key": "r2t",
      "kind": 0
    },
    {
      "name": "e_r3x",
      "key": "r3x",
      "kind": 0
    },
    {
      "name": "e_r3y",
      "key": "r3y",
      "kind": 0
    },
    {
      "name": "e_r3t",
      "key": "r3t",
      "kind": 0
    },
    {
      "name": "e_r4x",
      "key": "r4x",
      "kind": 0
    },
    {
      "name": "e_r4y",
      "key": "r4y",
      "kind": 0
    },
    {
      "name": "e_r4t",
      "key": "r4t",
      "kind": 0
    }
  ],
  "moods": [
    {
      "id": "dusk",
      "name": "Neo-Noir Dusk",
      "colors": [
        "#070614",
        "#110e29",
        "#211746",
        "#3e1e58",
        "#6b2768",
        "#a93870",
        "#df565e",
        "#f48148",
        "#ffb952",
        "#ffe38d",
        "#fff6da",
        "#1a243d",
        "#184a63",
        "#2896a8",
        "#7ae4e8",
        "#ff5c9e"
      ]
    },
    {
      "id": "rain",
      "name": "Midnight Rain",
      "colors": [
        "#040812",
        "#091324",
        "#12233d",
        "#1d3557",
        "#2d4a6e",
        "#4c4c7a",
        "#7a3e7a",
        "#b04d82",
        "#e07aa0",
        "#f5c2d1",
        "#f0fbff",
        "#0f1e2e",
        "#124257",
        "#1f9eb5",
        "#7cf5ff",
        "#ff4d9a"
      ]
    },
    {
      "id": "rose",
      "name": "Rose Twilight",
      "colors": [
        "#12091c",
        "#231233",
        "#3b1d52",
        "#5e2a66",
        "#8a3d72",
        "#bd5578",
        "#e3787a",
        "#f5a182",
        "#ffc996",
        "#ffe7c2",
        "#fff9ed",
        "#241d38",
        "#2e3d5c",
        "#4d8ca8",
        "#a6e4f2",
        "#ff7eb6"
      ]
    },
    {
      "id": "dawn",
      "name": "Amber Dawn",
      "colors": [
        "#0a0d17",
        "#151e30",
        "#24344d",
        "#3e475e",
        "#6e4a52",
        "#a65544",
        "#d46e3b",
        "#f09446",
        "#ffc25e",
        "#ffe89e",
        "#fff8de",
        "#162430",
        "#234752",
        "#458c94",
        "#9be0d8",
        "#ff8e52"
      ]
    }
  ],
  "glsl": "#version 300 es\nprecision highp float;\nprecision highp int;\nuniform vec4 u_view;\nuniform int u_pal0, u_pal1;\nprecision highp usampler2D;\nuniform sampler2D u_pic;\nlayout(location = 0) out vec4 o_col;\nlayout(location = 1) out mediump vec4 o_idx;\nlayout(location = 2) out mediump vec4 o_lvl;\nuniform sampler2D u_fb, u_lp, u_hu, u_dz;\nuniform sampler2D u_snap;\nuniform mediump sampler2D u_lut;\nuniform int u_fuse, u_plane, u_away;\nuniform float u_level;\nint e_idiv(int a, int b) { return b == 0 ? 0 : (b == -1 ? -a : a / b); }\nint e_imod(int a, int b) { return b == 0 ? 0 : a - b * e_idiv(a, b); }\nint e_f2i(float x) { return int(clamp(x, -2147483648.0, 2147483520.0)); }\nint e_lit(int c, int b) { return (c & 15) | ((clamp(b, 0, 100) + 1) << 8); }\nfloat e_dither(float x, float y) {\n  int yi = int(y), xx = int(x) ^ yi;\n  int v = ((yi & 4) << 3) | ((xx & 4) << 2) | ((yi & 2) << 2) | ((xx & 2) << 1) | ((yi & 1) << 1) | (xx & 1);\n  return (float(v) + 0.5) / 64.0;\n}\nint e_pget(int x, int y) {\n  x -= int(u_view.x); y -= int(u_view.y);\n  if (x < 0 || y < 0 || x >= 160 || y >= 144) return 0;\n  return int(texelFetch(u_pic, ivec2(x, y), 0).r * 255.0 + 0.5);\n}\nuint e_hh(int x, int y) { uint h = uint(x) * 0x9E3779B1u ^ uint(y) * 0x85EBCA77u; h = (h ^ (h >> 15)) * 0x2C1B3C6Du; return h ^ (h >> 13); }\nuint e_hh3(int x, int y, int z) { uint h = uint(x) * 0x9E3779B1u ^ uint(y) * 0x85EBCA77u ^ uint(z) * 0xC2B2AE3Du; h = (h ^ (h >> 15)) * 0x2C1B3C6Du; return h ^ (h >> 13); }\nint e_hash2(int a, int b) { return int(e_hh(a, b) >> 16); }\nint e_hash3(int a, int b, int c) { return int(e_hh3(a, b, c) >> 16); }\nint e_nfl(float x) { return int(clamp(floor(x), -1073741824.0, 1073741824.0)); }\nint e_nsm(int w) { return ((w * w >> 12) * (12288 - 2 * w)) >> 12; }\nint e_nlp(int a, int b, int w) { return a + (((b - a) * w) >> 12); }\nint e_nfx(float v) { return int((v - floor(v)) * 4096.0); }\nint e_nc3(int x, int y, int z) { return int(e_hh3(x, y, z) >> 16); }\nfloat e_noise2(float x, float y) {\n  int ix = e_nfl(x), iy = e_nfl(y), wx = e_nsm(e_nfx(x)), wy = e_nsm(e_nfx(y));\n  return float(e_nlp(e_nlp(int(e_hh(ix, iy) >> 16), int(e_hh(ix + 1, iy) >> 16), wx), e_nlp(int(e_hh(ix, iy + 1) >> 16), int(e_hh(ix + 1, iy + 1) >> 16), wx), wy)) * (1.0 / 65536.0);\n}\nfloat e_noise3(float x, float y, float z) {\n  int ix = e_nfl(x), iy = e_nfl(y), iz = e_nfl(z), wx = e_nsm(e_nfx(x)), wy = e_nsm(e_nfx(y)), wz = e_nsm(e_nfx(z));\n  int a = e_nlp(e_nlp(e_nc3(ix, iy, iz), e_nc3(ix + 1, iy, iz), wx), e_nlp(e_nc3(ix, iy + 1, iz), e_nc3(ix + 1, iy + 1, iz), wx), wy);\n  int b = e_nlp(e_nlp(e_nc3(ix, iy, iz + 1), e_nc3(ix + 1, iy, iz + 1), wx), e_nlp(e_nc3(ix, iy + 1, iz + 1), e_nc3(ix + 1, iy + 1, iz + 1), wx), wy);\n  return float(e_nlp(a, b, wz)) * (1.0 / 65536.0);\n}\nint e_g2(uint h, int dx, int dy) { int k = int((h >> 16) & 7u); int u = k < 6 ? dx : dy, v = k < 4 ? dy : 0; return ((k & 1) != 0 ? -u : u) + ((k & 2) != 0 ? -v : v); }\nint e_g3(uint h, int dx, int dy, int dz) { int k = int((h >> 16) & 15u); int u = k < 8 ? dx : dy, v = k < 4 ? dy : ((k == 12 || k == 14) ? dx : dz); return ((k & 1) != 0 ? -u : u) + ((k & 2) != 0 ? -v : v); }\nfloat e_pn(int v) { return float(clamp(v * 2 + 8192, 0, 16384)) * (1.0 / 16384.0); }\nfloat e_perlin2(float x, float y) {\n  int ix = e_nfl(x), iy = e_nfl(y), fx = e_nfx(x), fy = e_nfx(y), wx = e_nsm(fx), wy = e_nsm(fy);\n  int a = e_nlp(e_g2(e_hh(ix, iy), fx, fy), e_g2(e_hh(ix + 1, iy), fx - 4096, fy), wx);\n  int b = e_nlp(e_g2(e_hh(ix, iy + 1), fx, fy - 4096), e_g2(e_hh(ix + 1, iy + 1), fx - 4096, fy - 4096), wx);\n  return e_pn(e_nlp(a, b, wy));\n}\nfloat e_perlin3(float x, float y, float z) {\n  int ix = e_nfl(x), iy = e_nfl(y), iz = e_nfl(z), fx = e_nfx(x), fy = e_nfx(y), fz = e_nfx(z), wx = e_nsm(fx), wy = e_nsm(fy), wz = e_nsm(fz);\n  int a = e_nlp(e_nlp(e_g3(e_hh3(ix, iy, iz), fx, fy, fz), e_g3(e_hh3(ix + 1, iy, iz), fx - 4096, fy, fz), wx),\n                e_nlp(e_g3(e_hh3(ix, iy + 1, iz), fx, fy - 4096, fz), e_g3(e_hh3(ix + 1, iy + 1, iz), fx - 4096, fy - 4096, fz), wx), wy);\n  int b = e_nlp(e_nlp(e_g3(e_hh3(ix, iy, iz + 1), fx, fy, fz - 4096), e_g3(e_hh3(ix + 1, iy, iz + 1), fx - 4096, fy, fz - 4096), wx),\n                e_nlp(e_g3(e_hh3(ix, iy + 1, iz + 1), fx, fy - 4096, fz - 4096), e_g3(e_hh3(ix + 1, iy + 1, iz + 1), fx - 4096, fy - 4096, fz - 4096), wx), wy);\n  return e_pn(e_nlp(a, b, wz));\n}\nfloat e_layers(int n, int which, float x, float y, float z) {\n  n = clamp(n, 1, 6);\n  float sum = 0.0, amp = 1.0, s = 1.0;\n  for (int k = 0; k < n; k++) {\n    float v = which == 0 ? e_noise2(x * s, y * s) : (which == 1 ? e_noise3(x * s, y * s, z * s) : (which == 2 ? e_perlin2(x * s, y * s) : e_perlin3(x * s, y * s, z * s)));\n    sum += v * amp; amp *= 0.5; s *= 2.0;\n  }\n  float inv[7] = float[7](0.0, 1.0, 0.666666687, 0.571428597, 0.533333361, 0.516129017, 0.507936537);\n  return sum * inv[n];\n}\nfloat e_layers2n(float n, float x, float y) { return e_layers(int(n), 0, x, y, 0.0); }\nfloat e_layers2p(float n, float x, float y) { return e_layers(int(n), 2, x, y, 0.0); }\nuint e_nmix(uint h) { h ^= h >> 15; h *= 0x2C1B3C6Du; h ^= h >> 12; h *= 0x297A2D39u; h ^= h >> 15; return h; }\nuint e_sh2(uint s, int x, int z) { return e_nmix(s + uint(x) * 0x9E3779B1u + uint(z) * 0x85EBCA77u); }\nuint e_sh3(uint s, int x, int y, int z) { return e_nmix(s + uint(x) * 0x9E3779B1u + uint(z) * 0x85EBCA77u + uint(y) * 0xC2B2AE3Du); }\nint e_nfade8(int i) { return (i * i * (768 - 2 * i)) >> 16; }\nint e_nfrac8(int v, int s) { int m = (1 << s) - 1; return s >= 8 ? (v & m) >> (s - 8) : (v & m) << (8 - s); }\nint e_nl8(int a, int b, int f) { return a + (((b - a) * f) >> 8); }\nint e_hills(int seed, int s, int x, int z) {\n  s = clamp(s, 0, 16);\n  int i = x >> s, k = z >> s, fx = e_nfade8(e_nfrac8(x, s)), fz = e_nfade8(e_nfrac8(z, s));\n  int a = int(e_sh2(uint(seed), i, k) & 65535u), b = int(e_sh2(uint(seed), i + 1, k) & 65535u);\n  int c = int(e_sh2(uint(seed), i, k + 1) & 65535u), d = int(e_sh2(uint(seed), i + 1, k + 1) & 65535u);\n  return e_nl8(e_nl8(a, b, fx), e_nl8(c, d, fx), fz);\n}\nint e_nh3(int seed, int a, int b, int c) { return int(e_sh3(uint(seed), a, b, c) & 65535u); }\nint e_hills3(int sd, int x, int y, int z) {\n  int seed = sd >> 5, s = clamp(sd & 31, 0, 16);\n  int i = x >> s, j = y >> s, k = z >> s, fx = e_nfade8(e_nfrac8(x, s)), fy = e_nfade8(e_nfrac8(y, s)), fz = e_nfade8(e_nfrac8(z, s));\n  int p = e_nl8(e_nl8(e_nh3(seed, i, j, k), e_nh3(seed, i + 1, j, k), fx), e_nl8(e_nh3(seed, i, j, k + 1), e_nh3(seed, i + 1, j, k + 1), fx), fz);\n  int q = e_nl8(e_nl8(e_nh3(seed, i, j + 1, k), e_nh3(seed, i + 1, j + 1, k), fx), e_nl8(e_nh3(seed, i, j + 1, k + 1), e_nh3(seed, i + 1, j + 1, k + 1), fx), fz);\n  return e_nl8(p, q, fy);\n}\nfloat e_layers3n1(float x, float y, float z) { return e_layers(1, 1, x, y, z); }\nfloat e_layers3p1(float x, float y, float z) { return e_layers(1, 3, x, y, z); }\nfloat e_layers3n2(float x, float y, float z) { return e_layers(2, 1, x, y, z); }\nfloat e_layers3p2(float x, float y, float z) { return e_layers(2, 3, x, y, z); }\nfloat e_layers3n3(float x, float y, float z) { return e_layers(3, 1, x, y, z); }\nfloat e_layers3p3(float x, float y, float z) { return e_layers(3, 3, x, y, z); }\nfloat e_layers3n4(float x, float y, float z) { return e_layers(4, 1, x, y, z); }\nfloat e_layers3p4(float x, float y, float z) { return e_layers(4, 3, x, y, z); }\nfloat e_layers3n5(float x, float y, float z) { return e_layers(5, 1, x, y, z); }\nfloat e_layers3p5(float x, float y, float z) { return e_layers(5, 3, x, y, z); }\nfloat e_layers3n6(float x, float y, float z) { return e_layers(6, 1, x, y, z); }\nfloat e_layers3p6(float x, float y, float z) { return e_layers(6, 3, x, y, z); }\nuniform float e_sw;\nuniform float e_sh;\nuniform float e_py;\nuniform float e_scroll_y;\nuniform float e_px;\nuniform float e_t;\nuniform float e_calm;\nuniform float e_pwarm;\nuniform float e_star_t;\nuniform float e_star_x;\nuniform float e_star_y;\nuniform float e_r1x;\nuniform float e_r1y;\nuniform float e_r1t;\nuniform float e_r2x;\nuniform float e_r2y;\nuniform float e_r2t;\nuniform float e_r3x;\nuniform float e_r3y;\nuniform float e_r3t;\nuniform float e_r4x;\nuniform float e_r4y;\nuniform float e_r4t;\nfloat e_fine_dth(float e_x, float e_y) {\n  int e_xi = ((e_f2i(floor(e_x)) + 16384) & 1);\n  int e_yi = ((e_f2i(floor(e_y)) + 16384) & 1);\n  int e_v = (((e_xi ^ e_yi) * 2) + e_yi);\n  return ((float(e_v) + 0.5) * 0.25);\n  return 0.0;\n}\nfloat e_smoothstep(float e_a, float e_b, float e_x) {\n  float e_t = min(max(((e_x - e_a) / (e_b - e_a)), (float(0) / float(10))), (float(10) / float(10)));\n  return ((e_t * e_t) * ((float(30) / float(10)) - ((float(20) / float(10)) * e_t)));\n  return 0.0;\n}\nfloat e_h01(int e_a, int e_b, int e_c) {\n  return (float(e_hash3((e_a + 8192), (e_b + 8192), (e_c + 8192))) / 65535.0);\n  return 0.0;\n}\nfloat e_tower_h(int e_cell, float e_span, float e_sun_u) {\n  float e_cu = ((float(e_cell) + 0.5) / e_span);\n  float e_edge = (abs((e_cu - 0.5)) * 2.0);\n  float e_sgap = (1.0 - e_smoothstep(0.100000001, 0.360000014, abs((e_cu - e_sun_u))));\n  float e_n1 = e_h01(e_cell, 17, 3);\n  float e_n2 = e_h01(e_cell, 53, 9);\n  if (((e_n1 < 0.180000007) && (e_edge < 0.850000024))) {\n    return 0.0140000004;\n  }\n  float e_base = (0.0359999985 + (e_n2 * (0.109999999 + (e_edge * 0.159999996))));\n  float e_spire_boost = ((e_n1 > 0.860000014) ? 0.0719999969 : ((e_n1 > 0.720000029) ? 0.0320000015 : 0.0));\n  return max(0.0160000008, ((e_base + e_spire_boost) * (1.0 - (e_sgap * 0.699999988))));\n  return 0.0;\n}\nfloat e_ridge_h(float e_u, float e_parallax) {\n  float e_x = (((e_u * 3.5999999) + (e_parallax * 0.449999988)) + 11.3000002);\n  float e_a = e_noise2(e_x, 2.70000005);\n  float e_b = (e_noise2(((e_x * 2.25) + 4.0999999), 7.30000019) * 0.419999987);\n  float e_dip = (1.0 - (0.579999983 * exp(((-((e_u - 0.5) * (e_u - 0.5))) * 8.0))));\n  return ((0.0399999991 + ((e_a + e_b) * 0.0850000009)) * (0.620000005 + (0.579999983 * e_dip)));\n  return 0.0;\n}\nint e_eval_city(float e_u, float e_y, float e_hz, float e_sc, float e_aspect, float e_sun_u, bool e_refl) {\n  float e_dist_up = (e_hz - e_y);\n  if ((e_dist_up < 0.0)) {\n    return (-1);\n  }\n  float e_span = max(floor((26.0 * e_aspect)), 18.0);\n  float e_gx = ((e_u + ((e_px - 0.5) * 0.0599999987)) * e_span);\n  int e_cell = (e_f2i(floor((e_gx + 512.0))) - 512);\n  float e_fx = (e_gx - floor(e_gx));\n  float e_th_px = (e_tower_h(e_cell, e_span, e_sun_u) * e_sh);\n  float e_roof_type = e_h01(e_cell, 97, 5);\n  float e_top_px = e_th_px;\n  bool e_in_spire = false;\n  if ((((e_roof_type > 0.720000029) && (e_fx > 0.219999999)) && (e_fx < 0.779999971))) {\n    e_top_px = (e_th_px * 1.13999999);\n  }\n  bool e_spire_x = (abs((e_fx - 0.5)) < (e_refl ? 0.075000003 : 0.0419999994));\n  if ((((((e_roof_type > 0.800000012) && (e_th_px > (e_sh * 0.140000001))) && e_spire_x) && (e_dist_up >= e_top_px)) && (e_dist_up < (e_top_px + (e_sh * 0.0649999976))))) {\n    e_in_spire = true;\n  }\n  if (((e_dist_up < e_top_px) || e_in_spire)) {\n    int e_col = 1;\n    float e_br = 38.0;\n    bool e_sun_left = (((float(e_cell) + 0.5) / e_span) > e_sun_u);\n    bool e_on_rim = ((e_sun_left && (e_fx < 0.119999997)) || ((!e_sun_left) && (e_fx > 0.879999995)));\n    if (e_in_spire) {\n      e_col = 2;\n      e_br = 44.0;\n      if ((e_dist_up > (e_top_px + (e_sh * 0.0520000011)))) {\n        float e_bphase = sin(((e_t * ((e_calm > 0.5) ? 0.899999976 : 2.79999995)) + (e_h01(e_cell, 11, 2) * 20.0)));\n        if ((e_bphase > 0.25)) {\n          e_col = 15;\n          e_br = 98.0;\n        }\n      }\n    } else {\n      float e_depth_tone = e_h01(e_cell, 31, 4);\n      e_col = ((e_depth_tone > 0.550000012) ? 2 : ((e_depth_tone > 0.219999999) ? 11 : 1));\n      float e_mist = clamp((1.0 - (e_dist_up / max((e_sh * 0.0900000036), 1.0))), 0.0, 1.0);\n      e_br = (((30.0 + ((1.0 - (e_dist_up / max(e_top_px, 1.0))) * 22.0)) + (e_depth_tone * 14.0)) + (e_mist * 14.0));\n      if (e_on_rim) {\n        e_col = 6;\n        e_br = (68.0 + ((e_dist_up / max(e_top_px, 1.0)) * 26.0));\n      }\n      if (((e_dist_up > (e_top_px - max((e_sc * 0.0120000001), 1.10000002))) && (e_h01(e_cell, 61, 8) > 0.680000007))) {\n        e_col = ((e_h01(e_cell, 73, 1) > 0.5) ? 15 : 13);\n        e_br = 94.0;\n      }\n      if (((((e_fx > 0.159999996) && (e_fx < 0.839999974)) && (e_dist_up > 2.0)) && (e_dist_up < (e_top_px - 2.0)))) {\n        int e_wx = e_f2i(floor((e_fx * 5.0)));\n        int e_wy = e_f2i(floor((e_dist_up / max((e_sh * 0.0199999996), 2.20000005))));\n        float e_wh = e_h01(((e_cell * 7) + e_wx), e_wy, 43);\n        if ((e_wh > 0.790000021)) {\n          float e_flicker = ((e_calm > 0.5) ? 1.0 : (0.899999976 + (0.100000001 * sin(((e_t * 1.89999998) + (e_wh * 97.0))))));\n          if ((e_wh > 0.959999979)) {\n            e_col = 15;\n            e_br = (90.0 * e_flicker);\n          } else {\n            if ((e_wh > 0.899999976)) {\n              e_col = 14;\n              e_br = (86.0 * e_flicker);\n            } else {\n              if ((e_wh > 0.839999974)) {\n                e_col = 9;\n                e_br = (92.0 * e_flicker);\n              } else {\n                e_col = 8;\n                e_br = (76.0 * e_flicker);\n              }\n            }\n          }\n        }\n      }\n    }\n    return e_lit(e_col, e_f2i(clamp(e_br, 14.0, 100.0)));\n  }\n  float e_rh_px = (e_ridge_h(e_u, (e_px - 0.5)) * e_sh);\n  if ((e_dist_up < e_rh_px)) {\n    float e_rf = (e_dist_up / max(e_rh_px, 1.0));\n    int e_col = ((e_rf > 0.819999993) ? 5 : ((e_rf > 0.349999994) ? 3 : 4));\n    float e_br = (44.0 + ((1.0 - e_rf) * 24.0));\n    return e_lit(e_col, e_f2i(clamp(e_br, 18.0, 90.0)));\n  }\n  return (-1);\n  return 0;\n}\nint e_sky_band_col(float e_v, float e_dth) {\n  float e_bv = ((clamp(e_v, 0.0, 1.0) * 6.80000019) + ((e_dth - 0.5) * 0.550000012));\n  int e_i = e_f2i(clamp(floor(e_bv), 0.0, 7.0));\n  if ((e_i <= 0)) {\n    return 1;\n  }\n  if ((e_i == 1)) {\n    return 2;\n  }\n  if ((e_i == 2)) {\n    return 3;\n  }\n  if ((e_i == 3)) {\n    return 4;\n  }\n  if ((e_i == 4)) {\n    return 5;\n  }\n  if ((e_i == 5)) {\n    return 6;\n  }\n  if ((e_i == 6)) {\n    return 7;\n  }\n  return 8;\n  return 0;\n}\nint e_eval_sky(float e_u, float e_y, float e_hz, float e_sc, float e_aspect, float e_fd, float e_dth, float e_sun_u, float e_sun_y, bool e_refl) {\n  float e_v = clamp((e_y / max(e_hz, 1.0)), 0.0, 1.0);\n  int e_col = e_sky_band_col((((e_v * e_v) * 0.300000012) + (e_v * 0.699999988)), (e_refl ? 0.5 : e_fd));\n  float e_br = (52.0 + (e_v * 46.0));\n  float e_sdx = ((e_u - e_sun_u) * e_aspect);\n  float e_sdy = ((e_y - e_sun_y) / max(e_sc, 1.0));\n  float e_sdist = sqrt(((e_sdx * e_sdx) + (e_sdy * e_sdy)));\n  float e_halo = exp(((-e_sdist) * 2.5999999));\n  float e_glow_wide = exp(((-e_sdist) * 1.04999995));\n  e_br += ((e_glow_wide * 16.0) + (e_halo * 24.0));\n  if (((!e_refl) && (e_v < 0.5))) {\n    int e_sx = e_f2i(floor((((e_u * 96.0) * e_aspect) + 200.0)));\n    int e_sy = e_f2i(floor((((e_y / max(e_sc, 1.0)) * 96.0) + 200.0)));\n    float e_st = e_h01(e_sx, e_sy, 71);\n    if ((e_st > 0.991999984)) {\n      float e_fade = ((1.0 - (e_v / 0.5)) * clamp((1.0 - (e_halo * 2.0999999)), 0.0, 1.0));\n      float e_rate = ((e_calm > 0.5) ? 0.349999994 : 1.89999998);\n      float e_tw = (0.620000005 + (0.379999995 * sin(((e_t * e_rate) + (e_st * 417.0)))));\n      if (((e_fade * e_tw) > 0.300000012)) {\n        e_col = ((e_st > 0.996500015) ? 10 : 14);\n        e_br = (70.0 + ((e_fade * e_tw) * 30.0));\n      }\n    }\n  }\n  float e_sun_r = 0.165000007;\n  if ((e_sdist < (e_sun_r * 1.54999995))) {\n    float e_h_edge = e_smoothstep((e_sun_r * 1.54999995), e_sun_r, e_sdist);\n    float e_thr = (e_refl ? 0.349999994 : (0.379999995 + ((e_fd - 0.5) * 0.349999994)));\n    if ((e_h_edge > e_thr)) {\n      e_col = ((e_sdist < (e_sun_r * 1.22000003)) ? 7 : 6);\n      e_br = max(e_br, (84.0 + (e_h_edge * 12.0)));\n    }\n  }\n  if ((e_sdist < e_sun_r)) {\n    float e_sy_rel = ((e_y - e_sun_y) / max((e_sun_r * e_sc), 0.00100000005));\n    float e_stripe_phase = fract(((e_sy_rel + (0.0299999993 * sin(((e_t * 0.600000024) + (e_sdx * 3.5))))) * 4.80000019));\n    bool e_cut_zone = ((e_sy_rel > 0.219999999) && (e_sy_rel < 0.980000019));\n    bool e_cut_gap = (e_cut_zone && (e_stripe_phase < clamp(((e_sy_rel - 0.200000003) * 0.439999998), 0.0, 0.439999998)));\n    if ((!e_cut_gap)) {\n      float e_core = (1.0 - clamp((e_sdist / e_sun_r), 0.0, 1.0));\n      if ((e_sy_rel > 0.519999981)) {\n        e_col = 7;\n        e_br = 95.0;\n      } else {\n        if ((e_sy_rel > 0.0799999982)) {\n          e_col = 8;\n          e_br = 99.0;\n        } else {\n          if ((e_core > 0.379999995)) {\n            e_col = 10;\n            e_br = 100.0;\n          } else {\n            e_col = 9;\n            e_br = 100.0;\n          }\n        }\n      }\n    }\n  }\n  float e_cdx = ((e_u - e_px) * e_aspect);\n  float e_cdy = ((e_y - (e_py * e_sh)) / max(e_sc, 1.0));\n  float e_cglow = (e_pwarm * exp(((-((e_cdx * e_cdx) + (e_cdy * e_cdy))) * 7.0)));\n  if (((!e_refl) && (e_cglow > 0.0399999991))) {\n    e_br += (e_cglow * 20.0);\n  }\n  float e_drift = (e_t * ((e_calm > 0.5) ? 0.0120000001 : 0.0480000004));\n  float e_cu1 = ((((e_u * 2.0999999) * e_aspect) + ((e_px - 0.5) * 0.100000001)) + e_drift);\n  float e_cv1 = (e_v * 3.9000001);\n  float e_wisp = e_layers3p2(e_cu1, (e_cv1 + 2.29999995), (e_t * 0.00999999978));\n  float e_w_thr = (0.600000024 + (e_refl ? 0.0 : ((e_dth - 0.5) * 0.0500000007)));\n  if ((((e_v > 0.0799999982) && (e_v < 0.839999974)) && (e_wisp > e_w_thr))) {\n    float e_rim = clamp(((e_wisp - e_w_thr) * 3.79999995), 0.0, 1.0);\n    float e_lit_by_sun = clamp(((e_halo * 1.35000002) + ((e_v - 0.25) * 0.600000024)), 0.0, 1.0);\n    if ((e_lit_by_sun > 0.639999986)) {\n      e_col = ((e_rim > 0.550000012) ? 8 : 7);\n      e_br = (80.0 + (e_rim * 16.0));\n    } else {\n      if ((e_lit_by_sun > 0.300000012)) {\n        e_col = 6;\n        e_br = (66.0 + (e_rim * 14.0));\n      } else {\n        e_col = 5;\n        e_br = (50.0 + (e_rim * 14.0));\n      }\n    }\n  }\n  float e_cu2 = ((((e_u * 1.64999998) * e_aspect) + ((e_px - 0.5) * 0.200000003)) + (e_drift * 1.45000005));\n  float e_cv2 = ((e_v * 5.19999981) + 7.0999999);\n  float e_puff = e_layers3p3(e_cu2, e_cv2, (e_t * 0.0160000008));\n  float e_sun_part = (exp(((-e_sdist) * 4.5)) * 0.180000007);\n  float e_p_thr = ((0.579999983 + e_sun_part) + (e_refl ? 0.0 : ((e_fd - 0.5) * 0.0399999991)));\n  float e_belly_line = (e_v + ((e_puff - 0.550000012) * 0.419999987));\n  if ((((e_v > 0.200000003) && (e_v < 0.959999979)) && (e_puff > e_p_thr))) {\n    float e_thick = clamp(((e_puff - e_p_thr) * 4.19999981), 0.0, 1.0);\n    float e_belly = clamp(((e_belly_line - 0.5) * 2.20000005), 0.0, 1.0);\n    float e_sun_kiss = clamp(((e_halo * 1.14999998) + (e_glow_wide * 0.419999987)), 0.0, 1.0);\n    float e_warm = (((e_belly * 0.649999976) + (e_sun_kiss * 0.519999981)) + (e_cglow * 0.720000029));\n    if ((e_warm > 0.939999998)) {\n      e_col = 9;\n      e_br = 94.0;\n    } else {\n      if ((e_warm > 0.680000007)) {\n        e_col = 8;\n        e_br = (86.0 + (e_thick * 10.0));\n      } else {\n        if ((e_warm > 0.439999998)) {\n          e_col = 6;\n          e_br = (68.0 + (e_thick * 12.0));\n        } else {\n          if ((e_thick > 0.550000012)) {\n            e_col = 3;\n            e_br = (44.0 + (e_warm * 22.0));\n          } else {\n            e_col = 4;\n            e_br = (54.0 + (e_warm * 20.0));\n          }\n        }\n      }\n    }\n  }\n  if (((!e_refl) && (e_cglow > 0.180000007))) {\n    float e_spark_h = e_h01(e_f2i(floor(((e_u * 64.0) * e_aspect))), e_f2i(floor(((e_y * 0.5) + (e_t * 2.5)))), 99);\n    if ((e_spark_h > 0.985000014)) {\n      e_col = ((e_spark_h > 0.992999971) ? 10 : 9);\n      e_br = clamp((76.0 + (e_cglow * 24.0)), 0.0, 100.0);\n    }\n  }\n  if ((((!e_refl) && (e_star_t >= 0.0)) && (e_star_t < 1.35000002))) {\n    float e_prog = (e_star_t / 1.35000002);\n    float e_head_u = (e_star_x + (e_prog * 0.340000004));\n    float e_head_y = ((e_star_y + (e_prog * 0.209999993)) * e_hz);\n    float e_vx = (0.340000004 * e_aspect);\n    float e_vy = ((0.209999993 * e_hz) / max(e_sc, 1.0));\n    float e_qx = ((e_u - e_head_u) * e_aspect);\n    float e_qy = ((e_y - e_head_y) / max(e_sc, 1.0));\n    float e_vl = max(((e_vx * e_vx) + (e_vy * e_vy)), 9.99999975e-05);\n    float e_along = (((e_qx * e_vx) + (e_qy * e_vy)) / e_vl);\n    if (((e_along < 0.0199999996) && (e_along > (-0.419999987)))) {\n      float e_perp = (abs(((e_qx * e_vy) - (e_qy * e_vx))) / sqrt(e_vl));\n      float e_tail = clamp((1.0 + (e_along / 0.419999987)), 0.0, 1.0);\n      float e_env = (sin((e_prog * 3.14159274)) * e_tail);\n      if ((e_perp < (0.00300000003 + (e_env * 0.00749999983)))) {\n        e_col = ((e_along > (-0.0599999987)) ? 10 : ((e_env > 0.519999981) ? 9 : ((e_env > 0.25) ? 6 : 14)));\n        e_br = (78.0 + (e_env * 22.0));\n      }\n    }\n  }\n  return e_lit(e_col, e_f2i(clamp(e_br, 10.0, 100.0)));\n  return 0;\n}\nfloat e_one_ripple(float e_ux, float e_uy, float e_rx, float e_ry, float e_rt, float e_aspect) {\n  if (((e_rt < 0.0) || (e_rt > 3.20000005))) {\n    return 0.0;\n  }\n  float e_dx = ((e_ux - e_rx) * e_aspect);\n  float e_dy = ((e_uy - e_ry) * 3.20000005);\n  float e_d = sqrt(((e_dx * e_dx) + (e_dy * e_dy)));\n  float e_ring = (e_rt * 0.219999999);\n  float e_env = (exp(((-abs((e_d - e_ring))) * 28.0)) * (1.0 - (e_rt / 3.20000005)));\n  return (sin(((e_d - e_ring) * 72.0)) * e_env);\n  return 0.0;\n}\nint e_noir_dusk(float e_x, float e_y) {\n  float e_w = max(e_sw, 1.0);\n  float e_h = max(e_sh, 1.0);\n  float e_sc = min(e_w, e_h);\n  float e_aspect = (e_w / e_h);\n  float e_u = (e_x / e_w);\n  float e_dth = e_dither(e_x, e_y);\n  float e_fd = e_fine_dth(e_x, e_y);\n  float e_hz = (e_h * clamp(((0.660000026 + ((e_py - 0.5) * 0.0450000018)) + (e_scroll_y * 0.0549999997)), 0.519999981, 0.779999971));\n  float e_sun_u = clamp((0.5 + ((0.5 - e_px) * 0.140000001)), 0.239999995, 0.75999999);\n  float e_sun_y = (e_hz - (e_sc * clamp((0.140000001 + ((0.5 - e_py) * 0.100000001)), 0.0599999987, 0.25999999)));\n  if ((e_y <= e_hz)) {\n    int e_city = e_eval_city(e_u, e_y, e_hz, e_sc, e_aspect, e_sun_u, false);\n    int e_out_c = ((e_city >= 0) ? e_city : e_eval_sky(e_u, e_y, e_hz, e_sc, e_aspect, e_fd, e_dth, e_sun_u, e_sun_y, false));\n    if ((e_calm < 0.5)) {\n      float e_slant = (e_x + (e_y * 0.180000007));\n      int e_col_id = e_f2i(floor((e_slant + 200.0)));\n      float e_cell_h = 22.0;\n      float e_drop_pos = ((e_y + (e_t * 52.0)) + ((e_h01(e_col_id, 3, 21) * e_cell_h) * 4.0));\n      int e_row_id = e_f2i(floor((e_drop_pos / e_cell_h)));\n      float e_local_y = fract((e_drop_pos / e_cell_h));\n      float e_rh = e_h01(e_col_id, e_row_id, 131);\n      if ((((e_rh > 0.967999995) && (e_local_y < 0.239999995)) && (fract(e_slant) < 0.449999988))) {\n        float e_cdx = ((e_u - e_px) * e_aspect);\n        float e_cdy = ((e_y - (e_py * e_h)) / max(e_sc, 1.0));\n        float e_near_p = (e_pwarm * exp(((-((e_cdx * e_cdx) + (e_cdy * e_cdy))) * 8.0)));\n        if (((e_near_p > 0.180000007) || (e_rh > 0.986000001))) {\n          e_out_c = e_lit(((e_near_p > 0.180000007) ? 14 : 10), e_f2i(clamp((52.0 + (e_near_p * 42.0)), 0.0, 100.0)));\n        }\n      }\n    }\n    return e_out_c;\n  }\n  float e_v_water = clamp(((e_y - e_hz) / max((e_h - e_hz), 1.0)), 0.0, 1.0);\n  float e_persp = (1.0 / (e_v_water + 0.129999995));\n  float e_wt = (e_t * ((e_calm > 0.5) ? 0.319999993 : 1.04999995));\n  float e_wx = ((((e_u - 0.5) * e_aspect) * e_persp) * 2.0999999);\n  float e_wy = (e_persp * 1.45000005);\n  float e_w1 = sin((((e_wy * 3.4000001) - (e_wt * 1.54999995)) + (1.25 * sin(((e_wx * 1.29999995) + (e_wt * 0.449999988))))));\n  float e_w2 = sin((((e_wx * 2.5) + (e_wt * 1.04999995)) + (1.04999995 * sin(((e_wy * 2.4000001) - (e_wt * 0.720000029))))));\n  float e_wave = ((e_w1 * 0.600000024) + (e_w2 * 0.400000006));\n  float e_uv_y = (e_y / e_h);\n  float e_imp = (((e_one_ripple(e_u, e_uv_y, e_r1x, e_r1y, e_r1t, e_aspect) + e_one_ripple(e_u, e_uv_y, e_r2x, e_r2y, e_r2t, e_aspect)) + e_one_ripple(e_u, e_uv_y, e_r3x, e_r3y, e_r3t, e_aspect)) + e_one_ripple(e_u, e_uv_y, e_r4x, e_r4y, e_r4t, e_aspect));\n  float e_wdx = ((e_u - e_px) * e_aspect);\n  float e_wdy = ((e_uv_y - e_py) * 3.20000005);\n  float e_wd = sqrt(((e_wdx * e_wdx) + (e_wdy * e_wdy)));\n  float e_wake = ((e_pwarm * exp(((-e_wd) * 9.0))) * sin(((e_wd * 58.0) - (e_t * 4.80000019))));\n  e_wave += ((e_imp * 1.54999995) + (e_wake * 0.800000012));\n  float e_bend = (e_wave * (0.00499999989 + (e_v_water * 0.0219999999)));\n  float e_ry = (e_hz - ((e_y - e_hz) * (0.899999976 + (e_wave * 0.0250000004))));\n  float e_ru = (e_u + e_bend);\n  int e_r_city = e_eval_city(e_ru, e_ry, e_hz, e_sc, e_aspect, e_sun_u, true);\n  int e_r_px = ((e_r_city >= 0) ? e_r_city : e_eval_sky(e_ru, e_ry, e_hz, e_sc, e_aspect, e_fd, e_dth, e_sun_u, e_sun_y, true));\n  int e_r_col = (e_r_px & 15);\n  float e_r_br = float((((e_r_px >> (8 & 31)) & 127) - 1));\n  float e_refl_strength = clamp(((0.839999974 - (e_v_water * 0.239999995)) + (e_wave * 0.140000001)), 0.360000014, 0.959999979);\n  float e_trough_dip = clamp((0.819999993 + (e_wave * 0.180000007)), 0.560000002, 1.08000004);\n  int e_col = ((e_refl_strength > 0.419999987) ? e_r_col : ((e_wave < (-0.150000006)) ? 12 : 11));\n  float e_br = (mix((22.0 + ((1.0 - e_v_water) * 24.0)), (e_r_br * 0.879999995), e_refl_strength) * e_trough_dip);\n  float e_sun_col_d = (abs((e_u - e_sun_u)) * e_aspect);\n  float e_spread = (0.0799999982 + (e_v_water * 0.280000001));\n  float e_in_col = exp(((-(e_sun_col_d * e_sun_col_d)) / max(((e_spread * e_spread) * 0.550000012), 0.00100000005)));\n  float e_sparkle_n = e_noise2(((e_wx * 2.20000005) + (e_t * 0.400000006)), ((e_wy * 3.79999995) - (e_t * 0.699999988)));\n  float e_crest_line = ((e_in_col * (0.449999988 + (e_wave * 0.649999976))) * (0.550000012 + (e_sparkle_n * 0.75)));\n  if ((e_crest_line > 0.519999981)) {\n    float e_ribbon = fract(((e_wy * 1.39999998) - (e_t * 0.600000024)));\n    if (((e_v_water < 0.219999999) || (e_ribbon < (0.519999981 + ((e_crest_line - 0.519999981) * 0.400000006))))) {\n      e_col = ((e_crest_line > 0.939999998) ? 10 : ((e_crest_line > 0.720000029) ? 9 : 8));\n      e_br = clamp((76.0 + (e_crest_line * 24.0)), 0.0, 100.0);\n    }\n  }\n  float e_ring_glow = ((abs(e_imp) * 0.920000017) + (abs(e_wake) * 0.479999989));\n  if ((e_ring_glow > 0.319999993)) {\n    e_col = ((e_ring_glow > 0.680000007) ? 10 : 14);\n    e_br = clamp((64.0 + (e_ring_glow * 36.0)), 0.0, 100.0);\n  }\n  float e_shore_h = (0.0160000008 + (0.00600000005 * sin(((e_t * 1.0) + (e_u * 16.0)))));\n  if ((e_v_water < e_shore_h)) {\n    e_col = ((e_v_water < (e_shore_h * 0.419999987)) ? 14 : 13);\n    e_br = (50.0 + ((1.0 - (e_v_water / max(e_shore_h, 0.00100000005))) * 22.0));\n  }\n  if ((e_v_water > 0.800000012)) {\n    float e_bf = ((e_v_water - 0.800000012) / 0.200000003);\n    e_br = (e_br * (1.0 - (e_bf * 0.419999987)));\n  }\n  return e_lit(e_col, e_f2i(clamp(e_br, 10.0, 100.0)));\n  return 0;\n}\nvoid main() {\n  ivec2 p = ivec2(gl_FragCoord.xy);\n  int fb = 16, hu = 0;\n  if (u_fuse != 0) { fb = int(texelFetch(u_fb, p, 0).r * 255.0 + 0.5); if (u_away != 0) hu = int(texelFetch(u_hu, p, 0).r * 255.0 + 0.5); }\n  bool over = fb < 16;\n  int idx = fb, d16 = 65535, sidx = 0; float lvl = 255.0, slvl = 255.0;\n  if (!over || hu >= 16) {\n    float e_px = floor(gl_FragCoord.x) + u_view.x, e_py = floor(gl_FragCoord.y) + u_view.y;\n    int v = e_noir_dusk(e_px, e_py);\n    if (v < 0) {\n      if (u_fuse == 0) { o_col = vec4(16.0 / 255.0, 1.0, 1.0, 1.0); o_idx = vec4(0.0); o_lvl = vec4(0.0); return; }\n      vec4 sn = texelFetch(u_snap, p, 0);\n      sidx = int(sn.r * 255.0 + 0.5); slvl = floor(sn.a * 255.0 + 0.5);\n    } else {\n    int dp = (v >> 16) & 32767, lb = (v >> 8) & 127, c = v & 15;\n    d16 = dp == 0 ? 65535 : dp - 1;\n    sidx = ((c < 8 ? u_pal0 : u_pal1) >> (4 * (c & 7))) & 15; slvl = lb > 0 ? float(lb - 1) : u_view.w;\n    }\n    if (over) { vec4 z = texelFetch(u_dz, p, 0); if (int(z.r * 255.0 + 0.5) + 256 * int(z.a * 255.0 + 0.5) >= d16) over = false; }\n  }\n  if (over) { if (u_plane != 0) lvl = floor(texelFetch(u_lp, p, 0).r * 255.0 + 0.5); }\n  else { idx = sidx; lvl = slvl; }\n  if (u_fuse == 0) { o_col = vec4(float(idx) / 255.0, lvl / 255.0, float(d16 & 255) / 255.0, float(d16 >> 8) / 255.0); o_idx = vec4(0.0); o_lvl = vec4(0.0); return; }\n  o_idx = vec4(float(idx) / 255.0, 0.0, 0.0, 1.0);\n  o_lvl = vec4(lvl / 255.0, 0.0, 0.0, 1.0);\n  o_col = texture(u_lut, vec2((float(idx) + 0.5) / 16.0, ((lvl > 100.5 ? u_level : lvl) + 0.5) / 256.0));\n}\n"
};
  if (typeof module === 'object' && module && module.exports) module.exports = data;
  root.EMBER_NOIR_SHADER = data;
})(typeof window !== 'undefined' ? window : globalThis);
