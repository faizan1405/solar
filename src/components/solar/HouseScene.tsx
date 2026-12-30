import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { canvasTexture, drawCell, skyReflections, useSteadyFrames } from "./kit";
import { hex, lerp, smooth } from "./timeline";

export type HouseState = { target: number; q: number };

/** q runs 0 to 6, one unit per step */
const ROOF = 5.62;
const PW = 1.5;
const PH = 0.98;
const TILT = -0.3;
const SLOTS: [number, number][] = [
  [-2.55, 1.15],
  [-0.95, 1.15],
  [0.65, 1.15],
  [-2.55, -0.45],
  [-0.95, -0.45],
  [0.65, -0.45],
];
const CAM: [number, number[], number[]][] = [
  [0, [13.5, 6.2, 17.5], [0.4, 3, 0]],
  [1.0, [11, 7.2, 18], [0.2, 3.2, 0]],
  [1.8, [6.5, 14, 14], [-0.2, 4, 0]],
  [3.2, [-2, 14.5, 14.5], [-0.3, 4, 0]],
  [4.6, [-7, 12.5, 15.5], [-0.2, 3.9, 0]],
  [5.5, [-9, 12, 17.5], [0, 3.5, 0]],
  [6, [-6, 11, 19.5], [0, 3.4, 0]],
];

type Vec = [number, number, number];
function Box({
  at,
  size,
  color = "#ece9e4",
  r = 0.04,
}: {
  at: Vec;
  size: Vec;
  color?: string;
  r?: number;
}) {
  const geo = useMemo(
    () => new RoundedBoxGeometry(...size, 2, Math.min(r, ...size.map((v) => v / 2.5))),
    [size, r],
  );
  return (
    <mesh geometry={geo} position={at} castShadow receiveShadow>
      <meshStandardMaterial color={color} roughness={0.9} envMapIntensity={0.5} />
    </mesh>
  );
}

const WINDOWS: [Vec, number, number][] = [
  [[-2.2, 1.55, 3.02], 2.6, 1.5],
  [[2.95, 1.75, 3.02], 1.3, 1.1],
  [[-1.75, 4.2, 2.42], 2.9, 1.45],
  [[1.45, 4.2, 2.42], 1.5, 1.45],
];
const SIDE: [Vec, number, number][] = [
  [[4.02, 1.7, 0.6], 1.9, 1.2],
  [[2.82, 4.2, 0.3], 1.8, 1.2],
];

