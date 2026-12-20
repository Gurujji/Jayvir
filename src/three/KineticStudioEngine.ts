import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import {
  PROFILE_DATA,
  VISUAL_THEMES,
  type SculptureModeId,
  type VisualThemeConfig,
  type VisualThemeId,
} from '../data/profileData';

const _targetOffset = new THREE.Vector3();
const _camGoal = new THREE.Vector3();
const _ctrlGoal = new THREE.Vector3();
const _dummy = new THREE.Object3D();

/**
 * Generates a sleek radial fading studio perspective grid floor texture.
 */
function createInfinityFloorTexture(theme: VisualThemeConfig, maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;

  ctx.clearRect(0, 0, size, size);

  // Dark base
  ctx.fillStyle = theme.floorHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle colored studio pool glow directly beneath sculpture
  const pool = ctx.createRadialGradient(cx, cy, 12, cx, cy, size * 0.42);
  pool.addColorStop(0, theme.accentHex + '40');
  pool.addColorStop(0.45, theme.rimRightHex + '18');
  pool.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = pool;
  ctx.fillRect(0, 0, size, size);

  // Crisp subtle perspective grid
  const step = 32;
  ctx.strokeStyle = theme.gridHex;
  ctx.lineWidth = 1.1;
  ctx.globalAlpha = 0.22;
  for (let i = 0; i <= size; i += step) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Concentric radar rings
  ctx.globalAlpha = 0.34;
  ctx.lineWidth = 1.4;
  for (const r of [110, 210, 320, 430]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;

  // Radial vignette fade into fog
  const fade = ctx.createRadialGradient(cx, cy, size * 0.18, cx, cy, size * 0.5);
  fade.addColorStop(0, 'rgba(0,0,0,0)');
  fade.addColorStop(1, theme.bgHex);
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

/**
 * Generates a soft circular bokeh particle sprite texture.
 */
function createGlowSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 1, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.28, 'rgba(215,238,255,0.75)');
  grad.addColorStop(1, 'rgba(215,238,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates a rounded squircle ExtrudeGeometry frame for the floating 3D avatar crystal.
 */
function createSquircleGeo(size: number, radius: number, depth: number): THREE.ExtrudeGeometry {
  const h = size / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-h + radius, -h);
  shape.lineTo(h - radius, -h);
  shape.quadraticCurveTo(h, -h, h, -h + radius);
  shape.lineTo(h, h - radius);
  shape.quadraticCurveTo(h, h, h - radius, h);
  shape.lineTo(-h + radius, h);
  shape.quadraticCurveTo(-h, h, -h, h - radius);
  shape.lineTo(-h, -h + radius);
  shape.quadraticCurveTo(-h, -h, -h + radius, -h);

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelSegments: 5,
    steps: 1,
    bevelSize: 0.045,
    bevelThickness: 0.045,
  });
  geo.center();
  return geo;
}

/**
 * Creates a rounded squircle plane for mapping the crisp /profile.jpg avatar face.
 */
function createRoundedAvatarPlane(size: number, radius: number): THREE.ShapeGeometry {
  const h = size / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-h + radius, -h);
  shape.lineTo(h - radius, -h);
  shape.quadraticCurveTo(h, -h, h, -h + radius);
  shape.lineTo(h, h - radius);
  shape.quadraticCurveTo(h, h, h - radius, h);
  shape.lineTo(-h + radius, h);
  shape.quadraticCurveTo(-h, h, -h, h - radius);
  shape.lineTo(-h, -h + radius);
  shape.quadraticCurveTo(-h, -h, -h + radius, -h);

  const geo = new THREE.ShapeGeometry(shape, 24);
  // Normalize UVs cleanly to [0, 1] so /profile.jpg fills the squircle centered
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    uv.setXY(i, (x + h) / size, (y + h) / size);
  }
  uv.needsUpdate = true;
  return geo;
}

export class KineticStudioEngine {
  private container: HTMLElement;
  private onContextLost: (lost: boolean) => void;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private isSoftwareGl: boolean;
  private prefersReducedMotion: boolean;
  private resizeObserver: ResizeObserver;

