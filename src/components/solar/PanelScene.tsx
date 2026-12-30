import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import {
  PANEL_STOPS,
  burst,
  charge,
  explode,
  field,
  lerp,
  panelCount,
  skyAt,
  smooth,
  type StageState,
} from "./timeline";

const COLS = 12;
const ROWS = 6;
const N = COLS * ROWS;
const W = 4.5;
const H = 2.3;
const CELL = 0.35;
const PITCH = 0.366;
const FIELD_X = 4.75;
const FIELD_Z = 3.5;
/** Where the detailed module hands over to the array */
const SWAP = 0.75;

/* ---------- textures drawn once, no image downloads ---------- */
function drawCell(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
  const c = s * 0.075;
  g.beginPath();
  g.moveTo(x + c, y);
  g.lineTo(x + s - c, y);
  g.lineTo(x + s, y + c);
  g.lineTo(x + s, y + s - c);
  g.lineTo(x + s - c, y + s);
  g.lineTo(x + c, y + s);
  g.lineTo(x, y + s - c);
  g.lineTo(x, y + c);
  g.closePath();
  const f = g.createLinearGradient(x, y, x + s, y + s);
  f.addColorStop(0, "#14245c");
  f.addColorStop(0.5, "#0d1a47");
  f.addColorStop(1, "#111f55");
  g.fillStyle = f;
  g.fill();
  g.save();
  g.clip();
  g.strokeStyle = "rgba(150,175,235,.16)";
  g.lineWidth = Math.max(0.5, s / 260);
  for (let i = 1; i < 34; i++) {
    g.beginPath();
    g.moveTo(x, y + (s * i) / 34);
    g.lineTo(x + s, y + (s * i) / 34);
    g.stroke();
  }
  g.strokeStyle = "rgba(214,224,245,.8)";
  g.lineWidth = Math.max(0.6, s / 95);
  for (let i = 0; i < 7; i++) {
    const u = x + (s * (i + 0.5)) / 7;
    g.beginPath();
    g.moveTo(u, y);
    g.lineTo(u, y + s);
    g.stroke();
  }
  g.restore();
}
function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  draw(el.getContext("2d")!);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/* deterministic scatter */
const rnd = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/* Exploded offsets along the panel's own depth, top to bottom of the stack */
const LAYER_Z = { frame: 2.05, glass: 1.25, film: 0.55, cells: -0.1, back: -0.85, box: -1.75 };
const LAYER_ORDER = [
  LAYER_Z.frame,
  LAYER_Z.glass,
  LAYER_Z.film,
  LAYER_Z.cells,
  LAYER_Z.back,
  LAYER_Z.box,
];

/* [p, x, y, z, rx, ry, rz, scale] */
type Pose = [number, number, number, number, number, number, number, number];
const DESKTOP: Pose[] = [
  [0, 0.75, -0.72, 0, -0.95, 0.1, 0.36, 1.02],
  [0.09, 0.6, -0.6, 0, -0.85, 0.1, 0.3, 1.02],
  [0.18, 0, 0, 0, -0.35, 0.35, 0.1, 0.95],
  [0.31, 0.1, -0.12, 0, -1.12, 0, 0.62, 0.66],
  [0.49, 0.1, -0.12, 0, -1.12, 0, 0.95, 0.66],
  [0.57, 1.2, -0.6, 0, -0.42, -0.34, 0.1, 0.92],
  [0.69, 1.2, -0.6, 0, -0.5, -0.12, 0.04, 0.92],
  [0.75, 0, 0, 0, -1.2, 0, 0, 1],
  [1, 0, 0, 0, -1.2, 0, 0, 1],
];
const MOBILE: Pose[] = [
  [0, 0.03, 0.12, 0, -0.72, 0.15, 0.98, 0.5],
  [0.09, 0.03, 0.12, 0, -0.68, 0.15, 0.94, 0.5],
  [0.18, 0, 0.1, 0, -0.3, 0.3, 0.5, 0.5],
  [0.31, 0, 0.12, 0, -1.08, 0, 0.62, 0.42],
  [0.49, 0, 0.12, 0, -1.08, 0, 0.95, 0.42],
  [0.57, 0, -0.1, 0, -0.45, -0.3, 1.2, 0.56],
  [0.69, 0, -0.1, 0, -0.45, -0.1, 1.1, 0.56],
  [0.75, 0, 0, 0, -1.2, 0, 0, 1],
  [1, 0, 0, 0, -1.2, 0, 0, 1],
];
/* camera: [p, pos, look] */
const CAM: [number, number[], number[]][] = [
  [0, [0, 0, 9], [0, 0, 0]],
  [0.69, [0, 0, 9], [0, 0, 0]],
  [0.755, [4.5, 4.2, 15.5], [-0.2, 0.9, -1.8]],
  [0.8, [2.5, 4.8, 16], [-0.2, 0.9, -1.8]],
  [0.845, [10, 9, 32], [-1, 2.6, -8]],
  [0.88, [6, 10, 33], [-1, 2.6, -8]],
  [0.95, [-26, 15, 44], [4, 3, -30]],
  [1, [-16, 13, 42], [2, 3.5, -30]],
];
/* A phone is tall, so the arrays are seen from higher up and further back */
const CAM_MOBILE: typeof CAM = [
  CAM[0]!,
  CAM[1]!,
  [0.755, [7, 40, 50], [0, 0, -1.4]],
  [0.8, [3, 41, 51], [0, 0, -1.4]],
  [0.845, [18, 56, 76], [-1, 0, -8]],
  [0.88, [10, 58, 78], [-1, 0, -8]],
  [0.95, [-46, 27, 77], [4, 3, -30]],
  [1, [-28, 23, 74], [2, 3.5, -30]],
];
function sample(rows: (number | number[])[][], p: number): number[] {
  let i = 0;
  while (i < rows.length - 2 && p > (rows[i + 1]![0] as number)) i++;
  const a = rows[i]!.flat();
  const b = rows[i + 1]!.flat();
  const t = smooth(p, a[0]!, b[0]!);
  return a.map((v, k) => lerp(v, b[k]!, t));
}

