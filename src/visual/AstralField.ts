import type { FieldOptions } from './field-options';
import type { FieldReaction, FieldSuture } from '../interaction/signals';
import { AstralGPU } from './AstralGPU';

interface Point { x: number; y: number }
export interface AstralLayout { right: number; bottom: number; portals: Point[]; reading: boolean }
// Signed width turns a sheet inside out at its caustics. Shear keeps the
// projection asymmetric instead of making parallel sine waves.
type Knot = [x: number, y: number, width: number, shear: number, light: number];
interface Strand { points: Float32Array; alpha: number; width: number; depth: number; projected: Float32Array; binding: Float32Array }
interface Sheet { strands: Strand[]; light: Float32Array; arc: Float32Array; pink: number; opacity: number; axis: 'x' | 'y' }
interface Pulse extends Point { age: number; origins: { arc: number; weight: number }[] }

const clamp = (n: number, a = 0, b = 1) => Math.max(a, Math.min(b, n));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const NX = 33, NY = 23, STEPS = 192;

function sample(knots: Knot[], t: number, dimension: number) {
  const scaled = clamp(t) * (knots.length - 1);
  const i = Math.min(Math.floor(scaled), knots.length - 2), u = scaled - i;
  const a = knots[Math.max(0, i - 1)][dimension], b = knots[i][dimension];
  const c = knots[i + 1][dimension], d = knots[Math.min(knots.length - 1, i + 2)][dimension];
  return b + .5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a)));
}

/** Projected luminous sheets with a damped, event-driven displacement field.
 * Geometry and exposure are prepared on resize; React never runs in a frame.
 */
export class AstralField {
  private ctx: CanvasRenderingContext2D | null;
  private output: CanvasRenderingContext2D | null;
  private gpu: AstralGPU | null;
  private atmosphere = document.createElement('canvas');
  private veil = document.createElement('canvas');
  private layer = document.createElement('canvas');
  private width = 1;
  private height = 1;
  private dpr = 1;
  private sheets: Sheet[] = [];
  private layout!: AstralLayout;
  private grid = new Float32Array(NX * NY * 4);
  private raf = 0;
  private last = 0;
  private disposed = false;
  private cursor = { x: .5, y: .6 };
  private destination = { x: .5, y: .6 };
  private presence = 0;
  private until = 0;
  private pulses: Pulse[] = [];
  private lastImpulse = -Infinity;
  private observer: ResizeObserver;
  private mapped = { x: 0, y: 0 };
  private frames = 0;
  private visualTime = 0;
  private suture = [0.5, 0.5, 0.2, 0.2];
  private sutureTarget = [0.5, 0.5, 0.2, 0.2];
  private sutureStrength = 0;
  private sutureTargetStrength = 0;

  constructor(private canvas: HTMLCanvasElement, private options: FieldOptions, private measure: () => AstralLayout, forceCanvas = false) {
    this.gpu = forceCanvas ? null : AstralGPU.create(canvas, () => this.wake());
    this.output = this.gpu ? null : canvas.getContext('2d', { alpha: false });
    this.ctx = this.gpu ? null : this.layer.getContext('2d');
    canvas.dataset.renderer = this.gpu ? 'webgl2' : 'canvas2d';
    this.observer = new ResizeObserver(this.resize);
    this.observer.observe(canvas);
    window.addEventListener('pointermove', this.move, { passive: true });
    window.addEventListener('pointerdown', this.press, { passive: true });
    window.addEventListener('pointerup', this.release, { passive: true });
    window.addEventListener('pointercancel', this.leave);
    window.addEventListener('blur', this.leave);
    document.documentElement.addEventListener('pointerleave', this.leave);
    window.addEventListener('field-focus', this.focus);
    window.addEventListener('field-reaction', this.reaction);
    window.addEventListener('field-suture', this.openSuture);
    document.addEventListener('visibilitychange', this.visibility);
    try { this.resize(); }
    catch (error) { this.dispose(); throw error; }
  }

  update(options: FieldOptions) {
    const rearrange = options.reading !== this.options.reading || options.creations !== this.options.creations;
    const recolor = options.theme !== this.options.theme;
    this.options = options;
    if (!options.creations) this.sutureStrength = this.sutureTargetStrength = 0;
    if (rearrange) { this.resize(); return; }
    this.gpu?.setAppearance(options.theme, this.layout.reading);
    this.canvas.dataset.palette = options.theme;
    if (recolor && !this.gpu) this.paintAtmosphere();
    if (this.still) this.clearMotion();
    if (recolor) this.draw();
    this.wake();
  }

