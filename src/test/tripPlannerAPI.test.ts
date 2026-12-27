import { afterEach, describe, expect, it, vi } from "vitest";
import {
  formatDuration, formatRange, planToCSV, planToText, planTrip, type TripPlan, type TripRequest,
} from "@/lib/tripPlannerAPI";

const plan = {
  request: { destination: "Himachal Pradesh" },
  days: [
    {
      day: 1, date: "2027-04-14", weekday: "Wednesday", end_base: "Lachung", overnight: "Lachung",
      drive_minutes: 360,
      stops: [{ name: 'The "Falls"', arrive: "09:00", leave: "10:00", drive_minutes: 30, fee_per_person: 50 }],
    },
    { day: 2, date: "2027-04-15", weekday: "Thursday", end_base: "Gangtok", overnight: null, drive_minutes: 360, stops: [] },
  ],
  totals: { places: 1, drive_km: 240, drive_minutes: 720 },
  budget: { low: 1000, high: 2000 },
} as unknown as TripPlan;

afterEach(() => vi.unstubAllGlobals());

describe("formatting", () => {
  it("formats durations and ranges", () => {
    expect([0, 45, 60, 135].map(formatDuration)).toEqual(["0 min", "45 min", "1 h", "2 h 15 min"]);
    expect(formatRange({ low: 100, high: 100 })).toBe("₹100");
    expect(formatRange({ low: 1000, high: 200000 })).toBe("₹1,000–₹2,00,000");
  });

  it("escapes quotes in CSV and keeps days without stops", () => {
    const rows = planToCSV(plan).split("\n");
    expect(rows).toHaveLength(3);
    expect(rows[1]).toContain('"The ""Falls"""');
    expect(rows[2]).toContain("Drive to Gangtok");
  });

  it("writes a shareable summary", () => {
    expect(planToText(plan)).toContain("Night in Lachung");
    expect(planToText(plan)).toContain("2-day Himachal Pradesh plan");
  });
});

describe("planTrip", () => {
  const respond = (ok: boolean, body: unknown) =>
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok, json: async () => body }));

  it("returns the plan", async () => {
    respond(true, plan);
    await expect(planTrip({} as TripRequest)).resolves.toEqual(plan);
  });

  it("shows the server's error message", async () => {
    respond(false, { error: "Choose one of these destinations" });
    await expect(planTrip({} as TripRequest)).rejects.toThrow("Choose one");
  });

  it("explains when the server is unreachable", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("Failed to fetch")));
    await expect(planTrip({} as TripRequest)).rejects.toThrow("Can't reach");
  });
});
