import { useState } from "react";
import { motion } from "framer-motion";
import { AlertCircle } from "lucide-react";

import gangtok from "@/assets/gangtok.jpg";
import tsomgoLake from "@/assets/tsomgo-lake.jpg";
import yumthangValley from "@/assets/yumthang-valley.jpg";
import manali from "@/assets/manali.jpg";
import spitiValley from "@/assets/spiti-valley.jpg";
import dharamshala from "@/assets/dharamshala.jpg";

type Props = {
  stateName: string;
  locations: { id: string; name: string }[];
};

interface PredictionData {
  destination: string;
  date: string;
  crowd_level: string;
  crowd_emoji: string;
  weather: string;
  avg_temp: number;
  recommendation: string;
  travel_tips: string;
}

const locationBg: Record<string, string> = {
  Gangtok: gangtok,
  "Tsomgo Lake": tsomgoLake,
  "Yumthang Valley": yumthangValley,
  Manali: manali,
  "Spiti Valley": spitiValley,
  Dharamshala: dharamshala,
};

const sikkimAllSpots = [
  { id: "gangtok", name: "Gangtok" },
  { id: "tsomgo-lake", name: "Tsomgo Lake" },
  { id: "nathula-pass", name: "Nathula Pass" },
  { id: "pelling", name: "Pelling" },
  { id: "yuksom", name: "Yuksom" },
  { id: "ravangla", name: "Ravangla" },
  { id: "namchi", name: "Namchi" },
  { id: "lachung", name: "Lachung" },
  { id: "lachen", name: "Lachen" },
  { id: "rumtek-monastery", name: "Rumtek Monastery" },
  { id: "zuluk", name: "Zuluk" }
];

