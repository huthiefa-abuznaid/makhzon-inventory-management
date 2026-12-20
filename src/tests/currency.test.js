import { describe, expect, test } from "vitest";
import { formatMinorUnits, parseMinorUnits } from "@/lib/currency";

describe("ILS minor units", () => {
  test("parses decimal and Arabic digit input exactly", () => {
    expect(parseMinorUnits("10.10")).toBe(1010);
    expect(parseMinorUnits("١٠٫٢٥")).toBe(1025);
    expect(parseMinorUnits("۱۰٫۵۰")).toBe(1050);
    expect(parseMinorUnits("1,000")).toBeNull();
  });

  test("formats stable ILS values", () => {
    expect(formatMinorUnits(1010, "en")).toContain("10.10");
    expect(formatMinorUnits(1, "en")).toContain("0.01");
  });
});