/* The reflections come from a small sky that follows the time of day */
function useSkyReflections(state: StageState) {
  const { gl, scene, camera } = useThree();
  const maps = useRef<THREE.WebGLRenderTarget[]>([]);
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl);
    const s = new THREE.Scene();
    const uniforms = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } };
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(20, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms,
        vertexShader:
          "varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }",
        fragmentShader:
          "uniform vec3 a; uniform vec3 b; varying float h; void main(){ vec3 c = mix(b*1.25, a*.85, smoothstep(-.02,.75,h)); c = mix(b*.4, c, smoothstep(-.25,.0,h)); gl_FragColor = vec4(c,1.); }",
      }),
    );
    const lamp = (c: string, k: number, pos: [number, number, number], w: number, h: number) => {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(w, h),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(c).multiplyScalar(k),
          side: THREE.DoubleSide,
        }),
      );
      m.position.set(...pos);
      m.lookAt(0, 0, 0);
      s.add(m);
    };
    s.add(dome);
    lamp("#fff6e2", 9, [-7, 9, 5], 4, 4);
    lamp("#ffffff", 3.2, [6, 7, -8], 9, 1.4);
    lamp("#ffffff", 2.4, [9, 3, 6], 1, 7);
    for (let i = 0; i <= 10; i++) {
      const [a, b] = skyAt(i / 10);
      uniforms.a.value.setRGB(a[0] / 255, a[1] / 255, a[2] / 255, THREE.SRGBColorSpace);
      uniforms.b.value.setRGB(b[0] / 255, b[1] / 255, b[2] / 255, THREE.SRGBColorSpace);
      maps.current[i] = pm.fromScene(s, 0.02);
    }
    pm.dispose();
    // compile every scene's shaders now, so none of them stall the scroll later
    scene.environment = maps.current[0]!.texture;
    gl.compile(scene, camera);
    const made = maps.current;
    return () => {
      made.forEach((m) => m.dispose());
      scene.environment = null;
    };
  }, [gl, scene, camera]);
  useFrame(() => {
    const m = maps.current[Math.round(state.p * 10)];
    if (m && scene.environment !== m.texture) scene.environment = m.texture;
  });
}

