import {
  AlertTriangle, Bed, Car, Clock, Compass, Download, FileCheck, Share2, Utensils, Wallet,
} from "lucide-react";
import {
  downloadFile, formatDuration, formatRange, formatRupees, planToCSV, shareOnWhatsApp,
  type TripDay, type TripPlan,
} from "@/lib/tripPlannerAPI";

const STATUS = {
  fits: { label: "Fits your budget", className: "bg-emerald-400/20 text-emerald-200" },
  tight: { label: "Tight for your budget", className: "bg-amber-400/20 text-amber-200" },
  over: { label: "Over your budget", className: "bg-red-400/20 text-red-200" },
};

const COST_LABELS: Record<string, string> = {
  stay: "Stay",
  transport: "Transport",
  food: "Food",
  entry_and_permits: "Entry fees and permits",
};

const card = "rounded-3xl border border-white/15 bg-slate-950/70 p-6 md:p-8 shadow-xl backdrop-blur-xl";
const button =
  "flex items-center gap-2 px-5 py-3 rounded-full border border-white/25 bg-slate-950/70 font-semibold text-white hover:bg-slate-800 transition-colors";

const formatDate = (isoDate: string) =>
  new Date(`${isoDate}T00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long" });

const Drive = ({ minutes, km, to }: { minutes: number; km: number; to: string }) => (
  <p className="flex items-center gap-2 py-3 text-sm text-slate-300">
    <Car size={16} className="shrink-0" />
    {formatDuration(minutes)} drive to {to} ({km} km)
  </p>
);

const DayCard = ({ day }: { day: TripDay }) => (
  <article className={card}>
    <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <h3 className="font-sans flex items-center gap-3 text-2xl font-semibold text-white">
        <span className="rounded-xl bg-emerald-400 px-3 py-1 text-lg font-bold text-slate-950">Day {day.day}</span>
        <span className="text-base font-normal text-slate-300">
          {day.weekday}, {formatDate(day.date)}
        </span>
      </h3>
      <span className="text-sm text-slate-300">
        {day.start ? `${day.start}–${day.finish}, ${formatDuration(day.drive_minutes)} driving` : "Free day"}
      </span>
    </header>

    {!day.start && <p className="py-3 text-slate-200">Rest or explore {day.end_base} at your own pace.</p>}

    <div className="ml-1.5 border-l-2 border-emerald-300/40 pl-6">
      {day.stops.map((stop) => (
        <div key={stop.id}>
          {stop.drive_minutes > 0 && <Drive minutes={stop.drive_minutes} km={stop.drive_km} to={stop.name} />}
          <div className="relative rounded-2xl border border-white/10 bg-white/10 p-5">
            <span className="absolute -left-[33px] top-6 h-4 w-4 rounded-full border-4 border-slate-950 bg-emerald-300" />
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h4 className="font-sans text-lg font-semibold text-white">{stop.name}</h4>
              <span className="text-sm font-medium text-emerald-300">
                {stop.arrive}–{stop.leave}
              </span>
            </div>
            <p className="mt-1 text-slate-200">{stop.description}</p>
            <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-300">
              <span className="flex items-center gap-1.5">
                <Clock size={14} /> Open {stop.hours}
                {stop.hours_are_estimate && " (estimate)"}
              </span>
              <span className="flex items-center gap-1.5">
                <Wallet size={14} />
                {stop.fee_per_person ? `${formatRupees(stop.fee_per_person)} per person` : "No entry fee"}
                {stop.fee_is_estimate && " (estimate)"}
              </span>
              {stop.permit_required && (
                <span className="flex items-center gap-1.5 font-medium text-amber-300">
                  <FileCheck size={14} /> Permit needed
                </span>
              )}
            </p>
          </div>
        </div>
      ))}

      {day.last_drive_minutes > 0 && (
        <Drive minutes={day.last_drive_minutes} km={day.last_drive_km} to={day.end_base} />
      )}
    </div>

    <footer className="mt-5 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/15 pt-4 text-sm text-slate-200">
      {day.lunch && (
        <span className="flex items-center gap-2">
          <Utensils size={16} /> Lunch around {day.lunch}
        </span>
      )}
      <span className="flex items-center gap-2">
        <Bed size={16} /> {day.overnight ? `Night in ${day.overnight}` : `Trip ends in ${day.end_base}`}
      </span>
      <span className="flex items-center gap-2">
        <Wallet size={16} /> {formatRange(day.cost)} for the group
      </span>
    </footer>
  </article>
);

const TripPlanResults = ({ plan, onReset }: { plan: TripPlan; onReset: () => void }) => {
  const { budget, totals } = plan;
  const status = STATUS[budget.status];
  const stats = [
    ["Places", totals.places],
    ["Road distance", `${totals.drive_km} km`],
    ["Driving time", formatDuration(totals.drive_minutes)],
    ["Expected cost", formatRupees(budget.expected)],
  ];

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h2 className="text-4xl md:text-5xl font-serif font-bold text-white">Your {plan.request.destination} itinerary</h2>
        <p className="mt-3 text-slate-300">Starts and ends in {plan.start_town}. Travel to and from {plan.start_town} is not included.</p>
      </div>

      <dl className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-white/15 bg-slate-950/70 p-5 backdrop-blur-xl">
            <dt className="text-sm text-slate-300">{label}</dt>
            <dd className="text-2xl font-bold text-white">{value}</dd>
          </div>
        ))}
      </dl>

      {plan.warnings.length > 0 && (
        <section className="rounded-2xl border border-amber-300/50 bg-amber-950/80 p-6 backdrop-blur-xl">
          <h3 className="font-sans flex items-center gap-2 font-bold text-amber-100">
            <AlertTriangle size={18} /> Before you go
          </h3>
          <ul className="mt-3 list-disc space-y-2 pl-6 text-amber-100">
            {plan.warnings.map((warning) => <li key={warning}>{warning}</li>)}
          </ul>
        </section>
      )}

      {plan.days.map((day) => <DayCard key={day.day} day={day} />)}

      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-sans text-xl font-bold text-white">Estimated cost for the group</h3>
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ${status.className}`}>{status.label}</span>
        </div>
        <p className="mt-1 text-sm text-slate-300">
          {budget.comfort_level[0].toUpperCase() + budget.comfort_level.slice(1)} stays, {budget.transport}
        </p>
        <dl className="mt-4 space-y-2">
          {Object.entries(budget.breakdown).map(([name, range]) => (
            <div key={name} className="flex justify-between text-slate-200">
              <dt>{COST_LABELS[name] ?? name}</dt>
              <dd>{formatRange(range)}</dd>
            </div>
          ))}
          <div className="flex justify-between border-t border-white/15 pt-2 font-bold text-white">
            <dt>Total</dt>
            <dd>{formatRange(budget)}</dd>
          </div>
        </dl>
      </section>

      {plan.permits.length > 0 && (
        <section className={card}>
          <h3 className="font-sans flex items-center gap-2 text-xl font-bold text-white">
            <FileCheck size={20} /> Permits you need
          </h3>
          <ul className="mt-3 list-disc space-y-2 pl-6 text-slate-200">
            {plan.permits.map((permit) => <li key={permit}>{permit}</li>)}
          </ul>
        </section>
      )}

      {plan.excluded.length > 0 && (
        <section className={card}>
          <h3 className="font-sans text-xl font-bold text-white">Left out, and why</h3>
          <ul className="mt-3 space-y-2 text-slate-200">
            {plan.excluded.map(({ name, reason }) => (
              <li key={name}><strong>{name}:</strong> {reason}</li>
            ))}
          </ul>
        </section>
      )}

      <details className={card}>
        <summary className="cursor-pointer font-bold text-white">Sources for places in this plan ({plan.sources.length})</summary>
        <p className="mt-3 text-sm text-slate-300">
          Reviewed {plan.data_reviewed}. Hours, fees and permit rules change, so confirm them before you travel.
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-6">
          {plan.sources.map(({ title, url }) => (
            <li key={url}>
              <a href={url} target="_blank" rel="noopener noreferrer" className="text-emerald-300 underline">{title}</a>
            </li>
          ))}
        </ul>
      </details>

      <div className="flex flex-wrap justify-center gap-4">
        <button
          className={button}
          onClick={() => downloadFile(JSON.stringify(plan, null, 2), "itinerary.json", "application/json")}
        >
          <Download size={18} /> Download JSON
        </button>
        <button className={button} onClick={() => downloadFile(planToCSV(plan), "itinerary.csv", "text/csv")}>
          <Download size={18} /> Download CSV
        </button>
        <button className={button} onClick={() => shareOnWhatsApp(plan)}>
          <Share2 size={18} /> Share on WhatsApp
        </button>
        <button className={button} onClick={onReset}>
          <Compass size={18} /> Plan another trip
        </button>
      </div>
    </div>
  );
};

export default TripPlanResults;
