/** Client for the backend's /plan-trip endpoint, plus export and share helpers. */

export type TravelStyle = "budget" | "family" | "adventure" | "honeymoon";

/** The states the planner has data for, with their ids in destinations.ts. */
export const DESTINATIONS = [
  { id: "sikkim", name: "Sikkim", startTown: "Gangtok" },
  { id: "himachal-pradesh", name: "Himachal Pradesh", startTown: "Manali" },
];

export interface TripRequest {
  destination: string;
  days: number;
  /** Total for the whole group, in rupees */
  budget: number;
  members: number;
  travel_style: TravelStyle;
  /** YYYY-MM-DD */
  start_date: string;
  indian_citizens: boolean;
}

export interface Source {
  title: string;
  url: string;
}

export interface CostRange {
  low: number;
  high: number;
}

export interface Stop {
  id: string;
  name: string;
  description: string;
  lat: number;
  lng: number;
  arrive: string;
  leave: string;
  drive_minutes: number;
  drive_km: number;
  fee_per_person: number;
  fee_is_estimate: boolean;
  hours: string;
  hours_are_estimate: boolean;
  permit_required: boolean;
  sources: Source[];
}

export interface TripDay {
  day: number;
  date: string;
  weekday: string;
  start_base: string;
  end_base: string;
  overnight: string | null;
  start: string | null;
  finish: string | null;
  lunch: string | null;
  stops: Stop[];
  last_drive_minutes: number;
  last_drive_km: number;
  drive_minutes: number;
  drive_km: number;
  cost: CostRange;
}

export interface TripPlan {
  request: TripRequest;
  /** Where the trip starts and ends */
  start_town: string;
  days: TripDay[];
  totals: { places: number; drive_km: number; drive_minutes: number };
  budget: CostRange & {
    status: "fits" | "tight" | "over";
    requested: number;
    expected: number;
    comfort_level: string;
    transport: string;
    breakdown: Record<string, CostRange>;
  };
  warnings: string[];
  permits: string[];
  excluded: { name: string; reason: string }[];
  sources: Source[];
  data_reviewed: string;
}

export const API_BASE_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000").replace(/\/+$/, "");

/** Returns the plan, or throws an Error with a message that can be shown to the user. */
export async function planTrip(request: TripRequest): Promise<TripPlan> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}/plan-trip`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });
  } catch {
    throw new Error("Can't reach the trip planner server. Is the backend running?");
  }
  const body = await response.json().catch(() => null);
  if (!response.ok || !body) {
    throw new Error(body?.error || "Could not build a plan. Please try again.");
  }
  return body as TripPlan;
}

export const formatRupees = (amount: number) => `₹${amount.toLocaleString("en-IN")}`;

export const formatRange = ({ low, high }: CostRange) =>
  low === high ? formatRupees(low) : `${formatRupees(low)}–${formatRupees(high)}`;

export function formatDuration(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return [hours && `${hours} h`, (rest || !hours) && `${rest} min`].filter(Boolean).join(" ");
}

export function planToCSV(plan: TripPlan): string {
  const quote = (value: string | number) => `"${String(value).replace(/"/g, '""')}"`;
  const rows: (string | number)[][] = [
    ["Day", "Date", "Place", "Arrive", "Leave", "Drive before (min)", "Fee per person", "Overnight"],
  ];
  for (const day of plan.days) {
    const overnight = day.overnight ?? "";
    if (!day.stops.length) {
      const text = day.drive_minutes ? `Drive to ${day.end_base}` : "Free day";
      rows.push([day.day, day.date, text, "", "", day.drive_minutes, "", overnight]);
    }
    for (const stop of day.stops) {
      rows.push([day.day, day.date, stop.name, stop.arrive, stop.leave, stop.drive_minutes,
        stop.fee_per_person, overnight]);
    }
  }
  return rows.map((row) => row.map(quote).join(",")).join("\n");
}

export function planToText(plan: TripPlan): string {
  const lines = [
    `My ${plan.days.length}-day ${plan.request.destination} plan`,
    `${plan.totals.places} places, about ${plan.totals.drive_km} km by road`,
    `Expected cost: ${formatRange(plan.budget)}`,
  ];
  for (const day of plan.days) {
    lines.push("", `Day ${day.day} (${day.weekday})`);
    for (const stop of day.stops) lines.push(`• ${stop.arrive} ${stop.name}`);
    if (!day.stops.length) lines.push(day.drive_minutes ? `• Drive to ${day.end_base}` : "• Free day");
    if (day.overnight) lines.push(`Night in ${day.overnight}`);
  }
  return lines.join("\n");
}

export function downloadFile(content: string, filename: string, type: string): void {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function shareOnWhatsApp(plan: TripPlan): void {
  window.open(`https://wa.me/?text=${encodeURIComponent(planToText(plan))}`, "_blank", "noopener");
}
