import PageHero from "@/components/PageHero";
import PageLayout from "@/components/PageLayout";
import TripPlanResults from "@/components/TripPlanResults";
import heroImage from "@/assets/hero-main.jpg";
import { motion } from "framer-motion";
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowDown, ArrowRight, Heart, Loader2, Minus, Mountain, PiggyBank, Plus, Users } from "lucide-react";
import { useSlow } from "@/hooks/use-slow";
import { DESTINATIONS, formatRupees, planTrip, type TravelStyle, type TripPlan } from "@/lib/tripPlannerAPI";

const MAX_DAYS = 10;
const MAX_MEMBERS = 20;
const BUDGET_PICKS = [15000, 25000, 40000, 75000];

const STYLES: { value: TravelStyle; label: string; hint: string; icon: typeof Users }[] = [
  { value: "budget", label: "Budget", hint: "Spend less", icon: PiggyBank },
  { value: "family", label: "Family", hint: "Kid-friendly", icon: Users },
  { value: "adventure", label: "Adventure", hint: "Longer days", icon: Mountain },
  { value: "honeymoon", label: "Honeymoon", hint: "Nicer stays", icon: Heart },
];

const localISODate = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");

const choice = "border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-300";
const chosen = "border-emerald-300 bg-emerald-400/20 text-white";
const notChosen = "border-white/20 bg-white/5 text-slate-200 hover:border-white/40 hover:bg-white/10";

interface StepperProps {
  id: string;
  label: ReactNode;
  value: string;
  max: number;
  onChange: (value: string) => void;
}

const Stepper = ({ id, label, value, max, onChange }: StepperProps) => {
  const step = (change: number) => onChange(String(Math.min(max, Math.max(1, (Number(value) || 0) + change))));
  const button = "grid w-14 shrink-0 place-items-center text-slate-200 hover:bg-white/10 disabled:opacity-30";
  return (
    <div>
      <label htmlFor={id} className="field-label">{label}</label>
      <div className="flex h-14 overflow-hidden rounded-xl border border-white/20 bg-white/10 focus-within:border-emerald-300 focus-within:ring-2 focus-within:ring-emerald-300/40">
        <button type="button" className={button} onClick={() => step(-1)} disabled={Number(value) <= 1} aria-label={`Decrease ${id}`}>
          <Minus size={18} />
        </button>
        <input
          id={id}
          type="number"
          min={1}
          max={max}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full min-w-0 bg-transparent text-center text-lg font-semibold text-white outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        />
        <button type="button" className={button} onClick={() => step(1)} disabled={Number(value) >= max} aria-label={`Increase ${id}`}>
          <Plus size={18} />
        </button>
      </div>
    </div>
  );
};

