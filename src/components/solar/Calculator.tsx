import { useEffect, useMemo, useRef, useState } from "react";
import { estimate, inr, inrShort, whatsapp, type PropertyType } from "@/lib/solar";

const TYPES: PropertyType[] = ["Home", "Commercial", "Industrial"];
const MAX: Record<PropertyType, number> = { Home: 50000, Commercial: 500000, Industrial: 2000000 };

function useTween(value: number, ms = 600) {
  const [v, setV] = useState(value);
  const from = useRef(value);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      from.current = value;
      setV(value);
      return;
    }
    const start = performance.now();
    const a = from.current;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - start) / ms));
      from.current = a + (value - a) * (1 - (1 - p) ** 3);
      setV(from.current);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, ms]);
  return v;
}

/* The roof fills with the number of panels the bill calls for */
function Roof({ panels }: { panels: number }) {
  const each = Math.max(1, Math.ceil(panels / 60));
  const tiles = Math.max(1, Math.round(panels / each));
  const cols = tiles <= 6 ? 3 : tiles <= 12 ? 4 : tiles <= 24 ? 6 : tiles <= 40 ? 8 : 10;
  return (
    <figure>
      <div className="roof" role="img" aria-label={`Roof with ${panels} solar panels`}>
        <div className="roof-grid" style={{ gridTemplateColumns: `repeat(${cols}, 1fr)` }}>
          {Array.from({ length: tiles }, (_, i) => (
            <i key={i} style={{ animationDelay: `${Math.min(i, 40) * 12}ms` }} />
          ))}
        </div>
      </div>
      <figcaption className="mt-3 text-sm">
        {each > 1 ? `Each tile stands for ${each} panels.` : "Each tile is one 540 W panel."}
      </figcaption>
    </figure>
  );
}

export function Calculator() {
  const [bill, setBill] = useState(8000);
  const [type, setType] = useState<PropertyType>("Home");
  const [roof, setRoof] = useState("");
  const [city, setCity] = useState("");
  const r = useMemo(() => estimate(bill, type, Number(roof) || undefined), [bill, type, roof]);
  const savings = useTween(r.annualSavings);
  const life = useTween(r.lifetime);
  const message = `Hi, I'd like a solar quote.\nProperty: ${type}${city.trim() ? `\nCity: ${city.trim()}` : ""}\nMonthly bill: ${inr(bill)}${roof ? `\nRoof area: ${roof} sq ft` : ""}\nEstimated system: ${r.kw} kW`;
  const pick = (t: PropertyType) => {
    setType(t);
    setBill((b) => Math.min(b, MAX[t]));
  };

  return (
    <section id="calculator" className="bg-white py-24 md:py-36">
      <div className="shell">
        <h2 className="wide text-[clamp(2.3rem,6vw,6.4rem)]">
          <span>What does your</span>
          <span>bill turn into?</span>
        </h2>
        <div className="mt-14 grid gap-14 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-20">
          <div className="space-y-9">
            <fieldset>
              <legend className="mb-3 font-semibold">Where will it go?</legend>
              <div className="segmented">
                {TYPES.map((t) => (
                  <button key={t} type="button" aria-pressed={type === t} onClick={() => pick(t)}>
                    {t}
                  </button>
                ))}
              </div>
            </fieldset>
            <div>
              <label htmlFor="bill" className="font-semibold">
                Your monthly electricity bill
              </label>
              <div className="mt-1 flex items-baseline text-[clamp(3rem,6.5vw,5rem)] font-semibold tracking-[-.04em]">
                <span>₹</span>
                <input
                  id="bill"
                  inputMode="numeric"
                  value={bill.toLocaleString("en-IN")}
                  onChange={(e) =>
                    setBill(Math.min(5000000, Number(e.target.value.replace(/\D/g, "")) || 0))
                  }
                  className="bill-input"
                />
              </div>
              <input
                type="range"
                min={1000}
                max={MAX[type]}
                step={500}
                value={bill}
                onChange={(e) => setBill(Number(e.target.value))}
                className="sun-range"
                aria-label="Monthly bill slider"
                aria-valuetext={inr(bill)}
                style={
                  {
                    "--fill": `${Math.min(100, Math.max(0, ((bill - 1000) / (MAX[type] - 1000)) * 100))}%`,
                  } as React.CSSProperties
                }
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <label className="field">
                <span>Roof area, sq ft</span>
                <input
                  value={roof}
                  onChange={(e) => setRoof(e.target.value.replace(/\D/g, "").slice(0, 7))}
                  placeholder="Optional"
                  inputMode="numeric"
                />
              </label>
              <label className="field">
                <span>City</span>
                <input
                  value={city}
                  onChange={(e) => setCity(e.target.value.slice(0, 60))}
                  placeholder="Optional"
                  autoComplete="address-level2"
                />
              </label>
            </div>
            <Roof panels={r.panels} />
          </div>

          <div className="result">
            <p className="text-lg font-medium">You could save every year</p>
            <p className="wide mt-2 text-[clamp(2.9rem,7.2vw,6.8rem)]">
              <span>{savings >= 1e7 ? inrShort(savings) : inr(savings)}</span>
            </p>
            <dl>
              <div>
                <dt>Bill you pay now</dt>
                <dd>{inr(r.annualCost)} a year</dd>
              </div>
              <div>
                <dt>System size</dt>
                <dd>
                  {r.kw.toLocaleString("en-IN")} kW, {r.panels.toLocaleString("en-IN")} panels
                </dd>
              </div>
              <div>
                <dt>Approximate cost</dt>
                <dd>{inr(r.cost)}</dd>
              </div>
              <div>
                <dt>Pays for itself in</dt>
                <dd>{r.payback ? `${r.payback.toFixed(1)} years` : "Enter your bill"}</dd>
              </div>
              <div>
                <dt>Saved over 25 years</dt>
                <dd>{inrShort(life)}</dd>
              </div>
            </dl>
            <a
              href={whatsapp(message)}
              target="_blank"
              rel="noreferrer"
              className="btn btn-ink mt-8 w-full"
            >
              Send this estimate on WhatsApp
            </a>
            <p className="mt-5 text-sm leading-relaxed">
              Approximate figures, before any subsidy. Your tariff, roof, shade and city change the
              result, so we confirm it with a site visit.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
