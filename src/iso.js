/* Isometric illustration engine + original café illustration set.
   All artwork is drawn from primitives in this file (no traced assets).
   Works in Node (module.exports) and the browser (window.ISO_SET). */
(function (root) {
  'use strict';

  // ---------- palette ----------
  const K = {
    pine: '#1D6B57', pineDk: '#134A3C', leaf: '#2F8F6B', mint: '#8FD9B8', mintLt: '#CFF1E1',
    grass: '#A3D48E', grassDk: '#7DBB69', cream: '#FFF8EC', coral: '#F2684A', sky: '#7CC3E0',
    blush: '#F4AFA6', mustard: '#E9B65A', espresso: '#5A3A2B', latte: '#C99A6E', navy: '#26324A',
    ink: '#24262C', white: '#FFFFFF', glass: '#BFE6F0', glassDk: '#8CCBDD', stone: '#D9D4CB',
    plum: '#7A4E6E', denim: '#3E5C8A', sand: '#E8D9BF', red: '#D9473B', yellow: '#F6D36B',
  };
  const SKIN = ['#F4CDA8', '#E2A97E', '#B77B55', '#7E4E33'];
  const HAIR = { black: '#231915', brown: '#5B3726', ginger: '#C8562E', blonde: '#E2B04A', dark: '#3B2A21' };

  // ---------- math ----------
  const C = Math.cos(Math.PI / 6), S = 0.5;
  const P = (x, y, z = 0) => [(x - y) * C, (x + y) * S - z];
  const f = (n) => Math.round(n * 100) / 100;
  const pts = (a) => a.map((p) => f(p[0]) + ',' + f(p[1])).join(' ');
  const add = (a, b) => [a[0] + b[0], a[1] + b[1]];

  function shade(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    const t = amt < 0 ? 0 : 255, p = Math.abs(amt);
    r = Math.round((t - r) * p + r); g = Math.round((t - g) * p + g); b = Math.round((t - b) * p + b);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }
  const tone = (c) => (typeof c === 'string' ? { t: shade(c, 0.2), l: c, r: shade(c, -0.2) } : c);

  // ---------- primitives ----------
  const poly = (a, fill, extra = '') => `<polygon points="${pts(a)}" fill="${fill}"${extra}/>`;
  const line = (a, stroke, w, extra = '') =>
    `<polyline points="${pts(a)}" fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
  const circ = (p, r, fill, extra = '') => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(r)}" fill="${fill}"${extra}/>`;
  const ell = (p, rx, ry, fill, extra = '') =>
    `<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(rx)}" ry="${f(ry)}" fill="${fill}"${extra}/>`;
  const g = (body, tr) => `<g${tr ? ` transform="${tr}"` : ''}>${body}</g>`;
  const at = (p, body, s = 1, flip = false) =>
    g(body, `translate(${f(p[0])} ${f(p[1])})${s !== 1 || flip ? ` scale(${flip ? -s : s} ${s})` : ''}`);

  // box: x→screen right-down, y→screen left-down, z up
  function box(x, y, z, w, d, h, c) {
    c = tone(c);
    return (
      poly([P(x, y + d, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x, y + d, z + h)], c.l) +
      poly([P(x + w, y, z), P(x + w, y + d, z), P(x + w, y + d, z + h), P(x + w, y, z + h)], c.r) +
      poly([P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], c.t)
    );
  }
  // flat quads on faces
  const fY = (x, y, z, w, h, fill) => poly([P(x, y, z), P(x + w, y, z), P(x + w, y, z + h), P(x, y, z + h)], fill);
  const fX = (x, y, z, d, h, fill) => poly([P(x, y, z), P(x, y + d, z), P(x, y + d, z + h), P(x, y, z + h)], fill);
  const fZ = (x, y, z, w, d, fill) => poly([P(x, y, z), P(x + w, y, z), P(x + w, y + d, z), P(x, y + d, z)], fill);
  // affine transforms that lay 2D artwork onto a face (local x→right, local y→down)
  const onY = (x, y, z) => { const o = P(x, y, z); return `matrix(${f(C)} ${S} 0 1 ${f(o[0])} ${f(o[1])})`; };
  const onX = (x, y, z) => { const o = P(x, y, z); return `matrix(${f(C)} ${-S} 0 1 ${f(o[0])} ${f(o[1])})`; };
  const onZ = (x, y, z) => { const o = P(x, y, z); return `matrix(${f(C)} ${S} ${f(-C)} ${S} ${f(o[0])} ${f(o[1])})`; };
  const text = (str, x, y, size, fill, extra = '') =>
    `<text x="${x}" y="${y}" font-family="Arial Black, Arial, Helvetica, sans-serif" font-weight="900" font-size="${size}" fill="${fill}" letter-spacing="${(size * 0.12).toFixed(2)}"${extra}>${str}</text>`;

  const RX = Math.SQRT2 * C, RY = Math.SQRT2 * S; // circle → ellipse factors
  function cyl(x, y, z, r, h, c) {
    c = tone(c);
    const b = P(x, y, z), t = P(x, y, z + h), rx = r * RX, ry = r * RY;
    const side = `<path d="M${f(b[0] - rx)},${f(t[1])} L${f(b[0] - rx)},${f(b[1])} A${f(rx)},${f(ry)} 0 0 0 ${f(b[0] + rx)},${f(b[1])} L${f(b[0] + rx)},${f(t[1])} Z" fill="${c.r}"/>`;
    const lit = `<path d="M${f(b[0] - rx)},${f(t[1])} L${f(b[0] - rx)},${f(b[1])} A${f(rx)},${f(ry)} 0 0 0 ${f(b[0] - rx * 0.15)},${f(b[1] + ry * 0.99)} L${f(b[0] - rx * 0.15)},${f(t[1] + ry * 0.99)} Z" fill="${c.l}"/>`;
    return side + lit + ell(t, rx, ry, c.t);
  }
  function frustum(x, y, z, r0, r1, h, c, top = true) {
    c = tone(c);
    const b = P(x, y, z), t = P(x, y, z + h);
    const rx0 = r0 * RX, ry0 = r0 * RY, rx1 = r1 * RX, ry1 = r1 * RY;
    let s = `<path d="M${f(t[0] - rx1)},${f(t[1])} L${f(b[0] - rx0)},${f(b[1])} A${f(rx0)},${f(ry0)} 0 0 0 ${f(b[0] + rx0)},${f(b[1])} L${f(t[0] + rx1)},${f(t[1])} A${f(rx1)},${f(ry1)} 0 0 1 ${f(t[0] - rx1)},${f(t[1])} Z" fill="${c.r}"/>`;
    s += `<path d="M${f(t[0] - rx1)},${f(t[1])} L${f(b[0] - rx0)},${f(b[1])} A${f(rx0)},${f(ry0)} 0 0 0 ${f(b[0] - rx0 * 0.12)},${f(b[1] + ry0 * 0.99)} L${f(t[0] - rx1 * 0.12)},${f(t[1] + ry1 * 0.99)} A${f(rx1)},${f(ry1)} 0 0 1 ${f(t[0] - rx1)},${f(t[1])} Z" fill="${c.l}"/>`;
    if (top) s += ell(t, rx1, ry1, c.t);
    return s;
  }
  // circle standing in a vertical plane ('x' = plane runs along x, 'y' = along y)
  function ring(cx, cy, cz, r, plane, n = 40) {
    const a = [];
    for (let i = 0; i < n; i++) {
      const t = (i / n) * Math.PI * 2, u = Math.cos(t) * r, v = Math.sin(t) * r;
      a.push(plane === 'x' ? P(cx + u, cy, cz + v) : P(cx, cy + u, cz + v));
    }
    return a;
  }
  const shadow = (x, y, rx, ry) => ell(P(x, y, 0), rx, ry, '#1E2A26', ' opacity="0.07"');

  // generic placeholder brand mark: roundel with a coffee bean
  function badge(r, bg = K.pine, fg = K.cream) {
    return (
      circ([0, 0], r, bg) + circ([0, 0], r * 0.82, 'none', ` stroke="${fg}" stroke-width="${f(r * 0.08)}"`) +
      ell([0, 0], r * 0.42, r * 0.56, fg, ` transform="rotate(-25)"`) +
      `<path d="M${f(-r * 0.05)},${f(-r * 0.5)} C${f(r * 0.2)},${f(-r * 0.15)} ${f(-r * 0.2)},${f(r * 0.15)} ${f(r * 0.05)},${f(r * 0.5)}" fill="none" stroke="${bg}" stroke-width="${f(r * 0.1)}" stroke-linecap="round" transform="rotate(-25)"/>`
    );
  }

  // ---------- people ----------
  // joints in screen space, feet at y=0, ~118 units tall, facing right
  function fig(o) {
    const J = o.j, skin = o.skin, top = o.top, topDk = shade(top, -0.16);
    const bottom = o.bottom, shin = o.shin || bottom, shoe = o.shoe || K.ink;
    const d = 1;
    let back = '', s = '';
    const leg = (hip, knee, foot, w = 8.5) =>
      line([hip, knee], bottom, w) + line([knee, foot], shin, w - 1) + line([foot, add(foot, [5.5, 0.5])], shoe, 6.5);
    const arm = (sh, el, ha, sleeve, short) =>
      (short ? line([sh, el], sleeve, 6.6) + line([el, ha], skin, 5.2) : line([sh, el, ha], sleeve, 6.6)) +
      circ(ha, 3.1, skin);
    const sh = J.sh, hp = J.hip, hd = J.head, sw = o.sw || 10.5, hw = o.hw || 8.5;
    const shL = add(sh, [-sw + 2.5, 2]), shR = add(sh, [sw - 2.5, 2]);

    // hair behind (long)
    if (o.hair && (o.hairStyle === 'long' || o.hairStyle === 'curly'))
      back += o.hairStyle === 'long'
        ? `<path d="M${f(hd[0] - 9)},${f(hd[1] - 2)} Q${f(hd[0] - 10)},${f(hd[1] + 18)} ${f(hd[0] - 6)},${f(hd[1] + 22)} L${f(hd[0] + 6)},${f(hd[1] + 20)} Q${f(hd[0] + 9)},${f(hd[1] + 10)} ${f(hd[0] + 8)},${f(hd[1] - 2)} Z" fill="${o.hair}"/>`
        : circ(add(hd, [-1, -1]), 12.5, o.hair);

    // back arm & back leg
    s += o.armB ? arm(shL, o.armB[0], o.armB[1], o.sleeve || top, o.shortSleeve) : '';
    s += leg(J.hipB || add(hp, [-3, 0]), J.kneeB, J.footB);
    if (o.skirt) s += poly([add(hp, [-hw - 1, -6]), add(hp, [hw + 1, -6]), add(hp, [hw + 6, 16]), add(hp, [-hw - 5, 16])], o.skirt);
    s += leg(J.hipF || add(hp, [3, 0]), J.kneeF, J.footF);
    if (o.skirt) s += poly([add(hp, [-hw - 1, -6]), add(hp, [hw + 1, -6]), add(hp, [hw + 6, 14]), add(hp, [-hw - 5, 14])], o.skirt);

    // neck + torso
    s += line([add(hd, [0, 6]), add(sh, [0, 2])], skin, 5.5);
    const torso = [add(sh, [-sw, 2]), add(sh, [sw, 2]), add(hp, [hw, 0]), add(hp, [-hw, 0])];
    s += poly(torso, top, ` stroke="${top}" stroke-width="5" stroke-linejoin="round"`);
    s += poly([add(sh, [1, 2]), add(sh, [sw, 2]), add(hp, [hw, 0]), add(hp, [1, 0])], topDk, ` stroke="${topDk}" stroke-width="5" stroke-linejoin="round"`);
    if (o.coat) {
      const L = o.coatLen || 30;
      s += poly([add(sh, [-sw - 1, 1]), add(sh, [-2, 2]), add(hp, [-1, L]), add(hp, [-hw - 6, L])], o.coat, ` stroke="${o.coat}" stroke-width="4" stroke-linejoin="round"`);
      s += poly([add(sh, [3, 2]), add(sh, [sw + 1, 1]), add(hp, [hw + 6, L]), add(hp, [2, L])], shade(o.coat, -0.15), ` stroke="${shade(o.coat, -0.15)}" stroke-width="4" stroke-linejoin="round"`);
    }
    if (o.apron) s += poly([add(sh, [-6, 14]), add(sh, [7, 14]), add(hp, [8, 24]), add(hp, [-7, 24])], o.apron, ` stroke="${o.apron}" stroke-width="3" stroke-linejoin="round"`) + line([add(sh, [-6, 14]), add(sh, [-4, 2])], o.apron, 2) + line([add(sh, [7, 14]), add(sh, [5, 2])], o.apron, 2);
    if (o.tie) s += poly([add(sh, [-1.5, 3]), add(sh, [1.5, 3]), add(sh, [2.5, 22]), add(sh, [0, 26]), add(sh, [-2.5, 22])], o.tie) + poly([add(sh, [-5, 1]), add(sh, [0, 1]), add(sh, [-1, 9])], K.white) + poly([add(sh, [0, 1]), add(sh, [5, 1]), add(sh, [1, 9])], K.white);
    if (o.bagStrap) s += line([add(sh, [-sw + 3, 1]), add(hp, [hw, -4])], o.bagStrap, 2.2);
    if (o.backpack) s = poly([add(sh, [-sw - 6, 4]), add(sh, [-sw + 2, 3]), add(hp, [-hw + 1, -6]), add(hp, [-hw - 7, -8])], o.backpack, ` stroke="${o.backpack}" stroke-width="5" stroke-linejoin="round"`) + s;

    // head + hair
    let h = '';
    const st = o.hairStyle;
    if (o.hair && st !== 'none') {
      if (st === 'curly') h += circ(hd, 8.6, skin) + circ(add(hd, [-2, -5]), 7.8, o.hair) + circ(add(hd, [-6, -1]), 6, o.hair);
      else {
        h += circ(add(hd, [-1.2, -1.6]), 9.3, o.hair);
        h += `<path d="M${f(hd[0] - 1)},${f(hd[1] - 3)} Q${f(hd[0] + 9)},${f(hd[1] - 5)} ${f(hd[0] + 8.5)},${f(hd[1] + 2)} Q${f(hd[0] + 8)},${f(hd[1] + 9)} ${f(hd[0] + 1)},${f(hd[1] + 8.5)} Q${f(hd[0] - 4)},${f(hd[1] + 8)} ${f(hd[0] - 4)},${f(hd[1] + 3)} Z" fill="${skin}"/>`;
        if (st === 'bun') h += circ(add(hd, [-5, -10]), 4.8, o.hair);
        if (st === 'pony') h += `<path d="M${f(hd[0] - 8)},${f(hd[1] - 3)} q-9,4 -7,16 q5,-4 9,-11 Z" fill="${o.hair}"/>`;
      }
      h += circ(add(hd, [-1.8, 1.5]), 1.9, shade(skin, -0.12));
    } else h += circ(hd, 8.6, skin);
    if (o.glasses) h += line([add(hd, [3, 0]), add(hd, [8.5, 0])], K.ink, 1.6);
    if (o.cap) h += `<path d="M${f(hd[0] - 9)},${f(hd[1] - 1)} A9,9 0 0 1 ${f(hd[0] + 9)},${f(hd[1] - 1)} L${f(hd[0] + 14)},${f(hd[1])} Z" fill="${o.cap}"/>`;

    // front arm
    const fa = o.armF ? arm(shR, o.armF[0], o.armF[1], o.sleeve || top, o.shortSleeve) : '';
    return back + s + h + fa + (o.after || '');
  }

  // little held items (screen space, at hand point)
  const handCup = (p, lid = K.white, band = K.pine) =>
    poly([add(p, [-3.2, -9]), add(p, [3.2, -9]), add(p, [2.4, 1]), add(p, [-2.4, 1])], K.white) +
    poly([add(p, [-2.9, -5.5]), add(p, [2.9, -5.5]), add(p, [2.7, -2.5]), add(p, [-2.7, -2.5])], band) +
    `<rect x="${f(p[0] - 4)}" y="${f(p[1] - 11)}" width="8" height="2.4" rx="1" fill="${shade(lid, -0.08)}"/>`;
  const handIced = (p, drink = K.latte) =>
    poly([add(p, [-3.6, -11]), add(p, [3.6, -11]), add(p, [2.6, 1]), add(p, [-2.6, 1])], K.glass) +
    poly([add(p, [-3.3, -7]), add(p, [3.3, -7]), add(p, [2.6, 1]), add(p, [-2.6, 1])], drink) +
    `<path d="M${f(p[0] - 4)},${f(p[1] - 11)} q4,-6 8,0 Z" fill="${K.white}"/>` + line([add(p, [1, -14]), add(p, [3, -21])], K.pine, 1.8);
  const handPhone = (p, rot = 0) => `<rect x="${f(p[0] - 3)}" y="${f(p[1] - 10)}" width="6" height="11" rx="1.4" fill="${K.ink}" transform="rotate(${rot} ${f(p[0])} ${f(p[1])})"/>`;

  // pose library (feet at 0,0, facing right)
  const POSE = {
    walk: { hip: [0, -55], kneeF: [7, -30], footF: [11, -3], kneeB: [-6, -30], footB: [-12, -3], sh: [1, -92], head: [2, -108] },
    stride: { hip: [0, -54], kneeF: [9, -30], footF: [15, -4], kneeB: [-8, -28], footB: [-15, -6], sh: [2, -91], head: [3, -107] },
    stand: { hip: [0, -56], kneeF: [4, -29], footF: [5, -2], kneeB: [-4, -29], footB: [-6, -3], sh: [0, -93], head: [0, -109] },
    sit: { hip: [-2, -44], kneeF: [16, -45], footF: [17, -3], kneeB: [13, -47], footB: [12, -5], sh: [-3, -81], head: [-2, -97] },
  };

  // ---------- reusable scenery ----------
  function roundTable(x, y, r = 22, h = 44) {
    return shadow(x, y, r * 1.1, r * 0.6) + cyl(x, y, 0, r * 0.45, 3, K.pineDk) + cyl(x, y, 3, 2.4, h - 3, K.pineDk) + cyl(x, y, h, r, 3.5, K.pine);
  }
  function chair(x, y, face = 'x', col = K.pine) {
    // face: direction the sitter looks ('x' = toward +x, '-y' = toward -y)
    let s = '';
    const legs = [[0, 0], [16, 0], [0, 16], [16, 16]];
    legs.forEach(([a, b]) => (s += box(x + a, y + b, 0, 2.4, 2.4, 34, shade(col, -0.25))));
    if (face === 'x') s = box(x - 1, y, 34, 3, 18.4, 30, col) + s; // back on -x side
    else if (face === '-x') s = box(x + 16, y, 34, 3, 18.4, 30, col) + s;
    else s = box(x, y + 16, 34, 18.4, 3, 30, col) + s;
    s += box(x, y, 34, 18.4, 18.4, 3, col);
    return s;
  }
  function stool(x, y, h = 56) {
    return cyl(x, y, 0, 8, 2, K.pineDk) + cyl(x, y, 2, 1.8, h - 2, K.pineDk) + line([P(x - 5, y, 22), P(x + 5, y, 22)], K.pineDk, 1.6) + cyl(x, y, h, 9, 3.5, K.pine);
  }
  function laptop(x, y, z, face = 'x') {
    if (face === 'x')
      return box(x, y, z, 14, 20, 1.6, '#C9CED6') + poly([P(x, y, z + 1.6), P(x, y + 20, z + 1.6), P(x - 4, y + 20, z + 15), P(x - 4, y, z + 15)], '#9AA2AE') + poly([P(x - 0.6, y + 1.5, z + 3), P(x - 0.6, y + 18.5, z + 3), P(x - 3.4, y + 18.5, z + 13.5), P(x - 3.4, y + 1.5, z + 13.5)], K.mintLt);
    return box(x, y, z, 20, 14, 1.6, '#C9CED6') + poly([P(x, y + 14, z + 1.6), P(x + 20, y + 14, z + 1.6), P(x + 20, y + 18, z + 15), P(x, y + 18, z + 15)], '#9AA2AE');
  }
  function cupOn(x, y, z, col = K.white, band = K.pine) {
    return frustum(x, y, z, 2.6, 3.2, 8, col) + frustum(x, y, z + 3, 2.9, 3.05, 2.5, band, false) + cyl(x, y, z + 8, 3.5, 1.4, shade(col, -0.05));
  }
  function plantPot(x, y, s = 1) {
    let o = frustum(x, y, 0, 9 * s, 12 * s, 18 * s, K.pine) + ell(P(x, y, 18 * s), 12 * s * RX * 0.85, 12 * s * RY * 0.85, K.espresso);
    const base = P(x, y, 17 * s);
    const leaves = [[-70, 30, K.leaf], [-40, 36, K.pine], [-15, 42, K.leaf], [10, 40, K.pine], [35, 36, K.leaf], [62, 30, K.pine], [-55, 26, K.pine], [50, 28, K.leaf], [-2, 30, K.leaf]];
    leaves.forEach(([a, L, c]) => {
      const l = L * s, w = 5.5 * s;
      o += `<path d="M0,0 Q${f(w)},${f(-l * 0.5)} 0,${f(-l)} Q${f(-w)},${f(-l * 0.5)} 0,0 Z" fill="${c}" transform="translate(${f(base[0])} ${f(base[1])}) rotate(${a})"/>`;
      o += `<path d="M0,0 L0,${f(-l * 0.9)}" stroke="${shade(c, -0.25)}" stroke-width="${f(0.8 * s)}" transform="translate(${f(base[0])} ${f(base[1])}) rotate(${a})"/>`;
    });
    return o;
  }
  function cone(x, y, z, r, h, col = K.leaf) {
    return frustum(x, y, z, r, 0.01, h, col, false) + cyl(x, y, z - 4, 1.4, 4, K.espresso);
  }
  function awning(x, y, z, w, depth, cols, n = 6) {
    // stripes on a slanted canopy attached to plane y (left-front face), sticking out +y
    let s = '';
    const sw = w / n;
    for (let i = 0; i < n; i++) {
      const c = cols[i % 2];
      s += poly([P(x + i * sw, y, z), P(x + (i + 1) * sw, y, z), P(x + (i + 1) * sw, y + depth, z - 10), P(x + i * sw, y + depth, z - 10)], c);
      s += `<path d="M${pts([P(x + i * sw, y + depth, z - 10)])} ${pts([P(x + (i + 1) * sw, y + depth, z - 10)])}" stroke="none"/>`;
      const a = P(x + i * sw, y + depth, z - 10), b = P(x + (i + 1) * sw, y + depth, z - 10), m = P(x + (i + 0.5) * sw, y + depth, z - 15);
      s += `<path d="M${f(a[0])},${f(a[1])} Q${f(m[0])},${f(m[1] + 6)} ${f(b[0])},${f(b[1])} Z" fill="${shade(c, -0.12)}"/>`;
    }
    return s;
  }
  function wheelX(cx, cy, cz, r, tire = K.ink, hub = '#C9CED6') {
    return poly(ring(cx, cy, cz, r, 'x'), tire) + poly(ring(cx, cy, cz, r * 0.5, 'x'), hub) + poly(ring(cx, cy, cz, r * 0.18, 'x'), shade(hub, -0.3));
  }
  function wheelY(cx, cy, cz, r, tire = K.ink, hub = '#C9CED6') {
    return poly(ring(cx, cy, cz, r, 'y'), tire) + poly(ring(cx, cy, cz, r * 0.5, 'y'), hub);
  }

  // ---------- vehicles ----------
  function car(col, opts = {}) {
    const L = 112, W = 50, c = tone(col), glass = K.glass;
    let s = shadow(L / 2, W / 2, 62, 22);
    s += wheelX(24, 2, 12, 12) + wheelX(88, 2, 12, 12); // far side
    // lower body
    s += box(0, 0, 9, L, W, 22, c);
    // hood/trunk line
    s += line([P(L, 6, 31), P(L, W - 6, 31)], c.r, 0.8);
    // cabin
    const z0 = 31, z1 = 52, xa = 24, xb = 88, xc = 34, xd = 76, y0 = 4, y1 = W - 4;
    s += poly([P(xa, y1, z0), P(xb, y1, z0), P(xd, y1, z1), P(xc, y1, z1)], c.l); // side
    s += poly([P(xa + 5, y1, z0 + 2), P(xa + 30, y1, z0 + 2), P(xa + 30, y1, z1 - 3), P(xc + 2, y1, z1 - 3)], glass);
    s += poly([P(xa + 34, y1, z0 + 2), P(xb - 6, y1, z0 + 2), P(xd - 1, y1, z1 - 3), P(xa + 34, y1, z1 - 3)], glass);
    s += poly([P(xb, y0, z0), P(xb, y1, z0), P(xd, y1, z1), P(xd, y0, z1)], glass); // windshield
    s += poly([P(xb - 1, y0 + 3, z0 + 1), P(xb - 1, y0 + 14, z0 + 1), P(xd + 1, y0 + 8, z1 - 1), P(xd + 1, y0 + 3, z1 - 1)], K.white, ' opacity="0.55"');
    s += poly([P(xc, y0, z1), P(xd, y0, z1), P(xd, y1, z1), P(xc, y1, z1)], c.t); // roof
    if (opts.rack) s += box(xc + 6, y0 + 4, z1, 30, 3, 3, K.ink) + box(xc + 6, y1 - 7, z1, 30, 3, 3, K.ink);
    // details
    s += fY(L - 4, W, 13, 3, 6, K.yellow) + fX(L, 4, 21, 9, 5, K.yellow) + fX(L, W - 13, 21, 9, 5, K.yellow);
    s += fX(L, 10, 11, W - 20, 6, shade(col, -0.35));
    s += fY(0, W, 10, L, 3, shade(col, -0.35));
    s += line([P(56, W, 15), P(56, W, 30)], c.r, 0.8) + line([P(46, W, 26), P(50, W, 26)], shade(col, -0.4), 1.6) + line([P(68, W, 26), P(72, W, 26)], shade(col, -0.4), 1.6);
    s += wheelX(24, W, 12, 12) + wheelX(88, W, 12, 12);
    return s;
  }

  function bike(frame, flip) {
    // bike runs along x; wheels in x-z plane
    const r = 17, A = [0, 0, r], B = [50, 0, r], BB = [21, 0, 15], SE = [15, 0, 44], HD = [44, 0, 42], HB = [41, 0, 52];
    const Pv = (v) => P(v[0], v[1], v[2]);
    let s = shadow(25, 0, 50, 14);
    s += poly(ring(A[0], 0, r, r, 'x'), 'none', ` stroke="${K.ink}" stroke-width="3.4"`);
    s += poly(ring(B[0], 0, r, r, 'x'), 'none', ` stroke="${K.ink}" stroke-width="3.4"`);
    s += poly(ring(A[0], 0, r, r - 3, 'x'), 'none', ` stroke="#9AA2AE" stroke-width="0.5"`);
    s += poly(ring(B[0], 0, r, r - 3, 'x'), 'none', ` stroke="#9AA2AE" stroke-width="0.5"`);
    s += line([Pv(A), Pv(BB), Pv(SE), Pv(A)], frame, 2.6) + line([Pv(BB), Pv(HD), Pv(B)], frame, 2.6) + line([Pv(SE), Pv(HD)], frame, 2.6) + line([Pv(HD), Pv(HB)], frame, 2.6);
    s += line([P(HB[0] - 1, -7, HB[2]), P(HB[0] + 1, 7, HB[2])], K.ink, 2.4);
    s += line([P(SE[0] - 4, 0, SE[2] + 3), P(SE[0] + 5, 0, SE[2] + 3)], K.ink, 3.6);
    s += line([P(BB[0] - 6, 0, BB[2] + 4), P(BB[0] + 6, 0, BB[2] - 4)], '#9AA2AE', 1.8);
    s += line([P(A[0] - 10, 0, r + 6), P(A[0] + 9, 0, r + 9)], frame, 2) ;
    return { s, hip: P(SE[0] + 1, 0, SE[2] + 7), hands: P(HB[0], 4, HB[2]), handsB: P(HB[0], -4, HB[2]), pedF: P(BB[0] + 6, 0, BB[2] - 4), pedB: P(BB[0] - 6, 0, BB[2] + 4) };
  }

  function rider(b, o) {
    const hip = b.hip;
    const kneeF = add(hip, [13, 10]), kneeB = add(hip, [11, 1]);
    const sh = add(hip, [10, -34]), head = add(sh, [5, -15]);
    const j = { hip, kneeF, footF: add(b.pedF, [-2, -2]), kneeB, footB: add(b.pedB, [-2, -2]), sh, head };
    const elbF = add(sh, [9, 12]), elbB = add(sh, [6, 10]);
    return fig(Object.assign({}, o, { j, armF: [elbF, b.hands], armB: [elbB, b.handsB] }));
  }

  // ---------- the set ----------
  const ILL = [];
  const def = (id, name, cat, tags, draw) => ILL.push({ id, name, cat, tags, draw });

  // 1 Executive walking with coffee
  def('ejecutivo-cafe', 'Ejecutivo con café', 'Personas', 'traje oficina caminar hombre', () => {
    const j = POSE.walk;
    return shadow(0, 0, 20, 8) + fig({ j, skin: SKIN[1], hair: HAIR.brown, hairStyle: 'short', top: K.navy, bottom: K.navy, shoe: K.espresso, tie: K.red, sw: 11.5,
      armB: [[-12, -74], [-15, -60]], armF: [[14, -77], [17, -68]], after: handCup([17, -68]) });
  });
  // 2 Woman standing, back view with tote
  def('mujer-espera', 'Mujer esperando', 'Personas', 'mujer parada cartera espera', () => {
    const j = POSE.stand;
    return shadow(0, 0, 16, 7) + fig({ j, skin: SKIN[3], hair: HAIR.black, hairStyle: 'curly', top: K.mustard, bottom: K.sand, shoe: K.coral, bagStrap: K.espresso,
      armB: [[-11, -76], [-12, -62]], armF: [[11, -76], [13, -62]],
      after: `<rect x="7" y="-62" width="13" height="10" rx="2.5" fill="${K.espresso}"/>` });
  });
  // 3 Coffee bar with barista and menu boards
  def('barra-barista', 'Barra con barista', 'Lugares', 'mostrador caja menú barista tienda', () => {
    let s = shadow(64, 30, 92, 30);
    // menu boards hanging
    s += line([P(30, 0, 150), P(30, 0, 128)], K.ink, 1.2) + line([P(95, 0, 150), P(95, 0, 128)], K.ink, 1.2);
    s += box(14, -2, 104, 34, 3, 26, K.pineDk) + fY(17, 1, 107, 28, 20, K.mint);
    s += box(52, -2, 104, 56, 3, 26, K.pineDk) + fY(55, 1, 107, 50, 20, K.mint);
    for (let i = 0; i < 3; i++) { s += line([P(19, 1, 122 - i * 6), P(36, 1, 122 - i * 6)], K.pine, 1.4); s += line([P(58, 1, 122 - i * 6), P(88, 1, 122 - i * 6)], K.pine, 1.4); s += line([P(94, 1, 122 - i * 6), P(101, 1, 122 - i * 6)], K.pineDk, 1.4); }
    // back shelf
    s += box(10, -14, 0, 110, 10, 58, '#E9E4DA') + box(10, -14, 58, 110, 10, 2, K.pine);
    s += cupOn(30, -9, 60) + cupOn(40, -9, 60) + cupOn(50, -9, 60);
    // barista behind counter
    s += at(P(60, 10, 0), fig({ j: POSE.stand, skin: SKIN[0], hair: HAIR.ginger, hairStyle: 'bun', top: K.ink, bottom: K.ink, apron: K.pine,
      armB: [[-11, -74], [-6, -64]], armF: [[13, -76], [18, -70]], after: handCup([18, -70]) }), 1);
    // counter
    s += box(0, 22, 0, 126, 32, 44, K.pine) + box(-2, 20, 44, 130, 36, 4, K.pineDk);
    s += fY(4, 54, 4, 118, 2, K.pineDk);
    s += g(badge(9), onY(63, 54.1, 30));
    // register + machine + pastry case
    s += box(8, 28, 48, 18, 16, 10, K.ink) + poly([P(8, 28, 58), P(26, 28, 58), P(26, 34, 70), P(8, 34, 70)], '#3B4049') + fZ(10, 30, 58.2, 14, 4, K.mint);
    s += box(92, 26, 48, 26, 20, 18, '#C9CED6') + box(92, 26, 66, 26, 20, 2, K.ink) + cupOn(100, 40, 48) + cupOn(110, 40, 48, K.white, K.coral);
    s += box(40, 28, 48, 36, 22, 14, K.glass) + box(42, 30, 50, 10, 18, 4, K.latte) + box(56, 30, 50, 10, 18, 4, K.mustard) + box(40, 28, 62, 36, 22, 1.5, '#E9F6FA');
    return s;
  });
  // 4 Coral car
  def('auto-coral', 'Auto coral', 'Vehículos', 'carro auto calle coral', () => car(K.coral));
  // 5 Street lamp
  def('farol', 'Farol', 'Mobiliario', 'poste luz calle', () => {
    let s = shadow(0, 0, 14, 6) + frustum(0, 0, 0, 7, 4, 10, K.pineDk) + cyl(0, 0, 10, 2.4, 110, K.pine);
    s += cyl(0, 0, 118, 4, 3, K.pineDk) + frustum(0, 0, 121, 6, 3, 9, K.mintLt) + cyl(0, 0, 130, 7, 3, K.pineDk) + frustum(0, 0, 133, 5, 0.5, 6, K.pineDk);
    s += line([P(0, 0, 100), P(0, 6, 92)], K.pineDk, 1.6);
    return s;
  });
  // 6 Garden kiosk with sign
  def('kiosco-jardin', 'Kiosco en jardín', 'Lugares', 'tienda café parque pasto cerca', () => {
    let s = box(-10, -10, -6, 150, 120, 6, { t: K.grass, l: K.grassDk, r: shade(K.grassDk, -0.15) });
    s += fZ(56, 72, 0.01, 18, 38, K.stone);
    s += cone(10, 10, 4, 7, 26) + cone(25, 4, 4, 6, 22, K.pine);
    s += box(36, 16, 0, 64, 56, 48, K.pine);
    // windows & door
    s += fY(42, 72, 8, 20, 26, K.glassDk) + fY(43.5, 72, 9.5, 17, 23, K.glass) + fY(68, 72, 0, 14, 34, K.pineDk) + fY(69.5, 72, 1.5, 11, 31, K.glassDk);
    s += fX(100, 22, 10, 44, 24, K.glassDk) + fX(100, 24, 12, 40, 20, K.glass);
    s += fX(100, 22, 20, 44, 2, K.pineDk);
    s += line([P(100, 44, 12), P(100, 44, 32)], K.pineDk, 1);
    // roof
    s += box(30, 10, 48, 76, 68, 6, K.pineDk) + box(36, 16, 54, 64, 56, 10, K.pine) + fY(38, 72, 56, 60, 6, K.pineDk);
    s += g(text('CAFÉ', 0, 0, 7.5, K.cream, ' text-anchor="middle"'), onY(68, 72.1, 56.2));
    // round sign on roof
    s += line([P(68, 44, 64), P(68, 44, 76)], K.pineDk, 3);
    s += at(P(68, 44, 92), badge(17));
    // fence
    for (let i = 0; i <= 7; i++) s += box(108, 10 + i * 13, 0, 2.5, 2.5, 14, K.pineDk);
    s += box(108, 10, 9, 2.5, 93, 2, K.pine) + box(108, 10, 13, 2.5, 93, 2, K.pine);
    s += plantPot(122, 96, 0.5) + cone(126, 20, 4, 6, 24) + cone(14, 96, 4, 6, 20, K.pine);
    // tiny customer
    s += at(P(80, 92, 0), fig({ j: POSE.stand, skin: SKIN[2], hair: HAIR.dark, hairStyle: 'short', top: K.coral, bottom: K.denim, armB: [[-11, -76], [-12, -62]], armF: [[12, -76], [16, -82]] }), 0.42, true);
    return s;
  });
  // 7 Hand holding phone with app
  def('mano-app', 'Mano con app', 'Objetos', 'celular app pedido móvil mano', () => {
    const sk = SKIN[2], skDk = shade(sk, -0.15);
    let s = '';
    s += `<path d="M-30,70 L-16,22 L14,24 L18,70 Z" fill="${K.mustard}"/>` + `<rect x="-22" y="18" width="34" height="8" rx="3" fill="${K.coral}"/>`;
    s += `<path d="M-20,22 C-26,0 -26,-20 -18,-30 L14,-30 C20,-14 20,6 12,22 Z" fill="${sk}"/>`;
    s += `<g transform="rotate(-10)">` +
      `<rect x="-26" y="-92" width="44" height="84" rx="8" fill="${K.ink}"/>` +
      `<rect x="-22" y="-86" width="36" height="72" rx="4" fill="${K.mintLt}"/>` +
      `<rect x="-22" y="-86" width="36" height="14" rx="4" fill="${K.pine}"/>` +
      `<g transform="translate(-4 -54)">${badge(9, K.pine, K.cream)}</g>` +
      `<rect x="-17" y="-38" width="26" height="3" rx="1.5" fill="${K.pine}" opacity=".5"/>` +
      `<rect x="-13" y="-32" width="18" height="3" rx="1.5" fill="${K.pine}" opacity=".35"/>` +
      `<rect x="-17" y="-25" width="26" height="7" rx="3.5" fill="${K.coral}"/></g>`;
    // fingers wrapping left
    [[-34, -66], [-35, -54], [-35, -42], [-33, -30]].forEach(([x, y]) => (s += `<rect x="${x}" y="${y}" width="16" height="10" rx="5" fill="${sk}"/>` + `<rect x="${x}" y="${y + 7}" width="10" height="3" rx="1.5" fill="${skDk}" opacity=".5"/>`));
    // thumb tapping on right side
    s += `<path d="M12,-10 C24,-18 26,-40 18,-52 C14,-56 9,-52 11,-46 C14,-36 10,-26 4,-20 Z" fill="${sk}"/>`;
    s += `<path d="M14,-52 q3,-2 5,1" stroke="${skDk}" stroke-width="1.4" fill="none"/>`;
    return s;
  });
  // 8 Pickup route on map
  def('ruta-recojo', 'Ruta de recojo', 'Objetos', 'mapa ruta camino ubicación pin', () => {
    let s = '';
    const W = K.white;
    // streets
    s += line([P(0, 40), P(140, 40)], '#E6E1D8', 10) + line([P(70, -20), P(70, 110)], '#E6E1D8', 10) + line([P(20, 90), P(120, 90)], '#E6E1D8', 8);
    s += line([P(0, 40), P(140, 40)], W, 6) + line([P(70, -20), P(70, 110)], W, 6) + line([P(20, 90), P(120, 90)], W, 4.5);
    // route
    const route = [P(130, 90), P(70, 90), P(70, 40), P(20, 40), P(20, 0)];
    s += line(route, K.coral, 1.8, ' stroke-dasharray="1 5"');
    s += circ(P(130, 90), 4, K.coral) + circ(P(130, 90), 1.6, W);
    // pin
    const p = P(20, 0, 0);
    s += ell(p, 6, 3, '#000', ' opacity=".12"');
    s += `<path d="M${f(p[0])},${f(p[1])} C${f(p[0] - 4)},${f(p[1] - 10)} ${f(p[0] - 11)},${f(p[1] - 15)} ${f(p[0] - 11)},${f(p[1] - 22)} A11,11 0 1 1 ${f(p[0] + 11)},${f(p[1] - 22)} C${f(p[0] + 11)},${f(p[1] - 15)} ${f(p[0] + 4)},${f(p[1] - 10)} ${f(p[0])},${f(p[1])} Z" fill="${K.coral}"/>`;
    s += circ([p[0], p[1] - 22], 4.5, W);
    return s;
  });
  // 9 Corner store with location pin
  def('tienda-pin', 'Tienda con ubicación', 'Lugares', 'local tienda café pin mapa', () => {
    let s = shadow(45, 40, 70, 26);
    s += box(0, 0, 0, 90, 72, 70, K.pine);
    s += fY(8, 72, 0, 22, 40, K.pineDk) + fY(10, 72, 2, 18, 36, K.glassDk) + fY(36, 72, 8, 46, 30, K.pineDk) + fY(38, 72, 10, 42, 26, K.glass) + line([P(59, 72, 10), P(59, 72, 36)], K.pineDk, 1.2);
    s += awning(6, 72, 50, 78, 12, [K.cream, K.coral], 8);
    s += fX(90, 10, 10, 50, 30, K.pineDk) + fX(90, 12, 12, 46, 26, K.glassDk);
    s += box(-3, -3, 70, 96, 78, 6, K.pineDk);
    s += box(4, 4, 76, 82, 64, 4, K.pine);
    s += g(text('CAFÉ', 0, 0, 10, K.cream, ' text-anchor="middle"'), onY(45, 72.1, 54));
    s += g(badge(11), onX(90.1, 36, 50));
    // pin
    const p = P(45, 36, 92);
    s += ell(P(45, 36, 80), 8, 4, '#000', ' opacity=".15"');
    s += `<path d="M${f(p[0])},${f(p[1])} C${f(p[0] - 5)},${f(p[1] - 12)} ${f(p[0] - 14)},${f(p[1] - 18)} ${f(p[0] - 14)},${f(p[1] - 27)} A14,14 0 1 1 ${f(p[0] + 14)},${f(p[1] - 27)} C${f(p[0] + 14)},${f(p[1] - 18)} ${f(p[0] + 5)},${f(p[1] - 12)} ${f(p[0])},${f(p[1])} Z" fill="${K.mustard}"/>`;
    s += circ([p[0], p[1] - 27], 6, K.cream);
    return s;
  });
  // 10 Woman at round table
  def('mujer-mesa', 'Mujer en la mesa', 'Personas', 'sentada mesa bebida cafetería', () => {
    let s = chair(-8, 4, 'x');
    s += at(P(2, 14, 0), fig({ j: POSE.sit, skin: SKIN[1], hair: HAIR.black, hairStyle: 'long', top: K.coral, bottom: K.coral, skirt: K.coral, shin: SKIN[1], shoe: K.ink,
      armB: [[4, -66], [14, -62]], armF: [[6, -64], [17, -64]] }));
    s += roundTable(42, 14, 22);
    s += cupOn(38, 14, 47.5, K.white, K.pine);
    return s;
  });
  // 11 Man with laptop at table
  def('hombre-laptop', 'Hombre con laptop', 'Personas', 'trabajo laptop mesa sentado', () => {
    let s = roundTable(0, 0, 24);
    s += laptop(-6, -10, 47.5, 'x') + cupOn(-10, 12, 47.5);
    s += chair(18, -9, 'none');
    s += at(P(28, 1, 0), fig({ j: POSE.sit, skin: SKIN[0], hair: HAIR.dark, hairStyle: 'short', top: K.navy, bottom: '#8A98A8',
      armB: [[-6, -64], [-16, -62]], armF: [[-6, -62], [-17, -60]] }), 1, true);
    return s;
  });
  // 12 Bar counter with laptop
  def('barra-alta', 'Barra alta', 'Mobiliario', 'barra taburete laptop trabajo', () => {
    let s = shadow(50, 12, 70, 18);
    s += cyl(10, 0, 0, 7, 2, K.pineDk) + cyl(10, 0, 2, 2.4, 64, K.pineDk) + cyl(90, 0, 0, 7, 2, K.pineDk) + cyl(90, 0, 2, 2.4, 64, K.pineDk);
    s += box(-4, -10, 66, 108, 22, 3.5, K.pine);
    s += laptop(42, -12, 69.5, 'y') + cupOn(70, -2, 69.5, K.white, K.coral);
    s += stool(22, 30) + stool(88, 30);
    s += at(P(52, 24, 0), fig({ j: POSE.stand, skin: SKIN[2], hair: HAIR.ginger, hairStyle: 'bun', top: K.mustard, bottom: K.denim, shoe: K.ink,
      armB: [[-12, -78], [-14, -72]], armF: [[6, -78], [-2, -74]] }), 1, true);
    return s;
  });
  // 13 Potted plant
  def('planta', 'Planta en maceta', 'Mobiliario', 'planta maceta decoración verde', () => shadow(0, 0, 18, 8) + plantPot(0, 0, 1.4));
  // 14 Woman on bike
  def('ciclista-mujer', 'Ciclista', 'Personas', 'bicicleta mujer ciclista', () => {
    const b = bike(K.coral);
    return g(b.s + rider(b, { skin: SKIN[0], hair: HAIR.ginger, hairStyle: 'pony', top: K.ink, bottom: K.pineDk, shoe: K.white, backpack: K.mustard, shortSleeve: true }), 'scale(-1 1)');
  });
  // 15 Man with bike
  def('ciclista-hombre', 'Ciclista con café', 'Personas', 'bicicleta hombre café', () => {
    const b = bike(K.yellow);
    let s = b.s;
    s += at(P(-6, 16, 0), fig({ j: POSE.stand, skin: SKIN[3], hair: HAIR.black, hairStyle: 'curly', top: K.navy, bottom: K.coral, shoe: K.ink,
      armB: [[-6, -72], [8, -68]], armF: [[14, -78], [12, -92]], after: handCup([12, -92]) }));
    return s;
  });
  // 16 Dog
  def('perro', 'Perro', 'Personas', 'mascota perro animal', () => {
    const c = K.mustard, d = shade(c, -0.18);
    let s = ell([4, 2], 26, 6, '#000', ' opacity=".07"');
    s += line([[-14, -20], [-18, -2]], d, 5.5) + line([[16, -20], [20, -2]], d, 5.5);
    s += `<path d="M-22,-26 Q-34,-34 -30,-46" stroke="${c}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    s += `<path d="M-24,-30 Q-22,-38 0,-37 Q18,-37 24,-30 Q25,-18 14,-16 L-16,-16 Q-25,-18 -24,-30 Z" fill="${c}"/>`;
    s += line([[-18, -20], [-12, -1]], c, 5.5) + line([[14, -20], [12, -1]], c, 5.5);
    s += line([[-12, -1], [-9, -1]], d, 4) + line([[12, -1], [15, -1]], d, 4);
    s += line([[20, -32], [27, -44]], c, 9);
    s += `<path d="M22,-52 Q30,-58 36,-50 L44,-46 Q46,-42 40,-41 L30,-40 Q22,-42 22,-52 Z" fill="${c}"/>`;
    s += circ([44, -45], 2, K.ink) + circ([33, -50], 1.4, K.ink);
    s += `<path d="M26,-54 Q20,-52 21,-42 Q26,-46 29,-50 Z" fill="${d}"/>`;
    s += line([[22, -38], [30, -41]], K.coral, 3);
    return s;
  });
  // 17 Bench
  def('banca', 'Banca', 'Mobiliario', 'banca parque asiento', () => {
    const c = K.blush;
    let s = shadow(45, 14, 46, 12);
    [[6, 4], [6, 22], [84, 4], [84, 22]].forEach(([x, y]) => (s += line([P(x, y, 0), P(x, y, 22)], K.ink, 2.6)));
    s += line([P(6, 0, 22), P(6, 0, 52)], K.ink, 2.6) + line([P(84, 0, 22), P(84, 0, 52)], K.ink, 2.6);
    s += box(0, 0, 34, 90, 3, 8, c) + box(0, 0, 44, 90, 3, 8, c);
    s += box(0, 4, 22, 90, 7, 3, c) + box(0, 12, 22, 90, 7, 3, c) + box(0, 20, 22, 90, 7, 3, c);
    return s;
  });
  // 18 Tree in planter
  def('arbol', 'Árbol en jardinera', 'Mobiliario', 'árbol planta jardinera parque', () => {
    let s = box(-22, -22, 0, 44, 44, 6, K.pineDk) + fZ(-19, -19, 6.01, 38, 38, K.grassDk);
    s += cyl(0, 0, 6, 2.2, 30, K.espresso);
    const c = P(0, 0, 54);
    s += circ(c, 24, K.leaf) + `<path d="M${f(c[0] + 24)},${f(c[1])} A24,24 0 0 1 ${f(c[0] - 18)},${f(c[1] + 16)} A26,26 0 0 0 ${f(c[0] + 24)},${f(c[1])} Z" fill="${K.pine}"/>` + circ(add(c, [-9, -9]), 6, shade(K.leaf, 0.2));
    return s;
  });
  // 19 Iced blended drinks
  def('bebidas-heladas', 'Bebidas heladas', 'Objetos', 'frappé bebida fría crema pajita', () => {
    const cup = (x, drink, top) => {
      const p = P(x, 0, 0);
      let o = ell(p, 22, 8, '#000', ' opacity=".07"');
      o += frustum(x, 0, 0, 13, 17, 58, { t: K.white, l: K.glass, r: K.glassDk }, false);
      o += frustum(x, 0, 2, 12.3, 15, 30, drink, false) + frustum(x, 0, 32, 15, 16.3, 20, shade(drink, 0.35), false);
      o += at(P(x, 0, 28), badge(8));
      const t = P(x, 0, 58);
      o += ell(t, 17 * RX + 1, 17 * RY + 1, K.white) + `<path d="M${f(t[0] - 20)},${f(t[1])} Q${f(t[0] - 20)},${f(t[1] - 26)} ${f(t[0])},${f(t[1] - 28)} Q${f(t[0] + 20)},${f(t[1] - 26)} ${f(t[0] + 20)},${f(t[1])} Z" fill="${K.cream}"/>`;
      o += `<path d="M${f(t[0] - 14)},${f(t[1] - 8)} q7,-10 14,-4 q7,-8 14,3" stroke="${top}" stroke-width="2.6" fill="none" stroke-linecap="round"/>`;
      o += line([add(t, [4, -24]), add(t, [10, -52])], K.pine, 4);
      return o;
    };
    return cup(0, K.latte, K.espresso) + cup(48, '#E79FB0', K.red);
  });
  // 20 Hot mug
  def('taza-caliente', 'Taza caliente', 'Objetos', 'taza café caliente vapor', () => {
    let s = ell(P(0, 0, 0), 46, 22, shade(K.mint, -0.1)) + ell(P(0, 0, 2), 44, 21, K.mint);
    s += `<path d="M30,-24 q22,-4 20,14 q-4,12 -22,8" stroke="${K.pineDk}" stroke-width="6" fill="none"/>`;
    s += frustum(0, 0, 2, 18, 24, 34, K.pine, false);
    const t = P(0, 0, 36);
    s += ell(t, 24 * RX, 24 * RY, K.pineDk) + ell(t, 21 * RX, 21 * RY, K.espresso) + ell(add(t, [0, 1]), 9, 4.5, K.latte);
    s += g(badge(9, K.cream, K.pine), `translate(${f(P(0, 0, 18)[0] - 4)} ${f(P(0, 0, 18)[1] + 2)})`);
    [[-8, 0], [6, -4]].forEach(([dx, dy]) => (s += `<path d="M${f(t[0] + dx)},${f(t[1] - 12 + dy)} q-6,-8 0,-16 q6,-8 0,-16" stroke="${K.stone}" stroke-width="3" fill="none" stroke-linecap="round"/>`));
    const spark = (x, y, r, c) => `<path d="M${x},${y - r} Q${x},${y} ${x + r},${y} Q${x},${y} ${x},${y + r} Q${x},${y} ${x - r},${y} Q${x},${y} ${x},${y - r} Z" fill="${c}"/>`;
    s += spark(-40, -70, 7, K.mustard) + spark(36, -80, 5, K.coral) + spark(46, -56, 3.5, K.mustard);
    return s;
  });
  // 21 Phone lying flat with app
  def('telefono-app', 'Teléfono con app', 'Objetos', 'celular app pantalla pedido', () => {
    let s = shadow(30, 58, 52, 22);
    s += box(0, 0, 0, 60, 112, 6, { t: '#D7EEF5', l: K.sky, r: shade(K.sky, -0.2) });
    s += fZ(5, 6, 6.01, 50, 100, K.white);
    s += fZ(9, 12, 6.02, 42, 34, K.espresso) + fZ(14, 18, 6.03, 32, 22, K.latte);
    s += g(badge(6, K.pine, K.cream), onZ(30, 58, 6.04));
    s += fZ(12, 68, 6.03, 36, 3, '#D5DAE0') + fZ(12, 75, 6.03, 24, 3, '#D5DAE0');
    s += fZ(12, 84, 6.03, 36, 11, K.pine) + fZ(22, 88.5, 6.04, 16, 2, K.mint);
    return s;
  });
  // 22 Woman with shopping bag
  def('mujer-bolsa', 'Mujer con bolsa', 'Personas', 'mujer compra bolsa caminar', () => {
    return shadow(0, 0, 16, 7) + fig({ j: POSE.walk, skin: SKIN[0], hair: HAIR.dark, hairStyle: 'bun', top: K.ink, bottom: K.pineDk, shoe: K.ink, coat: K.ink, coatLen: 14,
      armB: [[-11, -74], [-12, -62]], armF: [[10, -76], [16, -70]],
      after: handCup([16, -70]) + `<path d="M-20,-56 L-4,-56 L-5,-36 L-19,-36 Z" fill="${K.sand}"/><path d="M-16,-56 q4,-8 8,0" stroke="${K.espresso}" stroke-width="1.6" fill="none"/>` + `<g transform="translate(-12 -46) scale(.5)">${badge(8)}</g>` + circ([-13, -60], 3.1, SKIN[0]) });
  });
  // 23 Woman in long coat
  def('mujer-abrigo', 'Mujer con abrigo', 'Personas', 'mujer abrigo gesto conversar', () => {
    return shadow(0, 0, 16, 7) + fig({ j: POSE.stand, skin: SKIN[2], hair: HAIR.ginger, hairStyle: 'curly', top: K.mustard, bottom: K.ink, shoe: K.ink, coat: K.coral, coatLen: 30,
      armB: [[-12, -74], [-6, -66]], armF: [[14, -76], [24, -80]], after: handIced([-6, -66]) });
  });
  // 24 Girl taking a selfie
  def('selfie', 'Selfie', 'Personas', 'chica foto celular selfie', () => {
    return shadow(0, 0, 16, 7) + fig({ j: POSE.walk, skin: SKIN[0], hair: HAIR.ginger, hairStyle: 'pony', top: K.sky, bottom: K.denim, shin: SKIN[0], shoe: K.white, shortSleeve: true, sleeve: K.sky,
      armB: [[-10, -74], [-8, -62]], armF: [[16, -104], [20, -122]], after: handPhone([20, -122], 15) + handIced([-8, -62], K.latte) });
  });
  // 25 Drive-thru kiosk
  def('kiosco', 'Kiosco', 'Lugares', 'kiosco local auto servicio', () => {
    let s = shadow(50, 36, 72, 26);
    s += box(0, 0, 0, 96, 64, 58, K.pine);
    s += fY(10, 64, 10, 30, 34, K.pineDk) + fY(12, 64, 12, 26, 30, K.ink) + fY(54, 64, 10, 32, 34, K.pineDk) + fY(56, 64, 12, 28, 30, K.ink);
    s += fY(12, 64, 12, 26, 3, K.mint) + fY(56, 64, 12, 28, 3, K.mint);
    s += fX(96, 8, 8, 48, 36, K.pineDk) + fX(96, 10, 10, 44, 32, '#2C3340');
    s += box(-6, -6, 58, 108, 76, 14, K.pine) + fY(-6, 70, 58, 108, 2, K.pineDk);
    s += g(text('CAFÉ', 0, 0, 9.5, K.cream, ' text-anchor="middle"'), onY(48, 70.1, 61));
    s += box(-6, -6, 72, 108, 76, 2, K.pineDk);
    return s;
  });
  // 26 Pickup sign
  def('senal-recojo', 'Señal de recojo', 'Mobiliario', 'señal letrero estacionamiento recojo', () => {
    let s = shadow(0, 0, 14, 6) + cyl(0, 0, 0, 9, 3, K.pineDk) + cyl(0, 0, 3, 1.8, 74, K.ink);
    s += box(-1.5, -16, 56, 3, 32, 44, K.pine);
    s += g(text('PICK', 3, 13, 7, K.cream) + text('UP', 3, 22, 7, K.cream) + `<rect x="3" y="27" width="24" height="9" rx="2" fill="${K.cream}"/>` + `<path d="M8,31.5 h12 m-4,-3 l4,3 l-4,3" stroke="${K.pine}" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`, onX(1.6, 16, 100));
    return s;
  });
  // 27 Barista with drink
  def('barista', 'Barista', 'Personas', 'barista delantal bebida servicio', () => {
    return shadow(0, 0, 16, 7) + fig({ j: POSE.walk, skin: SKIN[1], hair: HAIR.ginger, hairStyle: 'bun', top: K.ink, bottom: '#8A98A8', shoe: K.ink, apron: K.pine,
      armB: [[-11, -74], [-13, -62]], armF: [[14, -78], [21, -78]], after: handCup([21, -78], K.white, K.red) });
  });
  // 28 Sky-blue car with curb
  def('auto-celeste', 'Auto celeste', 'Vehículos', 'carro auto estacionado vereda', () => {
    return box(-10, 62, 0, 100, 10, 5, { t: K.white, l: K.stone, r: shade(K.stone, -0.15) }) + box(90, 62, 0, 30, 10, 5, { t: K.pine, l: K.pineDk, r: shade(K.pineDk, -0.2) }) + car(K.sky, { rack: true });
  });

  const api = { ILL, K, badge };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.ISO_SET = api;
})(typeof window !== 'undefined' ? window : globalThis);