  reset() { this.resize(); }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    this.observer.disconnect();
    this.gpu?.dispose();
    window.removeEventListener('pointermove', this.move);
    window.removeEventListener('pointerdown', this.press);
    window.removeEventListener('pointerup', this.release);
    window.removeEventListener('pointercancel', this.leave);
    window.removeEventListener('blur', this.leave);
    document.documentElement.removeEventListener('pointerleave', this.leave);
    window.removeEventListener('field-focus', this.focus);
    window.removeEventListener('field-reaction', this.reaction);
    window.removeEventListener('field-suture', this.openSuture);
    document.removeEventListener('visibilitychange', this.visibility);
  }

  private get still() { return this.options.paused || this.options.reducedMotion; }

  private clearMotion() {
    this.grid.fill(0);
    this.pulses = [];
    this.lastImpulse = -Infinity;
    this.presence = 0;
    this.until = 0;
  }

  private resize = () => {
    const rect = this.canvas.getBoundingClientRect();
    this.width = Math.max(1, rect.width);
    this.height = Math.max(1, rect.height);
    this.dpr = Math.min(devicePixelRatio || 1, this.gpu ? 1.5 : 1, Math.sqrt((this.gpu ? 3_000_000 : 1_800_000) / (this.width * this.height)));
    this.canvas.width = Math.round(this.width * this.dpr);
    this.canvas.height = Math.round(this.height * this.dpr);
    if (!this.gpu) {
      this.layer.width = this.canvas.width;
      this.layer.height = this.canvas.height;
    }
    this.layout = this.measure();
    this.canvas.dataset.view = this.options.reading ? 'reading' : 'presence';
    this.canvas.dataset.palette = this.options.theme;
    this.clearMotion();
    this.generate();
    if (this.gpu) {
      this.gpu.setAppearance(this.options.theme, this.layout.reading);
      this.gpu.resize(this.width, this.height, this.dpr);
      this.gpu.upload(this.sheets, this.layout);
    } else this.paintAtmosphere();
    this.wake();
  };

  private generate() {
    const [a = { x: .258, y: .527 }, b = { x: .732, y: .547 }] = this.layout.reading
      ? [{ x: .258, y: .527 }, { x: .732, y: .547 }] : this.layout.portals;
    const mobile = this.width <= 760;
    // The main fold shares the actual HTML navigation foci, even on a narrow
    // screen. All other paths have different extents, curvature and depth.
    const middle = { x: lerp(a.x, b.x, .54), y: lerp(a.y, b.y, .5) + .035 };
    const routes: { knots: Knot[]; count: number; pink: number; opacity: number }[] = [
      { count: 68, pink: .7, opacity: 1.12, knots: [
        [-.14, .78, .12, -.25, .12], [.08, a.y + .1, .085, -.45, .25],
        [a.x, a.y, .0015, .4, 1], [a.x + .10, a.y - .045, -.105, .18, .58],
        [middle.x, middle.y, -.0018, .3, 1], [b.x - .09, b.y + .055, .068, -.55, .48],
        [b.x, b.y, .0018, -.3, 1], [.815, b.y - .075, -.034, -.12, .62],
        [.91, b.y - .104, -.004, .15, .9], [1.13, b.y - .11, -.08, .5, .35],
      ] },
      { count: 48, pink: .2, opacity: .6, knots: [
        [-.12, .32, -.07, .4, .06], [.10, a.y + .005, .07, .4, .2],
        [a.x, a.y, .002, -.4, .85], [a.x + .055, a.y - .025, .115, -.08, .4],
        [middle.x, middle.y, -.003, -.2, .8], [.68, b.y - .03, -.15, .35, .15],
        [.904, .329, .003, .1, .83], [1.1, .14, .1, .4, .25],
      ] },
      { count: 46, pink: .24, opacity: .76, knots: [
        [.77, -.12, .07, .8, .28], [.645, .112, .002, 1.1, .8],
        [.565, .225, -.055, .55, .23], [.60, .304, -.002, .8, .68],
        [.675, .408, .085, -.15, .15], [b.x, b.y, .002, -.3, 1],
        [.61, b.y + .145, -.06, .4, .1], [.45, .79, -.04, .1, .02],
      ] },
      { count: 40, pink: .75, opacity: .68, knots: [
        [.17, .94, .04, -.8, .01], [.34, .69, -.07, .3, .15],
        [.42, .62, -.002, .4, .68], [.61, .685, .06, -.2, .2],
        [.78, .76, -.003, .4, .5], [.86, .70, -.026, .2, .9], [1.13, .51, -.085, -.3, .35],
      ] },
      { count: 24, pink: .32, opacity: .28, knots: [
        [.10, .77, .005, .1, .02], [.21, .62, .045, -.8, .18],
        [a.x - .01, a.y - .08, .064, .5, .5], [.32, .40, .018, .4, .23],
        [.40, .46, -.035, -.6, .12], [.42, .65, -.003, -.4, .42], [.29, .82, -.07, .3, .02],
      ] },
    ];
    this.sheets = routes.map((route, sheetIndex) => {
      const count = Math.round(route.count * (mobile ? .65 : 1));
      const light = new Float32Array(STEPS + 1);
      const strands: Strand[] = [];
      for (let j = 0; j < count; j++) {
        const s = j / (count - 1) * 2 - 1;
        const across = Math.sign(s) * Math.pow(Math.abs(s), .84);
        const points = new Float32Array((STEPS + 1) * 2);
        for (let k = 0; k <= STEPS; k++) {
          const t = k / STEPS;
          const width = sample(route.knots, t, 2), shear = sample(route.knots, t, 3);
          const fold = (1 - across * across) * width;
          let x = sample(route.knots, t, 0) + across * width * shear + fold * .18;
          let y = sample(route.knots, t, 1) + across * width + fold * .26;
          // A small nonperiodic divergence leaves individual filaments visible
          // while every strand still passes through the same optical folds.
          y += width * .035 * Math.sin(t * (7 + sheetIndex * 1.7) + s * 3) * (1 - s * s);
          if (mobile) {
            if (sheetIndex > 1) x = .65 + (x - .65) * 1.15;
            if (sheetIndex > 1) y = .35 + y * .55;
          }
          if (this.layout.reading) {
            x = (mobile ? .86 : .80) + (x - .5) * (mobile ? .60 : .42);
            y = .53 + (y - .55) * 1.05;
          }
          points[k * 2] = x; points[k * 2 + 1] = y;
          if (!j) light[k] = clamp(sample(route.knots, t, 4));
        }
        const edge = Math.pow(Math.abs(s), 9);
        const depth = .55 + sheetIndex * .055 + s * .1;
        const binding = new Float32Array(this.gpu ? 0 : (STEPS + 1) * 6);
        if (!this.gpu) for (let k = 0; k <= STEPS; k++) {
          const x = points[k * 2], y = points[k * 2 + 1];
          const gx = clamp(x) * (NX - 1), gy = clamp(y) * (NY - 1);
          const col = Math.min(Math.floor(gx), NX - 2), row = Math.min(Math.floor(gy), NY - 2);
          const u = gx - col, v = gy - row, index = k * 6;
          let pin = depth;
          for (const p of this.layout.portals) pin *= 1 - Math.exp(-((x - p.x) ** 2 + (y - p.y) ** 2) / .0007);
          binding[index] = (row * NX + col) * 4;
          binding[index + 1] = (1-u)*(1-v); binding[index + 2] = u*(1-v);
          binding[index + 3] = (1-u)*v; binding[index + 4] = u*v; binding[index + 5] = pin;
        }
        strands.push({ points, projected: new Float32Array(this.gpu ? 0 : points.length), binding, alpha: (.58 + edge * .85) * (.83 + .17 * Math.sin(j * 2.4)), width: .37 + edge * .16, depth });
      }
      const arc = new Float32Array(STEPS + 1);
      const central = strands[Math.floor(strands.length / 2)].points;
      for (let k = 1; k <= STEPS; k++) {
        arc[k] = arc[k - 1] + Math.hypot((central[k * 2] - central[(k - 1) * 2]) * this.width / this.height, central[k * 2 + 1] - central[(k - 1) * 2 + 1]);
      }
      return { strands, light, arc, pink: route.pink, opacity: route.opacity, axis: sheetIndex === 2 ? 'y' : 'x' };
    });
    this.canvas.dataset.strands = String(this.sheets.reduce((n, sheet) => n + sheet.strands.length, 0));
  }

  private paintAtmosphere() {
    const light = this.options.theme === 'light';
    this.atmosphere.width = this.canvas.width;
    this.atmosphere.height = this.canvas.height;
    const ctx = this.atmosphere.getContext('2d')!;
    ctx.scale(this.dpr, this.dpr);
    ctx.fillStyle = light ? '#e6e2e8' : '#07060b'; ctx.fillRect(0, 0, this.width, this.height);
    const glows: [number, number, number, number, string][] = [
      [.63, .25, .24, .045, '110,77,167'], [.67, .68, .30, .055, '98,61,151'],
      ...this.layout.portals.map(p => [p.x, p.y, .21, .27, '162,66,199'] as [number, number, number, number, string]),
    ];
    for (const [x, y, size, power, color] of glows) {
      const opacity = power * (light ? 1.3 : 1);
      const pigment = light ? '147,107,212' : color;
      const radius = this.height * size;
      const glow = ctx.createRadialGradient(x * this.width, y * this.height, 0, x * this.width, y * this.height, radius);
      glow.addColorStop(0, `rgba(${pigment},${opacity * 1.3})`);
      glow.addColorStop(.3, `rgba(${pigment},${opacity * .5})`);
      glow.addColorStop(1, `rgba(${pigment},0)`);
      ctx.fillStyle = glow; ctx.fillRect(x * this.width - radius, y * this.height - radius, radius * 2, radius * 2);
    }
    // A few remote lights, with large empty regions between them.
    const stars = [[.952,.096,.8],[.855,.248,.55],[.686,.454,.5],[.884,.583,.7],[.132,.756,.5],[.308,.525,.4],[.831,.508,.4],[.423,.696,.3]];
    for (const [x,y,power] of stars) {
      if (this.width < 760 && x < .6 && y < .48) continue;
      ctx.fillStyle = light ? `rgba(140,112,213,${power * .7})` : `rgba(235,142,248,${power})`;
      ctx.beginPath(); ctx.arc(x * this.width, y * this.height, .65 + power * .35, 0, Math.PI * 2); ctx.fill();
    }
    // A continuous optical mask leaves quiet space around the actual copy.
    // Masking the complete sheet avoids segment-shaped cutoffs near the text.
    this.veil.width = this.canvas.width; this.veil.height = this.canvas.height;
    const mask = this.veil.getContext('2d')!;
    mask.scale(this.dpr, this.dpr);
    const right = this.layout.right * this.width, bottom = this.layout.bottom * this.height;
    const horizontal = mask.createLinearGradient(Math.max(0, right - this.width * .16), 0, right + this.width * .025, 0);
    horizontal.addColorStop(0, '#000'); horizontal.addColorStop(1, 'transparent');
    mask.fillStyle = horizontal; mask.fillRect(0, 0, right + this.width * .025, bottom + this.height * .075);
    mask.globalCompositeOperation = 'destination-in';
    const vertical = mask.createLinearGradient(0, bottom - this.height * .04, 0, bottom + this.height * .075);
    vertical.addColorStop(0, '#000'); vertical.addColorStop(1, 'transparent');
    mask.fillStyle = vertical; mask.fillRect(0, 0, this.width, this.height);
    mask.globalCompositeOperation = 'source-over';
  }

  private point(event: PointerEvent) {
    const rect = this.canvas.getBoundingClientRect();
    return { x: clamp((event.clientX - rect.left) / rect.width), y: clamp((event.clientY - rect.top) / rect.height) };
  }
  private interact(point: Point, pulse: boolean) {
    if (this.still) return;
    this.destination = point;
    this.until = performance.now() + 900;
    if (pulse) {
      this.lastImpulse = performance.now();
      const origins = this.sheets.map(sheet => {
        const points = sheet.strands[Math.floor(sheet.strands.length / 2)].points;
        let distance = Infinity, nearest = 0;
        for (let k = 0; k <= STEPS; k++) {
          const d = Math.hypot((point.x - points[k * 2]) * this.width / this.height, point.y - points[k * 2 + 1]);
          if (d < distance) { distance = d; nearest = k; }
        }
        return { arc: sheet.arc[nearest], weight: Math.exp(-distance * distance / .009) };
      });
      this.pulses = [...this.pulses.slice(-2), { ...point, age: 0, origins }];
    }
    this.wake();
  }
  private move = (event: PointerEvent) => this.interact(this.point(event), false);
  private press = (event: PointerEvent) => {
    if (event.target instanceof Element && event.target.closest('.site-header, .spatial-navigation, .site-footer')) return;
    this.interact(this.point(event), true);
  };
  private release = (event: PointerEvent) => { if (event.pointerType !== 'mouse') this.leave(); };
  private leave = () => { this.until = 0; this.wake(); };
  private focus = (event: Event) => {
    const point = (event as CustomEvent<Point>).detail;
    if (point && Number.isFinite(point.x) && Number.isFinite(point.y)) {
      const rect = this.canvas.getBoundingClientRect();
      this.interact({ x: clamp((point.x * window.innerWidth - rect.left) / rect.width), y: clamp((point.y * window.innerHeight - rect.top) / rect.height) }, true);
    }
  };
  private reaction = (event: Event) => {
    if (this.still) return;
    const detail = (event as CustomEvent<FieldReaction>).detail;
    if (!detail) return;
    if (detail.action === 'leave') { this.leave(); return; }
    const pulse = detail.action === 'open' || detail.action === 'detail'
      || detail.action === 'save' || detail.action === 'navigate';
    if (detail.action !== 'focus' && !pulse) return;
    if (!Number.isFinite(detail.clientX) || !Number.isFinite(detail.clientY)) return;
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const point = {
      x: clamp((detail.clientX - rect.left) / rect.width),
      y: clamp((detail.clientY - rect.top) / rect.height),
    };
    // Pointerdown can precede a semantic activation of the same control.
    // A focus/drag acknowledgement never allocates arc origins or new pulses.
    this.interact(point, pulse && performance.now() - this.lastImpulse >= 100);
  };
  private visibility = () => {
    if (document.hidden) { cancelAnimationFrame(this.raf); this.raf = 0; this.last = 0; }
    else this.wake();
  };
  private openSuture = (event: Event) => {
    const region = (event as CustomEvent<FieldSuture | null>).detail;
    this.sutureTargetStrength = region ? 1 : 0;
    if (region) {
      const rect = this.canvas.getBoundingClientRect();
      const next = [(region.left + region.right - rect.left * 2) / (2 * rect.width),
        (region.top + region.bottom - rect.top * 2) / (2 * rect.height),
        Math.max(.04, (region.right - region.left) / (2 * rect.width)),
        Math.max(.04, (region.bottom - region.top) / (2 * rect.height))];
      if (this.sutureStrength < .01) this.suture = [...next];
      this.sutureTarget = next;
    }
    this.wake();
  };
  private wake() { if (!this.raf && !this.disposed && !document.hidden) this.raf = requestAnimationFrame(this.frame); }

  private frame = (now: number) => {
    this.raf = 0;
    const start = performance.now();
    const dt = this.last ? Math.min((now - this.last) / 1000, .25) : 1 / 60;
    this.last = now;
    const active = this.simulate(dt, now);
    if (active && !this.still) this.visualTime += dt;
    this.draw();
    this.canvas.dataset.frames = String(++this.frames);
    this.canvas.dataset.frameMs = (performance.now() - start).toFixed(2);
    this.canvas.dataset.rendering = active ? 'active' : 'rest';
    if (active) this.wake(); else this.last = 0;
  };

  private simulate(dt: number, now: number) {
    const openingEase = this.still ? 1 : 1 - Math.exp(-dt * 12);
    this.sutureStrength = lerp(this.sutureStrength, this.sutureTargetStrength, openingEase);
    let openingEnergy = Math.abs(this.sutureStrength - this.sutureTargetStrength);
    for (let i = 0; i < 4; i++) {
      this.suture[i] = lerp(this.suture[i], this.sutureTarget[i], openingEase);
      openingEnergy = Math.max(openingEnergy, Math.abs(this.suture[i] - this.sutureTarget[i]));
    }
    if (this.still) this.clearMotion();
    const ease = 1 - Math.exp(-dt * 32);
    this.cursor.x = lerp(this.cursor.x, this.destination.x, ease);
    this.cursor.y = lerp(this.cursor.y, this.destination.y, ease);
    this.presence = lerp(this.presence, now < this.until ? 1 : 0, 1 - Math.exp(-dt * 13));
    for (const pulse of this.pulses) pulse.age += dt;
    this.pulses = this.pulses.filter(p => p.age < 2.4);
    const aspect = this.width / this.height;
    let energy = 0;
    const omega = 15, decay = Math.exp(-omega * dt);
    for (let row = 0; row < NY; row++) for (let col = 0; col < NX; col++) {
      const x = col / (NX - 1), y = row / (NY - 1);
      const dx = (this.cursor.x - x) * aspect, dy = this.cursor.y - y;
      const sx = (x - this.suture[0]) / this.suture[2], sy = (y - this.suture[1]) / this.suture[3];
      const distanceToSpace = Math.hypot(sx, sy);
      const quiet = (1 - clamp((distanceToSpace - .7) / .5)) * this.sutureStrength;
      const falloff = Math.exp(-(dx * dx + dy * dy) / .036) * this.presence * (1 - quiet);
      let tx = (dx - dy * .42) * falloff * .82 / aspect, ty = (dy + dx * .42) * falloff * .82;
      const opening = Math.exp(-Math.pow((distanceToSpace - 1) / .7, 2)) * this.sutureStrength * .10;
      tx += sx / Math.max(.2, distanceToSpace) * opening / aspect;
      ty += sy / Math.max(.2, distanceToSpace) * opening * .45;
      for (const pulse of this.pulses) {
        const px = (x - pulse.x) * aspect, py = y - pulse.y, distance = Math.hypot(px, py);
        const envelope = Math.exp(-Math.pow((distance - pulse.age * .20) / .04, 2));
        const power = envelope * Math.pow(1 - pulse.age / 2.4, 3) * .024;
        tx += px / Math.max(.025, distance) * power / aspect;
        ty += py / Math.max(.025, distance) * power;
      }
      const i = (row * NX + col) * 4;
      if (this.still) { this.grid[i] = tx; this.grid[i + 1] = ty; continue; }
      // Analytical critically damped spring: stable at any frame interval and
      // advances by elapsed wall time, rather than slowing down under load.
      const ox = this.grid[i] - tx, oy = this.grid[i + 1] - ty;
      const cx = (this.grid[i + 2] + omega * ox) * dt, cy = (this.grid[i + 3] + omega * oy) * dt;
      this.grid[i] = tx + (ox + cx) * decay;
      this.grid[i + 1] = ty + (oy + cy) * decay;
      this.grid[i + 2] = (this.grid[i + 2] - omega * cx) * decay;
      this.grid[i + 3] = (this.grid[i + 3] - omega * cy) * decay;
      energy = Math.max(energy, Math.abs(this.grid[i] - tx) + Math.abs(this.grid[i + 1] - ty) + Math.abs(this.grid[i + 2]) + Math.abs(this.grid[i + 3]));
    }
    const active = !this.still && (openingEnergy > .0002 || this.pulses.length > 0 || this.presence > .0002 || energy > .00002);
    if (!active && this.sutureTargetStrength === 0) this.grid.fill(0);
    return active;
  }

  private map(x: number, y: number, depth = 1) {
    const gx = clamp(x) * (NX - 1), gy = clamp(y) * (NY - 1);
    const col = Math.min(Math.floor(gx), NX - 2), row = Math.min(Math.floor(gy), NY - 2);
    const u = gx - col, v = gy - row, a = (row * NX + col) * 4, b = a + NX * 4;
    const ox = lerp(lerp(this.grid[a], this.grid[a + 4], u), lerp(this.grid[b], this.grid[b + 4], u), v);
    const oy = lerp(lerp(this.grid[a + 1], this.grid[a + 5], u), lerp(this.grid[b + 1], this.grid[b + 5], u), v);
    // Leave HTML focus cores anchored while the surrounding sheet bends.
    let pin = 1;
    for (const p of this.layout.portals) pin *= 1 - Math.exp(-((x - p.x) ** 2 + (y - p.y) ** 2) / .0007);
    this.mapped.x = (x + ox * depth * pin) * this.width;
    this.mapped.y = (y + oy * depth * pin) * this.height;
    return this.mapped;
  }

  private path(points: Float32Array, from: number, to: number, _depth: number, connect = false) {
    const direction = from <= to ? 1 : -1;
    for (let k = from; direction > 0 ? k <= to : k >= to; k += direction) {
      if (k === from && !connect) this.ctx!.moveTo(points[k * 2], points[k * 2 + 1]); else this.ctx!.lineTo(points[k * 2], points[k * 2 + 1]);
    }
  }

  private draw() {
    if (this.gpu) {
      this.gpu.setSuture(this.suture, this.sutureStrength);
      this.gpu.render(this.grid, this.cursor, this.presence, this.pulses, this.visualTime);
      return;
    }
    const ctx = this.ctx;
    if (!ctx || !this.output) return;
    const lightTheme = this.options.theme === 'light';
    for (const sheet of this.sheets) for (const strand of sheet.strands) {
      const { points, projected, binding } = strand;
      for (let k = 0; k <= STEPS; k++) {
        const i = k * 6, a = binding[i], b = a + NX * 4;
        const ox = this.grid[a]*binding[i+1] + this.grid[a+4]*binding[i+2] + this.grid[b]*binding[i+3] + this.grid[b+4]*binding[i+4];
        const oy = this.grid[a+1]*binding[i+1] + this.grid[a+5]*binding[i+2] + this.grid[b+1]*binding[i+3] + this.grid[b+5]*binding[i+4];
        projected[k*2] = (points[k*2] + ox*binding[i+5]) * this.width;
        projected[k*2+1] = (points[k*2+1] + oy*binding[i+5]) * this.height;
      }
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.globalCompositeOperation = lightTheme ? 'source-over' : 'screen';
    for (const [sheetIndex, sheet] of this.sheets.entries()) {
      // Translucent folds give the separated hairlines a shared optical volume.
      const first = sheet.strands[0], last = sheet.strands[sheet.strands.length - 1];
      ctx.beginPath(); this.path(first.projected, 0, STEPS, first.depth); this.path(last.projected, STEPS, 0, last.depth, true); ctx.closePath();
      const membrane = ctx.createLinearGradient(0, this.height * .4, this.width, this.height * .75);
      membrane.addColorStop(0, 'rgba(106,66,169,0)');
      membrane.addColorStop(.32, `rgba(${lightTheme ? '155,116,216' : '154,82,207'},${(lightTheme ? .12 : .019) * sheet.opacity})`);
      membrane.addColorStop(.58, `rgba(${lightTheme ? '127,131,210' : '116,87,192'},${(lightTheme ? .09 : .012) * sheet.opacity})`);
      membrane.addColorStop(.8, `rgba(${lightTheme ? '171,111,215' : '170,91,204'},${(lightTheme ? .14 : .025) * sheet.opacity})`);
      membrane.addColorStop(1, 'rgba(117,81,170,0)');
      ctx.fillStyle = membrane; ctx.fill();
      // Scattering stays inside the projected surface. Several scales of light
      // reveal folds around their caustics without whitening the empty field.
      ctx.save(); ctx.clip();
      for (const [i, source] of this.layout.portals.entries()) {
        this.glow(source.x * this.width, source.y * this.height, this.height * .235, .34 * sheet.opacity, i ? -.48 : -.62);
      }
      const central = { x: lerp(this.layout.portals[0]?.x ?? .258, this.layout.portals[1]?.x ?? .732, .54), y: lerp(this.layout.portals[0]?.y ?? .527, this.layout.portals[1]?.y ?? .547, .5) + .035 };
      this.glow(central.x * this.width, central.y * this.height, this.height * .15, .31 * sheet.opacity, .5);
      this.glow(this.width * .86, this.height * .70, this.height * .12, .18 * sheet.opacity, -1.05);
      ctx.restore();
      // A continuous world-space exposure has no segment seams. Each sheet
      // chooses the axis of its travel; the vertical fold is lit along y.
      const vertical = sheet.axis === 'y';
      const gradient = vertical ? ctx.createLinearGradient(0, -.2 * this.height, 0, 1.2 * this.height)
        : ctx.createLinearGradient(-.2 * this.width, 0, 1.2 * this.width, 0);
      const centerStrand = sheet.strands[Math.floor(sheet.strands.length / 2)];
      for (let k = 0; k <= STEPS; k += 4) {
          const pink = sheet.pink, central = centerStrand;
          const dx = (central.points[k * 2] - this.cursor.x) * this.width / this.height;
          const dy = central.points[k * 2 + 1] - this.cursor.y;
          let light = sheet.light[k] + Math.exp(-(dx * dx + dy * dy) / .012) * this.presence * .24;
          for (const pulse of this.pulses) {
            const origin = pulse.origins[sheetIndex];
            const traveled = Math.abs(sheet.arc[k] - origin.arc);
            const front = Math.exp(-Math.pow((traveled - pulse.age * .24) / .055, 2));
            light += front * origin.weight * Math.pow(1 - pulse.age / 2.4, 2) * .75;
          }
          light = clamp(light);
          const r = Math.round(lightTheme ? lerp(lerp(138,170,pink),242,light*light) : lerp(125 + pink * 55, 214 + pink * 36, light));
          const g = Math.round(lightTheme ? lerp(lerp(141,107,pink),237,light*light) : lerp(80 - pink * 15, 158 - pink * 45, light * .85));
          const blue = Math.round(lightTheme ? lerp(lerp(221,214,pink),244,light*light) : lerp(211 + (1 - pink) * 29, 255, light));
          const position = this.map(central.points[k * 2], central.points[k * 2 + 1]);
          const stop = clamp(((vertical ? position.y / this.height : position.x / this.width) + .2) / 1.4);
          gradient.addColorStop(stop, `rgba(${r},${g},${blue},${lightTheme ? .22 + light * light * .44 : .09 + light * light * .40})`);
      }
      ctx.strokeStyle = gradient;
      for (const strand of sheet.strands) {
        ctx.globalAlpha = clamp(strand.alpha * sheet.opacity);
        ctx.lineWidth = strand.width;
        ctx.beginPath(); this.path(strand.projected, 0, STEPS, strand.depth); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    }
    // Caustic light is emitted along the same sheet folds, then dissipates.
    for (const [i, source] of this.layout.portals.entries()) {
      const dx = (source.x - this.cursor.x) * this.width / this.height, dy = source.y - this.cursor.y;
      const response = Math.exp(-(dx * dx + dy * dy) / .025) * this.presence;
      this.glow(source.x * this.width, source.y * this.height, this.height * .135, .20 + response * .15, i ? -.58 : -.7);
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'destination-out'; ctx.drawImage(this.veil, 0, 0);
    ctx.globalCompositeOperation = 'destination-in';
    const fade = ctx.createLinearGradient(0, this.canvas.height * .75, 0, this.canvas.height * .9);
    fade.addColorStop(0, '#000'); fade.addColorStop(1, 'transparent');
    ctx.fillStyle = fade; ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    ctx.globalCompositeOperation = 'source-over';
    if (this.sutureStrength > .001) {
      ctx.save();
      ctx.translate(this.suture[0] * this.canvas.width, this.suture[1] * this.canvas.height);
      ctx.scale(this.suture[2] * this.canvas.width * 1.5, this.suture[3] * this.canvas.height * 1.5);
      const quiet = ctx.createRadialGradient(0, 0, .4, 0, 0, 1);
      quiet.addColorStop(0, `rgba(0,0,0,${this.sutureStrength * .99})`);
      quiet.addColorStop(1, 'transparent');
      ctx.globalCompositeOperation = 'destination-out'; ctx.fillStyle = quiet;
      ctx.fillRect(-1, -1, 2, 2); ctx.restore();
    }
    this.output.globalCompositeOperation = 'source-over'; this.output.globalAlpha = 1;
    this.output.drawImage(this.atmosphere, 0, 0);
    this.output.globalCompositeOperation = 'source-over';
    this.output.globalAlpha = this.layout.reading ? (this.width <= 760 ? .35 : .75) : 1;
    this.output.drawImage(this.layer, 0, 0);
    this.output.globalAlpha = 1;
  }

  private glow(x: number, y: number, radius: number, power: number, angle: number) {
    const ctx = this.ctx!;
    ctx.save(); ctx.translate(x, y); ctx.rotate(angle); ctx.scale(1.35, .66);
    const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    if (this.options.theme === 'light') {
      glow.addColorStop(0, `rgba(242,237,244,${power * .70})`);
      glow.addColorStop(.20, `rgba(145,101,213,${power * .70})`);
      glow.addColorStop(.55, `rgba(155,160,225,${power * .18})`);
      glow.addColorStop(1, 'rgba(155,160,225,0)');
      ctx.fillStyle = glow; ctx.fillRect(-radius,-radius,radius*2,radius*2); ctx.restore();
      return;
    }
    glow.addColorStop(0, `rgba(255,211,255,${power * 1.5})`);
    glow.addColorStop(.04, `rgba(244,126,244,${power})`);
    glow.addColorStop(.22, `rgba(188,66,218,${power * .5})`);
    glow.addColorStop(.55, `rgba(126,60,188,${power * .12})`);
    glow.addColorStop(1, 'rgba(101,50,150,0)');
    ctx.fillStyle = glow; ctx.fillRect(-radius, -radius, radius * 2, radius * 2); ctx.restore();
  }
}