  private pmremEnv: THREE.Texture;
  private floorTex: THREE.CanvasTexture;
  private floorMat: THREE.MeshStandardMaterial;
  private disposables: Array<{ dispose: () => void }> = [];

  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLeft: THREE.PointLight;
  private rimRight: THREE.PointLight;
  private softboxLeft: THREE.RectAreaLight | null = null;
  private softboxRight: THREE.RectAreaLight | null = null;

  private heroAnchor: THREE.Group;
  private prismGroup: THREE.Group;
  private liquidGroup: THREE.Group;
  private knotGroup: THREE.Group;
  private orbitGroup: THREE.Group;
  private floatingShards: THREE.InstancedMesh;
  private shardSeeds: Array<{ r: number; a: number; y: number; speed: number; s: number }> = [];
  private particles: THREE.Points;
  private liquidUniforms = { uTime: { value: 0 }, uAmp: { value: 0.22 } };

  private primaryMetalMat: THREE.MeshPhysicalMaterial;
  private darkGlassMat: THREE.MeshPhysicalMaterial;
  private accentGlowMat: THREE.MeshStandardMaterial;
  private rimRingMat: THREE.MeshStandardMaterial;
  private wireframeMat: THREE.LineBasicMaterial;
  private shardMat: THREE.MeshPhysicalMaterial;
  private particleMat: THREE.PointsMaterial;
  private skyUniforms: {
    uTop: { value: THREE.Color };
    uMid: { value: THREE.Color };
    uGlow: { value: THREE.Color };
  };

  private themeId: VisualThemeId = 'obsidian';
  private sculptureMode: SculptureModeId = 'prism';
  private speed = 1.0;
  private zenMode = false;
  private transitionActive = false;
  private pointerTarget = { x: 0, y: 0 };
  private pointerSmooth = { x: 0, y: 0 };

  private frameId = 0;
  private disposed = false;
  private contextLost = false;
  private lastTime = performance.now();
  private elapsed = 0;

