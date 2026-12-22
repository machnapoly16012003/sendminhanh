import type { BouquetTheme } from './themes';

export interface BouquetAttributes {
  positions: Float32Array;
  colors: Float32Array;
  origins: Float32Array;
  centers: Float32Array;
  sizes: Float32Array;
  phases: Float32Array;
  kinds: Float32Array;
  count: number;
}

export interface ButterflyAttributes {
  positions: Float32Array; // local wing coordinates
  colors: Float32Array;
  sizes: Float32Array;
  phases: Float32Array;
  orbitParams: Float32Array; // radius, speed, height, offset
  count: number;
}

export interface DustAttributes {
  positions: Float32Array;
  colors: Float32Array;
  sizes: Float32Array;
  phases: Float32Array;
  count: number;
}

/** Deterministic PRNG (Mulberry32) so every bouquet arrangement looks curated. */
function createRng(seed: number) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function mixColor(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  const k = clamp(t, 0, 1);
  return [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
}

/** Rotate local vector (lx, ly, lz) so local +Y aligns along unit direction `dir`. */
function buildBasis(dx: number, dy: number, dz: number) {
  const len = Math.hypot(dx, dy, dz) || 1;
  const uy = [dx / len, dy / len, dz / len];
  const ref = Math.abs(uy[1]) < 0.92 ? [0, 1, 0] : [1, 0, 0];
  // ux = normalize(cross(ref, uy))
  let ux0 = ref[1] * uy[2] - ref[2] * uy[1];
  let ux1 = ref[2] * uy[0] - ref[0] * uy[2];
  let ux2 = ref[0] * uy[1] - ref[1] * uy[0];
  const lx = Math.hypot(ux0, ux1, ux2) || 1;
  ux0 /= lx;
  ux1 /= lx;
  ux2 /= lx;
  // uz = cross(uy, ux)
  const uz0 = uy[1] * ux2 - uy[2] * ux1;
  const uz1 = uy[2] * ux0 - uy[0] * ux2;
  const uz2 = uy[0] * ux1 - uy[1] * ux0;
  return {
    ux: [ux0, ux1, ux2] as const,
    uy: [uy[0], uy[1], uy[2]] as const,
    uz: [uz0, uz1, uz2] as const,
  };
}

interface FlowerSpec {
  type: 'rose' | 'tulip' | 'lily';
  center: [number, number, number];
  dir: [number, number, number];
  scale: number;
  paletteIndex: number;
  yaw: number;
}

class PointWriter {
  positions: number[] = [];
  colors: number[] = [];
  origins: number[] = [];
  centers: number[] = [];
  sizes: number[] = [];
  phases: number[] = [];
  kinds: number[] = [];

  push(
    x: number,
    y: number,
    z: number,
    r: number,
    g: number,
    b: number,
    size: number,
    phase: number,
    kind: number,
    cx: number,
    cy: number,
    cz: number,
    ox: number,
    oy: number,
    oz: number
  ) {
    this.positions.push(x, y, z);
    this.colors.push(r, g, b);
    this.centers.push(cx, cy, cz);
    this.origins.push(ox, oy, oz);
    this.sizes.push(size);
    this.phases.push(phase);
    this.kinds.push(kind);
  }

  toTyped(): BouquetAttributes {
    return {
      positions: new Float32Array(this.positions),
      colors: new Float32Array(this.colors),
      origins: new Float32Array(this.origins),
      centers: new Float32Array(this.centers),
      sizes: new Float32Array(this.sizes),
      phases: new Float32Array(this.phases),
      kinds: new Float32Array(this.kinds),
      count: this.sizes.length,
    };
  }
}

/**
 * Signed-distance inspired tulip vase / flared ribbon wrap profile.
 * Inspired directly by `_sdf_vase` in the ModernGL snippet, elevated with gentle pleats.
 */
function vaseRadius(y: number, theta: number): number {
  // y spans [-2.02, -0.18]
  const t = clamp((y + 2.02) / 1.84, 0, 1);
  // Hourglass flared silhouette: base 0.34 -> narrow waist at t=0.46 (0.31) -> flared skirt top (0.98)
  const base = 0.34 * Math.pow(1 - t, 1.8);
  const waist = 0.23 * Math.exp(-Math.pow((t - 0.44) / 0.26, 2));
  const flare = 0.94 * Math.pow(t, 2.15);
  const spiralPleat = 0.036 * t * Math.sin(theta * 11 + t * 2.2);
  return base + (0.28 - waist * 0.22) + flare + spiralPleat;
}

/**
 * Generates a curated 3D point-cloud bouquet using SDF-inspired mathematical petals:
 * - Spiral Roses (golden-angle overlapping cupped petals)
 * - Sculpted Tulip Cups (2-whorl layered spring-curved petals)
 * - Stargazer Lilies (6 slender arching wavy petals + golden stamens)
 * - Baby's breath pearl filler clusters
 * - Curved stems converging through the vase neck
 * - Arching botanical leaves with central luminous veins
 * - Pleated glowing cone vase + tied silk ribbon bow
 */
export function generateBouquet(theme: BouquetTheme): BouquetAttributes {
  const rng = createRng(27052025);
  const w = new PointWriter();
  const nPal = theme.flowerPalettes.length;

  const flowers: FlowerSpec[] = [
    // Center crown hero rose (slightly raised & open toward viewer)
    { type: 'rose', center: [0.0, 1.44, 0.08], dir: [0.02, 0.98, 0.18], scale: 1.24, paletteIndex: 0, yaw: 0.2 },
    // Upper ring (5 distinct, nicely spaced blooms)
    { type: 'tulip', center: [0.76, 1.12, 0.30], dir: [0.46, 0.85, 0.26], scale: 1.05, paletteIndex: 1, yaw: 0.7 },
    { type: 'lily', center: [-0.78, 1.15, 0.28], dir: [-0.48, 0.84, 0.24], scale: 1.08, paletteIndex: 2 % nPal, yaw: 1.3 },
    { type: 'rose', center: [0.30, 1.14, -0.70], dir: [0.22, 0.86, -0.46], scale: 1.02, paletteIndex: 3 % nPal, yaw: 2.1 },
    { type: 'tulip', center: [-0.54, 1.08, -0.58], dir: [-0.38, 0.85, -0.38], scale: 1.00, paletteIndex: 1, yaw: 2.9 },
    { type: 'rose', center: [0.02, 0.98, 0.82], dir: [0.04, 0.78, 0.62], scale: 1.08, paletteIndex: 0, yaw: 0.4 },
    // Outer lush dome ring (9 blooms with clear separation so each flower shape pops!)
    { type: 'lily', center: [1.22, 0.62, 0.50], dir: [0.74, 0.58, 0.34], scale: 0.98, paletteIndex: 2 % nPal, yaw: 0.9 },
    { type: 'rose', center: [1.24, 0.66, -0.40], dir: [0.78, 0.56, -0.26], scale: 0.96, paletteIndex: 0, yaw: 1.8 },
    { type: 'tulip', center: [0.74, 0.52, 1.06], dir: [0.48, 0.52, 0.72], scale: 0.94, paletteIndex: 1, yaw: 2.4 },
    { type: 'tulip', center: [-0.68, 0.56, 1.10], dir: [-0.44, 0.53, 0.74], scale: 0.94, paletteIndex: 3 % nPal, yaw: 3.1 },
    { type: 'rose', center: [-1.24, 0.66, 0.38], dir: [-0.78, 0.56, 0.28], scale: 0.98, paletteIndex: 0, yaw: 0.6 },
    { type: 'tulip', center: [-1.18, 0.62, -0.52], dir: [-0.76, 0.56, -0.32], scale: 0.94, paletteIndex: 1, yaw: 1.5 },
    { type: 'lily', center: [-0.58, 0.60, -1.12], dir: [-0.42, 0.56, -0.70], scale: 0.96, paletteIndex: 2 % nPal, yaw: 2.7 },
    { type: 'rose', center: [0.54, 0.58, -1.14], dir: [0.38, 0.56, -0.74], scale: 0.96, paletteIndex: 0, yaw: 3.6 },
    { type: 'tulip', center: [0.02, 0.42, 1.26], dir: [0.02, 0.46, 0.88], scale: 0.92, paletteIndex: 1, yaw: 4.1 },
  ];

  // --- 1. HERO FLOWERS ---
  for (let fi = 0; fi < flowers.length; fi++) {
    const f = flowers[fi];
    const pal = theme.flowerPalettes[f.paletteIndex % nPal];
    const [cx, cy, cz] = f.center;
    const basis = buildBasis(f.dir[0], f.dir[1], f.dir[2]);
    const cosY = Math.cos(f.yaw);
    const sinY = Math.sin(f.yaw);

    const toWorld = (lx: number, ly: number, lz: number): [number, number, number] => {
      const rx = (lx * cosY - lz * sinY) * f.scale;
      const rz = (lx * sinY + lz * cosY) * f.scale;
      const ry = ly * f.scale;
      return [
        cx + basis.ux[0] * rx + basis.uy[0] * ry + basis.uz[0] * rz,
        cy + basis.ux[1] * rx + basis.uy[1] * ry + basis.uz[1] * rz,
        cz + basis.ux[2] * rx + basis.uy[2] * ry + basis.uz[2] * rz,
      ];
    };

    const emitFlowerPt = (
      lx: number,
      ly: number,
      lz: number,
      col: [number, number, number],
      size: number,
      kind: number
    ) => {
      const [px, py, pz] = toWorld(lx, ly, lz);
      // Origin for bloom animation: tucked snugly inside a glowing bud near flower center
      const ox = lerp(cx, px, 0.16) + (rng() - 0.5) * 0.04;
      const oy = cy - 0.25 + (py - cy) * 0.22;
      const oz = lerp(cz, pz, 0.16) + (rng() - 0.5) * 0.04;
      const jitter = 0.92 + rng() * 0.16;
      w.push(
        px,
        py,
        pz,
        clamp(col[0] * jitter, 0, 1.25),
        clamp(col[1] * jitter, 0, 1.25),
        clamp(col[2] * jitter, 0, 1.25),
        size,
        rng() * Math.PI * 2,
        kind,
        cx,
        cy,
        cz,
        ox,
        oy,
        oz
      );
    };

    if (f.type === 'rose') {
      // Spiral phyllotaxis rose: 22 overlapping sculpted petals
      const nPetals = 22;
      const ptsPerPetal = 270;
      const golden = 2.39996323;
      for (let p = 0; p < nPetals; p++) {
        const layer = p / (nPetals - 1); // 0 = inner tight bud, 1 = outer flared petal
        const phi = p * golden;
        const cP = Math.cos(phi);
        const sP = Math.sin(phi);
        const tilt = 0.22 + layer * 1.15;
        const baseRad = 0.032 + Math.pow(layer, 0.85) * 0.14;
        const petalH = 0.24 + layer * 0.26;
        const petalW = 0.16 + layer * 0.22;

        for (let k = 0; k < ptsPerPetal; k++) {
          // Bias density slightly toward petal edges & rim for crisp SDF-like contour
          const u = Math.pow(rng(), 0.72); // 0 base -> 1 tip
          const edgeBias = rng();
          const v =
            edgeBias < 0.28
              ? (rng() < 0.5 ? -1 : 1) * (0.82 + rng() * 0.18)
              : rng() * 2 - 1;

          const widthEnv = Math.sin(Math.pow(u, 0.65) * Math.PI) * (0.82 + 0.28 * u);
          const curlOut = Math.pow(u, 2.3) * (0.06 + layer * 0.16);
          const cup = (1 - v * v) * 0.06 * Math.sin(u * Math.PI);
          const ruffle = Math.sin(v * 5.2 + p * 0.7) * 0.016 * Math.pow(u, 2);

          const r = baseRad + Math.sin(tilt) * (u * petalH) + curlOut - cup + ruffle;
          const y = Math.cos(tilt) * (u * petalH) * 0.92 - layer * 0.08 + u * 0.06;
          const tang = v * petalW * widthEnv;

          const lx = cP * r - sP * tang + (rng() - 0.5) * 0.008;
          const lz = sP * r + cP * tang + (rng() - 0.5) * 0.008;
          const ly = y + (rng() - 0.5) * 0.008;

          const shade = clamp(u * 0.68 + layer * 0.34, 0, 1);
          let col =
            shade < 0.55
              ? mixColor(pal.inner, pal.mid, shade / 0.55)
              : mixColor(pal.mid, pal.tip, (shade - 0.55) / 0.45);
          // Crisp saturated edge rim highlight (no chalky washout!)
          const isRim = u > 0.88 || Math.abs(v) > 0.90;
          if (isRim) {
            col = mixColor(col, pal.tip, 0.55);
          }
          const ptSize = isRim ? 1.55 + rng() * 0.95 : 1.15 + rng() * 0.85;
          emitFlowerPt(lx, ly, lz, col, ptSize, 0);
        }
      }
      // Glowing golden rose heart
      for (let s = 0; s < 140; s++) {
        const a = rng() * Math.PI * 2;
        const rad = Math.sqrt(rng()) * 0.075;
        const ly = 0.09 + rng() * 0.09;
        emitFlowerPt(Math.cos(a) * rad, ly, Math.sin(a) * rad, theme.stamenColor, 1.5 + rng() * 1.2, 1);
      }
    } else if (f.type === 'tulip') {
      // Sculpted Tulip Cup (2 whorls of 3 cupped petals — spiral SDF feel!)
      const nPetals = 6;
      const ptsPerPetal = 760;
      for (let p = 0; p < nPetals; p++) {
        const isOuter = p % 2 === 1;
        const phi = (p / nPetals) * Math.PI * 2;
        const cP = Math.cos(phi);
        const sP = Math.sin(phi);
        const baseRad = isOuter ? 0.068 : 0.048;

        for (let k = 0; k < ptsPerPetal; k++) {
          const u = Math.pow(rng(), 0.78);
          const v =
            rng() < 0.24
              ? (rng() < 0.5 ? -1 : 1) * (0.85 + rng() * 0.15)
              : rng() * 2 - 1;

          // Tulip bulge profile: swells rounded in the middle, gently curves inward then kisses open at tip
          const cupRadius =
            baseRad +
            Math.sin(u * Math.PI * 0.88) * (isOuter ? 0.24 : 0.19) +
            Math.pow(u, 3.0) * (isOuter ? 0.09 : 0.04);
          const widthEnv = Math.sin(Math.pow(u, 0.58) * Math.PI) * 0.24;
          const wrapAngle = v * (0.76 * Math.sin(Math.pow(u, 0.6) * Math.PI));
          const r = cupRadius * Math.cos(wrapAngle * 0.55) + (rng() - 0.5) * 0.008;
          const tang = v * widthEnv * 0.92 + Math.sin(wrapAngle) * 0.04;
          const ly = u * 0.54 - 0.05 + (rng() - 0.5) * 0.008;

          const lx = cP * r - sP * tang;
          const lz = sP * r + cP * tang;

          const colBase =
            u < 0.52
              ? mixColor(pal.inner, pal.mid, u / 0.52)
              : mixColor(pal.mid, pal.tip, (u - 0.52) / 0.48);
          const isRim = u > 0.90 || Math.abs(v) > 0.90;
          const col = isRim ? mixColor(colBase, pal.tip, 0.55) : colBase;
          const ptSize = isRim ? 1.55 + rng() * 0.9 : 1.15 + rng() * 0.85;
          emitFlowerPt(lx, ly, lz, col, ptSize, 0);
        }
      }
      // Subtle warm glowing pollen core
      for (let s = 0; s < 160; s++) {
        const a = rng() * Math.PI * 2;
        const rad = rng() * 0.08;
        emitFlowerPt(Math.cos(a) * rad, 0.14 + rng() * 0.18, Math.sin(a) * rad, theme.stamenColor, 1.5 + rng() * 1.1, 1);
      }
    } else {
      // Stargazer Lily: 6 slender pointed gracefully arching petals + 6 glowing stamens
      const nPetals = 6;
      const ptsPerPetal = 700;
      for (let p = 0; p < nPetals; p++) {
        const isOuter = p % 2 === 1;
        const phi = (p / nPetals) * Math.PI * 2;
        const cP = Math.cos(phi);
        const sP = Math.sin(phi);
        const len = isOuter ? 0.54 : 0.49;
        const maxW = isOuter ? 0.155 : 0.175;

        for (let k = 0; k < ptsPerPetal; k++) {
          const u = rng();
          const v =
            rng() < 0.28
              ? (rng() < 0.5 ? -1 : 1) * (0.86 + rng() * 0.14)
              : rng() * 2 - 1;

          // Star profile: expands quickly, tapers to a delicate pointed tip
          const widthEnv = Math.sin(Math.pow(u, 0.62) * Math.PI) * maxW;
          const archR = 0.04 + u * len * (0.78 + 0.18 * u);
          const archY = Math.sin(u * Math.PI * 0.85) * 0.24 - Math.pow(u, 2.1) * 0.16;
          const wave = Math.sin(u * 13 + p) * 0.015 * Math.abs(v) * Math.sin(u * Math.PI);
          const vein = (1 - Math.abs(v)) * 0.022;

          const r = archR;
          const tang = v * widthEnv;
          const ly = archY + wave + vein + (isOuter ? -0.02 : 0.015);

          const lx = cP * r - sP * tang + (rng() - 0.5) * 0.007;
          const lz = sP * r + cP * tang + (rng() - 0.5) * 0.007;

          const isVein = Math.abs(v) < 0.14;
          const isRim = Math.abs(v) > 0.87 || u > 0.90;
          let col =
            u < 0.42
              ? mixColor(pal.inner, pal.mid, u / 0.42)
              : mixColor(pal.mid, pal.tip, (u - 0.42) / 0.58);
          if (isVein) {
            col = mixColor(col, pal.tip, 0.35);
          } else if (isRim) {
            col = mixColor(col, pal.tip, 0.52);
          }
          emitFlowerPt(lx, ly, lz, col, isRim ? 1.55 + rng() * 0.9 : 1.15 + rng() * 0.85, 0);
        }
      }
      // 6 protruding golden lily stamens
      for (let st = 0; st < 6; st++) {
        const phi = (st / 6) * Math.PI * 2 + 0.26;
        const cP = Math.cos(phi);
        const sP = Math.sin(phi);
        for (let k = 0; k < 48; k++) {
          const u = k / 47;
          const r = 0.02 + u * 0.14;
          const ly = u * 0.28 + 0.04;
          const col = mixColor(theme.stemTip, theme.stamenColor, clamp(u * 1.4, 0, 1));
          emitFlowerPt(cP * r, ly, sP * r, col, 1.0 + rng() * 0.6, 1);
        }
        // Glowing anther head
        for (let k = 0; k < 42; k++) {
          const rx = (rng() - 0.5) * 0.04;
          const ry = (rng() - 0.5) * 0.03;
          const rz = (rng() - 0.5) * 0.04;
          emitFlowerPt(cP * 0.16 + rx, 0.32 + ry, sP * 0.16 + rz, theme.stamenColor, 1.9 + rng() * 1.2, 1);
        }
      }
    }

    // --- 2. CURVED STEM FOR THIS FLOWER ---
    const [bx, by, bz] = f.center;
    const stemPts = 520;
    const neckX = bx * 0.22;
    const neckZ = bz * 0.22;
    const neckY = -1.02;
    const footX = bx * 0.14 + (rng() - 0.5) * 0.08;
    const footZ = bz * 0.14 + (rng() - 0.5) * 0.08;
    const footY = -1.86;

    for (let k = 0; k < stemPts; k++) {
      const t = rng(); // 0 foot -> 1 flower base
      // Quadratic-ish Bezier passing tightly through the vase neck
      const inv = 1 - t;
      const sx = inv * inv * footX + 2 * inv * t * neckX + t * t * bx;
      const sy = inv * inv * footY + 2 * inv * t * neckY + t * t * (by - 0.08);
      const sz = inv * inv * footZ + 2 * inv * t * neckZ + t * t * bz;
      const rad = 0.018 + (1 - t) * 0.008;
      const a = rng() * Math.PI * 2;
      const rr = rad * (0.4 + rng() * 0.6);
      const col = mixColor(theme.stemBase, theme.stemTip, Math.pow(t, 0.75));
      w.push(
        sx + Math.cos(a) * rr,
        sy,
        sz + Math.sin(a) * rr,
        col[0],
        col[1],
        col[2],
        0.95 + rng() * 0.55,
        rng() * Math.PI * 2,
        2,
        0,
        -0.8,
        0,
        (rng() - 0.5) * 0.2,
        sy - 0.35,
        (rng() - 0.5) * 0.2
      );
    }
  }

  // --- 3. BABY'S BREATH (PEARLESCENT FILLER PUFFS) ---
  const puffCount = 30;
  for (let i = 0; i < puffCount; i++) {
    const theta = (i / puffCount) * Math.PI * 2 + rng() * 0.2;
    const ring = i % 3;
    const rad = ring === 0 ? 0.56 + rng() * 0.25 : ring === 1 ? 1.05 + rng() * 0.28 : 1.28 + rng() * 0.22;
    const py = ring === 0 ? 1.22 + rng() * 0.28 : ring === 1 ? 0.78 + rng() * 0.34 : 0.32 + rng() * 0.30;
    const cx = Math.cos(theta) * rad;
    const cz = Math.sin(theta) * rad;
    const cy = py;
    // Tiny sprig of 3–4 glowing micro-buds
    for (let b = 0; b < 4; b++) {
      const ox = cx + (rng() - 0.5) * 0.16;
      const oy = cy + (rng() - 0.5) * 0.14;
      const oz = cz + (rng() - 0.5) * 0.16;
      for (let k = 0; k < 42; k++) {
        const phi = rng() * Math.PI * 2;
        const costh = rng() * 2 - 1;
        const sinth = Math.sqrt(Math.max(0, 1 - costh * costh));
        const r = Math.pow(rng(), 0.4) * 0.048;
        const px = ox + r * sinth * Math.cos(phi);
        const pyy = oy + r * costh;
        const pzz = oz + r * sinth * Math.sin(phi);
        const col = mixColor(theme.babysBreathColor, theme.dustA, rng() * 0.28);
        w.push(
          px,
          pyy,
          pzz,
          col[0],
          col[1],
          col[2],
          1.3 + rng() * 1.3,
          rng() * Math.PI * 2,
          1,
          cx,
          cy,
          cz,
          ox * 0.3,
          oy - 0.45,
          oz * 0.3
        );
      }
    }
  }

  // --- 4. ARCHING BOTANICAL LEAVES ---
  const nLeaves = 12;
  for (let i = 0; i < nLeaves; i++) {
    const phi = (i / nLeaves) * Math.PI * 2 + rng() * 0.18;
    const cP = Math.cos(phi);
    const sP = Math.sin(phi);
    const leafLen = 1.05 + rng() * 0.35;
    const leafW = 0.22 + rng() * 0.06;
    const baseY = -0.35 + (i % 3) * 0.14;
    const ptsPerLeaf = 950;

    for (let k = 0; k < ptsPerLeaf; k++) {
      const u = rng();
      const v =
        rng() < 0.26
          ? (rng() < 0.5 ? -1 : 1) * (0.86 + rng() * 0.14)
          : rng() * 2 - 1;
      const widthEnv = Math.sin(Math.pow(u, 0.58) * Math.PI) * leafW;
      const r = 0.46 + u * leafLen * 0.92;
      const y = baseY + Math.sin(u * Math.PI * 0.72) * 0.78 - Math.pow(u, 2.2) * 0.42;
      const cup = (1 - v * v) * 0.06 * Math.sin(u * Math.PI);
      const tang = v * widthEnv;
      const px = cP * r - sP * tang;
      const pz = sP * r + cP * tang;
      const py = y - cup;

      const isVein = Math.abs(v) < 0.12;
      const isEdge = Math.abs(v) > 0.87;
      let col = mixColor(theme.leafBase, theme.leafTip, u * 0.72 + (isVein ? 0.22 : 0));
      if (isEdge) {
        col = mixColor(col, theme.leafTip, 0.4);
      }
      w.push(
        px,
        py,
        pz,
        col[0],
        col[1],
        col[2],
        isEdge || isVein ? 1.25 + rng() * 0.75 : 0.95 + rng() * 0.65,
        rng() * Math.PI * 2,
        2,
        0,
        -0.4,
        0,
        cP * 0.25,
        baseY - 0.5,
        sP * 0.25
      );
    }
  }

  // --- 5. PLEATED CONE VASE / BOUQUET WRAP ---
  const nVase = 28000;
  for (let i = 0; i < nVase; i++) {
    const theta = rng() * Math.PI * 2;
    const u = rng();
    const y = lerp(-2.02, -0.18, u);
    const isRim = i < 2400;
    const yy = isRim ? -0.18 + (rng() - 0.5) * 0.025 : y;
    const rr = vaseRadius(yy, theta) + (rng() - 0.5) * 0.016;
    const px = Math.cos(theta) * rr;
    const pz = Math.sin(theta) * rr;

    const gradT = clamp((yy + 2.02) / 1.84, 0, 1);
    let col = mixColor(theme.vaseBase, theme.vaseRim, gradT * 0.82);
    // Subtle vertical/spiral shimmer lines along pleats
    const pleatGlow = Math.pow(Math.max(0, Math.sin(theta * 11 + gradT * 2.2)), 4);
    col = mixColor(col, [1, 0.95, 0.98], pleatGlow * 0.35 + (isRim ? 0.58 : 0));

    w.push(
      px,
      yy,
      pz,
      col[0],
      col[1],
      col[2],
      isRim ? 1.65 + rng() * 0.9 : 0.92 + rng() * 0.75,
      rng() * Math.PI * 2,
      3,
      0,
      -1.1,
      0,
      px * 0.22,
      yy - 0.35,
      pz * 0.22
    );
  }

  // Subtle base ring glow underneath vase
  for (let i = 0; i < 2200; i++) {
    const theta = rng() * Math.PI * 2;
    const r = Math.sqrt(rng()) * 0.44;
    const col = mixColor(theme.vaseBase, theme.vaseRim, 0.35);
    w.push(
      Math.cos(theta) * r,
      -2.02 + (rng() - 0.5) * 0.012,
      Math.sin(theta) * r,
      col[0] * 0.85,
      col[1] * 0.85,
      col[2] * 0.85,
      0.95 + rng() * 0.65,
      rng() * Math.PI * 2,
      3,
      0,
      -2.02,
      0,
      0,
      -2.2,
      0
    );
  }

  // --- 6. SILK RIBBON BAND & BOW AT WAIST ---
  const waistY = -1.08;
  // Band encircling waist
  for (let i = 0; i < 4800; i++) {
    const theta = rng() * Math.PI * 2;
    const dy = (rng() - 0.5) * 0.14;
    const yy = waistY + dy;
    const rr = vaseRadius(yy, theta) + 0.032 + (rng() - 0.5) * 0.008;
    const col = mixColor(theme.ribbonColor, theme.ribbonGlow, Math.abs(dy) > 0.055 ? 0.65 : 0.18);
    w.push(
      Math.cos(theta) * rr,
      yy,
      Math.sin(theta) * rr,
      col[0],
      col[1],
      col[2],
      1.15 + rng() * 0.75,
      rng() * Math.PI * 2,
      3,
      0,
      waistY,
      0,
      0,
      waistY - 0.3,
      0
    );
  }

  // Front bow (facing +Z slightly tilted)
  const bowZ = vaseRadius(waistY, Math.PI / 2) + 0.05;
  // Bow center knot
  for (let i = 0; i < 900; i++) {
    const a = rng() * Math.PI * 2;
    const b = rng() * Math.PI - Math.PI / 2;
    const r = 0.075 * (0.7 + rng() * 0.3);
    const px = r * Math.cos(b) * Math.cos(a) * 1.15;
    const py = waistY + r * Math.sin(b) * 0.9;
    const pz = bowZ + r * Math.cos(b) * Math.sin(a) * 0.7;
    const col = mixColor(theme.ribbonColor, theme.ribbonGlow, 0.35);
    w.push(px, py, pz, col[0], col[1], col[2], 1.25 + rng() * 0.8, rng() * Math.PI * 2, 3, 0, waistY, bowZ, 0, waistY - 0.2, bowZ);
  }
  // Two billowing bow loops
  for (const side of [-1, 1]) {
    for (let i = 0; i < 2200; i++) {
      const t = rng() * Math.PI * 2;
      const wOff = (rng() - 0.5) * 0.13;
      const px = side * (0.04 + (0.28 + 0.05 * Math.sin(t)) * (1 - Math.cos(t)) * 0.58);
      const py = waistY + Math.sin(t) * 0.17 + wOff * 0.32;
      const pz = bowZ + Math.sin(t * 0.5) * 0.09 + wOff * 0.45;
      const isEdge = Math.abs(wOff) > 0.052;
      const col = mixColor(theme.ribbonColor, theme.ribbonGlow, isEdge ? 0.72 : 0.22);
      w.push(px, py, pz, col[0], col[1], col[2], isEdge ? 1.45 + rng() * 0.7 : 1.05 + rng() * 0.7, rng() * Math.PI * 2, 3, 0, waistY, bowZ, 0, waistY - 0.2, bowZ);
    }
    // Two fluttering ribbon tails
    for (let i = 0; i < 1600; i++) {
      const u = rng();
      const v = rng() - 0.5;
      const px = side * (0.06 + u * 0.28 + Math.sin(u * 5.2) * 0.045) + v * 0.11 * (1 - u * 0.15);
      const py = waistY - 0.04 - u * 0.62;
      const pz = bowZ + 0.05 + Math.sin(u * 4.0) * 0.08 + u * 0.09;
      const isEdge = Math.abs(v) > 0.38 || u > 0.92;
      const col = mixColor(theme.ribbonColor, theme.ribbonGlow, isEdge ? 0.68 : 0.2);
      w.push(px, py, pz, col[0], col[1], col[2], isEdge ? 1.35 + rng() * 0.7 : 1.0 + rng() * 0.65, rng() * Math.PI * 2, 3, 0, waistY, bowZ, 0, waistY - 0.3, bowZ);
    }
  }

  return w.toTyped();
}

/**
 * Generates shimmering holographic particle butterflies that orbit the bouquet.
 * Each butterfly stores local wing coords; wing flapping & orbital flight run in GLSL.
 */
export function generateButterflies(theme: BouquetTheme, countButterflies = 7): ButterflyAttributes {
  const rng = createRng(991177);
  const pos: number[] = [];
  const col: number[] = [];
  const sizes: number[] = [];
  const phases: number[] = [];
  const orbit: number[] = [];

  for (let b = 0; b < countButterflies; b++) {
    const orbitRadius = 1.5 + (b % 3) * 0.28 + rng() * 0.16;
    const orbitSpeed = (b % 2 === 0 ? 1 : -1) * (0.28 + rng() * 0.22);
    const orbitHeight = 0.25 + (b / countButterflies) * 1.25 + (rng() - 0.5) * 0.2;
    const orbitOffset = (b / countButterflies) * Math.PI * 2;
    const wingScale = 0.15 + rng() * 0.055;

    const ptsPerButterfly = 620;
    for (let k = 0; k < ptsPerButterfly; k++) {
      // Polar curve resembling classic butterfly wing silhouette
      const side = k % 2 === 0 ? 1 : -1;
      const isEdge = k < 210;
      const t = rng() * Math.PI; // 0 front -> pi back
      // Upper forewing lobe + lower hindwing lobe
      const rBase =
        Math.exp(Math.cos(t)) - 2 * Math.cos(4 * t) + Math.pow(Math.sin((2 * t - Math.PI) / 24), 5);
      const rNorm = Math.max(0.12, Math.abs(rBase) * 0.34);
      const fill = isEdge ? 0.92 + rng() * 0.09 : Math.sqrt(rng()) * 0.95;

      const x = side * Math.sin(t) * rNorm * fill * wingScale * 1.2;
      const z = Math.cos(t) * rNorm * fill * wingScale * 1.05;
      const y = (1 - fill) * 0.008 * wingScale;

      const c = mixColor(theme.butterflyCore, theme.butterflyEdge, clamp(fill * 0.95 + (isEdge ? 0.25 : 0), 0, 1));
      pos.push(x, y, z);
      col.push(c[0], c[1], c[2]);
      sizes.push(isEdge ? 1.85 + rng() * 1.2 : 1.0 + rng() * 0.9);
      phases.push(b * 1.7 + rng() * 0.3);
      orbit.push(orbitRadius, orbitSpeed, orbitHeight, orbitOffset);
    }

    // Tiny luminous body + antennae
    for (let k = 0; k < 28; k++) {
      const z = (k / 27 - 0.5) * wingScale * 0.95;
      pos.push(0, 0, z);
      col.push(1.0, 0.95, 0.98);
      sizes.push(1.4);
      phases.push(b * 1.7);
      orbit.push(orbitRadius, orbitSpeed, orbitHeight, orbitOffset);
    }
  }

  return {
    positions: new Float32Array(pos),
    colors: new Float32Array(col),
    sizes: new Float32Array(sizes),
    phases: new Float32Array(phases),
    orbitParams: new Float32Array(orbit),
    count: sizes.length,
  };
}

/**
 * Ambient rising bokeh sparkles / fireflies around the bouquet.
 */
export function generateDust(theme: BouquetTheme, count = 2400): DustAttributes {
  const rng = createRng(424242);
  const pos = new Float32Array(count * 3);
  const col = new Float32Array(count * 3);
  const sizes = new Float32Array(count);
  const phases = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    const r = 1.15 + Math.pow(rng(), 0.72) * 4.8;
    const theta = rng() * Math.PI * 2;
    const y = -2.6 + rng() * 6.2;
    pos[i * 3] = Math.cos(theta) * r;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = Math.sin(theta) * r;

    const c = mixColor(theme.dustA, theme.dustB, rng());
    col[i * 3] = c[0];
    col[i * 3 + 1] = c[1];
    col[i * 3 + 2] = c[2];
    sizes[i] = 0.8 + Math.pow(rng(), 2.2) * 3.8;
    phases[i] = rng() * Math.PI * 2;
  }

  return { positions: pos, colors: col, sizes, phases, count };
}
