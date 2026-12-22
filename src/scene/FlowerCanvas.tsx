import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { generateBouquet, generateButterflies, generateDust } from './bouquetGenerator';
import type { BouquetTheme } from './themes';

interface FlowerCanvasProps {
  theme: BouquetTheme;
  autoRotate: boolean;
  showButterflies: boolean;
  bloomTrigger: number;
  burstTrigger: number;
}

const BOUQUET_VERT = /* glsl */ `
  attribute vec3 aColor;
  attribute vec3 aOrigin;
  attribute vec3 aCenter;
  attribute float aSize;
  attribute float aPhase;
  attribute float aKind;

  uniform float uTime;
  uniform float uBloom;
  uniform float uPixelRatio;
  uniform float uBurstWave;

  varying vec3 vColor;
  varying float vAlpha;
  varying float vKind;
  varying float vLight;

  float easeOutCubic(float t) {
    float f = 1.0 - t;
    return 1.0 - f * f * f;
  }

  float easeOutBack(float t) {
    float c1 = 1.70158;
    float c3 = c1 + 1.0;
    float f = t - 1.0;
    return 1.0 + c3 * f * f * f + c1 * f * f;
  }

  void main() {
    // Stagger bloom reveal smoothly: vase/stems first -> leaves -> flowers unfurl outward
    float delay = 0.0;
    if (aKind < 0.5) {
      delay = 0.24 + (aCenter.y + 0.5) * 0.06;
    } else if (aKind < 1.5) {
      delay = 0.34;
    } else if (aKind < 2.5) {
      delay = 0.08;
    } else {
      delay = 0.0;
    }

    float localT = clamp((uBloom - delay) / max(0.001, 1.0 - delay), 0.0, 1.0);
    float ease = aKind < 0.5 ? easeOutBack(localT) : easeOutCubic(localT);

    // Subtle swirling arrival motion from origin -> final position
    vec3 pos = mix(aOrigin, position, ease);
    float swirlAngle = (1.0 - easeOutCubic(localT)) * (aKind < 1.5 ? 1.45 : 0.75);
    float ca = cos(swirlAngle);
    float sa = sin(swirlAngle);
    vec2 relXZ = pos.xz - aCenter.xz;
    pos.xz = aCenter.xz + vec2(relXZ.x * ca - relXZ.y * sa, relXZ.x * sa + relXZ.y * ca);

    // Gentle living breathing motion
    float breath = sin(uTime * 1.15 + aPhase) * 0.008;
    if (aKind < 0.5) {
      vec3 dir = normalize(pos - aCenter + vec3(0.0001));
      pos += dir * (breath + uBurstWave * 0.055 * sin(aPhase * 2.0));
      pos.y += sin(uTime * 0.9 + aCenter.x * 2.0 + aCenter.z) * 0.012;
    } else if (aKind < 1.5) {
      pos.y += sin(uTime * 1.6 + aPhase) * 0.01;
    } else if (aKind < 2.5) {
      pos.x += sin(uTime * 0.7 + pos.y * 1.3) * 0.008 * clamp(pos.y + 1.5, 0.0, 2.0);
    }

    vec4 mvPos = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    // Depth-aware stippled lighting so every rose, tulip, lily & pleat has sharp 3D volume
    vec3 pseudoN = normalize(pos - aCenter + vec3(0.0, 0.18, 0.0));
    vec3 keyLight = normalize(vec3(0.32, 0.88, 0.68));
    float ndl = clamp(dot(pseudoN, keyLight) * 0.5 + 0.5, 0.0, 1.0);
    float radialDist = length(pos - aCenter);
    float ao = aKind < 0.5 ? smoothstep(0.03, 0.36, radialDist) * 0.58 + 0.42 : 0.78 + 0.22 * ndl;
    vLight = (0.46 + 0.64 * ndl) * ao;

    // Gentle sparkle twinkle (no white blowout)
    float twinkle = 0.90 + 0.12 * sin(uTime * (aKind < 1.5 ? 2.2 : 1.6) + aPhase * 3.1);
    float pulse = 1.0 + uBurstWave * 0.14;

    // Crisp ModernGL-inspired stippled particle sizing
    float distScale = 15.8 / max(1.8, -mvPos.z);
    gl_PointSize = clamp(aSize * uPixelRatio * distScale * (0.72 + 0.34 * localT) * pulse, 1.65, 5.8);

    // Vivid saturated colors with clear shadow crevices between petals
    vColor = aColor * vLight * twinkle * (1.0 + 0.14 * uBurstWave);
    vAlpha = smoothstep(0.0, 0.25, localT) * (aKind > 2.5 ? 0.74 : 0.98);
    vKind = aKind;
  }
`;

