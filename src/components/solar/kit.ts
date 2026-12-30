import { useFrame, useThree } from "@react-three/fiber";
import { useRef } from "react";
import * as THREE from "three";
import type { RGB } from "./timeline";

/* ---------- textures drawn once, no image downloads ---------- */
export function drawCell(g: CanvasRenderingContext2D, x: number, y: number, s: number) {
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
export function canvasTexture(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const el = document.createElement("canvas");
  el.width = w;
  el.height = h;
  draw(el.getContext("2d")!);
  const t = new THREE.CanvasTexture(el);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Small skies used only for reflections */
export function skyReflections(gl: THREE.WebGLRenderer, skies: [RGB, RGB][]) {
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
  const maps = skies.map(([a, b]) => {
    uniforms.a.value.setRGB(a[0] / 255, a[1] / 255, a[2] / 255, THREE.SRGBColorSpace);
    uniforms.b.value.setRGB(b[0] / 255, b[1] / 255, b[2] / 255, THREE.SRGBColorSpace);
    return pm.fromScene(s, 0.02);
  });
  pm.dispose();
  return maps;
}

/* Slower devices get fewer pixels instead of fewer frames */
export function useSteadyFrames() {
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
