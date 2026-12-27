import { useState, type FormEvent } from "react";
import { CloudSun, Loader2, Thermometer } from "lucide-react";
import { useSlow } from "@/hooks/use-slow";
import { API_BASE_URL } from "@/lib/tripPlannerAPI";

interface PredictionData {
  destination: string;
  crowd_level: string;
  weather: string;
  avg_temp: number;
  reason: string;
  area: string;
}

/** The backend knows the same places: SPOTS in crowd_predictor.py. */
const SPOTS: Record<string, string[]> = {
  sikkim: [
    "Gangtok", "Tsomgo Lake", "Nathula Pass", "Pelling", "Yuksom", "Ravangla",
    "Namchi", "Lachung", "Lachen", "Rumtek Monastery", "Zuluk",
  ],
  "himachal-pradesh": ["Manali", "Solang Valley", "Rohtang Pass", "Naggar Castle", "Kasol"],
};

/** Places people will look for, and why they are missing */
const MISSING: Record<string, string> = {
  "himachal-pradesh": "Only places near Manali and Kasol are here. We found no complete monthly numbers for Dharamshala, Spiti or Shimla.",
};

const LEVELS: Record<string, { bars: number; bar: string; text: string }> = {
  Low: { bars: 1, bar: "bg-emerald-400", text: "text-emerald-300" },
  Medium: { bars: 2, bar: "bg-amber-400", text: "text-amber-300" },
  High: { bars: 3, bar: "bg-red-400", text: "text-red-300" },
};

const PredictionSection = ({ stateId }: { stateId: string }) => {
  const spots = SPOTS[stateId];
  const [spot, setSpot] = useState(spots[0]);
  const [travelDate, setTravelDate] = useState("");
  const [prediction, setPrediction] = useState<PredictionData | null>(null);
  const [loading, setLoading] = useState(false);
  const slow = useSlow(loading);
  const [error, setError] = useState("");

  const predict = async (event: FormEvent) => {
    event.preventDefault();
    setPrediction(null);
    setError("");
    if (!travelDate) {
      setError("Choose a travel date.");
      return;
    }
    setLoading(true);
    try {
      const response = await fetch(`${API_BASE_URL}/predict`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ destination: spot, date: travelDate }),
      });
      const body = await response.json();
      if (response.ok) setPrediction(body);
      else setError(body.error || "Something went wrong. Please try again.");
    } catch {
      setError("Can't reach the prediction server. Is the backend running?");
    } finally {
      setLoading(false);
    }
  };

  const level = prediction && LEVELS[prediction.crowd_level];

  return (
    <section id="crowds" className="page-section scroll-mt-24">
      <h2 className="section-title">How busy will it be?</h2>
      <div className="glass-card grid gap-8 p-6 md:grid-cols-2 md:gap-12 md:p-10">
        <form noValidate onSubmit={predict} className="space-y-6">
          <div>
            <label htmlFor="crowd-place" className="field-label">Place</label>
            <select id="crowd-place" value={spot} onChange={(e) => setSpot(e.target.value)} className="field">
              {spots.map((name) => <option key={name} className="bg-slate-900">{name}</option>)}
            </select>
            {MISSING[stateId] && <p className="mt-2 text-sm text-slate-400">{MISSING[stateId]}</p>}
          </div>
          <div>
            <label htmlFor="crowd-date" className="field-label">Travel date</label>
            <input
              id="crowd-date"
              type="date"
              value={travelDate}
              onChange={(e) => setTravelDate(e.target.value)}
              className="field [color-scheme:dark]"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full justify-center">
            {loading ? <><Loader2 size={18} className="animate-spin" /> {slow ? "Waking up the server..." : "Predicting..."}</> : "Predict crowds"}
          </button>
        </form>

        <div className="flex flex-col justify-center" aria-live="polite">
          {error && (
            <p className="rounded-xl border border-red-400/50 bg-red-950/70 p-4 font-medium text-red-100">{error}</p>
          )}
          {!prediction && !error && (
            <p className="text-slate-300">
              Choose a place and a date to see the expected crowd and typical weather.
            </p>
          )}
          {prediction && (
            <div className="space-y-5">
              <div>
                <p className="text-slate-300">Expected crowd at {prediction.destination}</p>
                <p className={`text-5xl font-bold ${level?.text ?? "text-slate-200"}`}>{prediction.crowd_level}</p>
              </div>
              <div className="flex gap-2" aria-hidden="true">
                {[1, 2, 3].map((bar) => (
                  <span key={bar} className={`h-2 flex-1 rounded-full ${level && bar <= level.bars ? level.bar : "bg-white/15"}`} />
                ))}
              </div>
              <p className="flex flex-wrap gap-x-6 gap-y-2 text-slate-200">
                <span className="flex items-center gap-2"><Thermometer size={18} /> {prediction.avg_temp}°C</span>
                <span className="flex items-center gap-2"><CloudSun size={18} /> {prediction.weather}</span>
              </p>
              <p className="text-slate-200">{prediction.reason}</p>
              <p className="text-sm text-slate-400">An estimate for all of {prediction.area}, based on reported visitor numbers.</p>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default PredictionSection;