const BOUQUET_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;
  varying float vKind;
  varying float vLight;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    // Crisp circular stippled particle disc so Z-buffer occlusion sculpts true 3D petals
    if (d > 0.46) discard;

    float core = smoothstep(0.46, 0.08, d);
    float dotHighlight = smoothstep(0.28, 0.0, d);

    vec3 col = vColor * (0.9 + dotHighlight * 0.22);
    if (vKind > 0.5 && vKind < 1.5) {
      // Brighter golden stamens & pearl baby's breath
      col *= 1.15;
    }

    gl_FragColor = vec4(clamp(col, 0.0, 1.0), core * vAlpha);
  }
`;

const BUTTERFLY_VERT = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;
  attribute vec4 aOrbit; // x: radius, y: speed, z: baseHeight, w: offset

  uniform float uTime;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    float radius = aOrbit.x;
    float speed = aOrbit.y;
    float baseY = aOrbit.z;
    float offset = aOrbit.w;

    float angle = uTime * speed + offset;
    float wobbleR = radius + sin(uTime * 1.4 + offset * 2.0) * 0.16;
    vec3 center = vec3(
      cos(angle) * wobbleR,
      baseY + sin(uTime * 2.0 + offset) * 0.22,
      sin(angle) * wobbleR
    );

    // Flapping wing hinge around local X = 0
    float flap = sin(uTime * 11.5 + offset * 3.1) * 0.92;
    float signX = position.x >= 0.0 ? 1.0 : -1.0;
    float wingAng = flap * signX;

    vec3 lp = position;
    float cw = cos(wingAng);
    float sw = sin(wingAng);
    lp = vec3(
      position.x * cw - position.y * sw,
      position.x * sw + position.y * cw,
      position.z
    );

    // Face forward tangent to orbit
    float dirSign = speed >= 0.0 ? 1.0 : -1.0;
    vec3 forward = normalize(vec3(-sin(angle) * dirSign, 0.14 * cos(uTime * 2.0 + offset), cos(angle) * dirSign));
    vec3 up = vec3(0.0, 1.0, 0.0);
    vec3 right = normalize(cross(forward, up));
    up = normalize(cross(right, forward));

    vec3 worldPos = center + right * lp.x + up * lp.y + forward * lp.z;
    vec4 mvPos = modelViewMatrix * vec4(worldPos, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float distScale = 14.5 / max(1.8, -mvPos.z);
    gl_PointSize = clamp(aSize * uPixelRatio * distScale, 1.35, 5.2);

    float shimmer = 0.85 + 0.22 * sin(uTime * 6.0 + aPhase * 4.0);
    vColor = aColor * shimmer;
    vAlpha = 0.92;
  }
`;

const BUTTERFLY_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.46) discard;
    float soft = smoothstep(0.46, 0.08, d);
    gl_FragColor = vec4(clamp(vColor, 0.0, 1.0), soft * vAlpha);
  }
`;

const DUST_VERT = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  attribute float aPhase;

  uniform float uTime;
  uniform float uPixelRatio;

  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    float span = 6.2;
    p.y = mod(p.y + 2.6 + uTime * (0.14 + 0.08 * fract(aPhase)), span) - 2.6;
    p.x += sin(uTime * 0.45 + aPhase * 2.0) * 0.18;
    p.z += cos(uTime * 0.4 + aPhase * 1.7) * 0.18;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mvPos;

    float distScale = 20.0 / max(1.5, -mvPos.z);
    gl_PointSize = clamp(aSize * uPixelRatio * distScale, 1.0, 14.0);

    float twinkle = 0.30 + 0.70 * pow(0.5 + 0.5 * sin(uTime * 2.2 + aPhase * 4.5), 2.0);
    float edgeFade = smoothstep(-2.6, -1.6, p.y) * smoothstep(3.6, 2.4, p.y);
    vColor = aColor;
    vAlpha = twinkle * edgeFade * 0.42;
  }
`;

const DUST_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv);
    if (d > 0.5) discard;
    float halo = exp(-d * d * 12.0);
    gl_FragColor = vec4(vColor, halo * vAlpha);
  }
