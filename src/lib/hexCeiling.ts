/**
 * Techo de luces LED hexagonales en perspectiva, inspirado en el estudio de Dr Detail.
 * Se proyecta una grilla hexagonal 3D sobre un plano de techo y se dibuja en Canvas 2D
 * con encendido progresivo (parpadeo tipo tubo), reflejo en piso brillante y
 * respuesta sutil al scroll.
 */

interface Edge {
  a: [number, number, number];
  b: [number, number, number];
  t0: number;
  seed: number;
}

export interface HexCeilingOptions {
  /** Ángulo de cámara hacia arriba (radianes). */
  pitch?: number;
  /** Altura del techo sobre la cámara. */
  ceiling?: number;
  /** Distancia del piso debajo de la cámara (para el reflejo). */
  floor?: number;
  /** Cantidad de hexágonos a lo ancho. */
  cols?: number;
  rows?: number;
  /** Posición vertical del horizonte (0-1 del alto). */
  horizon?: number;
  reflection?: number;
  /** Duración total del encendido en segundos. */
  igniteDuration?: number;
  walls?: boolean;
  /** Punto de fuga horizontal en pantallas anchas (0-1). */
  vanishX?: number;
}

const KEY = (p: number[]) => p.map((v) => v.toFixed(3)).join(',');

export class HexCeiling {
  private ctx: CanvasRenderingContext2D;
  private edges: Edge[] = [];
  private w = 0;
  private h = 0;
  private dpr = 1;
  private start = -1;
  private raf = 0;
  private scroll = 0;
  private ignited = false;
  private done = false;
  private opts: Required<HexCeilingOptions>;
  private dirty = true;
  private visible = true;

  private canvas: HTMLCanvasElement;

