import { useMemo, useState } from "react";
import { homeAt, solarAt } from "@/lib/solar";

const X = (h: number) => (h / 24) * 1000;
const Y = (kw: number) => 300 - kw * 62;
const HOURS = Array.from({ length: 97 }, (_, i) => i / 4);
const path = (f: (h: number) => number) =>
  HOURS.map((h, i) => `${i ? "L" : "M"}${X(h).toFixed(1)} ${Y(f(h)).toFixed(1)}`).join("");

const SKY: [number, string, string][] = [
  [0, "#0b1036", "#1d2560"],
  [5, "#151b4d", "#4a4a8f"],
  [6.5, "#5d8fd8", "#ffc98a"],
  [9, "#58a8f7", "#dcefff"],
  [13, "#3c94f3", "#c4e3ff"],
  [16.5, "#5a9fe8", "#ffdf9e"],
  [18.3, "#3d3f8e", "#f98a4e"],
  [20, "#141a4a", "#2c2f72"],
  [24, "#0b1036", "#1d2560"],
];
function sky(h: number) {
  let i = 0;
  while (i < SKY.length - 2 && h > SKY[i + 1]![0]) i++;
  const [h0, a0, b0] = SKY[i]!;
  const [h1, a1, b1] = SKY[i + 1]!;
  const t = Math.round(((h - h0) / (h1 - h0)) * 100);
  return `linear-gradient(color-mix(in srgb, ${a1} ${t}%, ${a0}), color-mix(in srgb, ${b1} ${t}%, ${b0}))`;
}
const clock = (h: number) => {
  const m = Math.round((h % 1) * 60);
  const H = Math.floor(h) % 24;
  return `${H % 12 || 12}:${String(m).padStart(2, "0")} ${H < 12 ? "am" : "pm"}`;
};

export function Day() {
  const [h, setH] = useState(13);
  const { solar, home, gap } = useMemo(() => {
    const solar = Math.round(solarAt(h) * 10) / 10;
    const home = Math.round(homeAt(h) * 10) / 10;
    return { solar, home, gap: Math.round((solar - home) * 10) / 10 };
  }, [h]);
  const dark = h < 6 || h > 17.4;
  const line =
    solar === 0
      ? "The panels are asleep. The house runs on the grid, or on a battery if you add one."
      : gap > 0
        ? `The roof is running the whole house, with ${gap.toFixed(1)} kW left over to send to the grid.`
        : gap === 0
          ? "The roof is making exactly what the house is using."
          : `The roof covers part of the load. The grid fills in the other ${Math.abs(gap).toFixed(1)} kW.`;

  return (
    <section
      id="day"
      className="day"
      style={{ background: sky(h), color: dark ? "#fff" : "#0d1838" }}
    >
      <div className="shell">
        <div className="grid gap-x-12 gap-y-6 lg:grid-cols-[1.25fr_1fr] lg:items-end">
          <h2 className="wide text-[clamp(2.3rem,6vw,6.4rem)]">
            <span>Drag the sun</span>
            <span>through the day</span>
          </h2>
          <p className="max-w-[46ch] text-lg leading-relaxed">
            This is a clear day on a home with a 5 kW system. Pull the slider and see when the roof
            does the work, and when the grid does.
          </p>
        </div>

        <div className="day-chart">
          <svg viewBox="0 0 1000 310" preserveAspectRatio="none" aria-hidden>
            <defs>
              <clipPath id="so-far">
                <rect x="0" y="0" width={X(h)} height="310" />
              </clipPath>
            </defs>
            <path d={`${path(solarAt)}L1000 300L0 300Z`} fill="#ffc531" opacity=".28" />
            <path d={`${path(solarAt)}L1000 300L0 300Z`} fill="#ffc531" clipPath="url(#so-far)" />
            <path
              d={path(homeAt)}
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeDasharray="7 6"
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1="0"
              x2="1000"
              y1="300"
              y2="300"
              stroke="currentColor"
              vectorEffect="non-scaling-stroke"
            />
            <line
              x1={X(h)}
              x2={X(h)}
              y1="0"
              y2="300"
              stroke="currentColor"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          <span
            className={`day-sun ${solar === 0 ? "is-moon" : ""}`}
            style={{ left: `${(h / 24) * 100}%`, top: `${(Y(solarAt(h)) / 310) * 100}%` }}
            aria-hidden
          />
          <input
            type="range"
            min={0}
            max={24}
            step={0.25}
            value={h}
            onChange={(e) => setH(Number(e.target.value))}
            aria-label="Time of day"
            aria-valuetext={`${clock(h)}. Solar ${solar.toFixed(1)} kilowatts, home ${home.toFixed(1)} kilowatts`}
          />
        </div>
        <div className="mt-2 flex justify-between text-sm" aria-hidden>
          <span>Midnight</span>
          <span>6 am</span>
          <span>Noon</span>
          <span>6 pm</span>
          <span>Midnight</span>
        </div>

        <div className="mt-10 grid gap-8 md:grid-cols-[auto_1fr] md:items-center md:gap-16">
          <p className="wide min-w-[5.6ch] text-[clamp(2.6rem,6vw,5.5rem)]">
            <span>{clock(h)}</span>
          </p>
          <div>
            <p className="max-w-[40ch] text-xl font-medium leading-snug md:min-h-[2.8em] md:text-2xl">
              {line}
            </p>
            <ul className="mt-4 flex flex-wrap gap-x-8 gap-y-2">
              <li className="flex items-center gap-2.5">
                <i className="h-3.5 w-3.5 rounded-full bg-[#ffc531]" />
                Roof makes {solar.toFixed(1)} kW
              </li>
              <li className="flex items-center gap-2.5">
                <i className="w-6 border-t-[2.5px] border-dashed border-current" />
                House uses {home.toFixed(1)} kW
              </li>
            </ul>
          </div>
        </div>
        <p className="mt-10 max-w-[70ch] text-sm leading-relaxed">
          Illustrative figures. Real output changes with weather, season and roof direction. Credit
          for power sent to the grid depends on your state and DISCOM net metering rules.
        </p>
      </div>
    </section>
  );
}