`;

/* Glowing crisp mini-hearts for the "Thả tim" burst! */
const HEART_VERT = /* glsl */ `
  attribute vec3 aColor;
  attribute float aSize;
  varying vec3 vColor;
  varying float vAlpha;
  uniform float uPixelRatio;
  uniform float uFade;

  void main() {
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPos;
    float distScale = 28.0 / max(1.5, -mvPos.z);
    gl_PointSize = clamp(aSize * uPixelRatio * distScale, 8.0, 42.0);
    vColor = aColor;
    vAlpha = uFade;
  }
`;

const HEART_FRAG = /* glsl */ `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    // Heart SDF inside gl_PointCoord
    vec2 p = (gl_PointCoord - vec2(0.5, 0.46)) * 2.35;
    p.y = -p.y;
    float a = atan(p.x, p.y) / 3.14159265;
    float r = length(p);
    float h = abs(a);
    float heartShape = (13.0 * h - 22.0 * h * h + 10.0 * h * h * h) / (6.0 - 5.0 * h);
    float d = r - heartShape * 0.72;
    if (d > 0.08) discard;
    float fill = smoothstep(0.08, -0.06, d);
    float shine = smoothstep(0.0, -0.5, d) * 0.25;
    gl_FragColor = vec4(clamp(vColor + shine, 0.0, 1.0), fill * vAlpha);
  }
