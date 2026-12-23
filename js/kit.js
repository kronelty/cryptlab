/* CryptLab · K — shared visual kit (DOM/SVG builders, controls, data views, effects, sample art).
   Every factory returns a plain DOM element with a few methods attached (.update / .set …). */
(function () {
  'use strict';
  const K = {};
  const C = window.C;

  // ───────── DOM builders ─────────
  const isPlain = (x) => x != null && typeof x === 'object' && !(x instanceof Node) && !Array.isArray(x);
  function add(el, kids) {
    for (const k of kids) {
      if (k == null || k === false) continue;
      if (Array.isArray(k)) add(el, k);
      else el.appendChild(k instanceof Node ? k : document.createTextNode(String(k)));
    }
    return el;
  }
  function setAttrs(el, attrs) {
    for (const k in attrs) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.setAttribute('class', v);
      else if (k === 'style' && typeof v === 'object') {
        for (const p in v) { if (v[p] == null) continue; if (p.startsWith('--')) el.style.setProperty(p, v[p]); else el.style[p] = v[p]; }
      } else if (k === 't') el.setAttribute('data-t', v);
      else if (k === 'data') for (const d in v) el.dataset[d] = v[d];
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v === true ? '' : v);
    }
    return el;
  }
  function make(el, attrs, kids) {
    if (!isPlain(attrs)) { kids.unshift(attrs); attrs = null; }
    if (attrs) setAttrs(el, attrs);
    return add(el, kids);
  }
  /** K.h('div', {class, style:{}, t:'test-id', onclick}, ...children) — attrs optional.
      on* attributes are added with addEventListener (so `el.onclick = null` later does NOT remove them). */
  K.h = (tag, attrs, ...kids) => make(document.createElement(tag), attrs, kids);
  /** same for SVG elements */
  K.s = (tag, attrs, ...kids) => make(document.createElementNS('http://www.w3.org/2000/svg', tag), attrs, kids);
  function box(cls, a) {
    const el = K.h('div', ...a);
    el.classList.add(cls);
    return el;
  }
  K.row = (...a) => box('row', a);
  K.col = (...a) => box('col', a);
  /** K.card('TITLE' | {t: title (text, node or array), kind, class, style} | null, ...children) */
  K.card = (title, ...kids) => {
    const o = isPlain(title) ? title : { t: title };
    return K.h('div', { class: 'card' + (o.kind ? ' k-' + o.kind : '') + (o.class ? ' ' + o.class : ''), style: o.style, t: o.test },
      o.t ? K.h('div', { class: 'card-t' }, o.t) : null, ...kids);
  };
  K.tag = (text, kind) => K.h('span', { class: 'tag k-' + (kind || 'meta') }, text);
  /** inject a chapter's stylesheet (each distinct text once). Prefix every class with the chapter id. */
  K.css = (id, text) => {
    const el = document.getElementById('css-' + id);
    if (!el) document.head.appendChild(K.h('style', { id: 'css-' + id }, text));
    else if (!el.textContent.includes(text)) el.appendChild(document.createTextNode(text));   // a second call adds to the sheet
  };

  // ───────── controls (click-only) ─────────
  /** K.button('저장', fn, {kind:'primary'|'danger'|'safe'|'key', icon:'💾', t:'save', sm:true}) */
  K.button = (label, onClick, o = {}) =>
    K.h('button', { class: 'btn' + (o.kind ? ' ' + o.kind : '') + (o.sm ? ' sm' : '') + (!label ? ' icon' : ''), t: o.t, onclick: onClick, title: o.title },
      o.icon ? K.h('span', { class: 'ico' }, o.icon) : null, label ? K.h('span', label) : null);
  /** on/off switch → el.value, el.set(v, silent) */
  K.toggle = (label, value, onChange, o = {}) => {
    const el = K.h('button', { class: 'tg' + (o.kind ? ' k-' + o.kind : ''), t: o.t, role: 'switch' }, K.h('i'), label ? K.h('span', label) : null);
    let val = false;
    Object.defineProperty(el, 'value', { get: () => val });   // <button>.value is a native string — shadow it with a boolean
    el.set = (v, silent) => {
      val = !!v;
      el.classList.toggle('on', val);
      el.setAttribute('aria-checked', val);
      if (!silent && onChange) onChange(val);
    };
    el.addEventListener('click', () => el.set(!el.value));
    el.set(value, true);
    return el;
  };
  /** segmented picker. options: [{value, label, icon, kind, t}] → el.value, el.set(v, silent), el.lock(bool) disables it */
  K.seg = (options, value, onChange, o = {}) => {
    const el = K.h('div', { class: 'seg', t: o.t });
    const btns = options.map((op) => {
      const b = K.h('button', { class: op.kind ? 'k-' + op.kind : '', t: op.t || (o.t ? o.t + '-' + op.value : null), onclick: () => el.set(op.value) },
        op.icon ? K.h('span', op.icon) : null, op.label != null ? K.h('span', op.label) : null);
      el.appendChild(b);
      return b;
    });
    el.set = (v, silent) => {
      el.value = v;
      btns.forEach((b, i) => b.classList.toggle('on', options[i].value === v));
      if (!silent && onChange) onChange(v);
    };
    el.lock = (v) => btns.forEach((b) => { b.disabled = !!v; });
    el.set(value, true);
    return el;
  };
  /** K.slider({label, min, max, step, value, fmt:(v)=>text, onInput, kind, t}) → el.value, el.set(v, silent) */
  K.slider = (o) => {
    const input = K.h('input', { type: 'range', min: o.min ?? 0, max: o.max ?? 100, step: o.step ?? 1, t: o.t });
    const val = K.h('span', { class: 'sl-v' });
    const el = K.h('label', { class: 'sl' + (o.kind ? ' k-' + o.kind : '') }, o.label ? K.h('span', o.label) : null, input, val);
    const show = () => { val.textContent = o.fmt ? o.fmt(el.value) : el.value; };
    el.set = (v, silent) => { input.value = v; el.value = +input.value; show(); if (!silent && o.onInput) o.onInput(el.value); };
    input.addEventListener('input', () => { el.value = +input.value; show(); if (o.onInput) o.onInput(el.value); });
    el.set(o.value ?? o.min ?? 0, true);
    return el;
  };

  // ───────── data views ─────────
  const hex2 = (b) => b.toString(16).padStart(2, '0');
  const chr = (b) => (b >= 32 && b < 127 ? String.fromCharCode(b) : '·');
  /** hex (or ascii) cell grid.
      o: {cols=16, kind, kinds:(i,byte)=>kind, ascii, size:'s'|'l', diff:Uint8Array, dim:(i)=>bool, sel:(i)=>bool, onClick:(i,cell)=>, flash=true}
      → el.update(data, moreOpts), el.cell(i) */
  K.bytes = (data, o = {}) => {
    o = Object.assign({}, o);
    const root = K.h('div', { class: 'hex' + (o.size ? ' hex-' + o.size : ''), style: { '--cols': o.cols || 16 }, t: o.t });
    const cells = [];
    let cur = null;
    root.update = (d, more) => {
      if (more) Object.assign(o, more);
      while (cells.length < d.length) {
        const i = cells.length, c = K.h('span');
        if (o.onClick) c.addEventListener('click', () => o.onClick(i, c));
        cells.push(c);
        root.appendChild(c);
      }
      while (cells.length > d.length) cells.pop().remove();
      for (let i = 0; i < d.length; i++) {
        const c = cells[i], kind = o.kinds ? o.kinds(i, d[i]) : o.kind || 'plain';
        const changed = cur && cur[i] !== undefined && cur[i] !== d[i];
        c.textContent = o.ascii ? chr(d[i]) : hex2(d[i]);
        c.className = 'hx k-' + kind + (o.onClick ? ' click' : '') + (o.diff && o.diff[i] !== d[i] ? ' diff' : '') +
          (o.dim && o.dim(i) ? ' dim' : '') + (o.sel && o.sel(i) ? ' sel' : '');
        if (changed && o.flash !== false) { void c.offsetWidth; c.classList.add('flash'); }
      }
      cur = Array.from(d);
      return root;
    };
    root.cell = (i) => cells[i];
    return root.update(data);
  };
  /** bit squares (filled = 1), grouped per byte. bit 0 = MSB of byte 0.
      o: {kind, size:'l', diff:Uint8Array, onToggle:(bitIndex)=>} → el.update(data, moreOpts) */
  K.bits = (data, o = {}) => {
    o = Object.assign({}, o);
    const root = K.h('div', { class: 'bits k-' + (o.kind || 'plain') + (o.size ? ' bits-' + o.size : ''), t: o.t });
    let cells = [];
    root.update = (d, more) => {
      if (more) Object.assign(o, more);
      if (cells.length !== d.length * 8) {
        root.replaceChildren();
        cells = [];
        for (let b = 0; b < d.length; b++) {
          const g = K.h('div', { class: 'byte' });
          for (let j = 0; j < 8; j++) {
            const i = b * 8 + j, c = K.h('i', { t: o.t ? o.t + '-' + i : null });
            if (o.onToggle) c.addEventListener('click', () => o.onToggle(i));
            cells.push(c);
            g.appendChild(c);
          }
          root.appendChild(g);
        }
      }
      root.className = 'bits k-' + (o.kind || 'plain') + (o.size ? ' bits-' + o.size : '');
      for (let i = 0; i < cells.length; i++) {
        cells[i].className = 'bt' + (C.getBit(d, i) ? ' on' : '') + (o.onToggle ? ' click' : '') + (o.diff && C.getBit(o.diff, i) !== C.getBit(d, i) ? ' diff' : '');
      }
      return root;
    };
    return root.update(data);
  };

  const RGB = {
    plain: [255, 200, 87], cipher: [53, 214, 255], key: [255, 95, 162], tweak: [167, 139, 250],
    safe: [74, 222, 128], danger: [255, 93, 93], meta: [127, 147, 184], free: [43, 55, 82], gray: [232, 238, 250],
  };
  K.RGB = RGB;
  /** bytes as a monochrome pixel image, tinted by kind (amber = plaintext, cyan = ciphertext …).
      o: {w=128, h, scale=2, kind='plain' | (pixelIndex)=>kind, grid: spacing in image px, onPick:(x,y)=>, onMove:(x,y)=>, onLeave}
      → el.update(data, kind?), el.box(x,y,w,h,kind) → overlay rect, el.clearBoxes(), el.canvas */
  K.pixels = (data, o = {}) => {
    o = Object.assign({}, o);
    const w = o.w || 128, h = o.h || Math.floor(data.length / w), scale = o.scale || 2;
    const cv = K.h('canvas', { width: w, height: h, style: { width: w * scale + 'px', height: h * scale + 'px' } });
    const g = cv.getContext('2d'), im = g.createImageData(w, h);
    const root = K.h('div', { class: 'px' + (o.onPick ? ' click' : ''), t: o.t }, cv);
    if (o.grid) root.appendChild(K.h('div', { class: 'px-grid', style: { backgroundSize: `${o.grid * scale}px ${o.grid * scale}px` } }));
    const at = (e) => {
      const r = cv.getBoundingClientRect();
      return [Math.min(w - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * w))), Math.min(h - 1, Math.max(0, Math.floor(((e.clientY - r.top) / r.height) * h)))];
    };
    if (o.onPick) cv.addEventListener('click', (e) => o.onPick(...at(e)));
    if (o.onMove) cv.addEventListener('mousemove', (e) => o.onMove(...at(e)));
    if (o.onLeave) cv.addEventListener('mouseleave', () => o.onLeave());
    root.update = (d, kind) => {
      if (kind) o.kind = kind;
      const k = o.kind || 'plain', fn = typeof k === 'function' ? k : null, base = fn ? null : RGB[k] || RGB.gray;
      const px = im.data;
      for (let i = 0, n = w * h; i < n; i++) {
        const c = fn ? RGB[fn(i)] || RGB.gray : base, v = (d[i] || 0) / 255, j = i * 4;
        px[j] = 5 + (c[0] - 5) * v; px[j + 1] = 7 + (c[1] - 7) * v; px[j + 2] = 12 + (c[2] - 12) * v; px[j + 3] = 255;
      }
      g.putImageData(im, 0, 0);
      return root;
    };
    root.box = (x, y, bw, bh, kind) => {
      const b = K.h('div', { class: 'px-box k-' + (kind || 'text'), style: { left: x * scale + 'px', top: y * scale + 'px', width: bw * scale + 'px', height: bh * scale + 'px' } });
      root.appendChild(b);
      return b;
    };
    root.clearBoxes = () => root.querySelectorAll('.px-box').forEach((b) => b.remove());
    root.canvas = cv;
    return root.update(data);
  };

  /** grid of disk sectors.
      o: {n, cols=16, size=28, gap=3, numbers:false, onClick:(i,cell)=>, onEnter:(i)=>, onLeave:(i)=>}
      → el.set(i, {kind, text, ghost, hot, off, pop}), el.get(i), el.fill((i)=>state), el.cell(i) */
  K.sectors = (o) => {
    const root = K.h('div', { class: 'sgrid', style: { '--cols': o.cols || 16, '--sz': (o.size || 28) + 'px', '--gp': (o.gap ?? 3) + 'px' }, t: o.t });
    const cells = [], st = [];
    for (let i = 0; i < o.n; i++) {
      const txt = K.h('span');
      const c = K.h('div', { data: { i }, t: o.t ? o.t + '-' + i : null }, o.numbers ? K.h('small', String(i)) : null, txt);
      c._txt = txt;
      cells.push(c);
      st.push({ kind: 'free' });
      root.appendChild(c);
    }
    const idx = (e) => { const c = e.target.closest('.sc'); return c && root.contains(c) ? +c.dataset.i : -1; };
    if (o.onClick) root.addEventListener('click', (e) => { const i = idx(e); if (i >= 0) o.onClick(i, cells[i]); });
    if (o.onEnter) root.addEventListener('mouseover', (e) => { const i = idx(e); if (i >= 0) o.onEnter(i); });
    if (o.onLeave) root.addEventListener('mouseout', (e) => { const i = idx(e); if (i >= 0) o.onLeave(i); });
    const paint = (i) => {
      const s = st[i], c = cells[i];
      c.className = 'sc k-' + (s.kind || 'free') + (o.onClick ? ' click' : '') + (s.ghost ? ' ghost' : '') + (s.hot ? ' hot' : '') + (s.off ? ' off' : '');
      c._txt.textContent = s.text || '';
    };
    root.set = (i, s) => {
      if (i < 0 || i >= o.n) return;
      const pop = s.pop;
      Object.assign(st[i], s);
      delete st[i].pop;
      paint(i);
      if (pop) { void cells[i].offsetWidth; cells[i].classList.add('pop'); }
    };
    root.get = (i) => st[i];
    root.fill = (fn) => { for (let i = 0; i < o.n; i++) root.set(i, fn(i)); return root; };
    root.cell = (i) => cells[i];
    for (let i = 0; i < o.n; i++) paint(i);
    return root;
  };

  /** node-and-arrow data-flow diagram (SVG, coordinates in px of the w×h box; x,y = node centre).
      K.flow({w, h, nodes:[{id, x, y, icon, label, sub, kind, w=96, h=66, hidden, off}], edges:[{from, to, id?, kind, dash, label, hidden, off}]})
      edge id defaults to 'from>to'.
      → f.set(nodeId, {kind, icon, label, sub, hot, off, hidden}), f.setEdge(id, {kind, hot, off, hidden, dash, label}),
        f.pulse(edgeId, {kind, n=1, ms=700, text}) → Promise (a glowing packet travels the arrow),
        f.run([edgeIds], opts) → Promise (pulse one after another, lighting each target node),
        f.on(nodeId, fn), f.addNode(def), f.addEdge(def), f.node(id) → <g> */
  K.flow = (o) => {
    const W = o.w || 900, H = o.h || 300;
    const gE = K.s('g'), gN = K.s('g'), gP = K.s('g');
    const svg = K.s('svg', { class: 'flow', viewBox: `0 0 ${W} ${H}`, width: W, height: H, t: o.t }, gE, gN, gP);
    const nodes = {}, edges = {};
    const paintNode = (n) => {
      n.g.setAttribute('class', 'fn k-' + (n.kind || 'meta') + (n.hot ? ' hot' : '') + (n.off ? ' off' : '') + (n.hidden ? ' hidden' : '') + (n.onClick ? ' click' : ''));
      n.p.icon.textContent = n.icon || '';
      n.p.icon.setAttribute('y', n.label ? -9 : 0);
      n.p.label.textContent = n.label || '';
      n.p.sub.textContent = n.sub || '';
    };
    const paintEdge = (e) => {
      e.g.setAttribute('class', 'fe k-' + (e.kind || 'meta') + (e.hot ? ' hot' : '') + (e.off ? ' off' : '') + (e.hidden ? ' hidden' : '') + (e.dash ? ' dash' : ''));
      e.text.textContent = e.label || '';
    };
    svg.addNode = (d) => {
      const n = Object.assign({ w: 96, h: 66 }, d);
      const p = {
        rect: K.s('rect', { x: -n.w / 2, y: -n.h / 2, width: n.w, height: n.h, rx: 12 }),
        icon: K.s('text', { class: 'fi' }), label: K.s('text', { class: 'fl', y: 21 }), sub: K.s('text', { class: 'fs', y: n.h / 2 + 14 }),
      };
      n.p = p;
      n.g = K.s('g', { transform: `translate(${n.x},${n.y})`, t: 'n-' + n.id }, p.rect, p.icon, p.label, p.sub);
      n.g.addEventListener('click', () => n.onClick && n.onClick(n.id));
      gN.appendChild(n.g);
      nodes[n.id] = n;
      paintNode(n);
      return svg;
    };
    svg.addEdge = (d) => {
      const e = Object.assign({ id: d.from + '>' + d.to }, d);
      const a = nodes[e.from], b = nodes[e.to];
      const dx = b.x - a.x, dy = b.y - a.y, G = 9;
      let x1, y1, x2, y2, c1, c2, ang;
      if (Math.abs(dx) / (a.w + b.w) >= Math.abs(dy) / (a.h + b.h)) {
        const s = dx >= 0 ? 1 : -1;
        x1 = a.x + (s * a.w) / 2; y1 = a.y; x2 = b.x - s * (b.w / 2 + G); y2 = b.y;
        const m = (x2 - x1) / 2;
        c1 = [x1 + m, y1]; c2 = [x2 - m, y2]; ang = s > 0 ? 0 : 180;
      } else {
        const s = dy >= 0 ? 1 : -1;
        x1 = a.x; y1 = a.y + (s * a.h) / 2; x2 = b.x; y2 = b.y - s * (b.h / 2 + G);
        const m = (y2 - y1) / 2;
        c1 = [x1, y1 + m]; c2 = [x2, y2 - m]; ang = s > 0 ? 90 : 270;
      }
      e.path = K.s('path', { d: `M${x1},${y1} C${c1} ${c2} ${x2},${y2}` });
      e.text = K.s('text', { x: (x1 + x2) / 2, y: (y1 + y2) / 2 - 7 });
      e.g = K.s('g', {}, e.path, K.s('polygon', { points: '0,-5 9,0 0,5', transform: `translate(${x2},${y2}) rotate(${ang})` }), e.text);
      gE.appendChild(e.g);
      edges[e.id] = e;
      paintEdge(e);
      return svg;
    };
    svg.set = (id, s) => { const n = nodes[id]; if (n) { Object.assign(n, s); paintNode(n); } return svg; };
    svg.setEdge = (id, s) => { const e = edges[id]; if (e) { Object.assign(e, s); paintEdge(e); } return svg; };
    svg.on = (id, fn) => { const n = nodes[id]; if (n) { n.onClick = fn; paintNode(n); } return svg; };
    svg.node = (id) => nodes[id] && nodes[id].g;
    svg.has = (id) => !!(nodes[id] || edges[id]);
    svg.pulse = (id, p = {}) => {
      const e = edges[id];
      if (!e) return Promise.resolve();
      const n = p.n || 1, ms = p.ms || 700, gap = p.gap || 110, kind = p.kind || e.kind || 'meta', len = e.path.getTotalLength();
      const dots = [];
      for (let i = 0; i < n; i++) dots.push(K.s('circle', { class: 'fp k-' + kind, r: p.r || 5, style: { display: 'none' } }));
      const label = p.text ? K.s('text', { class: 'fpt k-' + kind }, p.text) : null;
      add(gP, [dots, label]);
      const wasHot = e.hot;
      svg.setEdge(id, { hot: true });
      return new Promise((res) => {
        const t0 = performance.now();
        const tick = (now) => {
          if (!svg.isConnected) return;          // scene was left: stop silently
          let busy = false;
          dots.forEach((c, i) => {
            const u = (now - t0 - i * gap) / ms;
            if (u >= 1) { c.remove(); return; }
            busy = true;
            if (u < 0) return;
            const pt = e.path.getPointAtLength(K.ease.inOut(u) * len);
            c.setAttribute('cx', pt.x); c.setAttribute('cy', pt.y); c.style.display = '';
            if (label && i === 0) { label.setAttribute('x', pt.x); label.setAttribute('y', pt.y - 10); }
          });
          if (busy) requestAnimationFrame(tick);
          else { if (label) label.remove(); svg.setEdge(id, { hot: wasHot }); res(); }
        };
        requestAnimationFrame(tick);
      });
    };
    svg.run = async (ids, p = {}) => {
      for (const id of ids) {
        await svg.pulse(id, p);
        const e = edges[id];
        if (e && p.light !== false) svg.set(e.to, { hot: true });
      }
    };
    (o.nodes || []).forEach(svg.addNode);
    (o.edges || []).forEach(svg.addEdge);
    return svg;
  };

  /** before/after wipe: `b` is stacked on `a` (same size) and revealed right of a handle. Drag, click, or use the 전/후 tabs.
      o: {la='전', lb='후', at=0.5, onChange:(x)=>} → el.set(x)  (x=1 → all before, x=0 → all after) */
  K.compare = (a, b, o = {}) => {
    const bw = K.h('div', { class: 'cmp-b' }, b), hd = K.h('div', { class: 'cmp-h' });
    const stack = K.h('div', { class: 'cmp-stack' }, a, bw, hd);
    let x = 0.5, anim = 0;
    const tabs = K.seg([{ value: 1, label: o.la || '전', t: 'cmp-a' }, { value: 0, label: o.lb || '후', t: 'cmp-b' }], null, (v) => glide(v));
    const root = K.h('div', { class: 'cmp', t: o.t }, stack, tabs);
    const set = (v) => {
      x = Math.min(1, Math.max(0, v));
      bw.style.clipPath = `inset(0 0 0 ${x * 100}%)`;
      hd.style.left = x * 100 + '%';
      tabs.set(x > 0.98 ? 1 : x < 0.02 ? 0 : null, true);
      if (o.onChange) o.onChange(x);
    };
    const glide = (to) => {
      const from = x, t0 = performance.now(), id = ++anim;
      const tick = (now) => {
        if (id !== anim) return;
        const u = Math.min(1, (now - t0) / 320);
        set(from + (to - from) * K.ease.inOut(u));
        if (u < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    };
    const drag = (e) => { anim++; const r = stack.getBoundingClientRect(); set((e.clientX - r.left) / r.width); };
    stack.addEventListener('pointerdown', (e) => { stack.setPointerCapture(e.pointerId); drag(e); });
    stack.addEventListener('pointermove', (e) => { if (stack.hasPointerCapture(e.pointerId)) drag(e); });
    root.set = set;
    root.glide = glide;
    set(o.at ?? 0.5);
    return root;
  };

  /** labelled bar. o: {label, kind, value:0..1, text, t} → el.set(value, text, kind?) */
  K.meter = (o = {}) => {
    const bar = K.h('i'), val = K.h('span', { class: 'meter-v' });
    const root = K.h('div', { class: 'meter k-' + (o.kind || 'cipher'), t: o.t }, K.h('span', o.label || ''), K.h('div', { class: 'meter-b' }, bar), val);
    root.set = (v, text, kind) => {
      bar.style.width = Math.min(1, Math.max(0, v)) * 100 + '%';
      val.textContent = text ?? Math.round(v * 100) + '%';
      if (kind) root.className = 'meter k-' + kind;
      return root;
    };
    return root.set(o.value || 0, o.text);
  };

  // ───────── effects / timing ─────────
  K.ease = {
    linear: (t) => t,
    out: (t) => 1 - Math.pow(1 - t, 3),
    inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  };
  K.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  /** calls fn(0..1) every frame for ms → Promise */
  K.tween = (ms, fn, ease = K.ease.inOut) =>
    new Promise((res) => {
      const t0 = performance.now();
      const tick = (now) => {
        const u = Math.min(1, (now - t0) / ms);
        fn(ease(u));
        if (u < 1) requestAnimationFrame(tick); else res();
      };
      requestAnimationFrame(tick);
    });
  const rectOf = (x) => (x.getBoundingClientRect ? x.getBoundingClientRect() : x);
  /** particle pop at an element (or {left, top, width, height}) */
  K.burst = (target, o = {}) => {
    const r = rectOf(target), x = r.left + (r.width || 0) / 2, y = r.top + (r.height || 0) / 2;
    for (let i = 0; i < (o.n || 16); i++) {
      const d = K.h('i', { class: 'fx-dot k-' + (o.kind || 'safe'), style: { left: x - 4 + 'px', top: y - 4 + 'px' } });
      document.body.appendChild(d);
      const ang = Math.random() * 6.283, dist = 30 + Math.random() * (o.spread || 70);
      d.animate([{ transform: 'translate(0,0) scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(ang) * dist}px,${Math.sin(ang) * dist}px) scale(0)`, opacity: 0 }],
        { duration: 500 + Math.random() * 400, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => d.remove();
    }
  };
  /** a chip flies from one element to another (data moving). o: {kind, text, ms=450, w, h} → Promise */
  K.fly = (from, to, o = {}) => {
    const a = rectOf(from), b = rectOf(to), w = o.w || b.width, hh = o.h || b.height;
    const el = K.h('div', { class: 'fx-fly k-' + (o.kind || 'plain'), style: { left: 0, top: 0, width: w + 'px', height: hh + 'px', fontSize: hh * 0.5 + 'px' } }, o.text || '');
    document.body.appendChild(el);
    const p = (r) => `translate(${r.left + r.width / 2 - w / 2}px,${r.top + r.height / 2 - hh / 2}px)`;
    const an = el.animate([{ transform: p(a) + ' scale(.6)', opacity: 0.85 }, { transform: p(b) + ' scale(1)', opacity: 1 }],
      { duration: o.ms || 450, easing: 'cubic-bezier(.3,.7,.2,1)', fill: 'forwards' });
    return new Promise((res) => { an.onfinish = () => { el.remove(); res(); }; });
  };
  /** restart a one-shot CSS animation class ('shake', 'pop', 'flash', 'fadein') */
  K.kick = (el, cls = 'shake') => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  // ───────── formatting ─────────
  const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  K.fmt = {
    sup: (n) => String(n).replace(/\d/g, (d) => SUP[d]).replace('-', '⁻'),
    /** 2^n as text */
    pow2: (n) => '2' + K.fmt.sup(n),
    /** big counts: 1,234 / 12만 / 3.4억 / 3.4×10³⁸ */
    num(n) {
      if (n < 1e4) return Math.round(n).toLocaleString('en-US');
      if (n < 1e8) return +(n / 1e4).toPrecision(3) + '만';
      if (n < 1e12) return +(n / 1e8).toPrecision(3) + '억';
      if (n < 1e16) return +(n / 1e12).toPrecision(3) + '조';
      const e = Math.floor(Math.log10(n)), m = +(n / Math.pow(10, e)).toPrecision(2);
      return (m === 1 ? '' : m === 10 ? '' : m + '×') + '10' + K.fmt.sup(m === 10 ? e + 1 : e);
    },
    /** seconds → short human duration (ms … 년 … 10ⁿ년) */
    time(s) {
      if (s < 0.001) return '즉시';
      if (s < 1) return Math.round(s * 1000) + 'ms';
      if (s < 60) return +s.toPrecision(2) + '초';
      if (s < 3600) return Math.round(s / 60) + '분';
      if (s < 86400) return Math.round(s / 3600) + '시간';
      if (s < 31557600) return Math.round(s / 86400) + '일';
      return K.fmt.num(s / 31557600) + '년';
    },
  };
  K.UNIVERSE_SEC = 4.35e17;   // age of the universe in seconds (13.8 billion years)

  // ───────── teaching geometry: image ↔ disk ─────────
  // A 128×128 picture is a tiny disk: 64 sectors (16×16 px tiles) × 16 blocks (4×4 px tiles) × 16 bytes (pixels).
  K.geo = { BLOCK: 16, SECTOR: 256, W: 128, SECTORS: 64, DISK: 16384 };
  const diskIndex = (x, y, w) => ((y >> 4) * (w >> 4) + (x >> 4)) * 256 + ((((y & 15) >> 2) * 4 + ((x & 15) >> 2)) * 16) + ((y & 3) * 4 + (x & 3));
  K.img = {
    /** raster (row-major pixels) → disk byte order */
    toDisk(raster, w = 128) {
      const o = new Uint8Array(raster.length), h = raster.length / w;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o[diskIndex(x, y, w)] = raster[y * w + x];
      return o;
    },
    /** disk byte order → raster (for K.pixels) */
    fromDisk(bytes, w = 128) {
      const o = new Uint8Array(bytes.length), h = bytes.length / w;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) o[y * w + x] = bytes[diskIndex(x, y, w)];
      return o;
    },
    /** pixel rect of sector s / of global block index b (= sector*16 + block) */
    sectorRect: (s, w = 128) => ({ x: (s % (w >> 4)) * 16, y: Math.floor(s / (w >> 4)) * 16, w: 16, h: 16 }),
    blockRect(b, w = 128) {
      const r = K.img.sectorRect(b >> 4, w), k = b & 15;
      return { x: r.x + (k % 4) * 4, y: r.y + (k >> 2) * 4, w: 4, h: 4 };
    },
    sectorAt: (x, y, w = 128) => (y >> 4) * (w >> 4) + (x >> 4),
    blockAt: (x, y, w = 128) => diskIndex(x, y, w) >> 4,
  };

  // ───────── sample art (flat grey levels so identical blocks really are identical) ─────────
  const LV = [18, 84, 150, 205, 250];
  const quant = (v) => LV.reduce((best, l) => (Math.abs(l - v) < Math.abs(best - v) ? l : best), LV[0]);
  K.LEVELS = LV;          // the five flat grey values every K.art picture is made of
  K.quant = quant;        // snap a 0..255 value to the nearest level (for custom art)
  const gy = (l) => `rgb(${LV[l]},${LV[l]},${LV[l]})`;
  const ell = (g, l, x, y, rx, ry, rot = 0) => { g.fillStyle = gy(l); g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 6.2832); g.fill(); };
  const poly = (g, l, pts) => { g.fillStyle = gy(l); g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); };
  const rect = (g, l, x, y, w, h) => { g.fillStyle = gy(l); g.fillRect(x, y, w, h); };
  const ART = {
    penguin(g) {
      rect(g, 3, 0, 0, 128, 128);
      rect(g, 2, 0, 112, 128, 16);
      ell(g, 0, 26, 76, 9, 26, 0.3); ell(g, 0, 102, 76, 9, 26, -0.3);
      ell(g, 0, 64, 70, 36, 48);
      ell(g, 4, 64, 82, 23, 33);
      ell(g, 4, 51, 42, 8, 9); ell(g, 4, 77, 42, 8, 9);
      ell(g, 0, 53, 43, 3.5, 4); ell(g, 0, 75, 43, 3.5, 4);
      poly(g, 2, [[54, 54], [74, 54], [64, 68]]);
      ell(g, 2, 48, 117, 13, 6); ell(g, 2, 80, 117, 13, 6);
    },
    heart(g) {
      rect(g, 0, 0, 0, 128, 128);
      g.fillStyle = gy(4);
      g.beginPath(); g.moveTo(64, 112);
      g.bezierCurveTo(8, 72, 8, 24, 40, 24); g.bezierCurveTo(54, 24, 64, 34, 64, 46);
      g.bezierCurveTo(64, 34, 74, 24, 88, 24); g.bezierCurveTo(120, 24, 120, 72, 64, 112); g.fill();
    },
    key(g) {
      rect(g, 0, 0, 0, 128, 128);
      ell(g, 4, 38, 64, 26, 26); ell(g, 0, 38, 64, 11, 11);
      rect(g, 4, 60, 56, 58, 16); rect(g, 4, 92, 72, 10, 18); rect(g, 4, 108, 72, 10, 12);
    },
    skull(g) {
      rect(g, 0, 0, 0, 128, 128);
      ell(g, 4, 64, 54, 42, 38); rect(g, 4, 40, 76, 48, 30);
      ell(g, 0, 46, 56, 11, 13); ell(g, 0, 82, 56, 11, 13);
      poly(g, 0, [[64, 68], [57, 82], [71, 82]]);
      for (let i = 0; i < 4; i++) rect(g, 0, 49 + i * 10, 92, 2, 14);
    },
    doc(g) {
      rect(g, 1, 0, 0, 128, 128);
      rect(g, 4, 20, 8, 88, 112);
      rect(g, 0, 32, 20, 48, 8);
      [36, 48, 60, 72, 84, 96].forEach((y, i) => rect(g, 1, 32, y, [64, 56, 64, 40, 64, 48][i], 4));
    },
    face(g) {
      rect(g, 1, 0, 0, 128, 128);
      ell(g, 4, 64, 64, 48, 48);
      ell(g, 0, 46, 52, 7, 9); ell(g, 0, 82, 52, 7, 9);
      g.strokeStyle = gy(0); g.lineWidth = 6; g.lineCap = 'round';
      g.beginPath(); g.arc(64, 68, 26, 0.35, Math.PI - 0.35); g.stroke();
    },
  };
  const artCache = {};
  /** K.art('penguin'|'heart'|'key'|'skull'|'doc'|'face'|'text:TOP\nSECRET') → Uint8Array(128*128) raster, 5 flat grey levels */
  K.art = (name) => {
    if (artCache[name]) return artCache[name];
    const cv = K.h('canvas', { width: 128, height: 128 }), g = cv.getContext('2d', { willReadFrequently: true });
    if (name.startsWith('text:')) {
      rect(g, 0, 0, 0, 128, 128);
      const lines = name.slice(5).split('\n'), size = Math.min(40, Math.floor(118 / lines.length));
      g.fillStyle = gy(4); g.textAlign = 'center'; g.textBaseline = 'middle';
      lines.forEach((ln, i) => {
        g.font = `900 ${size}px Arial Black, Arial, sans-serif`;
        const fit = Math.min(1, 116 / g.measureText(ln).width);
        g.font = `900 ${Math.floor(size * fit)}px Arial Black, Arial, sans-serif`;
        g.fillText(ln, 64, 64 + (i - (lines.length - 1) / 2) * size);
      });
    } else (ART[name] || ART.penguin)(g);
    const d = g.getImageData(0, 0, 128, 128).data, out = new Uint8Array(16384);
    for (let i = 0; i < 16384; i++) out[i] = quant(d[i * 4]);
    return (artCache[name] = out);
  };
  K.ART_NAMES = Object.keys(ART);

  K.KIND_LABEL = { plain: '평문', cipher: '암호문', key: '키', tweak: '섹터#', safe: '안전', danger: '공격' };
  window.K = K;
})();