  constructor(container: HTMLElement, onContextLost: (lost: boolean) => void) {
    this.container = container;
    this.onContextLost = onContextLost;
    this.prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Detect software WebGL strictly via GPU renderer string (never user agent)
    this.isSoftwareGl = (() => {
      try {
        const probe = document.createElement('canvas');
        const gl = probe.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = VISUAL_THEMES.obsidian.exposure;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    container.appendChild(canvas);

    const theme = VISUAL_THEMES.obsidian;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(theme.bgHex);
    this.scene.fog = new THREE.FogExp2(theme.fogHex, theme.fogDensity);

    // Mandatory studio PBR environment map for crisp metallic reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.pmremEnv = pmrem.fromScene(roomEnv, 0.04).texture;
    this.scene.environment = this.pmremEnv;
    roomEnv.dispose();
    pmrem.dispose();

    // Atmospheric volumetric studio sky dome
    this.skyUniforms = {
      uTop: { value: new THREE.Color(theme.bgHex) },
      uMid: { value: new THREE.Color(theme.floorHex) },
      uGlow: { value: new THREE.Color(theme.accentHex) },
    };
    const skyGeo = this.track(new THREE.SphereGeometry(65, 32, 24));
    const skyMat = this.track(
      new THREE.ShaderMaterial({
        uniforms: this.skyUniforms,
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: `
          varying vec3 vPos;
          void main() {
            vPos = position;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          uniform vec3 uTop;
          uniform vec3 uMid;
          uniform vec3 uGlow;
          varying vec3 vPos;
          void main() {
            vec3 d = normalize(vPos);
            float h = clamp(d.y * 0.5 + 0.5, 0.0, 1.0);
            vec3 col = mix(uMid, uTop, smoothstep(0.32, 0.92, h));
            float glowCenter = max(dot(d, normalize(vec3(0.28, 0.14, -0.95))), 0.0);
            col += uGlow * pow(glowCenter, 5.0) * 0.34;
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      }),
    );
    this.scene.add(new THREE.Mesh(skyGeo, skyMat));

    // Camera & OrbitControls
    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 100);
    this.camera.position.set(0, 1.35, 8.8);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.06;
    this.controls.enablePan = false;
    this.controls.minDistance = 4.2;
    this.controls.maxDistance = 15.0;
    this.controls.maxPolarAngle = Math.PI * 0.54;
    this.controls.minPolarAngle = 0.25;
    this.controls.target.set(0, 0.3, 0);
    this.controls.addEventListener('start', this.handleControlStart);

    // Balanced studio lighting with rich color-temperature contrast
    this.hemiLight = new THREE.HemisphereLight(
      theme.hemiSkyHex,
      theme.hemiGroundHex,
      theme.hemiIntensity,
    );
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(theme.keyLightHex, theme.keyIntensity);
    this.keyLight.position.set(6, 9, 7);
    this.scene.add(this.keyLight);

    this.rimLeft = new THREE.PointLight(theme.rimLeftHex, 36, 22, 1.8);
    this.rimLeft.position.set(-4.2, 2.8, -2.5);
    this.scene.add(this.rimLeft);

    this.rimRight = new THREE.PointLight(theme.rimRightHex, 34, 22, 1.8);
    this.rimRight.position.set(5.6, 1.6, 2.5);
    this.scene.add(this.rimRight);

    if (!this.isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      this.softboxLeft = new THREE.RectAreaLight(theme.rimLeftHex, 4.5, 5.5, 3.5);
      this.softboxLeft.position.set(-5.5, 3.5, 2.5);
      this.softboxLeft.lookAt(1.5, 0.4, 0);
      this.scene.add(this.softboxLeft);

      this.softboxRight = new THREE.RectAreaLight(theme.rimRightHex, 4.0, 5.0, 3.2);
      this.softboxRight.position.set(6.8, 2.8, 3.8);
      this.softboxRight.lookAt(1.5, 0.4, 0);
      this.scene.add(this.softboxRight);
    }

    const maxAnisotropy = this.renderer.capabilities.getMaxAnisotropy();

    // Dark infinity horizon grid floor
    this.floorTex = createInfinityFloorTexture(theme, maxAnisotropy);
    this.track(this.floorTex);
    const floorGeo = this.track(new THREE.PlaneGeometry(42, 42));
    this.floorMat = this.track(
      new THREE.MeshStandardMaterial({
        map: this.floorTex,
        roughness: 0.34,
        metalness: 0.42,
      }),
    );
    const floor = new THREE.Mesh(floorGeo, this.floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.35;
    this.scene.add(floor);

    // Core shared PBR materials
    this.primaryMetalMat = this.track(
      new THREE.MeshPhysicalMaterial({
        color: theme.primaryColor,
        metalness: 0.96,
        roughness: 0.14,
        clearcoat: 0.85,
        clearcoatRoughness: 0.08,
        anisotropy: this.isSoftwareGl ? 0 : 0.7,
      }),
    );

    this.darkGlassMat = this.track(
      new THREE.MeshPhysicalMaterial({
        color: theme.secondaryColor,
        metalness: 0.35,
        roughness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        transmission: this.isSoftwareGl ? 0 : 0.62,
        transparent: true,
        opacity: this.isSoftwareGl ? 0.82 : 0.95,
        ior: 1.55,
        thickness: 0.8,
      }),
    );

    this.accentGlowMat = this.track(
      new THREE.MeshStandardMaterial({
        color: theme.accentHex,
        emissive: theme.accentHex,
        emissiveIntensity: 1.25,
        roughness: 0.2,
        metalness: 0.5,
      }),
    );

    this.rimRingMat = this.track(
      new THREE.MeshStandardMaterial({
        color: theme.rimRightHex,
        emissive: theme.rimRightHex,
        emissiveIntensity: 0.75,
        roughness: 0.18,
        metalness: 0.88,
      }),
    );

    this.wireframeMat = this.track(
      new THREE.LineBasicMaterial({
        color: theme.rimRightHex,
        transparent: true,
        opacity: 0.42,
      }),
    );

    // Main sculptural anchor (shifts gracefully right on desktop split view, centered in Zen mode)
    this.heroAnchor = new THREE.Group();
    const isDesktop = width >= 1024;
    this.heroAnchor.position.set(isDesktop ? 2.15 : 0, isDesktop ? 0.3 : 1.1, 0);
    this.scene.add(this.heroAnchor);

    // ─── Sculpture Mode 1: Prism Crystal + Squircle Avatar Monolith ───
    this.prismGroup = new THREE.Group();
    const icoGeo = this.track(new THREE.IcosahedronGeometry(1.42, 0));
    const coreMesh = new THREE.Mesh(icoGeo, this.darkGlassMat);
    this.prismGroup.add(coreMesh);

    const cageGeo = this.track(new THREE.EdgesGeometry(this.track(new THREE.IcosahedronGeometry(1.72, 1))));
    const cageMesh = new THREE.LineSegments(cageGeo, this.wireframeMat);
    this.prismGroup.add(cageMesh);

    // Sculpted floating squircle portrait monolith nestled in front of the crystal core
    const avatarHolder = new THREE.Group();
    avatarHolder.position.set(0, 0, 1.56);
    const frameGeo = this.track(createSquircleGeo(1.18, 0.24, 0.09));
    const frameMesh = new THREE.Mesh(frameGeo, this.primaryMetalMat);
    avatarHolder.add(frameMesh);

    const avatarFaceGeo = this.track(createRoundedAvatarPlane(1.06, 0.2));
    const avatarMat = this.track(
      new THREE.MeshStandardMaterial({
        color: theme.secondaryColor,
        roughness: 0.22,
        metalness: 0.12,
      }),
    );
    const loader = new THREE.TextureLoader();
    loader.load(PROFILE_DATA.avatarUrl, (tex) => {
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAnisotropy;
      this.track(tex);
      avatarMat.color.set('#ffffff');
      avatarMat.map = tex;
      avatarMat.needsUpdate = true;
    });
    const avatarFront = new THREE.Mesh(avatarFaceGeo, avatarMat);
    avatarFront.position.z = 0.095;
    avatarHolder.add(avatarFront);

    const avatarBack = new THREE.Mesh(avatarFaceGeo, this.accentGlowMat);
    avatarBack.rotation.y = Math.PI;
    avatarBack.position.z = -0.095;
    avatarHolder.add(avatarBack);
    this.prismGroup.add(avatarHolder);
    this.heroAnchor.add(this.prismGroup);

    // ─── Sculpture Mode 2: Organic Liquid-Chrome Sphere (onBeforeCompile GLSL) ───
    this.liquidGroup = new THREE.Group();
    const liquidGeo = this.track(new THREE.IcosahedronGeometry(1.52, 5));
    const liquidMat = this.track(
      new THREE.MeshPhysicalMaterial({
        color: theme.primaryColor,
        metalness: 0.98,
        roughness: 0.1,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
      }),
    );
    liquidMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = this.liquidUniforms.uTime;
      shader.uniforms.uAmp = this.liquidUniforms.uAmp;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `
          #include <common>
          uniform float uTime;
          uniform float uAmp;
          `,
        )
        .replace(
          '#include <begin_vertex>',
          `
          #include <begin_vertex>
          float n1 = sin(transformed.x * 2.4 + uTime * 1.6) * cos(transformed.y * 2.2 - uTime * 1.3);
          float n2 = sin(transformed.z * 2.8 + uTime * 1.1) * cos(transformed.x * 1.9 + uTime * 0.9);
          float disp = (n1 + n2) * 0.5 * uAmp;
          transformed += normal * disp;
          `,
        );
    };
    const liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
    this.liquidGroup.add(liquidMesh);
    this.liquidGroup.visible = false;
    this.heroAnchor.add(this.liquidGroup);

    // ─── Sculpture Mode 3: Twisted Chrome Torus-Knot Sculpture ───
    this.knotGroup = new THREE.Group();
    const knotGeo = this.track(new THREE.TorusKnotGeometry(1.16, 0.34, 180, 28, 2, 3));
    const knotMesh = new THREE.Mesh(knotGeo, this.primaryMetalMat);
    this.knotGroup.add(knotMesh);
    const knotCoreGeo = this.track(new THREE.TorusKnotGeometry(1.16, 0.06, 120, 12, 3, 5));
    const knotCore = new THREE.Mesh(knotCoreGeo, this.accentGlowMat);
    this.knotGroup.add(knotCore);
    this.knotGroup.visible = false;
    this.heroAnchor.add(this.knotGroup);

    // ─── Shared Kinetic Orbital Rings & Satellite Pearls ───
    this.orbitGroup = new THREE.Group();
    const ring1 = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(2.38, 0.024, 16, 100)),
      this.primaryMetalMat,
    );
    ring1.rotation.set(1.15, 0.25, 0.1);
    this.orbitGroup.add(ring1);

    const ring2 = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(2.74, 0.014, 12, 100)),
      this.rimRingMat,
    );
    ring2.rotation.set(-0.85, 0.55, 0.4);
    this.orbitGroup.add(ring2);

    const ring3 = new THREE.Mesh(
      this.track(new THREE.TorusGeometry(2.08, 0.012, 12, 100)),
      this.accentGlowMat,
    );
    ring3.rotation.set(0.55, -0.75, 0.2);
    this.orbitGroup.add(ring3);

    // Luminous orbiting beads on ring 1 & 2
    const beadGeo = this.track(new THREE.SphereGeometry(0.085, 18, 18));
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const bead = new THREE.Mesh(beadGeo, i === 0 ? this.accentGlowMat : this.rimRingMat);
      bead.position.set(Math.cos(a) * 2.38, Math.sin(a) * 2.38, 0);
      ring1.add(bead);
    }
    this.heroAnchor.add(this.orbitGroup);

    // ─── Floating Instanced Micro-Prism Constellation Field ───
    const shardCount = 44;
    const shardGeo = this.track(new THREE.OctahedronGeometry(0.11, 0));
    this.shardMat = this.track(
      new THREE.MeshPhysicalMaterial({
        color: theme.rimRightHex,
        metalness: 0.75,
        roughness: 0.15,
        clearcoat: 1.0,
      }),
    );
    this.floatingShards = new THREE.InstancedMesh(shardGeo, this.shardMat, shardCount);
    const tint = new THREE.Color();
    for (let i = 0; i < shardCount; i++) {
      const seed = {
        r: 3.4 + ((i * 31) % 100) / 100 * 6.5,
        a: (i / shardCount) * Math.PI * 2,
        y: -1.8 + ((i * 47) % 100) / 100 * 4.8,
        speed: 0.06 + ((i * 19) % 100) / 100 * 0.12,
        s: 0.55 + ((i * 23) % 100) / 100 * 1.15,
      };
      this.shardSeeds.push(seed);
      _dummy.position.set(Math.cos(seed.a) * seed.r, seed.y, Math.sin(seed.a) * seed.r);
      _dummy.scale.setScalar(seed.s);
      _dummy.updateMatrix();
      this.floatingShards.setMatrixAt(i, _dummy.matrix);
      tint.set(i % 2 === 0 ? theme.rimRightHex : theme.accentHex);
      this.floatingShards.setColorAt(i, tint);
    }
    this.floatingShards.instanceMatrix.needsUpdate = true;
    if (this.floatingShards.instanceColor) this.floatingShards.instanceColor.needsUpdate = true;
    this.floatingShards.frustumCulled = false;
    this.floatingShards.computeBoundingSphere();
    this.heroAnchor.add(this.floatingShards);

    // ─── Ambient Starlight Dust Particles ───
    const pCount = 260;
    const pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      const r = 2.8 + Math.random() * 14;
      const a = Math.random() * Math.PI * 2;
      pPos[i * 3] = Math.cos(a) * r;
      pPos[i * 3 + 1] = -2.2 + Math.random() * 7.8;
      pPos[i * 3 + 2] = Math.sin(a) * r;
    }
    const pGeo = this.track(new THREE.BufferGeometry());
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pSprite = this.track(createGlowSpriteTexture());
    this.particleMat = this.track(
      new THREE.PointsMaterial({
        map: pSprite,
        color: theme.rimRightHex,
        size: 0.13,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      }),
    );
    this.particles = new THREE.Points(pGeo, this.particleMat);
    this.scene.add(this.particles);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    window.addEventListener('pointermove', this.handlePointerMove);
    canvas.addEventListener('webglcontextlost', this.handleContextLost);
    canvas.addEventListener('webglcontextrestored', this.handleContextRestored);

    this.resizeObserver = new ResizeObserver(this.handleResize);
    this.resizeObserver.observe(container);

    this.lastTime = performance.now();
    this.scheduleNextTick();
  }

  private track<T extends { dispose: () => void }>(obj: T): T {
    this.disposables.push(obj);
    return obj;
  }

  private handleControlStart = () => {
    this.transitionActive = false;
  };

  private handlePointerMove = (e: PointerEvent) => {
    this.pointerTarget.x = (e.clientX / window.innerWidth) * 2 - 1;
    this.pointerTarget.y = -(e.clientY / window.innerHeight) * 2 + 1;
  };

  private handleResize = () => {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, 1);
    const height = Math.max(this.container.clientHeight, 1);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
    this.onContextLost(true);
  };

  private handleContextRestored = () => {
    this.contextLost = false;
    this.onContextLost(false);
    this.lastTime = performance.now();
    this.scheduleNextTick();
  };

  public setTheme(themeId: VisualThemeId) {
    this.themeId = themeId;
    const theme = VISUAL_THEMES[themeId];
    this.scene.background = new THREE.Color(theme.bgHex);
    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.set(theme.fogHex);
      this.scene.fog.density = theme.fogDensity;
    }
    this.renderer.toneMappingExposure = theme.exposure;

    this.skyUniforms.uTop.value.set(theme.bgHex);
    this.skyUniforms.uMid.value.set(theme.floorHex);
    this.skyUniforms.uGlow.value.set(theme.accentHex);

    const nextFloor = createInfinityFloorTexture(theme, this.renderer.capabilities.getMaxAnisotropy());
    this.floorMat.map = nextFloor;
    this.floorMat.needsUpdate = true;
    this.floorTex.dispose();
    this.floorTex = nextFloor;

    this.hemiLight.color.set(theme.hemiSkyHex);
    this.hemiLight.groundColor.set(theme.hemiGroundHex);
    this.hemiLight.intensity = theme.hemiIntensity;
    this.keyLight.color.set(theme.keyLightHex);
    this.keyLight.intensity = theme.keyIntensity;
    this.rimLeft.color.set(theme.rimLeftHex);
    this.rimRight.color.set(theme.rimRightHex);
    if (this.softboxLeft) this.softboxLeft.color.set(theme.rimLeftHex);
    if (this.softboxRight) this.softboxRight.color.set(theme.rimRightHex);

    this.primaryMetalMat.color.set(theme.primaryColor);
    this.darkGlassMat.color.set(theme.secondaryColor);
    this.accentGlowMat.color.set(theme.accentHex);
    this.accentGlowMat.emissive.set(theme.accentHex);
    this.rimRingMat.color.set(theme.rimRightHex);
    this.rimRingMat.emissive.set(theme.rimRightHex);
    this.wireframeMat.color.set(theme.rimRightHex);
    this.shardMat.color.set(theme.rimRightHex);
    this.particleMat.color.set(theme.rimRightHex);

    const tint = new THREE.Color();
    for (let i = 0; i < this.shardSeeds.length; i++) {
      tint.set(i % 2 === 0 ? theme.rimRightHex : theme.accentHex);
      this.floatingShards.setColorAt(i, tint);
    }
    if (this.floatingShards.instanceColor) this.floatingShards.instanceColor.needsUpdate = true;
  }

  public setSculptureMode(mode: SculptureModeId) {
    this.sculptureMode = mode;
    this.prismGroup.visible = mode === 'prism';
    this.liquidGroup.visible = mode === 'liquid';
    this.knotGroup.visible = mode === 'knot';
  }

  public setSpeed(value: number) {
    this.speed = THREE.MathUtils.clamp(value, 0, 2.5);
  }

  public setZenMode(enabled: boolean) {
    this.zenMode = enabled;
    _camGoal.set(0, enabled ? 0.9 : 1.35, enabled ? 7.2 : 8.8);
    _ctrlGoal.set(0, enabled ? 0.15 : 0.3, 0);
    this.transitionActive = true;
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextTick() {
    if (this.disposed || this.contextLost) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = () => {
    if (this.disposed || this.contextLost) return;

    const now = performance.now();
    const rawDt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;
    const motionDt = this.prefersReducedMotion ? 0 : rawDt * this.speed;
    this.elapsed += motionDt;

    // Smoothly position hero sculpture right on desktop split view, centered in Zen mode
    const isDesktop = this.container.clientWidth >= 1024;
    _targetOffset.set(
      this.zenMode ? 0 : isDesktop ? 2.25 : 0,
      this.zenMode ? 0.15 : isDesktop ? 0.35 + Math.sin(this.elapsed * 0.9) * 0.14 : 1.05,
      0,
    );
    const lerpAlpha = this.isSoftwareGl ? 0.28 : 1 - Math.exp(-4.5 * rawDt);
    this.heroAnchor.position.lerp(_targetOffset, lerpAlpha);

    // Subtle pointer parallax lean
    this.pointerSmooth.x += (this.pointerTarget.x - this.pointerSmooth.x) * 0.06;
    this.pointerSmooth.y += (this.pointerTarget.y - this.pointerSmooth.y) * 0.06;

    this.prismGroup.rotation.y = this.elapsed * 0.24 + this.pointerSmooth.x * 0.35;
    this.prismGroup.rotation.x = Math.sin(this.elapsed * 0.45) * 0.12 - this.pointerSmooth.y * 0.22;

    this.liquidUniforms.uTime.value = this.elapsed;
    this.liquidGroup.rotation.y = this.elapsed * 0.2 + this.pointerSmooth.x * 0.25;
    this.liquidGroup.rotation.x = this.pointerSmooth.y * -0.18;

    this.knotGroup.rotation.y = this.elapsed * 0.28 + this.pointerSmooth.x * 0.32;
    this.knotGroup.rotation.x = this.elapsed * 0.14 - this.pointerSmooth.y * 0.2;

    this.orbitGroup.rotation.y = -this.elapsed * 0.18;
    this.orbitGroup.rotation.z = Math.sin(this.elapsed * 0.35) * 0.16;

    // Update orbiting crystal shards
    for (let i = 0; i < this.shardSeeds.length; i++) {
      const s = this.shardSeeds[i];
      const ang = s.a + this.elapsed * s.speed;
      _dummy.position.set(
        Math.cos(ang) * s.r,
        s.y + Math.sin(this.elapsed * 0.8 + i) * 0.28,
        Math.sin(ang) * s.r,
      );
      _dummy.rotation.set(this.elapsed * 0.4 + i, this.elapsed * 0.5 + i * 0.4, 0);
      _dummy.scale.setScalar(s.s);
      _dummy.updateMatrix();
      this.floatingShards.setMatrixAt(i, _dummy.matrix);
    }
    this.floatingShards.instanceMatrix.needsUpdate = true;

    this.particles.rotation.y = this.elapsed * 0.025;

    if (this.transitionActive) {
      this.camera.position.lerp(_camGoal, lerpAlpha);
      this.controls.target.lerp(_ctrlGoal, lerpAlpha);
      if (this.camera.position.distanceTo(_camGoal) < 0.03) {
        this.transitionActive = false;
      }
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextTick();
  };

  public getTheme(): VisualThemeId {
    return this.themeId;
  }

  public getSculptureMode(): SculptureModeId {
    return this.sculptureMode;
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();
    window.removeEventListener('pointermove', this.handlePointerMove);
    this.controls.removeEventListener('start', this.handleControlStart);
    this.controls.dispose();

    const canvas = this.renderer.domElement;
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.floorTex.dispose();
    this.pmremEnv.dispose();
    this.disposables.forEach((d) => d.dispose());
    this.renderer.dispose();

    if (canvas.parentElement === this.container) {
      this.container.removeChild(canvas);
    }
  }
}
