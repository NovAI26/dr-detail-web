/**
 * Estudio de detailing en 3D: vehículo de concepto (sin marca) bajo un techo de
 * tubos LED hexagonales reales, piso brillante con reflejo, acentos rojo/cian
 * y una cámara cinematográfica. Se usa en vivo en el hero y, en modo "still",
 * para renderizar fotogramas fijos (póster, limpieza, macro) con Playwright.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RectAreaLightUniformsLib } from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';

export type Shot = 'hero' | 'clean' | 'macro' | 'heroCar';

export interface StudioOptions {
  still?: boolean;
  /** lienzo transparente (para capas recortadas) */
  alpha?: boolean;
  modelUrl: string;
  /** Llamado cuando el modelo cargó y se dibujó el primer cuadro */
  onReady?: () => void;
}

interface Tube {
  b: number; // brillo actual
  t0: number;
  seed: number;
}

const CEIL_Y = 3.3;
const ease = (x: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

function softTexture(kind: 'halo' | 'shadow') {
  const c = document.createElement('canvas');
  c.width = kind === 'halo' ? 16 : 256;
  c.height = kind === 'halo' ? 64 : 256;
  const g = c.getContext('2d')!;
  if (kind === 'halo') {
    const gr = g.createLinearGradient(0, 0, 0, 64);
    gr.addColorStop(0, 'rgba(255,255,255,0)');
    gr.addColorStop(0.5, 'rgba(255,255,255,1)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 16, 64);
  } else {
    const gr = g.createRadialGradient(128, 128, 10, 128, 128, 128);
    gr.addColorStop(0, 'rgba(0,0,0,1)');
    gr.addColorStop(0.6, 'rgba(0,0,0,0.85)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Aristas únicas de una grilla hexagonal sobre el techo. */
function hexEdges(xHalf: number, z0: number, z1: number, R: number) {
  const edges: [THREE.Vector3, THREE.Vector3][] = [];
  const seen = new Set<string>();
  const w = Math.sqrt(3) * R;
  const key = (v: THREE.Vector3) => `${v.x.toFixed(2)},${v.z.toFixed(2)}`;
  let row = 0;
  for (let z = z0; z <= z1; z += R * 1.5, row++) {
    const off = row % 2 ? w / 2 : 0;
    for (let x = -xHalf + off; x <= xHalf + 0.001; x += w) {
      if (x - w / 2 < -xHalf - 0.01 || x + w / 2 > xHalf + 0.01) continue;
      const vs: THREE.Vector3[] = [];
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i + Math.PI / 6;
        vs.push(new THREE.Vector3(x + R * Math.cos(a), CEIL_Y - 0.02, z + R * Math.sin(a)));
      }
      for (let i = 0; i < 6; i++) {
        const a = vs[i];
        const b = vs[(i + 1) % 6];
        const k = [key(a), key(b)].sort().join('|');
        if (seen.has(k)) continue;
        seen.add(k);
        edges.push([a, b]);
      }
    }
  }
  return edges;
}

export class Studio {
  renderer: THREE.WebGLRenderer;
  scene = new THREE.Scene();
  camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);
  private envScene = new THREE.Scene();
  private pmrem: THREE.PMREMGenerator;
  private envRT: THREE.WebGLRenderTarget | null = null;
  private tubes: Tube[] = [];
  private tubeMesh!: THREE.InstancedMesh;
  private haloMesh!: THREE.InstancedMesh;
  private envTubeMesh!: THREE.InstancedMesh;
  private ceilingMat!: THREE.MeshStandardMaterial;
  private envCeilMat!: THREE.MeshBasicMaterial;
  private wallMat!: THREE.MeshStandardMaterial;
  private floorMat!: THREE.MeshStandardMaterial;
  private carMats: THREE.MeshStandardMaterial[] = [];
  private sweep!: THREE.RectAreaLight;
  private rim!: THREE.SpotLight;
  private key!: THREE.SpotLight;
  private accents: THREE.PointLight[] = [];
  private headlightMats: THREE.MeshStandardMaterial[] = [];
  private car = new THREE.Group();
  private mirror = new THREE.Group();
  private start = 0;
  private envLevel = -1;
  private raf = 0;
  private visible = true;
  private scroll = 0;
  private aspect = 1;
  private dprCap = 2;
  private slowFrames = 0;
  private lastFrame = 0;
  private sweepT = -10;
  intro = true;
  ready = false;

  private canvas: HTMLCanvasElement;
  private opts: StudioOptions;

  constructor(canvas: HTMLCanvasElement, opts: StudioOptions) {
    this.canvas = canvas;
    this.opts = opts;
    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: !!opts.still,
      alpha: !!opts.alpha,
      premultipliedAlpha: false,
    });
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.pmrem = new THREE.PMREMGenerator(this.renderer);
    RectAreaLightUniformsLib.init();
    this.scene.background = new THREE.Color('#06080b');
    this.scene.fog = new THREE.Fog('#06080b', 11, 24);
    this.buildRoom();
    this.buildLights();
  }

  private buildRoom() {
    const { scene, envScene } = this;
    // Piso brillante semitransparente: deja ver el reflejo del auto debajo
    const floorMat = (this.floorMat = new THREE.MeshStandardMaterial({ color: '#050608', roughness: 0.28, metalness: 0, transparent: true, opacity: 0.9, envMapIntensity: 0.12 }));
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.renderOrder = 2;
    scene.add(floor);

    // Sombra de contacto
    const sh = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 5.6),
      new THREE.MeshBasicMaterial({ map: softTexture('shadow'), transparent: true, depthWrite: false, toneMapped: false }),
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.003;
    sh.renderOrder = 3;
    scene.add(sh);

    // Paredes y techo
    this.wallMat = new THREE.MeshStandardMaterial({ color: '#151a21', roughness: 0.85, metalness: 0, envMapIntensity: 0.22 });
    const wallGeo = new THREE.PlaneGeometry(40, CEIL_Y);
    for (const s of [-1, 1]) {
      const wall = new THREE.Mesh(wallGeo, this.wallMat);
      wall.position.set(s * 4.4, CEIL_Y / 2, 0);
      wall.rotation.y = -s * (Math.PI / 2);
      scene.add(wall);
    }
    const back = new THREE.Mesh(new THREE.PlaneGeometry(9, CEIL_Y), this.wallMat);
    back.position.set(0, CEIL_Y / 2, -12);
    scene.add(back);
    this.ceilingMat = new THREE.MeshStandardMaterial({ color: '#0e1116', roughness: 1, envMapIntensity: 0.2, emissive: new THREE.Color('#1b2129'), emissiveIntensity: 0 });
    const ceil = new THREE.Mesh(new THREE.PlaneGeometry(9, 40), this.ceilingMat);
    ceil.rotation.x = Math.PI / 2;
    ceil.position.y = CEIL_Y;
    scene.add(ceil);

    // Tubos hexagonales
    const edges = hexEdges(3.3, -10.5, 7.5, 0.62);
    // marco perimetral
    const fx = 3.3 + 0.28;
    const f = (x0: number, z0: number, x1: number, z1: number): [THREE.Vector3, THREE.Vector3] => [
      new THREE.Vector3(x0, CEIL_Y - 0.02, z0),
      new THREE.Vector3(x1, CEIL_Y - 0.02, z1),
    ];
    edges.push(f(-fx, -11, -fx, 8), f(fx, -11, fx, 8), f(-fx, 8, fx, 8));
    const n = edges.length;
    const tubeGeo = new THREE.BoxGeometry(1, 0.035, 0.055);
    const tubeMat = new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false });
    this.tubeMesh = new THREE.InstancedMesh(tubeGeo, tubeMat, n);
    const haloGeo = new THREE.PlaneGeometry(1, 0.34);
    haloGeo.rotateX(Math.PI / 2);
    const haloMat = new THREE.MeshBasicMaterial({
      alphaMap: softTexture('halo'),
      color: '#cfe6ff',
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    });
    this.haloMesh = new THREE.InstancedMesh(haloGeo, haloMat, n);
    this.haloMesh.position.y = -0.012;
    // copia para el mapa de entorno (reflejos)
    const envTubeGeo = new THREE.BoxGeometry(1, 0.07, 0.11);
    this.envTubeMesh = new THREE.InstancedMesh(envTubeGeo, new THREE.MeshBasicMaterial({ color: '#ffffff' }), n);

    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const up = new THREE.Vector3(0, 1, 0);
    edges.forEach(([a, b], i) => {
      const mid = a.clone().add(b).multiplyScalar(0.5);
      const len = a.distanceTo(b);
      const ang = Math.atan2(-(b.z - a.z), b.x - a.x);
      q.setFromAxisAngle(up, ang);
      m.compose(mid, q, new THREE.Vector3(len + 0.03, 1, 1));
      this.tubeMesh.setMatrixAt(i, m);
      this.haloMesh.setMatrixAt(i, m);
      this.envTubeMesh.setMatrixAt(i, m);
      // encendido progresivo: desde el auto hacia los extremos
      const d = Math.abs(mid.z - 0.5) / 10 + Math.abs(mid.x) * 0.03;
      this.tubes.push({ b: 0, t0: d * 1.6 + Math.random() * 0.35, seed: Math.random() });
      this.tubeMesh.setColorAt(i, new THREE.Color(0, 0, 0));
      this.haloMesh.setColorAt(i, new THREE.Color(0, 0, 0));
      this.envTubeMesh.setColorAt(i, new THREE.Color(0, 0, 0));
    });
    scene.add(this.tubeMesh, this.haloMesh);

    // Acentos LED rojo y cian, controlados (zócalos sobre las paredes)
    const strip = (color: string, x: number, intensity: number) => {
      const g = new THREE.BoxGeometry(0.03, 0.03, 14);
      const mm = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), toneMapped: false }));
      mm.position.set(x, 0.12, -6);
      const e = mm.clone();
      e.scale.set(3, 3, 1);
      return [mm, e] as const;
    };
    const [cy, cyE] = strip('#00c8ef', -4.38, 1);
    const [rd, rdE] = strip('#f52b20', 4.38, 1);
    scene.add(cy, rd);

    // Escena de entorno: habitación oscura + tubos + acentos (para PMREM)
    const room = new THREE.Mesh(new THREE.BoxGeometry(8.8, CEIL_Y, 30), new THREE.MeshBasicMaterial({ color: '#0b0e13', side: THREE.BackSide }));
    room.position.y = CEIL_Y / 2;
    this.envCeilMat = new THREE.MeshBasicMaterial({ color: '#000000' });
    const envCeil = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 30), this.envCeilMat);
    envCeil.rotation.x = Math.PI / 2;
    envCeil.position.y = CEIL_Y - 0.03;
    const envFloor = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 30), new THREE.MeshBasicMaterial({ color: '#050608' }));
    envFloor.rotation.x = -Math.PI / 2;
    envFloor.position.y = 0.01;
    // paneles laterales suaves con tinte de acento: generan reflejos largos en los laterales
    const panel = (color: string, x: number) => {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(9, 0.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(0.55) }));
      p.position.set(x, 0.6, -1);
      p.rotation.y = x < 0 ? Math.PI / 2 : -Math.PI / 2;
      return p;
    };
    envScene.add(room, envCeil, envFloor, this.envTubeMesh, cyE, rdE, panel('#00c8ef', -4.35), panel('#f52b20', 4.35));
  }

  private buildLights() {
    const { scene } = this;
    scene.add(new THREE.HemisphereLight('#9fb4c8', '#050608', 0.05));
    this.rim = new THREE.SpotLight('#dbe9ff', 0, 9.5, 0.42, 0.8, 1.5);
    this.rim.position.set(0, 2.6, -7);
    this.rim.target.position.set(0, 1.15, 0);
    scene.add(this.rim, this.rim.target);
    this.key = new THREE.SpotLight('#ffffff', 0, 22, 0.42, 0.9, 1.4);
    this.key.position.set(1.5, CEIL_Y - 0.1, 2.2);
    this.key.target.position.set(0, 0.4, 0);
    scene.add(this.key, this.key.target);
    // barrido de luz: un panel rectangular que recorre el auto de punta a punta
    this.sweep = new THREE.RectAreaLight('#ffffff', 0, 7, 0.35);
    this.sweep.position.set(0, 2.7, 6);
    this.sweep.lookAt(0, 0, 6);
    scene.add(this.sweep);
    const cy = new THREE.PointLight('#00c8ef', 0, 7, 1.6);
    cy.position.set(-3.6, 0.5, 1.2);
    const rd = new THREE.PointLight('#f52b20', 0, 7, 1.6);
    rd.position.set(3.6, 0.5, -1.2);
    this.accents = [cy, rd];
    scene.add(cy, rd);
  }

  async load() {
    const loader = new GLTFLoader();
    loader.setMeshoptDecoder(MeshoptDecoder);
    let gltf;
    if (this.opts.modelUrl.endsWith('.js')) {
      // variante para hosts que no sirven .glb: el modelo viene embebido en un módulo JS
      const mod = await import(/* @vite-ignore */ new URL(this.opts.modelUrl, document.baseURI).href);
      const bin = Uint8Array.from(atob(mod.default as string), (ch) => ch.charCodeAt(0));
      gltf = await loader.parseAsync(bin.buffer, '');
    } else gltf = await loader.loadAsync(this.opts.modelUrl);
    const root = gltf.scene;
    let frontZ = 1;
    root.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const next = mats.map((mat) => {
        const m = mat as THREE.MeshPhysicalMaterial;
        const name = m.name || '';
        mesh.userData.kind = mesh.userData.kind || 'other';
        if (/^Paint 1/.test(name)) {
          mesh.userData.kind = 'paint';
          return new THREE.MeshPhysicalMaterial({ name, color: '#060709', metalness: 0.05, roughness: 0.5, specularIntensity: 0.35, clearcoat: 1, clearcoatRoughness: 0.015, envMapIntensity: 0.8 });
        }
        if (/^Paint 2/.test(name)) {
          mesh.userData.kind = 'paint';
          return new THREE.MeshPhysicalMaterial({ name, color: '#020203', metalness: 0.05, roughness: 0.45, specularIntensity: 0.35, clearcoat: 1, clearcoatRoughness: 0.015, envMapIntensity: 0.75 });
        }
        if (name === 'Glass') {
          mesh.userData.kind = 'glass';
          return new THREE.MeshPhysicalMaterial({ name, color: '#05070a', metalness: 0, roughness: 0, transparent: true, opacity: 0.62, envMapIntensity: 1.6 });
        }
        if (/Tire|Rim|Disc|Brake/.test(name)) mesh.userData.kind = 'wheel';
        if (/Headlight|Signallight|Brakelight/.test(name)) mesh.userData.kind = 'light';
        if (name === 'Headlight') {
          const h = new THREE.MeshStandardMaterial({ name, color: '#0a0c10', roughness: 0.15, metalness: 0.6, emissive: new THREE.Color('#e9f2ff'), emissiveIntensity: 0 });
          this.headlightMats.push(h);
          const box = new THREE.Box3().setFromObject(mesh);
          frontZ = Math.sign((box.min.z + box.max.z) / 2) || 1;
          return h;
        }
        if (m.transmission) {
          m.transmission = 0;
          m.transparent = true;
          m.opacity = 0.5;
        }
        if ('iridescence' in m) m.iridescence = 0;
        return m;
      });
      next.forEach((x) => (x as THREE.MeshStandardMaterial).isMeshStandardMaterial && this.carMats.push(x as THREE.MeshStandardMaterial));
      mesh.material = Array.isArray(mesh.material) ? next : next[0];
      if (mesh.userData.kind === 'other') {
        // clasificar ruedas por nombre de nodo si el material no lo dice
        if (/Wheel|Tire/i.test(mesh.name)) mesh.userData.kind = 'wheel';
      }
    });
    // el frente del auto hacia +Z (hacia la cámara)
    if (frontZ < 0) root.rotation.y = Math.PI;
    const box = new THREE.Box3().setFromObject(root);
    root.position.x -= (box.min.x + box.max.x) / 2;
    root.position.z -= (box.min.z + box.max.z) / 2;
    root.position.y -= box.min.y;
    this.car.add(root);
    this.scene.add(this.car);

    // reflejo en el piso: copia espejada
    const mirrorRoot = root.clone(true);
    this.mirror.add(mirrorRoot);
    this.mirror.scale.y = -1;
    this.mirror.traverse((o) => {
      const mm = o as THREE.Mesh;
      if (mm.isMesh) mm.renderOrder = 1;
    });
    this.scene.add(this.mirror);

    this.resize();
    this.ready = true;
    this.start = performance.now();
    this.updateEnv(this.opts.still ? 1 : 0.05, true);
    if (this.opts.still) this.setLit(1);
    this.renderFrame(performance.now());
    this.opts.onReady?.();
  }

  /** Recalcula el mapa de entorno según cuántas luces están encendidas */
  private updateEnv(level: number, force = false) {
    const q = Math.round(level * 4) / 4;
    if (!force && q === this.envLevel) return;
    this.envLevel = q;
    const c = new THREE.Color();
    for (let i = 0; i < this.tubes.length; i++) {
      const b = this.opts.still ? 1 : this.tubes[i].b;
      this.envTubeMesh.setColorAt(i, c.setScalar(b * 9));
    }
    this.envTubeMesh.instanceColor!.needsUpdate = true;
    this.envCeilMat.color.setScalar(0.06 * level);
    const prev = this.envRT;
    this.envRT = this.pmrem.fromScene(this.envScene, 0, 0.1, 40, { size: this.opts.still ? 1024 : 512, position: new THREE.Vector3(0, 0.9, 0) } as never);
    this.scene.environment = this.envRT.texture;
    for (const m of [this.floorMat, this.wallMat, this.ceilingMat, ...this.carMats]) {
      const first = !m.envMap;
      m.envMap = this.envRT.texture;
      if (first) m.needsUpdate = true;
    }
    prev?.dispose();
  }

  private setLit(level: number) {
    const c = new THREE.Color();
    for (let i = 0; i < this.tubes.length; i++) {
      this.tubes[i].b = level;
      this.tubeMesh.setColorAt(i, c.setScalar(level * 1.6));
      this.haloMesh.setColorAt(i, c.setScalar(level));
    }
    this.tubeMesh.instanceColor!.needsUpdate = true;
    this.haloMesh.instanceColor!.needsUpdate = true;
    this.ceilingMat.emissiveIntensity = level;
    this.rim.intensity = 18;
    this.key.intensity = 2.5 * level;
    this.accents.forEach((a) => (a.intensity = 1.2));
    this.headlightMats.forEach((m) => (m.emissiveIntensity = 0.5));
    this.envScale(1);
  }

  private baseIntensity = new Map<THREE.Material, number>();
  private envScale(k: number) {
    for (const m of [this.floorMat, this.wallMat, this.ceilingMat, ...this.carMats]) {
      if (!this.baseIntensity.has(m)) this.baseIntensity.set(m, m.envMapIntensity);
      m.envMapIntensity = this.baseIntensity.get(m)! * k;
    }
  }

  private tubeBrightness(tb: Tube, t: number) {
    const local = (t - 1.1 - tb.t0) / 0.45;
    if (local <= 0) return 0;
    if (local >= 1) return 1;
    if (local < 0.14) return 0.9;
    if (local < 0.26) return 0.08 + tb.seed * 0.1;
    if (local < 0.4) return 0.75;
    if (local < 0.52) return tb.seed > 0.5 ? 0.15 : 0.6;
    return 0.8 + local * 0.2;
  }

  resize() {
    const w = this.canvas.clientWidth || 1;
    const h = this.canvas.clientHeight || 1;
    const dpr = Math.min(window.devicePixelRatio || 1, this.opts.still ? 2 : this.dprCap, w < 760 ? 1.75 : 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(w, h, false);
    this.aspect = w / h;
    this.camera.aspect = this.aspect;
    this.camera.updateProjectionMatrix();
  }

  setScroll(p: number) {
    this.scroll = p;
    this.kick();
  }

  setVisible(v: boolean) {
    this.visible = v;
    if (v) this.kick();
  }

  play() {
    this.kick();
  }

  private kick() {
    if (this.raf || !this.visible || !this.ready || this.opts.still) return;
    this.raf = requestAnimationFrame(this.loop);
  }

  private loop = (now: number) => {
    this.raf = 0;
    const portrait = this.aspect < 0.9;
    // en mobile, tras la intro, 30 fps alcanzan para la deriva de cámara
    const minGap = !this.intro && portrait ? 30 : 0;
    if (now - this.lastFrame >= minGap) {
      const dt = now - this.lastFrame;
      this.lastFrame = now;
      this.renderFrame(now);
      // calidad adaptativa: si el dispositivo no llega, bajamos resolución
      if (dt > 0 && dt < 200) {
        if (dt > 42) this.slowFrames++;
        else this.slowFrames = Math.max(0, this.slowFrames - 1);
        if (this.slowFrames > 20 && this.dprCap > 1) {
          this.dprCap = Math.max(1, this.dprCap - 0.5);
          this.slowFrames = 0;
          this.resize();
        }
      }
    }
    if (this.visible) this.kick();
  };

  /** Encuadre de cámara por plano */
  private frameCamera(t: number, shot: Shot) {
    const cam = this.camera;
    const portrait = this.aspect < 0.9;
    if (shot === 'macro') {
      cam.fov = 24;
      cam.position.set(0.75, 1.02, 3.0);
      cam.lookAt(0.25, 0.8, 1.55);
      cam.filmOffset = 0;
      cam.updateProjectionMatrix();
      return;
    }
    if (shot === 'heroCar') {
      // plano bajo de tres cuartos: el frente mira hacia el titular (izquierda)
      cam.fov = 24;
      const az = THREE.MathUtils.degToRad(38);
      cam.position.set(Math.sin(az) * 10.2, 0.55, Math.cos(az) * 10.2);
      cam.lookAt(0.05, 0.62, 0.2);
      cam.filmOffset = 0;
      cam.updateProjectionMatrix();
      return;
    }
    if (shot === 'clean') {
      cam.fov = 21;
      const az = THREE.MathUtils.degToRad(36);
      cam.position.set(Math.sin(az) * 10.6, 1.25, Math.cos(az) * 10.6);
      cam.lookAt(-0.08, 0.66, 0.35);
      cam.filmOffset = 0;
      cam.updateProjectionMatrix();
      return;
    }
    // hero: plano bajo, tres cuartos de frente, con dolly lento
    const intro = ease(t / 9);
    const drift = Math.sin(t * 0.18) * 0.05;
    const s = this.scroll;
    if (portrait) {
      const az = THREE.MathUtils.degToRad(30 - 8 * intro) + drift + s * 0.2;
      const dist = 13.6 - 1.3 * intro - s * 1.5;
      cam.fov = 42;
      cam.position.set(Math.sin(az) * dist, 0.75 + 0.08 * Math.sin(t * 0.11) + s * 1.2, Math.cos(az) * dist);
      cam.lookAt(0, -1.05 + s * 0.4, 0);
      cam.filmOffset = 0;
    } else {
      const az = THREE.MathUtils.degToRad(44 - 12 * intro) + drift * (1 - 0.5 * intro) + s * 0.25;
      const dist = 11.2 - 1.6 * intro - s * 1.2;
      cam.fov = 28;
      cam.position.set(Math.sin(az) * dist, 0.6 + 0.1 * Math.sin(t * 0.11) + s * 0.9, Math.cos(az) * dist);
      cam.lookAt(0, 0.85, 0);
      // el auto se ubica a la derecha del texto
      cam.filmOffset = -cam.getFilmWidth() * (this.aspect > 1.5 ? 0.2 : 0.17);
    }
    cam.updateProjectionMatrix();
  }

  renderFrame(now: number, shot: Shot = 'hero') {
    if (!this.ready) return;
    const t = this.opts.still ? 20 : (now - this.start) / 1000;
    if (!this.opts.still) {
      // encendido
      let total = 0;
      const c = new THREE.Color();
      let changed = false;
      for (let i = 0; i < this.tubes.length; i++) {
        const tb = this.tubes[i];
        const b = this.tubeBrightness(tb, t);
        total += b;
        if (b !== tb.b) {
          tb.b = b;
          changed = true;
          this.tubeMesh.setColorAt(i, c.setScalar(b * 1.6));
          this.haloMesh.setColorAt(i, c.setScalar(b));
        }
      }
      if (changed) {
        this.tubeMesh.instanceColor!.needsUpdate = true;
        this.haloMesh.instanceColor!.needsUpdate = true;
      }
      const level = total / this.tubes.length;
      this.updateEnv(level);
      this.envScale(0.04 + 0.96 * level);
      this.ceilingMat.emissiveIntensity = level;
      this.rim.intensity = 22 * smooth(0.1, 1.4, t) * (1 - 0.3 * level);
      this.key.intensity = 2.5 * level;
      this.accents.forEach((a) => (a.intensity = 1.4 * smooth(0.4, 1.8, t)));
      this.headlightMats.forEach((m) => (m.emissiveIntensity = 0.55 * smooth(0.7, 1.3, t)));
      if (level > 0.999 && t > 9.5) this.intro = false;
      // barrido de luz periódico sobre el capot y el techo
      if (t > 3.6 && t - this.sweepT > 8) this.sweepT = t;
      const s = (t - this.sweepT) / 2.6;
      if (s >= 0 && s <= 1) {
        const k = ease(s);
        this.sweep.position.set(0, 2.5, 4 - 9 * k);
        this.sweep.lookAt(0, 0, this.sweep.position.z);
        this.sweep.intensity = 16 * Math.sin(Math.PI * s);
      } else this.sweep.intensity = 0;
    }
    this.frameCamera(t, shot);
    this.renderer.render(this.scene, this.camera);
  }

  /** Salta a un instante de la secuencia (pruebas) */
  seek(t: number) {
    this.start = performance.now() - t * 1000;
    this.renderFrame(performance.now());
  }

  /** Render de un plano fijo (uso offline) */
  still(shot: Shot) {
    this.setLit(1);
    this.renderFrame(0, shot);
  }

  /** Render de una capa aislada (auto o reflejo) sobre fondo transparente */
  layerPass(shot: Shot, layer: 'car' | 'mirror') {
    this.setLit(1);
    const keep = layer === 'car' ? this.car : this.mirror;
    const hidden = this.scene.children.filter((o) => o !== keep && !(o as THREE.Light).isLight && !(o.parent as THREE.Light)?.isLight);
    const targets = new Set<THREE.Object3D>();
    this.scene.traverse((o) => {
      const l = o as THREE.SpotLight;
      if (l.isLight && l.target) targets.add(l.target);
    });
    const toHide = hidden.filter((o) => !targets.has(o));
    toHide.forEach((o) => (o.visible = false));
    const bg = this.scene.background;
    const fog = this.scene.fog;
    this.scene.background = null;
    this.scene.fog = null;
    this.renderer.setClearColor(0x000000, 0);
    this.frameCamera(0, shot);
    this.renderer.render(this.scene, this.camera);
    this.scene.background = bg;
    this.scene.fog = fog;
    toHide.forEach((o) => (o.visible = true));
  }

  /** Pasada de máscara por categoría (rojo pintura, verde vidrio, azul ruedas, blanco luces, gris resto) */
  maskPass(shot: Shot) {
    const saved = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
    const colors: Record<string, string> = { paint: '#ff0000', glass: '#00ff00', wheel: '#0000ff', light: '#ffffff', other: '#808080' };
    this.car.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      saved.set(m, m.material);
      m.material = new THREE.MeshBasicMaterial({ color: colors[m.userData.kind as string] ?? '#808080', toneMapped: false });
    });
    const hidden = this.scene.children.filter((o) => o !== this.car);
    hidden.forEach((o) => (o.visible = false));
    const bg = this.scene.background;
    const fog = this.scene.fog;
    this.scene.background = new THREE.Color('#000000');
    this.scene.fog = null;
    const tm = this.renderer.toneMapping;
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.frameCamera(0, shot);
    this.renderer.render(this.scene, this.camera);
    this.renderer.toneMapping = tm;
    this.scene.background = bg;
    this.scene.fog = fog;
    hidden.forEach((o) => (o.visible = true));
    saved.forEach((mat, m) => (m.material = mat));
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.envRT?.dispose();
    this.pmrem.dispose();
    this.renderer.dispose();
  }
}
