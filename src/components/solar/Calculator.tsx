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
  const each = Math.max(1, Math.ceil(panels / 48));
  const tiles = Math.max(1, Math.round(panels / each));
  const cols =
    tiles <= 4
      ? tiles
      : tiles <= 12
        ? Math.ceil(tiles / 2)
        : tiles <= 30
          ? Math.ceil(tiles / 3)
          : 12;
  return (
    <figure className="roof">
      <div
        role="img"
        aria-label={`Roof with ${panels} solar panels`}
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: tiles }, (_, i) => (
          <i key={i} style={{ animationDelay: `${Math.min(i, 40) * 10}ms` }} />
        ))}
      </div>
      <figcaption>
        {panels.toLocaleString("en-IN")} {panels === 1 ? "panel" : "panels"}
        {each > 1 ? `, each tile is ${each}` : " on your roof"}
      </figcaption>
    </figure>
  );
}

/* 25 years, one sun each. Dark ones pay for the system, white ones are profit. */
function Years({ payback }: { payback: number }) {
  return (
    <div className="years">
      <div role="img" aria-label={`Paid back in ${payback.toFixed(1)} of 25 years`}>
        {Array.from({ length: 25 }, (_, i) => (
          <i
            key={i}
            style={
              { "--paid": `${Math.min(1, Math.max(0, payback - i)) * 100}%` } as React.CSSProperties
            }
          />
        ))}
      </div>
      <p>
        {payback ? (
          <>
            <strong>Paid back in {payback.toFixed(1)} years.</strong> The rest of its 25-year life
            is yours.
          </>
        ) : (
          "Enter your bill to see the payback."
        )}
      </p>
    </div>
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
    <section id="calculator" className="calc">
      <div className="shell">
        <h2 className="wide">
          <span>What does your bill turn into?</span>
        </h2>
        <div className="calc-grid">
          <div className="calc-in">
            <fieldset>
              <legend className="sr-only">Property type</legend>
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
              <div className="bill">
                <span>₹</span>
                <input
                  id="bill"
                  inputMode="numeric"
                  value={bill.toLocaleString("en-IN")}
                  onChange={(e) =>
                    setBill(Math.min(5000000, Number(e.target.value.replace(/\D/g, "")) || 0))
                  }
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
            <div className="grid grid-cols-2 gap-3">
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

          <div className="calc-out">
            <div>
              <p className="font-semibold">You could save every year</p>
              <p className="wide calc-big">
                <span>{savings >= 1e7 ? inrShort(savings) : inr(savings)}</span>
              </p>
            </div>
            <Years payback={r.payback} />
            <dl>
              <div>
                <dt>You pay now</dt>
                <dd>{inrShort(r.annualCost)} a year</dd>
              </div>
              <div>
                <dt>System size</dt>
                <dd>{r.kw.toLocaleString("en-IN")} kW</dd>
              </div>
              <div>
                <dt>Approximate cost</dt>
                <dd>{inrShort(r.cost)}</dd>
              </div>
              <div>
                <dt>Saved in 25 years</dt>
                <dd>{inrShort(life)}</dd>
              </div>
            </dl>
            <a
              href={whatsapp(message)}
              target="_blank"
              rel="noreferrer"
              className="btn btn-ink w-full"
            >
              Send this estimate on WhatsApp
            </a>
            <p className="text-sm leading-snug">
              Approximate, before any subsidy. We confirm it with a site visit.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
