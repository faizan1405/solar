import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import residential from "@/assets/residential.jpg";
import {
  BEATS,
  beat,
  charge,
  clamp01,
  css,
  field,
  panelCount,
  skyAt,
  smooth,
  sunAt,
  type StageState,
} from "./timeline";

const PanelScene = lazy(() => import("./PanelScene"));

const LAYERS = [
  ["Aluminium frame", "Bolts to the roof and holds the module square in high wind."],
  ["Tempered glass", "3.2 mm thick. Made to take hail and years of dust."],
  ["Sealing film", "Bonds the stack and keeps the monsoon out."],
  ["72 silicon cells", "The only layer that makes electricity."],
  ["Backsheet", "Insulates the rear and reflects stray light."],
  ["Junction box", "Two cables leave here for your inverter."],
] as const;

const SCALES = [
  ["home", "A home", "6 panels", "about 3 kW"],
  ["shop", "A shop or school", "48 panels", "about 26 kW"],
  ["factory", "A factory", "930 panels", "about 500 kW"],
] as const;

class SceneBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? (
      <img
        src={residential}
        alt="Home with rooftop solar panels"
        className="absolute inset-x-0 bottom-0 h-1/2 w-full object-cover"
      />
    ) : (
      this.props.children
    );
  }
}

export function Stage() {
  const wrap = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const sun = useRef<HTMLDivElement>(null);
  const watts = useRef<HTMLSpanElement>(null);
  const lines = useRef<(SVGLineElement | null)[]>([]);
  const dots = useRef<(SVGCircleElement | null)[]>([]);
  const labels = useRef<(HTMLLIElement | null)[]>([]);
  const state = useRef<StageState>({ target: 0, p: 0, mx: 0, my: 0, anchors: [] }).current;
  const [mode, setMode] = useState<"wait" | "desktop" | "mobile" | "still">("wait");
  const [active, setActive] = useState(true);

  useEffect(() => {
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const narrow = window.matchMedia("(max-width: 820px)");
    const pick = () => setMode(still ? "still" : narrow.matches ? "mobile" : "desktop");
    pick();
    narrow.addEventListener("change", pick);

    const el = wrap.current!;
    const box = pin.current!;
    const beats = [...box.querySelectorAll<HTMLElement>("[data-beat]")];
    let tx = 0;
    let ty = 0;
    let raf = 0;
    let last = performance.now();
    let drawn = -1;
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      tx = (e.clientX / innerWidth) * 2 - 1;
      ty = (e.clientY / innerHeight) * 2 - 1;
    };

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const r = el.getBoundingClientRect();
      state.target = still ? 0 : clamp01(-r.top / Math.max(1, r.height - box.offsetHeight));
      const gap = state.target - state.p;
      state.p = Math.abs(gap) < 0.00005 ? state.target : state.p + gap * (1 - Math.exp(-7.5 * dt));
      state.mx += (tx - state.mx) * (1 - Math.exp(-4 * dt));
      state.my += (ty - state.my) * (1 - Math.exp(-4 * dt));
      const p = state.p;
      const layersOn = beat(p, BEATS.layers);

      if (layersOn > 0) {
        const small = innerWidth <= 820;
        const at = Math.min(5, Math.floor(((p - 0.315) / 0.17) * 6));
        // read every position first, then write, so the browser lays out once
        const top = box.getBoundingClientRect().top;
        const rects = labels.current.map((li) => li?.getBoundingClientRect());
        labels.current.forEach((li, i) => {
          if (!li) return;
          const o = small
            ? i === Math.max(0, at)
              ? 1
              : 0
            : smooth(p, 0.305 + i * 0.013, 0.325 + i * 0.013);
          li.style.opacity = String(o * layersOn);
          const a = state.anchors[i];
          const line = lines.current[i];
          const dot = dots.current[i];
          if (!a || !line || !dot) return;
          const b = rects[i]!;
          const x2 = small ? innerWidth / 2 : b.left - 14;
          const y2 = small ? b.top - 10 : b.top - top + 13;
          line.setAttribute("x1", String(a.x));
          line.setAttribute("y1", String(a.y));
          line.setAttribute("x2", String(a.x + (x2 - a.x) * o));
          line.setAttribute("y2", String(a.y + (y2 - a.y) * o));
          dot.setAttribute("cx", String(a.x));
          dot.setAttribute("cy", String(a.y));
          dot.style.opacity = String(o * layersOn);
          line.style.opacity = small ? "0" : dot.style.opacity;
        });
      } else if (drawn !== p) {
        [...lines.current, ...dots.current].forEach((n) => {
          if (n) n.style.opacity = "0";
        });
      }

      if (drawn === p) return;
      drawn = p;
      const [a, b] = skyAt(p);
      box.style.background = `linear-gradient(${css(a)}, ${css(b)} 88%)`;
      box.style.color = p > 0.8 ? "#fff" : "#0d1838";
      const s = sunAt(p);
      sun.current!.style.transform = `translate3d(calc(${s.x * 100}vw - 50%), calc(${s.y * 100}svh - 50%), 0)`;
      sun.current!.style.setProperty("--warm", String(smooth(p, 0.7, 0.95)));
      beats.forEach((n) => {
        const w = BEATS[n.dataset["beat"] as keyof typeof BEATS];
        const o = beat(p, w);
        n.style.opacity = String(o);
        n.style.visibility = o > 0.01 ? "visible" : "hidden";
        // type widens as light reaches it
        n.style.setProperty(
          "--w",
          String(
            n.dataset["beat"] === "hero"
              ? 125 - 45 * smooth(p, 0.02, 0.085)
              : 78 + 47 * smooth(p, w[0], w[0] + 0.045),
          ),
        );
      });
      if (watts.current) watts.current.textContent = String(Math.round((charge(p) * 540) / 5) * 5);
      box.dataset["panels"] = String(Math.round(panelCount(p)));
      box.style.setProperty("--ground", String(field(p)));
    };
    raf = requestAnimationFrame(frame);
    const io = new IntersectionObserver(([e]) => setActive(!!e?.isIntersecting), {
      rootMargin: "10% 0px",
    });
    io.observe(el);
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      narrow.removeEventListener("change", pick);
      window.removeEventListener("pointermove", move);
    };
  }, [state]);

  return (
    <>
      <section
        ref={wrap}
        className={`stage ${mode === "still" ? "stage-still" : ""}`}
        aria-label="How rooftop solar works"
      >
        <div ref={pin} className="stage-pin">
          <div ref={sun} className="stage-sun" aria-hidden />

          <div data-beat="hero" className="beat beat-hero">
            <h1 className="wide text-[clamp(2.55rem,9.3vw,10.5rem)]">
              <span>Your roof can</span>
              <span>pay the bill</span>
            </h1>
          </div>

          <div
            data-beat="light"
            className="beat beat-light"
            style={{ opacity: 0, visibility: "hidden" }}
          >
            <p className="wide text-[clamp(6.5rem,25vw,27rem)]" aria-label="540 watts">
              <span ref={watts}>0</span>
              <i>W</i>
            </p>
          </div>

          <div className="absolute inset-0" aria-hidden>
            {mode !== "wait" && (
              <SceneBoundary>
                <Suspense fallback={null}>
                  <PanelScene
                    key={mode}
                    state={state}
                    mobile={mode === "mobile" || (mode === "still" && innerWidth <= 820)}
                    active={active}
                  />
                </Suspense>
              </SceneBoundary>
            )}
          </div>

          <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden>
            {LAYERS.map(([t], i) => (
              <g key={t}>
                <line
                  ref={(n) => {
                    lines.current[i] = n;
                  }}
                  stroke="#0d1838"
                  strokeWidth="1.25"
                  style={{ opacity: 0 }}
                />
                <circle
                  ref={(n) => {
                    dots.current[i] = n;
                  }}
                  r="4"
                  fill="#ffc531"
                  stroke="#0d1838"
                  strokeWidth="1.25"
                  style={{ opacity: 0 }}
                />
              </g>
            ))}
          </svg>

          <div data-beat="hero" className="beat beat-foot">
            <p className="max-w-[34ch] text-lg leading-snug md:text-xl">
              Suryavan designs and installs rooftop solar for homes, shops and factories across
              India.
            </p>
            <div className="flex flex-wrap gap-3">
              <a href="#calculator" className="btn btn-ink">
                Calculate my savings
              </a>
              <a href="#contact" className="btn btn-line">
                Book a free site visit
              </a>
            </div>
          </div>

          <div
            data-beat="parts"
            className="beat beat-center"
            style={{ opacity: 0, visibility: "hidden" }}
          >
            <h2 className="wide text-[clamp(2.1rem,6.4vw,7rem)]">
              <span>72 slices of silicon</span>
              <span>and no moving parts</span>
            </h2>
          </div>

          <div
            data-beat="layers"
            className="beat beat-layers"
            style={{ opacity: 0, visibility: "hidden" }}
          >
            <h2 className="wide text-[clamp(2.1rem,3.9vw,4.8rem)]">
              <span>Six layers,</span>
              <span>built for</span>
              <span>25 summers</span>
            </h2>
            <ul>
              {LAYERS.map(([t, d], i) => (
                <li
                  key={t}
                  ref={(n) => {
                    labels.current[i] = n;
                  }}
                >
                  <strong>{t}</strong>
                  <span>{d}</span>
                </li>
              ))}
            </ul>
          </div>

          <div
            data-beat="light"
            className="beat beat-foot"
            style={{ opacity: 0, visibility: "hidden" }}
          >
            <h2 className="wide text-[clamp(1.7rem,3.6vw,3.6rem)]">
              <span>Light goes in.</span>
              <span>Electricity comes out.</span>
            </h2>
            <p className="max-w-[34ch] text-lg leading-snug">
              One panel makes about 540 watts in full sun, enough to run seven ceiling fans.
            </p>
          </div>

          {SCALES.map(([k, who, n, kw]) => (
            <div
              key={k}
              data-beat={k}
              className="beat beat-scale"
              style={{ opacity: 0, visibility: "hidden" }}
            >
              <h2 className="wide text-[clamp(2.4rem,7.4vw,8rem)]">
                <span>{who}</span>
              </h2>
              <p className="text-xl md:text-2xl">
                <strong>{n}</strong>, {kw}
              </p>
            </div>
          ))}
        </div>
      </section>

      {mode === "still" && (
        <section className="mx-auto max-w-6xl px-5 py-20">
          <h2 className="wide text-4xl md:text-6xl">
            <span>Six layers, built for 25 summers</span>
          </h2>
          <ul className="mt-10 grid gap-8 md:grid-cols-3">
            {LAYERS.map(([t, d]) => (
              <li key={t}>
                <strong className="block text-lg">{t}</strong>
                {d}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