function Module({ state, mobile }: { state: StageState; mobile: boolean }) {
  const root = useRef<THREE.Group>(null);
  const bars = useRef<(THREE.Mesh | null)[]>([]);
  const glass = useRef<THREE.Mesh>(null);
  const films = useRef<(THREE.Mesh | null)[]>([]);
  const cells = useRef<THREE.InstancedMesh>(null);
  const back = useRef<THREE.Mesh>(null);
  const box = useRef<THREE.Group>(null);
  const { camera, size } = useThree();

  const res = useMemo(() => {
    const cellMap = canvasTexture(256, 256, (g) => drawCell(g, 1, 1, 254));
    const t = 0.055;
    const d = 0.13;
    const cable = (s: number) =>
      new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(s * 0.16, 0, -0.04),
          new THREE.Vector3(s * 0.45, -0.05, -0.07),
          new THREE.Vector3(s * 0.8, 0.12, -0.1),
          new THREE.Vector3(s * 1.15, -0.08, -0.08),
        ]),
        40,
        0.022,
        10,
      );
    return {
      cellMap,
      long: new RoundedBoxGeometry(W + t, t, d, 3, 0.012),
      short: new RoundedBoxGeometry(t, H + t, d, 3, 0.012),
      glass: new RoundedBoxGeometry(W - 0.02, H - 0.02, 0.03, 3, 0.012),
      film: new RoundedBoxGeometry(W - 0.05, H - 0.05, 0.012, 2, 0.005),
      back: new RoundedBoxGeometry(W - 0.05, H - 0.05, 0.02, 2, 0.008),
      box: new RoundedBoxGeometry(0.42, 0.24, 0.1, 4, 0.03),
      cables: [cable(-1), cable(1)],
    };
  }, []);

  const tmp = useMemo(
    () => ({
      o: new THREE.Object3D(),
      c: new THREE.Color(),
      v: new THREE.Vector3(),
      base: new THREE.Color("#ffffff"),
      hot: new THREE.Color(62, 15, 1),
    }),
    [],
  );

  useFrame(({ clock }) => {
    const p = state.p;
    const g = root.current;
    if (!g || !cells.current) return;
    const time = clock.elapsedTime;
    const s = burst(p);
    const e = explode(p);
    const f = field(p);
    const pose = sample(mobile ? MOBILE : DESKTOP, p);
    const calm = 1 - f;
    // laptops narrower than 16:10 get a slightly smaller panel
    const snug = Math.min(1, size.width / size.height / 1.6);
    const fit = mobile ? 1 : lerp(snug * lerp(1, snug, e), 1, f);
    g.position.set(pose[1]! * fit, pose[2]! + Math.sin(time * 0.9) * 0.035 * calm, pose[3]!);
    g.rotation.set(
      pose[4]! + state.my * 0.07 * calm,
      pose[5]! + state.mx * 0.1 * calm,
      pose[6]! + Math.sin(time * 0.5) * 0.015 * calm,
    );
    g.scale.setScalar(pose[7]! * fit);
    g.visible = p <= SWAP;
    g.updateMatrixWorld();

    // frame: four rails that fly apart in the burst
    const rails: [number, number, number, number][] = [
      [0, H / 2, 0.4, 1.9],
      [0, -H / 2, -0.5, -2.0],
      [-W / 2, 0, -2.6, 0.5],
      [W / 2, 0, 2.5, -0.6],
    ];
    rails.forEach(([x, y, dx, dy], i) => {
      const m = bars.current[i];
      if (!m) return;
      m.position.set(x + dx * s, y + dy * s, LAYER_Z.frame * e + s * (1.2 - i * 0.5));
      m.rotation.set(s * (0.6 - i * 0.3), s * (i % 2 ? -0.5 : 0.5), s * (i < 2 ? 0.5 : -0.4));
    });
    glass.current?.position.set(-0.8 * s, 0.9 * s, 0.045 + LAYER_Z.glass * e - 1.6 * s);
    glass.current?.rotation.set(-0.5 * s, 0.7 * s, 0.4 * s);
    films.current.forEach((m, i) => {
      if (!m) return;
      m.position.set(
        0,
        0,
        (i ? -0.012 : 0.02) + (i ? (LAYER_Z.cells + LAYER_Z.back) / 2 : LAYER_Z.film) * e - 2 * s,
      );
      m.visible = i === 0 ? e > 0.02 : false;
    });
    back.current?.position.set(1.3 * s, -0.7 * s, -0.02 + LAYER_Z.back * e - 2.4 * s);
    back.current?.rotation.set(0.5 * s, 0.6 * s, -0.5 * s);
    box.current?.position.set(
      -1.8 * s,
      0.69 - 1.5 * e - 0.4 * s,
      -0.08 + LAYER_Z.box * e + 1.4 * s,
    );
    box.current?.rotation.set(s * 1.4, s * 0.8, s * 0.6);

    const ch = charge(p);
    const fade = 1 - smooth(p, 0.685, 0.73);
    for (let i = 0; i < N; i++) {
      const cx = (i % COLS) - (COLS - 1) / 2;
      const cy = Math.floor(i / COLS) - (ROWS - 1) / 2;
      const a = rnd(i, 1) * Math.PI * 2;
      const r = 1.2 + rnd(i, 2) * 3.1;
      const drift = Math.sin(time * 0.5 + i) * 0.05 * s;
      tmp.o.position.set(
        cx * PITCH + (Math.cos(a) * r * 1.25 - cx * PITCH * 0.4) * s,
        cy * PITCH + (Math.sin(a) * r * 0.5 + 0.75) * s + drift,
        LAYER_Z.cells * e + 0.004 + (rnd(i, 3) * 7 - 4) * s,
      );
      tmp.o.rotation.set(
        (rnd(i, 4) - 0.5) * 5 * s,
        (rnd(i, 5) - 0.5) * 5 * s,
        (rnd(i, 6) - 0.5) * 4 * s,
      );
      tmp.o.updateMatrix();
      cells.current.setMatrixAt(i, tmp.o.matrix);
      // light crosses the module from the sun's side, one column after another
      const at = ((cx + 5.5) / 11) * 0.72 + rnd(i, 7) * 0.12;
      const on = smooth(ch, at, at + 0.12);
      const flash = on * (1 - smooth(ch, at + 0.12, at + 0.5));
      cells.current.setColorAt(
        i,
        tmp.c.copy(tmp.base).lerp(tmp.hot, (flash * 0.8 + on * 0.3) * fade),
      );
    }
    cells.current.instanceMatrix.needsUpdate = true;
    if (cells.current.instanceColor) cells.current.instanceColor.needsUpdate = true;

    if (e > 0.01) {
      LAYER_ORDER.forEach((z, i) => {
        // the stack's right-hand corner at this layer
        const v = tmp.v
          .set(i === 5 ? 1.15 : W / 2, i === 5 ? -0.9 : -H / 2, z * e)
          .applyMatrix4(g.matrixWorld)
          .project(camera);
        state.anchors[i] = {
          x: (v.x * 0.5 + 0.5) * size.width,
          y: (-v.y * 0.5 + 0.5) * size.height,
        };
      });
    }
  });

  return (
    <group ref={root}>
      {[res.long, res.long, res.short, res.short].map((geo, i) => (
        <mesh
          key={i}
          ref={(m) => {
            bars.current[i] = m;
          }}
          geometry={geo}
        >
          <meshStandardMaterial
            color="#d9dee6"
            metalness={0.95}
            roughness={0.24}
            envMapIntensity={1.15}
          />
        </mesh>
      ))}
      <mesh ref={glass} geometry={res.glass} renderOrder={3}>
        <meshPhysicalMaterial
          color="#cfe6f5"
          metalness={0}
          roughness={0.03}
          transparent
          opacity={0.09}
          envMapIntensity={1.8}
          depthWrite={false}
        />
      </mesh>
      {[0, 1].map((i) => (
        <mesh
          key={i}
          ref={(m) => {
            films.current[i] = m;
          }}
          geometry={res.film}
          renderOrder={2}
        >
          <meshStandardMaterial
            color="#ffffff"
            roughness={0.55}
            transparent
            opacity={0.34}
            depthWrite={false}
          />
        </mesh>
      ))}
      <instancedMesh ref={cells} args={[undefined, undefined, N]} frustumCulled={false}>
        <planeGeometry args={[CELL, CELL]} />
        <meshPhysicalMaterial
          map={res.cellMap}
          alphaTest={0.5}
          side={THREE.DoubleSide}
          metalness={0.45}
          roughness={0.3}
          clearcoat={1}
          clearcoatRoughness={0.04}
          envMapIntensity={0.95}
        />
      </instancedMesh>
      <mesh ref={back} geometry={res.back}>
        <meshStandardMaterial color="#f1f4f8" roughness={0.6} />
      </mesh>
      <group ref={box}>
        <mesh geometry={res.box}>
          <meshStandardMaterial color="#15171c" roughness={0.45} />
        </mesh>
        {res.cables.map((c, i) => (
          <mesh key={i} geometry={c}>
            <meshStandardMaterial color="#17191f" roughness={0.5} />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 1.22, -0.1, -0.08]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.036, 0.036, 0.18, 14]} />
            <meshStandardMaterial color={s > 0 ? "#c9342a" : "#1c1f26"} roughness={0.4} />
          </mesh>
        ))}
      </group>
    </group>
  );
}