function House({ state }: { state: HouseState }) {
  const glass = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#1c2340",
        emissive: "#ffb648",
        emissiveIntensity: 0.2,
        roughness: 0.2,
        metalness: 0.2,
      }),
    [],
  );
  const lamp = useRef<THREE.PointLight>(null);
  useFrame(({ clock }) => {
    const on = smooth(state.q, 5.12, 5.4);
    // on grid power the lights are weak, then the roof takes over
    const weak = 0.38 + Math.sin(clock.elapsedTime * 7) * 0.02;
    glass.emissiveIntensity = lerp(weak, 1.05, on);
    if (lamp.current) lamp.current.intensity = lerp(5, 12, on);
  });
  return (
    <group>
      {/* model base */}
      <mesh position={[0, -0.3, 0]} receiveShadow>
        <cylinderGeometry args={[8.6, 8.8, 0.6, 96]} />
        <meshStandardMaterial color="#dcdad6" roughness={0.95} envMapIntensity={0.4} />
      </mesh>
      <Box at={[0, 0.1, 0.2]} size={[9, 0.2, 7.2]} color="#e2dfda" />
      {/* two floors, shifted, with deep slabs */}
      <Box at={[0, 1.45, 0]} size={[8, 2.6, 6]} />
      <Box at={[-0.2, 2.86, 0.35]} size={[8.7, 0.24, 7.1]} color="#f6f4f0" />
      <Box at={[-0.6, 4.2, 0]} size={[6.8, 2.5, 4.8]} />
      <Box at={[-0.6, 5.52, 0.1]} size={[7.5, 0.2, 5.6]} color="#f6f4f0" />
      {/* parapet */}
      <Box at={[-0.6, 5.76, 2.84]} size={[7.5, 0.3, 0.12]} />
      <Box at={[-0.6, 5.76, -2.64]} size={[7.5, 0.3, 0.12]} />
      <Box at={[-4.29, 5.76, 0.1]} size={[0.12, 0.3, 5.6]} />
      <Box at={[3.09, 5.76, 0.1]} size={[0.12, 0.3, 5.6]} />
      {/* stair room and water tank */}
      <Box at={[2.2, 6.4, -1.55]} size={[1.6, 1.6, 1.9]} />
      <Box at={[2.2, 7.24, -1.55]} size={[1.85, 0.12, 2.15]} color="#f6f4f0" />
      <group position={[2.35, 5.62, 0.75]}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <cylinderGeometry args={[0.44, 0.47, 0.9, 32]} />
          <meshStandardMaterial color="#20242e" roughness={0.55} />
        </mesh>
        <mesh position={[0, 0.96, 0]} castShadow>
          <cylinderGeometry args={[0.17, 0.42, 0.14, 32]} />
          <meshStandardMaterial color="#20242e" roughness={0.55} />
        </mesh>
      </group>
      {/* door, step, balcony */}
      <Box at={[0.95, 1.28, 3.02]} size={[1.15, 2.2, 0.1]} color="#8a5a38" />
      <Box at={[0.95, 0.24, 3.75]} size={[1.8, 0.14, 1]} color="#f6f4f0" />
      {Array.from({ length: 27 }, (_, i) => (
        <Box
          key={i}
          at={[-4.35 + i * 0.32, 3.33, 3.82]}
          size={[0.045, 0.72, 0.045]}
          color="#8f95a5"
          r={0.01}
        />
      ))}
      <Box at={[-0.19, 3.7, 3.82]} size={[8.5, 0.07, 0.09]} color="#8f95a5" r={0.02} />
      {/* slatted screen */}
      {Array.from({ length: 9 }, (_, i) => (
        <Box
          key={i}
          at={[-3.85 + i * 0.075, 4.2, 2.46]}
          size={[0.035, 2.3, 0.1]}
          color="#8a5a38"
          r={0.01}
        />
      ))}
      {WINDOWS.map(([p, w, h], i) => (
        <group key={i} position={p}>
          <mesh material={glass}>
            <boxGeometry args={[w, h, 0.05]} />
          </mesh>
          {[-w / 6, w / 6].map((x) => (
            <Box key={x} at={[x, 0, 0.03]} size={[0.05, h, 0.05]} color="#2b3044" r={0.01} />
          ))}
        </group>
      ))}
      {SIDE.map(([p, w, h], i) => (
        <mesh key={i} position={p} material={glass}>
          <boxGeometry args={[0.05, h, w]} />
        </mesh>
      ))}
      <pointLight ref={lamp} position={[-0.6, 2.2, 5]} color="#ffb45a" distance={9} decay={1.7} />
      {/* clay trees */}
      {(
        [
          [-6, 2.9, 1.05],
          [-5.7, -2.8, 1.35],
          [6.3, -2.6, 1.15],
        ] as Vec[]
      ).map(([x, z, s]) => (
        <group key={x} position={[x, 0, z]} scale={s}>
          <mesh position={[0, 0.7, 0]} castShadow>
            <cylinderGeometry args={[0.06, 0.09, 1.4, 10]} />
            <meshStandardMaterial color="#8a7663" roughness={1} />
          </mesh>
          {(
            [
              [0, 1.9, 0, 0.8],
              [0.42, 1.55, 0.2, 0.5],
              [-0.4, 1.6, -0.15, 0.55],
            ] as [number, number, number, number][]
          ).map(([a, b, c, r]) => (
            <mesh key={a} position={[a, b, c]} castShadow>
              <icosahedronGeometry args={[r, 4]} />
              <meshStandardMaterial color="#6f9a6c" roughness={1} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/* Survey sweep, drawn plan, then the real modules */
function RoofWork({ state }: { state: HouseState }) {
  const sweep = useRef<THREE.Group>(null);
  const lines = useRef<(THREE.LineSegments | null)[]>([]);
  const fills = useRef<(THREE.Mesh | null)[]>([]);
  const modules = useRef<(THREE.Group | null)[]>([]);
  const { edges, mats, beam } = useMemo(() => {
    const tex = canvasTexture(1024, 670, (g) => {
      g.fillStyle = "#e9edf3";
      g.fillRect(0, 0, 1024, 670);
      for (let r = 0; r < 6; r++)
        for (let c = 0; c < 9; c++) drawCell(g, 14 + c * 111, 10 + r * 109, 106);
    });
    const top = new THREE.MeshPhysicalMaterial({
      map: tex,
      metalness: 0.45,
      roughness: 0.25,
      clearcoat: 1,
      clearcoatRoughness: 0.05,
    });
    const side = new THREE.MeshStandardMaterial({
      color: "#d9dee6",
      metalness: 0.9,
      roughness: 0.3,
    });
    return {
      edges: new THREE.EdgesGeometry(new THREE.BoxGeometry(PW, PH, 0.05)),
      mats: [side, side, side, side, top, side],
      beam: canvasTexture(8, 128, (g) => {
        const f = g.createLinearGradient(0, 0, 0, 128);
        f.addColorStop(0, "rgba(255,197,49,0)");
        f.addColorStop(1, "rgba(255,197,49,.85)");
        g.fillStyle = f;
        g.fillRect(0, 0, 8, 128);
      }),
    };
  }, []);
  useFrame(() => {
    const q = state.q;
    if (sweep.current) {
      const s = smooth(q, 1.08, 1.2) * (1 - smooth(q, 1.92, 2.05));
      sweep.current.visible = s > 0.01;
      sweep.current.position.x = lerp(
        -4.1,
        1.2,
        0.5 - 0.5 * Math.cos(Math.max(0, q - 1.1) * Math.PI * 2.4),
      );
      sweep.current.scale.y = Math.max(0.01, s);
    }
    SLOTS.forEach((_, i) => {
      const draw = smooth(q, 2.08 + i * 0.09, 2.24 + i * 0.09);
      const land = smooth(q, 4.06 + i * 0.1, 4.34 + i * 0.1);
      const line = lines.current[i];
      if (line) {
        line.visible = draw > 0.01 && land < 0.98;
        line.scale.setScalar(Math.max(0.01, draw));
      }
      const fill = fills.current[i];
      if (fill) {
        const f = smooth(q, 3.08 + i * 0.09, 3.22 + i * 0.09) * (1 - land);
        fill.visible = f > 0.01;
        (fill.material as THREE.MeshBasicMaterial).opacity = f * 0.6;
      }
      const m = modules.current[i];
      if (m) {
        m.visible = land > 0.001;
        m.position.y = (1 - land) * 3;
        m.rotation.set((1 - land) * 0.7, (1 - land) * -0.5, (1 - land) * 0.25);
      }
    });
  });
  return (
    <group>
      <group ref={sweep} position={[0, ROOF, 0.1]}>
        <mesh position={[0, 1.1, 0]} rotation-y={Math.PI / 2}>
          <planeGeometry args={[5.4, 2.2]} />
          <meshBasicMaterial
            map={beam}
            transparent
            side={THREE.DoubleSide}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[0.05, 0.03, 5.4]} />
          <meshBasicMaterial color="#ffc531" toneMapped={false} />
        </mesh>
      </group>
      {SLOTS.map(([x, z], i) => (
        <group key={i} position={[x, ROOF + 0.46, z]}>
          <group rotation-x={-Math.PI / 2 - TILT}>
            <lineSegments
              ref={(n) => {
                lines.current[i] = n;
              }}
              geometry={edges}
            >
              <lineBasicMaterial color="#ffc531" toneMapped={false} />
            </lineSegments>
            <mesh
              ref={(n) => {
                fills.current[i] = n;
              }}
            >
              <planeGeometry args={[PW * 0.96, PH * 0.94]} />
              <meshBasicMaterial
                color="#4f9dff"
                transparent
                depthWrite={false}
                side={THREE.DoubleSide}
                toneMapped={false}
              />
            </mesh>
          </group>
          <group
            ref={(n) => {
              modules.current[i] = n;
            }}
          >
            <mesh rotation-x={-Math.PI / 2 - TILT} material={mats} castShadow receiveShadow>
              <boxGeometry args={[PW, PH, 0.06]} />
            </mesh>
            {[-0.55, 0.55].map((dx) => (
              <group key={dx}>
                <mesh position={[dx, -0.17, -0.38]}>
                  <boxGeometry args={[0.05, 0.56, 0.05]} />
                  <meshStandardMaterial color="#aab1be" metalness={0.8} roughness={0.4} />
                </mesh>
                <mesh position={[dx, -0.32, 0.4]}>
                  <boxGeometry args={[0.05, 0.26, 0.05]} />
                  <meshStandardMaterial color="#aab1be" metalness={0.8} roughness={0.4} />
                </mesh>
              </group>
            ))}
          </group>
        </group>
      ))}
    </group>
  );
}

/* Power comes in from the pole at night. After switch on it runs down from the roof. */
const PULSES = 7;
function Power({ state }: { state: HouseState }) {
  const grid = useRef<THREE.InstancedMesh>(null);
  const roof = useRef<THREE.InstancedMesh>(null);
  const tube = useRef<THREE.Mesh>(null);
  const { a, b, wire, conduit, o } = useMemo(() => {
    const v = (...p: Vec) => new THREE.Vector3(...p);
    const a = new THREE.CatmullRomCurve3([
      v(6.9, 6.1, 2.6),
      v(6, 5.1, 2.4),
      v(5, 4.3, 2.1),
      v(4.05, 3.9, 1.8),
      v(4.06, 2.4, 1.8),
    ]);
    const b = new THREE.CatmullRomCurve3(
      [
        v(1.4, 5.95, 1.6),
        v(2.7, 5.8, 2.2),
        v(3.18, 5.7, 2.2),
        v(3.2, 4.6, 2.1),
        v(3.3, 3.12, 2.1),
        v(4.06, 2.95, 2),
        v(4.08, 2.4, 1.8),
      ],
      false,
      "catmullrom",
      0.1,
    );
    return {
      a,
      b,
      wire: new THREE.TubeGeometry(a, 60, 0.022, 8),
      conduit: new THREE.TubeGeometry(b, 90, 0.035, 8),
      o: new THREE.Object3D(),
    };
  }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    const on = smooth(state.q, 5.05, 5.2);
    const place = (
      m: THREE.InstancedMesh | null,
      c: THREE.CatmullRomCurve3,
      k: number,
      speed: number,
    ) => {
      if (!m) return;
      m.visible = k > 0.01;
      if (!m.visible) return;
      for (let i = 0; i < PULSES; i++) {
        c.getPointAt((((i / PULSES + t * speed) % 1) + 1) % 1, o.position);
        o.scale.setScalar(k);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
    };
    place(grid.current, a, 1, lerp(0.22, -0.3, on > 0.5 ? 1 : 0));
    if (grid.current)
      (grid.current.material as THREE.MeshBasicMaterial).color.set(
        on > 0.5 ? "#ffc531" : "#ff6a4a",
      );
    place(roof.current, b, on, 0.3);
    if (tube.current) {
      const k = smooth(state.q, 4.7, 4.95);
      tube.current.visible = k > 0;
      conduit.setDrawRange(0, Math.floor((conduit.index?.count ?? 0) * k));
    }
  });
  return (
    <group>
      <mesh position={[6.9, 3.2, 2.6]} castShadow>
        <cylinderGeometry args={[0.08, 0.12, 6.4, 16]} />
        <meshStandardMaterial color="#9a9fab" roughness={0.8} />
      </mesh>
      <Box at={[6.9, 6.1, 2.6]} size={[0.1, 0.1, 1.5]} color="#9a9fab" />
      <mesh geometry={wire}>
        <meshStandardMaterial color="#20242e" roughness={0.7} />
      </mesh>
      <mesh ref={tube} geometry={conduit}>
        <meshStandardMaterial
          color="#ffc531"
          roughness={0.5}
          emissive="#ffc531"
          emissiveIntensity={0.25}
        />
      </mesh>
      <Box at={[4.12, 2.1, 1.85]} size={[0.2, 0.75, 0.55]} color="#f6f4f0" />
      {[grid, roof].map((r, i) => (
        <instancedMesh key={i} ref={r} args={[undefined, undefined, PULSES]} frustumCulled={false}>
          <sphereGeometry args={[0.085, 16, 12]} />
          <meshBasicMaterial color="#ffc531" toneMapped={false} />
        </instancedMesh>
      ))}
    </group>
  );
}

/* The bill that starts it all */
function Bill({ state }: { state: HouseState }) {
  const ref = useRef<THREE.Mesh>(null);
  const map = useMemo(
    () =>
      canvasTexture(420, 560, (g) => {
        g.fillStyle = "#fff";
        g.fillRect(0, 0, 420, 560);
        g.fillStyle = "#0d1838";
        g.font = "700 34px 'Mona Sans', sans-serif";
        g.fillText("Electricity bill", 36, 68);
        g.fillStyle = "#cfd8e8";
        [100, 124].forEach((y, i) => g.fillRect(36, y, 220 - i * 60, 10));
        [90, 120, 170, 210, 190, 240].forEach((h, i) => {
          g.fillStyle = i === 5 ? "#ff6a4a" : "#b9c8df";
          g.fillRect(36 + i * 60, 400 - h, 42, h);
        });
        g.fillStyle = "#0d1838";
        g.fillRect(36, 412, 348, 3);
        g.font = "800 60px 'Mona Sans', sans-serif";
        g.fillText("₹8,000", 36, 500);
      }),
    [],
  );
  useFrame(({ clock, camera, size }) => {
    const m = ref.current;
    if (!m) return;
    const k = 1 - smooth(state.q, 0.82, 1.08);
    m.visible = k > 0.01;
    m.scale.setScalar(Math.max(0.01, k));
    const tall = size.width < size.height;
    m.position.set(
      tall ? 0.4 : -5.2,
      (tall ? 1.9 : 4.1) + Math.sin(clock.elapsedTime * 1.1) * 0.12 + (1 - k) * 1.5,
      tall ? 6.4 : 4.2,
    );
    m.quaternion.copy(camera.quaternion);
    m.rotateZ(0.08 + Math.sin(clock.elapsedTime * 0.8) * 0.03);
    m.rotateY(0.28);
  });
  return (
    <mesh ref={ref} castShadow>
      <boxGeometry args={[1.95, 2.6, 0.03]} />
      <meshBasicMaterial map={map} toneMapped={false} />
    </mesh>
  );
}

function Rig({ state, mobile }: { state: HouseState; mobile: boolean }) {
  useSteadyFrames();
  const { gl, scene, camera } = useThree();
  const sun = useRef<THREE.DirectionalLight>(null);
  const sky = useRef<THREE.HemisphereLight>(null);
  const tones = useMemo(
    () => ({
      moon: new THREE.Color("#8fa4ff"),
      day: new THREE.Color("#ffe2b0"),
      nightSky: new THREE.Color("#5a68b8"),
      daySky: new THREE.Color("#dcefff"),
    }),
    [],
  );
  useEffect(() => {
    const [map] = skyReflections(gl, [[hex("#58a8f7"), hex("#ffe3b4")]]);
    scene.environment = map!.texture;
    gl.compile(scene, camera);
    return () => {
      map!.dispose();
      scene.environment = null;
    };
  }, [gl, scene, camera]);
  useFrame(({ camera, size }) => {
    const q = state.q;
    let i = 0;
    while (i < CAM.length - 2 && q > CAM[i + 1]![0]) i++;
    const [q0, p0, l0] = CAM[i]!;
    const [q1, p1, l1] = CAM[i + 1]!;
    const t = smooth(q, q0, q1);
    const v = [...p0, ...l0].map((n, k) => lerp(n, [...p1, ...l1][k]!, t));
    const back = mobile ? 2 : 1.06;
    camera.position.set(v[0]! * back, v[1]! * back, v[2]! * back);
    camera.lookAt(v[3]!, v[4]!, v[5]!);
    // the copy sits on the left, so the house is framed right of centre
    const cam = camera as THREE.PerspectiveCamera;
    cam.setViewOffset(
      size.width,
      size.height,
      mobile ? 0 : -size.width * 0.17,
      mobile ? size.height * 0.055 : -size.height * 0.015,
      size.width,
      size.height,
    );
    const day = smooth(q, 5.02, 5.5);
    scene.environmentIntensity = lerp(0.16, 0.5, day);
    if (sun.current) {
      sun.current.color.copy(tones.moon).lerp(tones.day, day);
      sun.current.intensity = lerp(1.15, 2.3, day);
      sun.current.position.set(lerp(-9, 9, day), lerp(13, 9, day), 10);
    }
    if (sky.current) {
      sky.current.color.copy(tones.nightSky).lerp(tones.daySky, day);
      sky.current.intensity = lerp(0.85, 0.55, day);
    }
  }, -1);
  return (
    <>
      <hemisphereLight ref={sky} groundColor="#4a4058" />
      <directionalLight
        ref={sun}
        castShadow
        shadow-mapSize={[mobile ? 1024 : 2048, mobile ? 1024 : 2048]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-radius={5}
      >
        <orthographicCamera attach="shadow-camera" args={[-11, 11, 11, -11, 0.1, 45]} />
      </directionalLight>
    </>
  );
}

export default function HouseScene({
  state,
  mobile,
  active,
}: {
  state: HouseState;
  mobile: boolean;
  active: boolean;
}) {
  const [ready, setReady] = useState(false);
  return (
    <Canvas
      shadows
      frameloop={active ? "always" : "never"}
      dpr={[1, 1.75]}
      camera={{ fov: 30, near: 0.5, far: 120, position: [14, 7, 18] }}
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      onCreated={() => requestAnimationFrame(() => setReady(true))}
      style={{ opacity: ready ? 1 : 0, transition: "opacity .7s ease" }}
    >
      <Rig state={state} mobile={mobile} />
      <House state={state} />
      <RoofWork state={state} />
      <Power state={state} />
      <Bill state={state} />
    </Canvas>
  );
}
