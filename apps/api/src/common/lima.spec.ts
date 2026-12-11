import { describe, expect, it } from "vitest";
import { limaDay, limaDayStart, limaMonthStarts } from "./lima.js";

describe("hora de Lima", () => {
  it("cambia de día a medianoche de Lima, no de UTC", () => {
    expect(limaDay(new Date("2026-12-11T04:59:00Z"))).toBe("2026-12-10");
    expect(limaDay(new Date("2026-12-11T05:00:00Z"))).toBe("2026-12-11");
    expect(limaDayStart("2026-12-11").toISOString()).toBe(
      "2026-12-11T05:00:00.000Z",
    );
  });

  it("el mes empieza el día 1 a las 00:00 de Lima, también en enero", () => {
    const { current, previous } = limaMonthStarts(
      new Date("2026-01-01T03:00:00Z"), // 31 de diciembre en Lima
    );
    expect(current.toISOString()).toBe("2025-12-01T05:00:00.000Z");
    expect(previous.toISOString()).toBe("2025-11-01T05:00:00.000Z");
  });
});
