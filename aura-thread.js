/* Aura — the thread.
   One line runs through the whole product. On the home page it leaves the rule
   under whichever place you are looking at, and takes the shape of what happens
   to a thought there. The dot is the thought.

     today     — it is held in a pause, and breathes
     express   — it is written; the line ahead of it is not there yet
     week      — it leaves a mark on the days you came
     record    — it is folded and put away
     overtime  — it passes the same point again, a wider circle each time
     remember  — it is kept in a knot

   On the home page: <aura-thread></aura-thread> inside [data-thread-home],
   beside rows marked [data-thread-row="today"] and so on.

   For a single moment inside a screen: <aura-thread play="line record">. It
   takes those shapes in turn, then rests. An empty play draws nothing. */

(function () {
  if (customElements.get('aura-thread')) return;

  const N = 460;                 // points along the line
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const range = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));

  // ── The six shapes ──────────────────────────────────────────────
  // Points in figure units: 0,0 is the middle, 1 is the figure's radius.
  const SHAPES = {
    line: () => range(20, (t) => [-1 + t * 2, 0]),
    today: () => range(48, (t) => {
      const a = -Math.PI / 2 + t * TAU;
      return [Math.cos(a) * 0.8, Math.sin(a) * 0.8];
    }),
    express: () => range(150, (t) => {
      // loops of uneven height: a hand, not a wave
      const a = t * TAU * 8.5;
      const h = 0.2 + 0.13 * Math.sin(t * 9.1 + 0.6) + 0.1 * Math.sin(t * 21.7);
      return [-1.02 + t * 2.04 + Math.sin(a) * 0.115, 0.1 - Math.cos(a) * h - h * 0.3 + Math.sin(t * 5) * 0.05];
    }),
    week: () => range(40, (t) => [-1 + t * 2, Math.sin(t * TAU * 1.5 + 0.4) * 0.05]),
    record: () => {
      const pts = [], rows = 7, w = 0.8, gap = 0.2, r = gap / 2;
      for (let k = 0; k < rows; k++) {
        const y = (k - (rows - 1) / 2) * gap, dir = k % 2 ? -1 : 1;
        range(12, (t) => pts.push([dir * (-w + t * 2 * w), y]));
        if (k < rows - 1) range(8, (t) => pts.push([dir * (w + Math.sin(t * Math.PI) * r), y + r - Math.cos(t * Math.PI) * r]));
      }
      return pts;
    },
    overtime: () => {
      // circles that all touch one point
      const pts = [];
      [0.2, 0.37, 0.56, 0.78].forEach((r) => range(44, (t) => {
        const a = Math.PI / 2 - t * TAU;
        pts.push([Math.cos(a) * r, 0.78 - r + Math.sin(a) * r]);
      }));
      return pts;
    },
    remember: () => range(110, (t) => {
      // a trefoil, left open so the line can come in and leave again
      const a = -0.62 * Math.PI + (0.045 + t * 0.91) * TAU;
      return [(Math.sin(a) + 2 * Math.sin(2 * a)) * 0.29, -(Math.cos(a) - 2 * Math.cos(2 * a)) * 0.29];
    }),
  };
  const ORDER = Object.keys(SHAPES);
  const PRESENT = [1, 0, 1, 1, 0, 1, 1];     // the same week the app shows

  // a smooth curve through the points, then N points evenly spaced along it
  function trace(pts) {
    const out = [], len = [0];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const steps = clamp(Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 4), 2, 60);
      for (let s = 0; s < steps; s++) {
        const t = s / steps, t2 = t * t, t3 = t2 * t;
        out.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (p2[k] - p0[k]) * t
          + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t3)));
      }
    }
    out.push(pts[pts.length - 1]);
    for (let i = 1; i < out.length; i++) len.push(len[i - 1] + Math.hypot(out[i][0] - out[i - 1][0], out[i][1] - out[i - 1][1]));
    const total = len[len.length - 1], res = [];
    for (let i = 0, j = 0; i < N; i++) {
      const d = (i / (N - 1)) * total;
      while (j < len.length - 2 && len[j + 1] < d) j++;
      const f = (d - len[j]) / (len[j + 1] - len[j] || 1);
      res.push([out[j][0] + (out[j + 1][0] - out[j][0]) * f, out[j][1] + (out[j + 1][1] - out[j][1]) * f]);
    }
    return res;
  }

  class AuraThread extends HTMLElement {
    static get observedAttributes() { return ['play']; }
    attributeChangedCallback(_, was, now) { if (this.canvas && was !== now) this.play(); }

    // one small moment: draw the first shape, then become the next
    play() {
      const steps = (this.getAttribute('play') || '').split(' ').filter((n) => SHAPES[n]);
      clearTimeout(this.next);
      this.idle = !steps.length;
      if (this.idle) { if (this.ctx) this.ctx.clearRect(0, 0, this.w, this.h); return; }
      if (this.still.matches) steps.splice(0, steps.length - 1);
      this.p = this.dot = this.held = this.to = null;
      this.shape = steps[0]; this.clock = 0; this.w = 0;
      if (steps[1]) this.next = setTimeout(() => this.show(steps[1]), 1000);
    }

    connectedCallback() {
      if (this.canvas) return this.start();
      this.setAttribute('aria-hidden', 'true');
      this.canvas = document.createElement('canvas');
      this.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%';
      this.appendChild(this.canvas);
      this.still = matchMedia('(prefers-reduced-motion: reduce)');
      this.narrow = matchMedia('(max-width: 900px)');
      this.shape = 'today';
      this.clock = 0;            // time since this shape was chosen
      this.age = 0;
      this.pointer = null;
      this.dot = null;
      this.held = null;          // the shape the dot has settled into
      this.marks = 0;            // how far the week's marks have come up
      this.ahead = 1;            // strength of the line beyond the dot
      this.alone = this.hasAttribute('play');
      if (this.alone) this.play();
      this.start();
    }

    start() {
      this.home = this.closest('[data-thread-home]') || document.body;
      const row = (e) => e.target.closest && e.target.closest('[data-thread-row]');
      this.on = this.alone ? [] : [
        [this.home, 'pointerover', (e) => { if (e.pointerType !== 'touch' && !this.narrow.matches && row(e)) this.show(row(e).dataset.threadRow); }],
        [this.home, 'focusin', (e) => { if (row(e)) this.show(row(e).dataset.threadRow); }],
        [this.home, 'pointermove', (e) => { this.pointer = e.pointerType === 'touch' ? null : [e.clientX, e.clientY]; }],
        [this.home, 'pointerleave', () => { this.pointer = null; }],
        [window, 'scroll', () => this.follow()],
      ];
      this.on.forEach(([t, n, f]) => t.addEventListener(n, f, { passive: true }));
      this.sizes = new ResizeObserver(() => this.measure());
      this.sizes.observe(this); this.sizes.observe(this.home);
      if (document.fonts) document.fonts.ready.then(() => this.measure());
      this.last = performance.now();
      const loop = (now) => { this.raf = requestAnimationFrame(loop); this.frame(now); };
      this.raf = requestAnimationFrame(loop);
    }

    disconnectedCallback() {
      clearTimeout(this.next);
      cancelAnimationFrame(this.raf);
      this.sizes.disconnect();
      this.on.forEach(([t, n, f]) => t.removeEventListener(n, f));
    }

    rows() { return this.alone ? [] : [...this.home.querySelectorAll('[data-thread-row]')]; }

    // on a narrow screen there is nothing to hover, so reading drives it
    follow() {
      if (!this.narrow.matches || !this.offsetParent) return;
      const box = this.getBoundingClientRect(), max = document.documentElement.scrollHeight - innerHeight;
      this.toggleAttribute('data-stuck', box.top <= 0);
      // the reading line starts just under the thread and reaches the last row at the end
      const line = box.bottom + (innerHeight - box.bottom) * (0.1 + 0.6 * clamp(scrollY / (max || 1), 0, 1));
      let best = null, near = Infinity;
      this.rows().forEach((r) => {
        const b = r.getBoundingClientRect(), d = Math.abs((b.top + b.bottom) / 2 - line);
        if (d < near) { near = d; best = r; }
      });
      if (best) this.show(best.dataset.threadRow);
    }

    show(name) {
      if (!SHAPES[name] || (name === this.shape && this.to)) return;
      this.shape = name;
      this.clock = 0;
      this.aim();
    }

    measure() {
      const b = this.getBoundingClientRect();
      if (!b.width || !b.height) return;
      const dpr = Math.min(devicePixelRatio || 1, 2);
      const moved = this.w && (this.w !== b.width || this.h !== b.height);
      this.w = b.width; this.h = b.height;
      this.canvas.width = Math.round(b.width * dpr); this.canvas.height = Math.round(b.height * dpr);
      this.ctx = this.canvas.getContext('2d');
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this.ink = getComputedStyle(this).color;
      this.paper = getComputedStyle(this.home).backgroundColor;
      this.aim();
      if (moved && this.p) this.settle();
    }

    aim() {
      if (!this.w) return;
      const { w, h, shape } = this, narrow = this.alone || this.narrow.matches;
      this.rows().forEach((r) => r.toggleAttribute('data-on', r.dataset.threadRow === shape));
      const R = narrow ? Math.min(h * 0.4, w * 0.36) : Math.min(h * 0.34, w * 0.34);
      const cx = w * 0.5, cy = h * 0.5;
      this.R = R; this.cx = cx; this.cy = cy;
      const fig = SHAPES[shape]().map(([x, y]) => [cx + x * R, cy + y * R]);

      // it leaves from the end of the rule under the chosen row
      let y0 = cy;
      if (!narrow) {
        const r = this.rows().find((e) => e.dataset.threadRow === shape);
        if (r) y0 = r.getBoundingClientRect().bottom - this.getBoundingClientRect().top - 0.5;
      }
      const a = fig[0], a2 = fig[1], z = fig[fig.length - 1], z2 = fig[fig.length - 2];
      const dir = (p, q) => { const d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; };
      const bez = (p, c, d, q, n) => range(n, (t) => [0, 1].map((k) => (1 - t) ** 3 * p[k] + 3 * (1 - t) ** 2 * t * c[k] + 3 * (1 - t) * t * t * d[k] + t ** 3 * q[k]));
      const inD = dir(a, a2), outD = dir(z2, z);
      const end = [w + 30, z[1] + (cy - z[1]) * 0.4];
      const near = (p, q) => Math.min(R * 0.6, Math.hypot(q[0] - p[0], q[1] - p[1]) * 0.45);
      const ra = near([0, y0], a), rz = near(z, end);
      const inn = bez([0, y0], [Math.max(a[0] * 0.5, 24), y0], [a[0] - inD[0] * ra, a[1] - inD[1] * ra], a, 26);
      const out = bez(z, [z[0] + outD[0] * rz, z[1] + outD[1] * rz], [end[0] - rz, end[1]], end, 26);
      const line = [...inn.slice(0, -1), ...fig, ...out.slice(1)];
      this.to = trace(line);

      // where the figure begins and ends along the line
      const lenOf = (l) => l.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0), 0);
      const total = lenOf(line);
      this.u0 = lenOf(inn) / total; this.u1 = 1 - lenOf(out) / total;
      this.over = shape === 'remember' ? this.crossings(this.to) : this.over;
      if (this.still.matches) this.settle();
    }

    // Where the line crosses itself. Going over, then under, then over is what
    // makes it a knot instead of a flower.
    crossings(q) {
      const hits = [];
      for (let i = 0; i < N - 1; i++) for (let j = i + 4; j < N - 1; j++) {
        const [ax, ay] = q[i], [bx, by] = q[i + 1], [cx, cy] = q[j], [dx, dy] = q[j + 1];
        const rx = bx - ax, ry = by - ay, sx = dx - cx, sy = dy - cy, den = rx * sy - ry * sx;
        if (!den) continue;
        const t = ((cx - ax) * sy - (cy - ay) * sx) / den, u = ((cx - ax) * ry - (cy - ay) * rx) / den;
        if (t >= 0 && t < 1 && u >= 0 && u < 1) hits.push(i, j);
      }
      return hits.sort((a, b) => a - b).filter((_, k) => k % 2 === 0);
    }

    settle() { this.p = this.to.map((q) => [q[0], q[1], 0, 0]); this.age = 9; }

    frame(now) {
      const dt = clamp((now - this.last) / 1000, 0, 0.04);
      this.last = now;
      if (this.idle) return;
      if (!this.offsetParent) { this.w = 0; return; }   // home is not on screen
      if (!this.w) { this.measure(); if (!this.w) return; }
      const still = this.still.matches;
      if (!this.p) this.settle(), this.age = still ? 9 : 0;
      this.clock += dt; this.age += dt;
      const T = this.age, { to, p, R } = this;

      // The start answers first and the rest is drawn after it, like a real line.
      if (!still) for (let i = 0; i < N; i++) {
        const k = 6.4 - 3.7 * (i / N), q = to[i], c = p[i];
        for (let a = 0; a < 2; a++) {
          const d = c[a] - q[a], v = c[a + 2], tmp = (v + k * d) * dt, e = Math.exp(-k * dt);
          c[a] = q[a] + (d + tmp) * e; c[a + 2] = (v - k * tmp) * e;
        }
      }

      // at rest it is never quite still
      const breath = this.shape === 'today' ? 1 + 0.035 * Math.sin((this.clock * TAU) / 7) : 1;
      this.breath = (this.breath || 1) + (breath - (this.breath || 1)) * Math.min(1, dt * 2);
      const box = this.pointer && this.getBoundingClientRect();
      const px = box ? this.pointer[0] - box.left : 0, py = box ? this.pointer[1] - box.top : 0;
      this.pull = clamp((this.pull || 0) + (box ? dt * 2 : -dt * 2), 0, 1);
      const pts = p.map((c, i) => {
        const u = i / N, free = Math.min(1, u * 9);
        let x = c[0], y = c[1];
        if (!still) {
          x += Math.sin(T * 0.43 + u * 13) * 1.6 * free;
          y += (Math.sin(T * 0.56 + u * 9.5) * 2.4 + Math.sin(T * 0.31 + u * 23) * 1.2) * free;
          // the breath fades in along the line, so the loop never tears where it closes
          const b = 1 + (this.breath - 1) * clamp((u - this.u0 + 0.04) / 0.12, 0, 1) * clamp((this.u1 + 0.04 - u) / 0.12, 0, 1);
          x = this.cx + (x - this.cx) * b; y = this.cy + (y - this.cy) * b;
          // it leans toward you a little, the way a hanging thread does
          if (box) { const dx = px - x, dy = py - y, g = Math.exp(-(dx * dx + dy * dy) / 9000) * 0.16 * this.pull * free; x += dx * g; y += dy * g; }
        }
        return [x, y];
      });
      // while it is changing shape it stays soft; no corners, even for a moment
      const soft = still ? 0 : Math.round(16 * (this.clock / 0.4) * Math.exp(1 - this.clock / 0.4));
      if (soft > 0) {
        const sum = [[0, 0]];
        pts.forEach((q, i) => sum.push([sum[i][0] + q[0], sum[i][1] + q[1]]));
        for (let i = 0; i < N; i++) {
          const m = Math.min(soft, i, N - 1 - i), n = 2 * m + 1;
          pts[i] = [(sum[i + m + 1][0] - sum[i - m][0]) / n, (sum[i + m + 1][1] - sum[i - m][1]) / n];
        }
      }
      this.draw(pts, dt, still);
    }

    // where the thought is, for each shape
    thought(pts, still) {
      const at = (u) => pts[clamp(Math.round(u * (N - 1)), 0, N - 1)];
      const c = this.clock, span = (f) => this.u0 + (this.u1 - this.u0) * f;
      const mid = [this.cx, this.cy];
      switch (this.shape) {
        case 'today': return { at: mid, r: 5.5 + (still ? 0 : 1.6 * Math.sin((c * TAU) / 7)), u: 1 };
        case 'express': { const u = still ? span(0.72) : span(0.06 + 0.9 * (0.5 - 0.5 * Math.cos((Math.max(0, c - 0.5) * TAU) / 22))); return { at: at(u), r: 4.5, u, writing: true }; }
        case 'week': return { at: at(span(0.5 + 3 * 1.02 / 7)), r: 5, u: 1 };
        case 'record': return { at: at(span(1)), r: 4.5, u: 1 };
        case 'overtime': { const u = still ? span(1) : span((0.04 + c / 17) % 1); return { at: at(u), r: 4.5, u: 1 }; }
        default: return { at: mid, r: 5, u: 1 };
      }
    }

    draw(pts, dt, still) {
      const { ctx, w, h } = this;
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = ctx.fillStyle = this.ink;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.lineWidth = 1.35;

      const t = this.thought(pts, still);
      const shown = still ? 1 : clamp(this.age / 2.6, 0, 1), intro = 1 - (1 - shown) ** 3;
      const ease = (a, b, k) => (still ? b : a + (b - a) * Math.min(1, dt * k));
      this.ahead = ease(this.ahead, t.writing ? 0.2 : 0.78, 1.6);
      const cut = t.writing ? Math.round(t.u * (N - 1)) : N - 1, end = Math.round(intro * (N - 1));
      const line = (from, to, alpha) => {
        if (to - from < 1) return;
        ctx.globalAlpha = alpha; ctx.beginPath(); ctx.moveTo(pts[from][0], pts[from][1]);
        for (let i = from + 1; i < to; i++) ctx.quadraticCurveTo(pts[i][0], pts[i][1], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2);
        ctx.lineTo(pts[to][0], pts[to][1]); ctx.stroke();
      };
      line(0, Math.min(cut, end), 0.78);
      if (t.writing) line(cut, end, this.ahead);

      this.knot = ease(this.knot || 0, this.shape === 'remember' && (still || this.clock > 1.1) ? 1 : 0, this.shape === 'remember' ? 2.4 : 9);
      if (this.knot > 0.02 && this.over) this.over.forEach((i) => {
        const from = clamp(i - 4, 0, N - 1), to = clamp(i + 5, 0, N - 1);
        ctx.globalCompositeOperation = 'destination-out'; ctx.lineCap = 'butt'; ctx.lineWidth = 11 * this.knot; line(from, to, 1);
        ctx.globalCompositeOperation = 'source-over'; ctx.lineWidth = 1.35; line(from - 1, to + 1, 0.78); ctx.lineCap = 'round';
      });

      // the week: filled where you came, hollow where you did not
      this.marks = ease(this.marks, this.shape === 'week' && (still || this.clock > 0.9) ? 1 : 0, this.shape === 'week' ? 1.8 : 6);
      if (this.marks > 0.01) PRESENT.forEach((here, i) => {
        const m = clamp(this.marks * 2.2 - i * 0.17, 0, 1), q = pts[Math.round((this.u0 + (this.u1 - this.u0) * (0.5 + (i - 3) * 1.02 / 7)) * (N - 1))];
        if (!q || !m) return;
        ctx.beginPath(); ctx.arc(q[0], q[1], 5 * m, 0, TAU);
        ctx.globalAlpha = 1; ctx.fillStyle = this.paper; ctx.fill();
        ctx.fillStyle = this.ink; ctx.globalAlpha = m * (here ? 0.8 : 0.5); here ? ctx.fill() : ctx.stroke();
      });

      // over time: the point it keeps coming back to
      this.point = ease(this.point || 0, this.shape === 'overtime' && (still || this.clock > 0.8) ? 1 : 0, 2.2);
      if (this.point > 0.01) {
        const x = this.cx, y = this.cy + 0.78 * this.R, near = this.dot ? Math.exp(-((this.dot[0] - x) ** 2 + (this.dot[1] - y) ** 2) / 500) : 0;
        ctx.globalAlpha = this.point * (0.35 + near * 0.35); ctx.beginPath(); ctx.arc(x, y, 9 + near * 5, 0, TAU); ctx.stroke();
      }

      // the thought
      // it glides over from wherever it was, then stays exactly on its place
      if (this.held !== this.shape) {
        this.slip = this.dot ? [this.dot[0] - t.at[0], this.dot[1] - t.at[1], this.dot[2] - t.r] : [0, 0, 0];
        this.held = this.shape;
      }
      const fade = still ? 0 : Math.exp(-2.6 * dt);
      this.slip = this.slip.map((v) => v * fade);
      this.dot = [t.at[0] + this.slip[0], t.at[1] + this.slip[1], t.r + this.slip[2]];
      ctx.globalAlpha = (this.shape === 'week' ? 1 - this.marks : 1) * intro;
      ctx.beginPath(); ctx.arc(this.dot[0], this.dot[1], Math.max(0, this.dot[2]), 0, TAU); ctx.fill();
      ctx.globalAlpha = 1;
    }
  }

  customElements.define('aura-thread', AuraThread);
})();