const TripPlanner = () => {
  // The state is in the address, so links from the state pages can choose it
  const [params, setParams] = useSearchParams();
  const destination = DESTINATIONS.find(({ id }) => id === params.get("state")) ?? DESTINATIONS[0];
  const [startDate, setStartDate] = useState("");
  const [days, setDays] = useState("4");
  const [budget, setBudget] = useState("");
  const [members, setMembers] = useState("2");
  const [travelType, setTravelType] = useState<TravelStyle>("family");
  const [indianCitizens, setIndianCitizens] = useState(true);

  const [loading, setLoading] = useState(false);
  const slow = useSlow(loading);
  const [error, setError] = useState("");
  const [plan, setPlan] = useState<TripPlan | null>(null);
  const formRef = useRef<HTMLElement>(null);
  const resultsRef = useRef<HTMLElement>(null);

  const scrollToForm = () => formRef.current?.scrollIntoView({ behavior: "smooth" });

  useEffect(() => {
    if (plan) resultsRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [plan]);

  const generatePlan = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    setPlan(null);
    if (!startDate || !days || !budget || !members) {
      setError("Fill in the start date, days, budget and number of people.");
      return;
    }
    setLoading(true);
    try {
      setPlan(
        await planTrip({
          destination: destination.name,
          days: Number(days),
          budget: Number(budget),
          members: Number(members),
          travel_style: travelType,
          start_date: startDate,
          indian_citizens: indianCitizens,
        }),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not build a plan. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <PageLayout image={heroImage}>
      <PageHero
        title={
          <>
            Plan your trip
            <br />
            <span className="text-emerald-300">through {destination.name}</span>
          </>
        }
        text="Day-by-day plans built around real road times, opening days, permits and your budget."
      >
        <button onClick={scrollToForm} className="btn-primary group">
          Start planning
          <ArrowDown className="transition-transform group-hover:translate-y-1" size={18} />
        </button>
      </PageHero>

      <section ref={formRef} className="scroll-mt-24 px-4 pb-20 sm:px-6">
        <motion.form
          noValidate
          onSubmit={generatePlan}
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mx-auto max-w-4xl glass-card space-y-8 p-6 md:p-10"
        >
          <h2 className="font-serif text-3xl font-bold md:text-4xl">Tell us about your trip</h2>

          <fieldset>
            <legend className="field-label">Where to?</legend>
            <div className="grid gap-3 sm:grid-cols-2">
              {DESTINATIONS.map(({ id, name, startTown }) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    setParams({ state: id }, { replace: true });
                    setPlan(null);
                  }}
                  aria-pressed={destination.id === id}
                  className={`rounded-2xl p-4 text-left ${choice} ${destination.id === id ? chosen : notChosen}`}
                >
                  <span className="block font-semibold">{name}</span>
                  <span className="block text-sm text-slate-300">Starts and ends in {startTown}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <div className="grid gap-6 md:grid-cols-3">
            <div>
              <label htmlFor="start-date" className="field-label">Start date</label>
              <input
                id="start-date"
                type="date"
                min={localISODate(new Date())}
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="field [color-scheme:dark]"
              />
            </div>
            <Stepper id="days" label={`Days (up to ${MAX_DAYS})`} value={days} max={MAX_DAYS} onChange={setDays} />
            <Stepper id="people" label="People" value={members} max={MAX_MEMBERS} onChange={setMembers} />
          </div>

          <div>
            <label htmlFor="budget" className="field-label">Total budget for the group</label>
            <div className="flex flex-col gap-3 md:flex-row md:items-center">
              <div className="relative md:w-64">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-lg text-slate-300">₹</span>
                <input
                  id="budget"
                  type="number"
                  min={1}
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  placeholder="40000"
                  className="field pl-9"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {BUDGET_PICKS.map((amount) => (
                  <button
                    key={amount}
                    type="button"
                    onClick={() => setBudget(String(amount))}
                    aria-pressed={budget === String(amount)}
                    className={`rounded-full px-4 py-2 text-sm font-medium ${choice} ${budget === String(amount) ? chosen : notChosen}`}
                  >
                    {formatRupees(amount)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <fieldset>
            <legend className="field-label">Travel style</legend>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              {STYLES.map(({ value, label, hint, icon: Icon }) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setTravelType(value)}
                  aria-pressed={travelType === value}
                  className={`rounded-2xl p-4 text-left ${choice} ${travelType === value ? chosen : notChosen}`}
                >
                  <Icon size={22} className={travelType === value ? "text-emerald-300" : "text-slate-300"} />
                  <span className="mt-3 block font-semibold">{label}</span>
                  <span className="block text-sm text-slate-300">{hint}</span>
                </button>
              ))}
            </div>
          </fieldset>

          <label className="flex items-center gap-3 text-slate-200">
            <input
              type="checkbox"
              checked={indianCitizens}
              onChange={(e) => setIndianCitizens(e.target.checked)}
              className="h-5 w-5 shrink-0 accent-emerald-400"
            />
            Everyone in the group is an Indian citizen (this affects permits)
          </label>

          {error && (
            <p role="alert" className="rounded-xl border border-red-400/50 bg-red-950/70 p-4 font-medium text-red-100">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="group flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 py-4 text-lg font-bold text-slate-950 transition-colors hover:bg-emerald-300 disabled:opacity-70"
          >
            {loading ? (
              <>
                <Loader2 size={20} className="animate-spin" /> {slow ? "Still working, this can take a minute..." : "Checking roads, opening days and permits..."}
              </>
            ) : (
              <>
                Generate trip plan
                <ArrowRight size={20} className="transition-transform group-hover:translate-x-1" />
              </>
            )}
          </button>
        </motion.form>
      </section>

      {plan && (
        <section ref={resultsRef} className="mx-auto max-w-4xl scroll-mt-24 px-4 pb-28 sm:px-6">
          <TripPlanResults
            plan={plan}
            onReset={() => {
              setPlan(null);
              scrollToForm();
            }}
          />
        </section>
      )}
    </PageLayout>
  );
};

export default TripPlanner;