/* Sunlight arriving on the module */
function Photons({ state, count }: { state: StageState; count: number }) {
  const pts = useRef<THREE.Points>(null);
  const { geo, map } = useMemo(() => {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
    const map = canvasTexture(64, 64, (g) => {
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, "rgba(255,255,255,1)");
      r.addColorStop(0.35, "rgba(255,226,140,.9)");
      r.addColorStop(1, "rgba(255,200,80,0)");
      g.fillStyle = r;
      g.fillRect(0, 0, 64, 64);
    });
    return { geo, map };
  }, [count]);
  useFrame(({ clock }) => {
    if (!pts.current) return;
    const p = state.p;
    const o = smooth(p, 0.55, 0.59) * (1 - smooth(p, 0.67, 0.7));
    (pts.current.material as THREE.PointsMaterial).opacity = o;
    pts.current.visible = o > 0.01;
    if (!pts.current.visible) return;
    const arr = geo.attributes["position"]!.array as Float32Array;
    for (let i = 0; i < count; i++) {
      const t = (rnd(i, 1) + clock.elapsedTime * (0.16 + rnd(i, 2) * 0.12) + p * 5) % 1;
      const ex = (rnd(i, 3) - 0.5) * 3.8 + 0.8;
      const ey = (rnd(i, 4) - 0.5) * 1.6 - 0.2;
      arr[i * 3] = lerp(ex - 1.6, ex, t);
      arr[i * 3 + 1] = lerp(ey + 4.4, ey, t);
      arr[i * 3 + 2] = lerp(1.6, 0.2, t);
    }
    geo.attributes["position"]!.needsUpdate = true;
  });
  return (
    <points ref={pts} geometry={geo} frustumCulled={false}>
      <pointsMaterial
        map={map}
        size={0.13}
        transparent
        depthWrite={false}
        opacity={0}
        toneMapped={false}
      />
    </points>
  );
}