const FluxPrediction = ({ stateName, locations }: Props) => {

  const predictionSpots = stateName === "Sikkim" ? sikkimAllSpots : locations;

  const [spot, setSpot] = useState(predictionSpots[0]?.name || "");
  const [travelDate, setTravelDate] = useState("");
  const [prediction, setPrediction] = useState<PredictionData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const generatePrediction = async () => {
    if (!spot || !travelDate) {
      setError("Please select both destination and date");
      return;
    }

    setLoading(true);
    setError("");
    setPrediction(null);

    try {
      const response = await fetch("http://127.0.0.1:5000/predict", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          destination: spot,
          date: travelDate,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to generate prediction");
      }

      const data: PredictionData = await response.json();
      console.log("Prediction Result:", data);
      setPrediction(data);

    } catch (error) {
      console.error("Prediction error:", error);
      setError("Unable to generate prediction. Please try again.");
    }

    setLoading(false);
  };

  // Get color based on crowd level
  const getCrowdColor = () => {
    if (!prediction) return "rgb(255 255 255)";
    switch (prediction.crowd_level) {
      case "Low":
        return "#60A5FA"; // blue-400
      case "Medium":
        return "#FBBF24"; // amber-400
      case "High":
        return "#F87171"; // red-400
      default:
        return "rgb(255 255 255)";
    }
  };

  const crowdColor = getCrowdColor();

  return (
    <section className="relative min-h-[1000px] py-32 overflow-hidden">

      <motion.div
        key={spot}
        initial={{ scale: 1.12, opacity: 0 }}
        animate={{ scale: 1.05, opacity: 0.8 }}
        transition={{ duration: 1.4 }}
        className="absolute inset-0"
      >
        <img
          src={locationBg[spot] || gangtok}
          className="w-full h-full object-cover brightness-110 contrast-110"
        />
      </motion.div>

      <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-black/50 to-black/80" />

      <div className="container mx-auto px-4 relative z-10">

        <div className="text-center mb-24">
          <span className="text-accent tracking-[0.4em] uppercase text-xs font-semibold">
            🔮 AI Navigation
          </span>

          <h2 className="font-serif text-5xl md:text-6xl font-bold mt-4 text-white">
            Flux Crowd Predictor
          </h2>

          <p className="text-white/80 mt-5 max-w-2xl mx-auto text-lg">
            Predict travel density, weather, and get AI-powered recommendations across {stateName}.
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8 flex items-center gap-3 p-4 rounded-2xl bg-red-500/20 border border-red-400/40 text-red-200"
          >
            <AlertCircle size={20} />
            <span>{error}</span>
          </motion.div>
        )}

        {/* Input & Result Grid */}
        <div className="backdrop-blur-3xl bg-white/8 border border-white/15 rounded-3xl p-8 md:p-12 shadow-[0_25px_150px_rgba(0,0,0,0.5)]">

          <div className="grid md:grid-cols-2 gap-12">

            {/* LEFT SIDE - INPUTS */}
            <div className="space-y-8 text-white">
              <div>
                <label className="text-xs tracking-[0.35em] text-accent uppercase font-semibold block mb-4">
                  📍 Destination
                </label>
                <select
                  value={spot}
                  onChange={(e) => setSpot(e.target.value)}
                  className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-lg outline-none focus:border-accent focus:bg-white/10 transition-all"
                >
                  {predictionSpots.map((loc) => (
                    <option key={loc.id} className="bg-neutral-900 text-white">
                      {loc.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs tracking-[0.35em] text-accent uppercase font-semibold block mb-4">
                  📅 Travel Date
                </label>
                <input
                  type="date"
                  value={travelDate}
                  onChange={(e) => setTravelDate(e.target.value)}
                  className="w-full px-4 py-3 bg-white/5 border border-white/20 rounded-xl text-lg outline-none focus:border-accent focus:bg-white/10 transition-all"
                />
              </div>

              <motion.button
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                disabled={!spot || !travelDate || loading}
                onClick={generatePrediction}
                className="w-full py-4 rounded-xl bg-gradient-to-r from-accent to-orange-400 text-white font-bold tracking-wide shadow-2xl disabled:opacity-40 disabled:cursor-not-allowed transition-all hover:shadow-3xl"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <motion.span animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>⚡</motion.span>
                    Analyzing...
                  </span>
                ) : (
                  "Generate Prediction"
                )}
              </motion.button>
            </div>

            {/* RIGHT SIDE - RESULTS */}
            <div className="flex flex-col justify-center">
              {!prediction && !loading && (
                <div className="text-center text-white/60">
                  <p className="text-lg">Select destination and date to begin</p>
                </div>
              )}

              {loading && (
                <div className="text-center text-white">
                  <motion.div animate={{ scale: [1, 1.1, 1] }} transition={{ repeat: Infinity, duration: 1 }} className="text-6xl mb-4">
                    🔮
                  </motion.div>
                  <p className="text-lg font-semibold">Running AI analysis...</p>
                </div>
              )}

              {prediction && !loading && (
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ duration: 0.5 }}
                  className="space-y-8"
                >
                  {/* Crowd Level Circle */}
                  <div className="flex flex-col items-center">
                    <p className="tracking-[0.3em] text-xs uppercase text-accent mb-6 font-semibold">
                      Crowd Prediction
                    </p>

                    <motion.div
                      animate={{ boxShadow: `0 0 80px ${crowdColor}44` }}
                      className="relative w-64 h-64 rounded-full border-2 flex flex-col items-center justify-center text-center p-6"
                      style={{ borderColor: crowdColor }}
                    >
                      <span className="text-4xl mb-2">{prediction.crowd_emoji}</span>
                      <motion.span
                        key={prediction.crowd_level}
                        initial={{ scale: 0.6, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="text-3xl font-bold"
                        style={{ color: crowdColor }}
                      >
                        {prediction.crowd_level}
                      </motion.span>
                    </motion.div>
                  </div>

                  {/* Weather & Temperature */}
                  <div className="grid grid-cols-2 gap-4 text-white">
                    <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-center">
                      <p className="text-xs text-accent font-semibold mb-2">🌡 Temperature</p>
                      <p className="text-2xl font-bold">{prediction.avg_temp}°C</p>
                    </div>
                    <div className="bg-white/5 border border-white/10 rounded-xl p-4 text-center">
                      <p className="text-xs text-accent font-semibold mb-2">🌤 Weather</p>
                      <p className="text-lg font-semibold">{prediction.weather}</p>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          </div>

          {/* Recommendation & Tips Section */}
          {prediction && !loading && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="mt-12 pt-8 border-t border-white/10 space-y-6"
            >
              <div className="grid md:grid-cols-2 gap-8 text-white">
                {/* Recommendation */}
                <div className="bg-gradient-to-br from-accent/10 to-orange-400/10 border border-accent/20 rounded-2xl p-6">
                  <p className="tracking-[0.3em] text-xs uppercase text-accent font-semibold mb-4">💡 AI Recommendation</p>
                  <p className="text-base leading-relaxed text-white/90">{prediction.recommendation}</p>
                </div>

                {/* Travel Tips */}
                <div className="bg-gradient-to-br from-blue-400/10 to-purple-400/10 border border-blue-400/20 rounded-2xl p-6">
                  <p className="tracking-[0.3em] text-xs uppercase text-blue-300 font-semibold mb-4">✈️ Travel Tips</p>
                  <p className="text-base leading-relaxed text-white/90">{prediction.travel_tips}</p>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
};

export default FluxPrediction;
