import { useEffect, useRef, useState } from "react";

const links = [
  ["A solar day", "#day"],
  ["Savings", "#calculator"],
  ["Where we install", "#solutions"],
  ["Process", "#process"],
  ["Questions", "#faq"],
] as const;

export function Nav() {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [open]);
  return (
    <header className="nav">
      <nav aria-label="Main">
        <a
          href="#top"
          className="flex items-center gap-2.5 font-bold"
          onClick={() => setOpen(false)}
        >
          <img
            src="/favicon.png"
            alt=""
            width={32}
            height={32}
            className="h-8 w-8 rounded-[10px]"
          />
          <span className="text-lg tracking-tight">Suryavan Solar</span>
        </a>
        <ul className="hidden items-center gap-7 lg:flex">
          {links.map(([l, h]) => (
            <li key={h}>
              <a href={h} className="nav-link">
                {l}
              </a>
            </li>
          ))}
        </ul>
        <div className="flex items-center gap-1.5">
          <a href="#contact" className="btn btn-sun btn-small hidden sm:inline-flex">
            Book a site visit
          </a>
          <button
            ref={button}
            type="button"
            aria-expanded={open}
            aria-controls="menu"
            onClick={() => setOpen(!open)}
            className="nav-toggle lg:hidden"
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </nav>
      {open && (
        <div id="menu" className="px-3 pb-4 pt-2 lg:hidden">
          {links.map(([l, h]) => (
            <a
              key={h}
              href={h}
              onClick={() => setOpen(false)}
              className="block py-2.5 text-2xl font-semibold"
            >
              {l}
            </a>
          ))}
          <a href="#contact" onClick={() => setOpen(false)} className="btn btn-sun mt-3 w-full">
            Book a site visit
          </a>
        </div>
      )}
    </header>
  );
}