`;

interface BurstParticleState {
  geometry: THREE.BufferGeometry;
  material: THREE.ShaderMaterial;
  velocities: Float32Array;
  age: number;
  duration: number;
}

export function FlowerCanvas({
  theme,
  autoRotate,
  showButterflies,
  bloomTrigger,
  burstTrigger,
}: FlowerCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const autoRotateRef = useRef(autoRotate);
  const showButterfliesRef = useRef(showButterflies);
  const bloomStateRef = useRef({ progress: 0 });
  const burstWaveRef = useRef(0);
  const spawnBurstRef = useRef<((themeOverride?: BouquetTheme) => void) | null>(null);
  const currentThemeRef = useRef(theme);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    showButterfliesRef.current = showButterflies;
  }, [showButterflies]);

  useEffect(() => {
    currentThemeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    bloomStateRef.current.progress = 0;
  }, [bloomTrigger]);

  useEffect(() => {
    if (burstTrigger > 0 && spawnBurstRef.current) {
      burstWaveRef.current = 1.0;
      spawnBurstRef.current(currentThemeRef.current);
    }
  }, [burstTrigger]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const scene = new THREE.Scene();

    const getCameraZ = (w: number, h: number) => {
      const aspect = w / Math.max(1, h);
      if (aspect < 0.72) return 10.6;
      if (aspect < 1.05) return 9.4;
      if (aspect < 1.35) return 8.75;
      return 8.3;
    };

    const camera = new THREE.PerspectiveCamera(42, width / Math.max(1, height), 0.1, 60);
    // Slightly higher camera angle lets you look right into the lush open roses, tulips & lilies!
    camera.position.set(0, 2.05, getCameraZ(width, height));

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.055;
    controls.enablePan = false;
    controls.minDistance = 3.6;
    controls.maxDistance = 14.5;
    controls.maxPolarAngle = Math.PI * 0.78;
    controls.minPolarAngle = Math.PI * 0.12;
    // Frame the bouquet cleanly between the headline subtitle & bottom dock
    controls.target.set(0, 0.14, 0);
    controls.autoRotate = autoRotateRef.current;
    controls.autoRotateSpeed = 0.72;
    controls.update();

    // --- 1. BOUQUET POINT CLOUD (Z-buffered stippled shading = zero white blowout!) ---
    const bouquetData = generateBouquet(theme);
    const bouquetGeo = new THREE.BufferGeometry();
    bouquetGeo.setAttribute('position', new THREE.BufferAttribute(bouquetData.positions, 3));
    bouquetGeo.setAttribute('aColor', new THREE.BufferAttribute(bouquetData.colors, 3));
    bouquetGeo.setAttribute('aOrigin', new THREE.BufferAttribute(bouquetData.origins, 3));
    bouquetGeo.setAttribute('aCenter', new THREE.BufferAttribute(bouquetData.centers, 3));
    bouquetGeo.setAttribute('aSize', new THREE.BufferAttribute(bouquetData.sizes, 1));
    bouquetGeo.setAttribute('aPhase', new THREE.BufferAttribute(bouquetData.phases, 1));
    bouquetGeo.setAttribute('aKind', new THREE.BufferAttribute(bouquetData.kinds, 1));

    const bouquetMat = new THREE.ShaderMaterial({
      vertexShader: BOUQUET_VERT,
      fragmentShader: BOUQUET_FRAG,
      transparent: true,
      depthTest: true,
      depthWrite: true,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uBloom: { value: 0 },
        uPixelRatio: { value: dpr },
        uBurstWave: { value: 0 },
      },
    });
    const bouquetPoints = new THREE.Points(bouquetGeo, bouquetMat);
    scene.add(bouquetPoints);

    // --- 2. HOLOGRAPHIC BUTTERFLIES (Z-buffered crisp colored wings!) ---
    const bData = generateButterflies(theme, 7);
    const butterflyGeo = new THREE.BufferGeometry();
    butterflyGeo.setAttribute('position', new THREE.BufferAttribute(bData.positions, 3));
    butterflyGeo.setAttribute('aColor', new THREE.BufferAttribute(bData.colors, 3));
    butterflyGeo.setAttribute('aSize', new THREE.BufferAttribute(bData.sizes, 1));
    butterflyGeo.setAttribute('aPhase', new THREE.BufferAttribute(bData.phases, 1));
    butterflyGeo.setAttribute('aOrbit', new THREE.BufferAttribute(bData.orbitParams, 4));

    const butterflyMat = new THREE.ShaderMaterial({
      vertexShader: BUTTERFLY_VERT,
      fragmentShader: BUTTERFLY_FRAG,
      transparent: true,
      depthTest: true,
      depthWrite: true,
      blending: THREE.NormalBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: dpr },
      },
    });
    const butterflyPoints = new THREE.Points(butterflyGeo, butterflyMat);
    butterflyPoints.visible = showButterfliesRef.current;
    scene.add(butterflyPoints);

    // --- 3. AMBIENT BOKEH STARDUST (Soft additive fireflies behind/around scene) ---
    const dData = generateDust(theme, 2000);
    const dustGeo = new THREE.BufferGeometry();
    dustGeo.setAttribute('position', new THREE.BufferAttribute(dData.positions, 3));
    dustGeo.setAttribute('aColor', new THREE.BufferAttribute(dData.colors, 3));
    dustGeo.setAttribute('aSize', new THREE.BufferAttribute(dData.sizes, 1));
    dustGeo.setAttribute('aPhase', new THREE.BufferAttribute(dData.phases, 1));

    const dustMat = new THREE.ShaderMaterial({
      vertexShader: DUST_VERT,
      fragmentShader: DUST_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: dpr },
      },
    });
    const dustPoints = new THREE.Points(dustGeo, dustMat);
    scene.add(dustPoints);

    // --- 4. INTERACTIVE MINI-HEART SHOWER BURSTS ("Thả tim"!) ---
    const bursts: BurstParticleState[] = [];
    const spawnBurst = (activeTheme?: BouquetTheme) => {
      const th = activeTheme ?? theme;
      const count = 42;
      const pos = new Float32Array(count * 3);
      const vel = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      const sz = new Float32Array(count);

      for (let i = 0; i < count; i++) {
        // Spawn gently around & in front of the flower crown so hearts are unmistakable
        const spreadAngle = (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.3;
        const ring = i < 24 ? 0.55 + Math.random() * 0.4 : 0.9 + Math.random() * 0.6;
        pos[i * 3] = Math.cos(spreadAngle) * ring;
        pos[i * 3 + 1] = 0.45 + Math.random() * 0.75;
        pos[i * 3 + 2] = 0.95 + Math.random() * 0.85;

        vel[i * 3] = Math.cos(spreadAngle) * (0.45 + Math.random() * 0.8);
        vel[i * 3 + 1] = 0.95 + Math.random() * 1.15;
        vel[i * 3 + 2] = (Math.random() - 0.3) * 0.5;

        const pick = i % 3;
        if (pick === 0) {
          col[i * 3] = 1.0;
          col[i * 3 + 1] = 0.28;
          col[i * 3 + 2] = 0.58;
        } else if (pick === 1) {
          col[i * 3] = th.ribbonColor[0];
          col[i * 3 + 1] = th.ribbonColor[1];
          col[i * 3 + 2] = th.ribbonColor[2];
        } else {
          col[i * 3] = 1.0;
          col[i * 3 + 1] = 0.84;
          col[i * 3 + 2] = 0.42;
        }
        sz[i] = 3.2 + Math.random() * 3.0;
      }

      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
      geo.setAttribute('aSize', new THREE.BufferAttribute(sz, 1));
      const mat = new THREE.ShaderMaterial({
        vertexShader: HEART_VERT,
        fragmentShader: HEART_FRAG,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.NormalBlending,
        uniforms: {
          uPixelRatio: { value: dpr },
          uFade: { value: 1.0 },
        },
      });
      const pts = new THREE.Points(geo, mat);
      pts.renderOrder = 20;
      scene.add(pts);
      bursts.push({ geometry: geo, material: mat, velocities: vel, age: 0, duration: 2.5 });
    };
    spawnBurstRef.current = spawnBurst;

    const onDblClick = () => {
      burstWaveRef.current = 1.0;
      spawnBurst(currentThemeRef.current);
    };
    renderer.domElement.addEventListener('dblclick', onDblClick);

    const onResize = () => {
      const nw = container.clientWidth || window.innerWidth;
      const nh = container.clientHeight || window.innerHeight;
      camera.aspect = nw / Math.max(1, nh);
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      const nextDpr = Math.min(window.devicePixelRatio || 1, 2);
      renderer.setPixelRatio(nextDpr);
      bouquetMat.uniforms.uPixelRatio.value = nextDpr;
      butterflyMat.uniforms.uPixelRatio.value = nextDpr;
      dustMat.uniforms.uPixelRatio.value = nextDpr;
    };
    window.addEventListener('resize', onResize);

    bloomStateRef.current.progress = 0;

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsed += dt;

      if (bloomStateRef.current.progress < 1) {
        bloomStateRef.current.progress = Math.min(1, bloomStateRef.current.progress + dt * 0.48);
      }
      if (burstWaveRef.current > 0) {
        burstWaveRef.current = Math.max(0, burstWaveRef.current - dt * 1.1);
      }

      bouquetMat.uniforms.uTime.value = elapsed;
      bouquetMat.uniforms.uBloom.value = bloomStateRef.current.progress;
      bouquetMat.uniforms.uBurstWave.value = burstWaveRef.current;

      butterflyPoints.visible = showButterfliesRef.current;
      butterflyMat.uniforms.uTime.value = elapsed;
      dustMat.uniforms.uTime.value = elapsed;

      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.age += dt;
        const pAttr = b.geometry.getAttribute('position') as THREE.BufferAttribute;
        const arr = pAttr.array as Float32Array;
        for (let k = 0; k < pAttr.count; k++) {
          const idx = k * 3;
          arr[idx] += b.velocities[idx] * dt + Math.sin(b.age * 3.5 + k) * 0.008;
          arr[idx + 1] += b.velocities[idx + 1] * dt;
          arr[idx + 2] += b.velocities[idx + 2] * dt;
          b.velocities[idx] *= Math.pow(0.97, dt * 60);
          b.velocities[idx + 1] *= Math.pow(0.985, dt * 60);
        }
        pAttr.needsUpdate = true;
        const lifeT = b.age / b.duration;
        b.material.uniforms.uFade.value = Math.max(0, Math.pow(1 - lifeT, 1.35));
        if (b.age >= b.duration) {
          scene.children
            .filter((ch) => ch instanceof THREE.Points && ch.geometry === b.geometry)
            .forEach((ch) => scene.remove(ch));
          b.geometry.dispose();
          b.material.dispose();
          bursts.splice(i, 1);
        }
      }

      controls.autoRotate = autoRotateRef.current;
      controls.update();
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('dblclick', onDblClick);
      controls.dispose();
      bouquetGeo.dispose();
      bouquetMat.dispose();
      butterflyGeo.dispose();
      butterflyMat.dispose();
      dustGeo.dispose();
      dustMat.dispose();
      bursts.forEach((b) => {
        b.geometry.dispose();
        b.material.dispose();
      });
      renderer.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
      spawnBurstRef.current = null;
    };
  }, [theme]);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 w-full h-full cursor-grab active:cursor-grabbing"
      aria-label="Bó hoa 3D point cloud tương tác"
    />
  );
}
