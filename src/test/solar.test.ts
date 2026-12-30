import { describe, expect, it } from "vitest";
import { estimate, homeAt, solarAt, whatsapp } from "@/lib/solar";

describe("savings estimate", () => {
  it("sizes a home from its bill", () => {
    const r = estimate(8000, "Home");
    expect(r.kw).toBe(6);
    expect(r.panels).toBe(12);
    expect(r.cost).toBe(300000);
    expect(Math.round(r.annualSavings)).toBe(73008);
  });
  it("never goes past the roof area", () => expect(estimate(50000, "Home", 500).kw).toBe(5));
  it("stays finite with no bill", () => expect(estimate(0, "Home").payback).toBe(0));
});

it("makes no solar power at night while the home still uses some", () => {
  expect(solarAt(2)).toBe(0);
  expect(solarAt(21)).toBe(0);
  expect(homeAt(2)).toBeGreaterThan(0);
});

it("encodes the WhatsApp message", () => expect(whatsapp("a & b")).toContain("text=a%20%26%20b"));
