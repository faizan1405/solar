import { useState } from "react";
import { TEL, whatsapp } from "@/lib/solar";
import residential from "@/assets/residential.jpg";
import commercial from "@/assets/commercial.jpg";
import industrial from "@/assets/industrial.jpg";
import aerial from "@/assets/aerial.jpg";

/* ---------------- Where we install ---------------- */
const places = [
  [
    "Homes",
    "A quiet roof system sized to your monthly units, so the biggest part of the bill goes first.",
    "Typical size 3 to 10 kW",
    residential,
    "Modern home with solar panels on the roof at sunset",
    "50% 40%",
  ],
  [
    "Businesses",
    "Offices, schools and shops use most power in daylight, exactly when the roof is making it.",
    "Typical size 10 to 100 kW",
    commercial,
    "Office building with rows of rooftop solar panels",
    "62% 50%",
  ],
  [
    "Factories",
    "Large sheds carry large arrays, and bring down the running cost of every shift.",
    "Typical size 100 kW and above",
    industrial,
    "Factory shed roof covered in solar panels",
    "50% 50%",
  ],
] as const;

export function Solutions() {
  const [on, setOn] = useState(0);
  return (
    <section id="solutions" className="bg-white pb-24 md:pb-36">
      <div className="shell">
        <h2 className="wide text-[clamp(2.3rem,6vw,6.4rem)]">
          <span>One sun,</span>
          <span>three kinds of roof</span>
        </h2>
      </div>
      <div className="places">
        {places.map(([t, d, size, img, alt, pos], i) => (
          <article
            key={t}
            className={on === i ? "is-on" : ""}
            onPointerEnter={(e) => {
              if (e.pointerType === "mouse") setOn(i);
            }}
          >
            <img
              src={img}
              alt={alt}
              loading="lazy"
              width={1600}
              height={1008}
              style={{ objectPosition: pos }}
            />
            <button
              type="button"
              aria-expanded={on === i}
              onClick={() => setOn(i)}
              onFocus={() => setOn(i)}
            >
              {t}
            </button>
            <div className="place-body">
              <p>{d}</p>
              <p className="mt-2 font-semibold">{size}</p>
              <a
                href={whatsapp(
                  `Hi, I'd like a solar quote for my ${["home", "business", "factory"][i]}`,
                )}
                target="_blank"
                rel="noreferrer"
                tabIndex={on === i ? 0 : -1}
                className="btn btn-sun mt-5"
              >
                Ask for a quote
              </a>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

/* ---------------- Process ---------------- */
const steps = [
  ["Energy assessment", "Send us a recent bill. We read your units, load and tariff."],
  ["Site survey", "An engineer checks roof strength, shade and direction."],
  ["System design", "You see where every panel sits before anything is ordered."],
  ["Proposal", "Cost, expected savings and payback, written down line by line."],
  ["Installation", "Mounting, wiring and safety checks by a trained crew."],
  ["Switch on", "We start the system and set up monitoring on your phone."],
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

export function Process() {
  return (
    <section id="process" className="process">
      <div className="shell">
        <h2 className="wide text-[clamp(2.3rem,6vw,6.4rem)]">
          <span>From your bill</span>
          <span>to switched on</span>
        </h2>
        <ol>
          {steps.map(([t, d], i) => (
            <li key={t}>
              <span aria-hidden style={{ "--h": `${(i / 5) * 100}%` } as React.CSSProperties} />
              <h3>
                {i + 1}. {t}
              </h3>
              <p>{d}</p>
            </li>
          ))}
        </ol>
        <div className="reasons">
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

/* ---------------- FAQ ---------------- */
const faqs = [
  [
    "How much does a solar system cost?",
    "Cost depends on system size, components and roof structure. Use the calculator for a ballpark, then book a site visit for an exact quote.",
  ],
  [
    "How much can solar reduce my electricity bill?",
    "Many homes offset a large part of their bill. The exact figure depends on your consumption, tariff, roof direction and system size.",
  ],
  [
    "How many solar panels does my home need?",
    "It depends on your monthly units and available roof area. We size the system from your actual bills during the energy assessment.",
  ],
  [
    "How long does installation take?",
    "Most residential installations are completed within a few days once approvals and materials are in place.",
  ],
  [
    "What is the lifespan of solar panels?",
    "Quality panels are typically designed for 25 years or more, with output falling gradually over time.",
  ],
  [
    "Does solar work during cloudy weather?",
    "Yes. Panels still make electricity on cloudy days, though less than in direct sunlight.",
  ],
  [
    "What happens at night?",
    "Panels don't generate at night. Your home draws from the grid, or from a battery if your system includes one.",
  ],
  [
    "Is net metering available?",
    "Availability and rules vary by state and DISCOM. We'll check what applies to your location.",
  ],
  [
    "Are government solar subsidies available?",
    "Schemes exist for some categories, but eligibility and amounts change. We'll check the current policy for your location before quoting.",
  ],
] as const;

export function FAQ() {
  return (
    <section id="faq" className="bg-white py-24 md:py-36">
      <div className="shell grid gap-12 lg:grid-cols-[1fr_1.35fr] lg:gap-20">
        <h2 className="wide text-[clamp(2.3rem,4.6vw,4.8rem)] lg:sticky lg:top-28 lg:self-start">
          <span>Before you</span>
          <span>ask us</span>
        </h2>
        <div className="faq">
          {faqs.map(([q, a]) => (
            <details key={q} name="faq">
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------- Contact and footer ---------------- */
export function Contact() {
  return (
    <section id="contact" className="contact">
      <img
        src={aerial}
        alt="Solar farm catching the last light of the day"
        loading="lazy"
        width={1920}
        height={1088}
      />
      <div className="shell contact-in">
        <h2 className="wide text-[clamp(2.6rem,8.4vw,9.5rem)]">
          <span>Put the sun</span>
          <span>on your payroll</span>
        </h2>
        <div className="mt-10 grid gap-7 md:grid-cols-[1fr_auto] md:items-end">
          <p className="max-w-[40ch] text-xl leading-snug">
            Send us last month's bill. We'll tell you what your roof could cover, and book a free
            site visit.
          </p>
          <div className="flex flex-wrap gap-3">
            <a
              href={whatsapp("Hi, I'd like to book a free site visit")}
              target="_blank"
              rel="noreferrer"
              className="btn btn-sun"
            >
              Book on WhatsApp
            </a>
            <a href={TEL} className="btn btn-glass">
              Call an engineer
            </a>
          </div>
        </div>
        <footer>
          <span className="font-semibold">Suryavan Solar</span>
          <span>© {new Date().getFullYear()} Suryavan Solar. All estimates are indicative.</span>
          <a href="#top">Back to sunrise</a>
        </footer>
      </div>
    </section>
  );
}
