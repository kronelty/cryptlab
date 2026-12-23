/* CryptLab · Lab — shell: chapter registry, hash routing (#/chapter/scene), missions, progress.
   A chapter file calls Lab.chapter({id, num, group, icon, title, scenes:[{id, title, mission, insight, mount(ctx)}]}). */
(function () {
  'use strict';
  const K = window.K, C = window.C, h = K.h;
  const Lab = { chapters: [], W: 1040, H: 600, scale: 1 };
  const LS = 'cryptlab.v1';
  let progress = {};
  try { progress = JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { /* private mode */ }
  const save = () => { try { localStorage.setItem(LS, JSON.stringify(progress)); } catch (e) { /* ignore */ } };

  Lab.chapter = (def) => {
    Lab.chapters.push(def);
    Lab.chapters.sort((a, b) => a.num - b.num);
  };
  const keyOf = (ch, sc) => ch.id + '/' + sc.id;
  Lab.isDone = (key) => !!progress[key];
  Lab.go = (chId, sceneId) => { location.hash = '#/' + chId + (sceneId ? '/' + sceneId : ''); };

  let el = {}, cur = null;

  function build() {
    el.chapters = h('div', { id: 'chapters' });
    el.totalBar = h('i');
    el.totalTxt = h('span');
    el.reset = h('button', { id: 'reset', t: 'lab-reset', title: 'reset', onclick: onReset }, '↺');
    el.crumb = h('div', { id: 'crumb' });
    el.mission = h('div', { id: 'mission', t: 'lab-mission' });
    el.dots = h('div', { id: 'dots' });
    el.prev = h('button', { class: 'navb', t: 'lab-prev', onclick: () => step(-1) }, '‹');
    el.next = h('button', { class: 'navb', t: 'lab-next', onclick: () => step(1) }, '›');
    el.stage = h('div', { id: 'stage' });
    el.wrap = h('div', { id: 'stagewrap' }, el.stage);
    el.dock = h('div', { id: 'dock' });
    document.getElementById('app').append(
      h('nav', { id: 'rail' },
        h('div', { id: 'logo' }, '🔐', h('span', 'CRYPT', h('b', 'LAB'))),
        el.chapters,
        h('div', { id: 'railfoot' },
          h('div', { id: 'legend' }, Object.keys(K.KIND_LABEL).map((k) => h('span', { class: 'k-' + k }, h('i'), K.KIND_LABEL[k]))),
          h('div', { id: 'total' }, h('div', { class: 'bar' }, el.totalBar), el.totalTxt, el.reset))),
      h('main', { id: 'main' },
        h('header', { id: 'top' }, el.crumb, el.mission, h('div', { id: 'nav' }, el.dots, el.prev, el.next)),
        el.wrap, el.dock));
    new ResizeObserver(fit).observe(el.wrap);
    window.addEventListener('hashchange', mount);
    window.addEventListener('keydown', (e) => {
      if (e.target.closest('input, textarea, select') || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    });
  }

  function fit() {
    const r = el.wrap.getBoundingClientRect();
    const s = Math.max(0.2, Math.min((r.width - 24) / Lab.W, (r.height - 24) / Lab.H, 1.8));
    Lab.scale = s;
    el.stage.style.transform = `translate(${(-Lab.W * s) / 2}px,${(-Lab.H * s) / 2}px) scale(${s})`;
  }

  // rebuild a container but give focus back to the equivalent control (same data-t) if it had it
  function refill(box, kids) {
    const act = document.activeElement, t = act && box.contains(act) && act.dataset.t;
    box.replaceChildren(...kids);
    const again = t && box.querySelector('[data-t="' + t + '"]');
    if (again) again.focus({ preventScroll: true });
  }

  function renderRail() {
    let total = 0, done = 0, group = null;
    refill(el.chapters, Lab.chapters.map((ch) => {
      const pips = ch.scenes.map((sc) => { total++; const d = Lab.isDone(keyOf(ch, sc)); if (d) done++; return h('i', { class: d ? 'on' : '' }); });
      const gap = group !== null && ch.group !== group;
      group = ch.group;
      return h('button', { class: 'ch' + (cur && cur.ch === ch ? ' on' : '') + (gap ? ' gap' : ''), t: 'lab-ch-' + ch.id, onclick: () => Lab.go(ch.id) },
        h('span', { class: 'ch-n' }, String(ch.num).padStart(2, '0')), h('span', { class: 'ch-i' }, ch.icon), h('span', { class: 'ch-t' }, ch.title), h('span', { class: 'ch-p' }, pips));
    }));
    el.totalBar.style.width = (total ? (done / total) * 100 : 0) + '%';
    el.totalTxt.textContent = done + '/' + total;
    const on = el.chapters.querySelector('.ch.on');
    if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function renderTop() {
    const { ch, si } = cur, sc = ch.scenes[si];
    document.title = 'CryptLab · ' + ch.title;
    el.crumb.replaceChildren(h('span', { class: 'ci' }, ch.icon), h('span', ch.title), ...(sc && sc.title ? [h('span', { class: 'sep' }, '›'), h('span', { class: 'cs' }, sc.title)] : []));
    refill(el.dots, ch.scenes.map((s, i) =>
      h('button', { class: (i === si ? 'on ' : '') + (Lab.isDone(keyOf(ch, s)) ? 'done' : ''), t: 'lab-dot-' + i, title: s.title || '', onclick: () => Lab.go(ch.id, s.id) })));
    const done = sc && Lab.isDone(keyOf(ch, sc));
    el.mission.className = done ? 'done' : '';
    el.mission.replaceChildren(...(sc && sc.mission ? [h('span', { class: 'mi' }, done ? '✓' : '🎯'), h('span', sc.mission), sc.insight ? h('span', { class: 'ins' }, '💡 ' + sc.insight) : ''] : []));
    const flat = order(), at = flat.findIndex((f) => f.ch === ch && f.si === si);
    el.prev.disabled = at <= 0;
    el.next.disabled = at < 0 || at >= flat.length - 1;
    el.next.classList.toggle('go', !!(cur.fresh && !el.next.disabled));
  }

  // every (chapter, scene) in reading order; chapters without scenes still get one stop
  function order() {
    const out = [];
    for (const ch of Lab.chapters) {
      if (!ch.scenes.length) out.push({ ch, si: 0 });
      ch.scenes.forEach((_, si) => out.push({ ch, si }));
    }
    return out;
  }
  function step(d) {
    if (!cur) return;
    const flat = order(), at = flat.findIndex((f) => f.ch === cur.ch && f.si === cur.si), to = flat[at + d];
    if (to) Lab.go(to.ch.id, to.ch.scenes[to.si] && to.ch.scenes[to.si].id);
  }

  function parse() {
    const m = location.hash.replace(/^#\/?/, '').split('/');
    const ch = Lab.chapters.find((c) => c.id === m[0]);
    if (!ch) return null;
    const si = Math.max(0, ch.scenes.findIndex((s) => s.id === m[1]));
    return { ch, si };
  }

  function makeCtx(ch, sc) {
    const cleanups = [];
    let alive = true;
    const ctx = {
      stage: el.stage, dock: el.dock, K, C,
      get alive() { return alive; },
      /** mission accomplished (idempotent) */
      done() {
        if (!alive || (cur && cur.fresh)) return;
        progress[keyOf(ch, sc)] = 1;
        save();
        cur.fresh = true;
        renderRail();
        renderTop();
        K.burst(el.mission, { n: 22, spread: 110 });
      },
      onCleanup(fn) { cleanups.push(fn); },
      after(ms, fn) { const t = setTimeout(() => alive && fn(), ms); cleanups.push(() => clearTimeout(t)); return t; },
      every(ms, fn) { const t = setInterval(() => alive && fn(), ms); cleanups.push(() => clearInterval(t)); return t; },
      /** fn(dtSeconds, tSeconds) every animation frame until the scene is left */
      frame(fn) {
        let id, last = performance.now();
        const loop = (now) => { if (!alive) return; fn((now - last) / 1000, now / 1000); last = now; id = requestAnimationFrame(loop); };
        id = requestAnimationFrame(loop);
        cleanups.push(() => cancelAnimationFrame(id));
      },
      /** wrap a promise so it never settles after the scene is left — `await` chains just stop */
      live(p) { return new Promise((res, rej) => p.then((v) => alive && res(v), (e) => alive && rej(e))); },
      sleep(ms) { return ctx.live(K.sleep(ms)); },
      tween(ms, fn, ease) { return ctx.live(K.tween(ms, (t) => alive && fn(t), ease)); },
      fly(from, to, o) { return ctx.live(K.fly(from, to, o)); },
      _end() { alive = false; cleanups.forEach((f) => { try { f(); } catch (e) { console.error(e); } }); },
    };
    return ctx;
  }

  function mount() {
    const at = parse();
    if (!at) { const f = Lab.chapters[0]; if (f) location.replace('#/' + f.id); return; }
    if (cur && cur.ctx) cur.ctx._end();
    document.querySelectorAll('.fx-fly, .fx-dot').forEach((n) => n.remove());
    el.stage.replaceChildren();
    el.dock.replaceChildren();
    const sc = at.ch.scenes[at.si];
    cur = { ch: at.ch, si: at.si, ctx: null, fresh: false };
    progress._last = location.hash;
    save();
    renderRail();
    renderTop();
    if (!sc) { el.stage.append(h('div', { class: 'huge', style: { opacity: 0.25 } }, at.ch.icon)); return; }
    cur.ctx = makeCtx(at.ch, sc);
    try { sc.mount(cur.ctx); } catch (e) {
      console.error(e);
      el.stage.replaceChildren(h('div', { class: 'err' }, String((e && e.stack) || e)));
    }
  }

  let armT = 0;
  function onReset() {
    if (!el.reset.classList.contains('arm')) {
      el.reset.classList.add('arm');
      armT = setTimeout(() => el.reset.classList.remove('arm'), 2500);
      return;
    }
    clearTimeout(armT);
    el.reset.classList.remove('arm');
    progress = { _last: progress._last };
    save();
    if (cur) cur.fresh = false;
    renderRail();
    renderTop();
  }

  /** for tests: where are we and is the mission done */
  Lab.current = () => cur && { chapter: cur.ch.id, scene: cur.ch.scenes[cur.si] && cur.ch.scenes[cur.si].id, done: cur.fresh, wasDone: !!(cur.ch.scenes[cur.si] && Lab.isDone(keyOf(cur.ch, cur.ch.scenes[cur.si]))) };

  Lab.start = () => {
    build();
    fit();
    if (!parse() && progress._last) { try { history.replaceState(null, '', progress._last); } catch (e) { location.hash = progress._last; } }
    mount();
  };
  window.Lab = Lab;
})();