/* One panel becomes a home, a shop, a factory. Each stands on its own roof slab. */
const ROOFS = [
  { cols: 3, rows: 2, x0: -1 },
  { cols: 8, rows: 6, x0: -4 },
  { cols: 30, rows: 31, x0: -15 },
];
const roofBox = (k: number) => {
  const { cols, rows, x0 } = ROOFS[k]!;
  return [
    cols * FIELD_X + 2.4,
    rows * FIELD_Z + 1.6,
    (x0 + (cols - 1) / 2) * FIELD_X,
    (-(rows - 1) / 2) * FIELD_Z,
  ];
};
function Field({ state }: { state: StageState }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const shade = useRef<THREE.InstancedMesh>(null);
  const slab = useRef<THREE.Mesh>(null);
  const done = useRef(-1);
  const { spots, mats, o } = useMemo(() => {
    const spots: [number, number][] = [];
    const seen = new Set<string>();
    ROOFS.forEach(({ cols, rows, x0 }) => {
      const ring: [number, number][] = [];
      for (let z = 0; z > -rows; z--)
        for (let x = x0; x < x0 + cols; x++) if (!seen.has(`${x},${z}`)) ring.push([x, z]);
      ring.sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]));
      ring.forEach((c) => {
        seen.add(`${c[0]},${c[1]}`);
        spots.push(c);
      });
    });
    const tex = canvasTexture(1024, 524, (g) => {
      g.fillStyle = "#e9edf3";
      g.fillRect(0, 0, 1024, 524);
      for (let r = 0; r < ROWS; r++)
        for (let c = 0; c < COLS; c++) drawCell(g, 14 + c * 83, 13 + r * 83, 80);
    });
    const top = new THREE.MeshStandardMaterial({ map: tex, metalness: 0.5, roughness: 0.16 });
    const side = new THREE.MeshStandardMaterial({
      color: "#d9dee6",
      metalness: 0.95,
      roughness: 0.24,
    });
    return { spots, mats: [side, side, side, side, top, side], o: new THREE.Object3D() };
  }, []);
  useFrame(() => {
    const p = state.p;
    const m = mesh.current;
    const sh = shade.current;
    const sl = slab.current;
    if (!m || !sh || !sl) return;
    const on = p > 0.7;
    m.visible = sh.visible = sl.visible = on;
    if (!on) return;
    const a = smooth(p, 0.8, 0.84);
    const b = smooth(p, 0.88, 0.945);
    const v = [0, 1, 2, 3].map((i) =>
      lerp(lerp(roofBox(0)[i]!, roofBox(1)[i]!, a), roofBox(2)[i]!, b),
    );
    sl.scale.set(v[0]!, 0.7, v[1]!);
    sl.position.set(v[2]!, -1.28 - (1 - smooth(p, 0.7, 0.75)) * 9, v[3]!);
    const n = panelCount(p);
    const swapped = p > SWAP ? 1 : 0;
    const stamp = n + swapped * 10000;
    if (Math.abs(stamp - done.current) < 0.001) return;
    done.current = stamp;
    // panels already standing stay put, only the new ones drop in
    const { home, shop, factory } = PANEL_STOPS;
    const [from, to] = n <= home ? [1, home] : n <= shop ? [home, shop] : [shop, factory];
    spots.forEach(([x, z], i) => {
      const k = !i ? swapped : i < from ? 1 : smooth(n - i, 0, 1 + (to - n) * 0.3);
      o.position.set(x * FIELD_X, i ? (1 - k) * 2.4 : 0, z * FIELD_Z);
      o.rotation.set(-1.2, 0, 0);
      o.scale.setScalar(Math.max(0.0001, k));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      o.position.set(x * FIELD_X + 0.25, -0.915, z * FIELD_Z - 0.35);
      o.rotation.set(-Math.PI / 2, 0, 0);
      o.updateMatrix();
      sh.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    sh.instanceMatrix.needsUpdate = true;
  });
  return (
    <>
      <instancedMesh
        ref={mesh}
        args={[undefined, undefined, spots.length]}
        material={mats}
        frustumCulled={false}
      >
        <boxGeometry args={[W + 0.05, H + 0.05, 0.12]} />
      </instancedMesh>
      <instancedMesh ref={shade} args={[undefined, undefined, spots.length]} frustumCulled={false}>
        <planeGeometry args={[W, H]} />
        <meshBasicMaterial color="#1a2146" transparent opacity={0.42} depthWrite={false} />
      </instancedMesh>
      <mesh ref={slab}>
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#f3efe8" roughness={0.92} />
      </mesh>
    </>
  );
}

/* Slower devices get fewer pixels instead of fewer frames */
function useSteadyFrames() {
  const { gl, setDpr } = useThree();
  const run = useRef({ n: 0, sum: 0 });
  useFrame((_, dt) => {
    const r = run.current;
    if (dt > 0.2) return;
    r.n++;
    r.sum += dt;
    if (r.n < 45) return;
    const mean = r.sum / r.n;
    r.n = r.sum = 0;
    const now = gl.getPixelRatio();
    if (mean > 0.024 && now > 0.75) setDpr(Math.max(0.75, now * 0.8));
  });
}

function Rig({ state, mobile }: { state: StageState; mobile: boolean }) {
  useSkyReflections(state);
  useSteadyFrames();
  const key = useRef<THREE.DirectionalLight>(null);
  useFrame(({ camera }) => {
    const c = sample(mobile ? CAM_MOBILE : CAM, state.p);
    camera.position.set(c[1]!, c[2]!, c[3]!);
    camera.lookAt(c[4]!, c[5]!, c[6]!);
    const dusk = smooth(state.p, 0.76, 0.95);
    if (key.current) {
      key.current.color.setRGB(1, lerp(0.95, 0.55, dusk), lerp(0.86, 0.3, dusk));
      key.current.position.set(lerp(-5, 14, state.p), lerp(8, 4, dusk), lerp(6, -12, dusk));
    }
  }, -1);
  return <directionalLight ref={key} intensity={2.2} />;
}

export default function PanelScene({
  state,
  mobile,
  active,
}: {
  state: StageState;
  mobile: boolean;
  active: boolean;
}) {
  const [ready, setReady] = useState(false);
  return (
    <Canvas
      frameloop={active ? "always" : "never"}
      dpr={[1, mobile ? 1.75 : 1.8]}
      camera={{ position: [0, 0, 9], fov: 30, near: 0.1, far: 400 }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={() => requestAnimationFrame(() => setReady(true))}
      style={{ opacity: ready ? 1 : 0, transition: "opacity .9s ease" }}
    >
      <Rig state={state} mobile={mobile} />
      <Module state={state} mobile={mobile} />
      <Photons state={state} count={mobile ? 60 : 130} />
      <Field state={state} />
    </Canvas>
  );
}