  constructor(canvas: HTMLCanvasElement, opts: HexCeilingOptions = {}) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D no disponible');
    this.ctx = ctx;
    this.opts = {
      pitch: 0.16,
      ceiling: 2.1,
      floor: 1.35,
      cols: 4,
      rows: 26,
      horizon: 0.56,
      reflection: 0.22,
      igniteDuration: 2.2,
      walls: true,
      vanishX: 0.5,
      ...opts,
    };
    this.build();
    this.resize();
  }

  private build() {
    const { cols, rows, ceiling } = this.opts;
    const R = 0.62; // radio del hexágono (unidades de mundo)
    const wHex = Math.sqrt(3) * R; // hexágonos "pointy" sobre el plano XZ
    const map = new Map<string, Edge>();
    const xMax = (cols * wHex) / 2;
    const zStart = 2.0;
    let minZ = Infinity;
    let maxZ = -Infinity;
    const raw: [number[], number[]][] = [];
    for (let r = 0; r < rows; r++) {
      const z = zStart + r * R * 1.5;
      const off = r % 2 ? wHex / 2 : 0;
      for (let c = -1; c <= cols; c++) {
        const x = -xMax + wHex / 2 + c * wHex + off - wHex / 4;
        if (x - wHex / 2 < -xMax - 0.01 || x + wHex / 2 > xMax + 0.01) continue;
        const verts: number[][] = [];
        for (let i = 0; i < 6; i++) {
          const ang = (Math.PI / 3) * i + Math.PI / 6;
          verts.push([x + R * Math.cos(ang), ceiling, z + R * Math.sin(ang)]);
        }
        for (let i = 0; i < 6; i++) raw.push([verts[i], verts[(i + 1) % 6]]);
        minZ = Math.min(minZ, z - R);
        maxZ = Math.max(maxZ, z + R);
      }
    }
    raw.forEach(([a, b]) => {
      const k = [KEY(a), KEY(b)].sort().join('|');
      if (map.has(k)) return;
      map.set(k, { a: a as Edge['a'], b: b as Edge['b'], t0: 0, seed: Math.random() });
    });
    // Marco rectangular perimetral, como en la instalación real
    const fx = xMax + 0.25;
    const fz0 = minZ - 0.25;
    const fz1 = maxZ + 0.25;
    const frame: [number[], number[]][] = [
      [[-fx, ceiling, fz0], [fx, ceiling, fz0]],
      [[-fx, ceiling, fz0], [-fx, ceiling, fz1]],
      [[fx, ceiling, fz0], [fx, ceiling, fz1]],
    ];
    frame.forEach(([a, b]) => map.set(KEY(a) + KEY(b), { a: a as Edge['a'], b: b as Edge['b'], t0: 0, seed: Math.random() }));

    this.edges = [...map.values()];
    // Encendido progresivo: de adelante hacia el fondo con dispersión aleatoria
    const span = maxZ - minZ;
    this.edges.forEach((e) => {
      const z = (e.a[2] + e.b[2]) / 2;
      const x = Math.abs((e.a[0] + e.b[0]) / 2);
      const d = (z - minZ) / span;
      e.t0 = 0.08 + d * 0.62 + x * 0.05 + Math.random() * 0.22;
    });
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.dpr = Math.min(window.devicePixelRatio || 1, rect.width < 700 ? 1.5 : 2);
    this.w = Math.max(1, rect.width);
    this.h = Math.max(1, rect.height);
    this.canvas.width = Math.round(this.w * this.dpr);
    this.canvas.height = Math.round(this.h * this.dpr);
    this.dirty = true;
    this.kick();
  }

  setScroll(p: number) {
    if (Math.abs(p - this.scroll) < 0.001) return;
    this.scroll = p;
    this.dirty = true;
    this.kick();
  }

  setVisible(v: boolean) {
    this.visible = v;
    if (v) this.kick();
  }

  ignite() {
    if (this.ignited) return;
    this.ignited = true;
    this.start = performance.now();
    this.kick();
  }

  /** Dibuja todo encendido sin animación (reduced motion / fallback). */
  lightAll() {
    this.ignited = true;
    this.done = true;
    this.start = performance.now() - 100000;
    this.dirty = true;
    this.kick();
  }

  destroy() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private kick() {
    if (this.raf || !this.visible) return;
    this.raf = requestAnimationFrame(this.loop);
  }

  private loop = () => {
    this.raf = 0;
    const animating = this.ignited && !this.done;
    if (this.dirty || animating) this.draw();
    if (this.ignited && !this.done && this.visible) this.kick();
  };

  private brightness(e: Edge, t: number) {
    if (!this.ignited) return 0;
    const dur = this.opts.igniteDuration;
    const local = (t - e.t0 * dur) / 0.42;
    if (local <= 0) return 0;
    if (local >= 1) return 1;
    // Parpadeo de arranque de tubo LED
    const s = e.seed;
    if (local < 0.12) return 0.85;
    if (local < 0.22) return 0.05 + s * 0.1;
    if (local < 0.34) return 0.7;
    if (local < 0.46) return s > 0.5 ? 0.12 : 0.55;
    return 0.75 + local * 0.25;
  }

  private draw() {
    this.dirty = false;
    const { ctx, w, h, dpr } = this;
    const t = !this.ignited ? 0 : (performance.now() - this.start) / 1000;
    if (t > this.opts.igniteDuration + 0.6) this.done = true;

    const { pitch, horizon, floor, ceiling, reflection } = this.opts;
    const f = Math.max(w, h * 1.15) * 0.62;
    const cx = w * (w > 900 ? this.opts.vanishX : 0.5);
    const cy = h * horizon;
    const camZ = this.scroll * 4.2;
    const camY = -this.scroll * 0.25;
    const p = pitch + this.scroll * 0.06;
    const cosP = Math.cos(p);
    const sinP = Math.sin(p);
    const near = 0.15;

    const toCam = (pt: number[]): [number, number, number] => {
      const x = pt[0];
      const y = pt[1] - camY;
      const z = pt[2] - camZ;
      return [x, y * cosP - z * sinP, y * sinP + z * cosP];
    };
    const proj = (c: number[]): [number, number] => [cx + (f * c[0]) / c[2], cy - (f * c[1]) / c[2]];

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Brillo global para iluminar ambiente
    let total = 0;
    const lit: { a: [number, number]; b: [number, number]; br: number; depth: number }[] = [];
    const litRefl: typeof lit = [];
    const mirrorY = -2 * floor - ceiling;

    for (const e of this.edges) {
      const br = this.brightness(e, t);
      total += br;
      if (br <= 0.01) continue;
      for (const pass of [0, 1]) {
        if (pass === 1 && reflection <= 0) continue;
        const A = pass ? [e.a[0], mirrorY, e.a[2]] : e.a;
        const B = pass ? [e.b[0], mirrorY, e.b[2]] : e.b;
        let ca = toCam(A);
        let cb = toCam(B);
        if (ca[2] < near && cb[2] < near) continue;
        if (ca[2] < near || cb[2] < near) {
          const k = (near - ca[2]) / (cb[2] - ca[2]);
          const ci: [number, number, number] = [ca[0] + (cb[0] - ca[0]) * k, ca[1] + (cb[1] - ca[1]) * k, near];
          if (ca[2] < near) ca = ci;
          else cb = ci;
        }
        const pa = proj(ca);
        const pb = proj(cb);
        const depth = (ca[2] + cb[2]) / 2;
        (pass ? litRefl : lit).push({ a: pa, b: pb, br, depth });
      }
    }
    const level = total / this.edges.length;

    // Ambiente: paredes y techo iluminados por la instalación
    if (level > 0.01) {
      const g = ctx.createRadialGradient(cx, cy - h * 0.35, 0, cx, cy - h * 0.2, Math.max(w, h) * 0.75);
      g.addColorStop(0, `rgba(170,205,235,${0.13 * level})`);
      g.addColorStop(0.5, `rgba(90,120,150,${0.05 * level})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      if (this.opts.walls) {
        // líneas de fuga sutiles de las paredes
        ctx.strokeStyle = `rgba(160,190,220,${0.06 * level})`;
        ctx.lineWidth = 1;
        const corners = [
          [-2.0, ceiling, 1.2],
          [2.0, ceiling, 1.2],
          [-2.0, -floor, 1.2],
          [2.0, -floor, 1.2],
        ];
        corners.forEach((c) => {
          const a = toCam(c);
          const b = toCam([c[0], c[1], 40]);
          if (a[2] < near) return;
          const pa = proj(a);
          const pb = proj(b);
          ctx.beginPath();
          ctx.moveTo(pa[0], pa[1]);
          ctx.lineTo(pb[0], pb[1]);
          ctx.stroke();
        });
      }
    }

    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    const drawSet = (set: typeof lit, alphaMul: number, widthMul: number) => {
      // pasadas: halo ancho, halo medio, núcleo
      const passes = [
        { w: 26, a: 0.03, c: '110,190,255' },
        { w: 9, a: 0.1, c: '170,225,255' },
        { w: 4, a: 0.35, c: '220,240,255' },
        { w: 2, a: 1, c: '250,252,255' },
      ];
      for (const ps of passes) {
        for (const l of set) {
          const scale = Math.min(2.4, Math.max(0.35, 3.2 / l.depth));
          ctx.strokeStyle = `rgba(${ps.c},${ps.a * l.br * alphaMul})`;
          ctx.lineWidth = ps.w * scale * widthMul;
          ctx.beginPath();
          ctx.moveTo(l.a[0], l.a[1]);
          ctx.lineTo(l.b[0], l.b[1]);
          ctx.stroke();
        }
      }
    };
    if (litRefl.length) drawSet(litRefl, reflection, 1.8);
    drawSet(lit, 1, 1);
    ctx.globalCompositeOperation = 'source-over';

    // Bruma de profundidad hacia el horizonte
    const fog = ctx.createLinearGradient(0, cy - h * 0.12, 0, cy + h * 0.1);
    fog.addColorStop(0, 'rgba(8,10,13,0)');
    fog.addColorStop(0.5, 'rgba(8,10,13,0.55)');
    fog.addColorStop(1, 'rgba(8,10,13,0)');
    ctx.fillStyle = fog;
    ctx.fillRect(0, cy - h * 0.12, w, h * 0.22);
  }
}

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
