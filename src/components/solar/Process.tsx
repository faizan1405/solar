import { Component, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import type { HouseState } from "./HouseScene";
import { clamp01, css, hex, lerp, smooth, type RGB } from "./timeline";

const HouseScene = lazy(() => import("./HouseScene"));

const steps = [
  ["Energy assessment", "Assess", "Send us a recent bill. We read your units, load and tariff."],
  ["Site survey", "Survey", "An engineer checks roof strength, shade and direction."],
  ["System design", "Design", "You see where every panel sits before anything is ordered."],
  ["Proposal", "Proposal", "Cost, expected savings and payback, written down line by line."],
  ["Installation", "Install", "Mounting, wiring and safety checks by a trained crew."],
  ["Switch on", "Switch on", "The sun takes over. We set up monitoring on your phone."],
] as const;
const reasons = [
  [
    "Engineers do the talking",
    "You get advice from people who design systems, not a sales script.",
  ],
  [
    "Sized from your bill",
    "We work from your real units, so you don't pay for panels you won't use.",
  ],
  [
    "Specs you can check",
    "Every module and inverter is named in the proposal with its data sheet.",
  ],
  ["Help after handover", "Monitoring, service and warranty claims stay with us."],
] as const;

const SKY: [number, RGB, RGB][] = [
  [0, hex("#0b1036"), hex("#2b3078")],
  [4, hex("#141a4a"), hex("#4b4690")],
  [5, hex("#232a6b"), hex("#b0628a")],
  [5.25, hex("#5a7fd0"), hex("#ffb27a")],
  [5.6, hex("#6db3f8"), hex("#ffe3b4")],
];
function sky(q: number) {
  let i = 0;
  while (i < SKY.length - 2 && q > SKY[i + 1]![0]) i++;
  const [q0, a0, b0] = SKY[i]!;
  const [q1, a1, b1] = SKY[i + 1]!;
  const t = clamp01((q - q0) / (q1 - q0));
  const mix = (a: RGB, b: RGB) => css(a.map((v, k) => lerp(v, b[k]!, t)) as RGB);
  return `linear-gradient(${mix(a0, a1)}, ${mix(b0, b1)} 88%)`;
}

class Quiet extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function Process() {
  const wrap = useRef<HTMLDivElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const sun = useRef<HTMLDivElement>(null);
  const bars = useRef<(HTMLElement | null)[]>([]);
  const state = useRef<HouseState>({ target: 0, q: 0 }).current;
  const [step, setStep] = useState(0);
  const [near, setNear] = useState(false);
  const [active, setActive] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [still, setStill] = useState(false);

  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setStill(calm);
    const narrow = window.matchMedia("(max-width: 820px)");
    const pick = () => setMobile(narrow.matches);
    pick();
    narrow.addEventListener("change", pick);
    const el = wrap.current!;
    const box = pin.current!;
    let raf = 0;
    let last = 0;
    let drawn = -1;
    let shown = 0;
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const r = el.getBoundingClientRect();
      state.target = calm ? 6 : clamp01(-r.top / Math.max(1, r.height - box.offsetHeight)) * 6;
      const gap = state.target - state.q;
      state.q =
        calm || Math.abs(gap) < 0.0004 ? state.target : state.q + gap * (1 - Math.exp(-7 * dt));
      const q = state.q;
      if (q === drawn) return;
      drawn = q;
      const at = Math.min(5, Math.floor(q));
      if (at !== shown) {
        shown = at;
        setStep(at);
      }
      box.style.background = sky(q);
      box.classList.toggle("is-day", q > 5.22);
      bars.current.forEach((b, i) => {
        if (b) b.style.transform = `scaleX(${clamp01(q - i)})`;
      });
      const up = smooth(q, 5, 5.55);
      sun.current!.style.opacity = String(smooth(q, 4.95, 5.1));
      sun.current!.style.transform = `translate(-50%, ${lerp(85, 0, up)}svh)`;
    };
    const run = new IntersectionObserver(
      ([e]) => {
        cancelAnimationFrame(raf);
        setActive(!!e?.isIntersecting);
        if (e?.isIntersecting) {
          last = performance.now();
          raf = requestAnimationFrame(frame);
        }
      },
      { rootMargin: "15% 0px" },
    );
    // fetch the model a little before it is needed
    const load = new IntersectionObserver(
      ([e]) => {
        if (e?.isIntersecting) {
          setNear(true);
          load.disconnect();
        }
      },
      { rootMargin: "150% 0px" },
    );
    run.observe(el);
    load.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      run.disconnect();
      load.disconnect();
      narrow.removeEventListener("change", pick);
    };
  }, [state]);

  const go = (i: number) => {
    const el = wrap.current!;
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: top + ((i + 0.72) / 6) * (el.offsetHeight - pin.current!.offsetHeight),
    });
  };

  return (
    <section id="process">
      <div ref={wrap} className={`build ${still ? "is-still" : ""}`}>
        <div ref={pin} className="build-pin">
          <div ref={sun} className="build-sun" aria-hidden />
          <div className="absolute inset-0" aria-hidden>
            {near && (
              <Quiet>
                <Suspense fallback={null}>
                  <HouseScene key={String(mobile)} state={state} mobile={mobile} active={active} />
                </Suspense>
              </Quiet>
            )}
          </div>
          <div className="build-copy">
            <h2 className="wide">
              <span>From your bill</span>
              <span>to switched on</span>
            </h2>
            <ol>
              {steps.map(([t, , d], i) => (
                <li key={t} className={step === i ? "is-on" : ""}>
                  <h3>{t}</h3>
                  <p>{d}</p>
                </li>
              ))}
            </ol>
          </div>
          {!still && (
            <div className="build-rail" role="group" aria-label="Jump to a step">
              {steps.map(([t, short], i) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`Step ${i + 1}, ${t}`}
                  aria-current={step === i ? "step" : undefined}
                >
                  <span>
                    <i
                      ref={(n) => {
                        bars.current[i] = n;
                      }}
                    />
                  </span>
                  <b>{i + 1}</b> <em>{short}</em>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="reasons">
        <div className="shell">
          {reasons.map(([t, d]) => (
            <div key={t}>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
