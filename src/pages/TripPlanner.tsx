import Navbar from "@/components/Navbar";
import TripPlanResults from "@/components/TripPlanResults";
import heroImage from "@/assets/hero-main.jpg";
import { motion } from "framer-motion";
import { useRef, useState } from "react";
import {
  MapPin,
  Calendar,
  CalendarDays,
  Compass,
  ArrowDown,
  Loader2,
  Users,
  Wallet,
} from "lucide-react";
import { planTrip, type TravelStyle, type TripPlan } from "@/lib/tripPlannerAPI";

const localISODate = (date: Date) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");

const fieldClass =
  "w-full px-5 py-3.5 rounded-xl border-2 border-slate-200 bg-white/50 text-slate-900 font-medium outline-none transition-all duration-300 hover:border-emerald-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200";

const TripPlanner = () => {
  const [startDate, setStartDate] = useState("");
  const [days, setDays] = useState("");
  const [budget, setBudget] = useState("");
  const [members, setMembers] = useState("2");
  const [travelType, setTravelType] = useState<TravelStyle>("family");
  const [indianCitizens, setIndianCitizens] = useState(true);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [plan, setPlan] = useState<TripPlan | null>(null);
  const formRef = useRef<HTMLElement>(null);

  const generatePlan = async () => {
    setError("");
    setPlan(null);
    if (!startDate || !days || !budget || !members) {
      setError("Fill in the start date, days, budget and number of members.");
      return;
    }
    setLoading(true);
    try {
      setPlan(
        await planTrip({
          destination: "Sikkim",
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

  // Animation variants for reusable animations
  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1,
        delayChildren: 0.2,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.6, ease: "easeOut" as const },
    },
  };

  const slideUpVariants = {
    hidden: { opacity: 0, y: 40 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.8, ease: "easeOut" as const },
    },
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-sky-50 to-slate-100">
      <Navbar />

      {/* ============ ENHANCED HERO SECTION ============ */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden">
        {/* Background Image with Parallax Effect */}
        <motion.div
          initial={{ scale: 1.1 }}
          animate={{ scale: 1 }}
          transition={{ duration: 0.8 }}
          className="absolute inset-0"
        >
          <img
            src={heroImage}
            alt="Himalayan Mountains"
            className="absolute inset-0 w-full h-full object-cover will-change-transform"
          />
        </motion.div>

        {/* Multi-layer Gradient Overlay for Better Text Readability */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/40 to-black/60" />

        {/* Animated Accent Elements */}
        <div className="absolute top-20 right-10 w-40 h-40 bg-teal-400/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-20 left-10 w-56 h-56 bg-emerald-400/10 rounded-full blur-3xl animate-pulse delay-1000" />

        {/* Main Hero Content */}
        <motion.div
          variants={slideUpVariants}
          initial="hidden"
          animate="visible"
          className="relative z-10 text-center max-w-4xl px-6 space-y-6"
        >
          {/* Floating Badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/20 backdrop-blur-md border border-emerald-400/30"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <p className="tracking-widest text-xs font-semibold text-emerald-300">
              SIKKIM TRIP PLANNER
            </p>
          </motion.div>

          {/* Main Heading with Elegant Typography */}
          <h1 className="text-5xl md:text-7xl font-serif font-bold text-white leading-tight drop-shadow-lg">
            Design Your Perfect
            <br />
            <span className="bg-gradient-to-r from-emerald-300 via-teal-300 to-cyan-300 bg-clip-text text-transparent">
              Himalayan Journey
            </span>
          </h1>

          {/* Subtitle */}
          <p className="text-lg md:text-xl text-white/90 max-w-2xl mx-auto leading-relaxed drop-shadow-md">
            Day-by-day plans built around real road times, opening days, permits
            and your budget.
          </p>

          {/* CTA Button Group */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="flex flex-col sm:flex-row gap-4 justify-center pt-4"
          >
            <button
              onClick={() => formRef.current?.scrollIntoView({ behavior: "smooth" })}
              className="group relative px-8 py-4 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-semibold overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105">
              <span className="relative z-10 flex items-center gap-2">
                Start Planning
                <ArrowDown className="group-hover:translate-y-1 transition-transform" size={18} />
              </span>
              <div className="absolute inset-0 bg-gradient-to-r from-teal-600 to-cyan-600 opacity-0 group-hover:opacity-100 transition-opacity" />
            </button>
          </motion.div>
        </motion.div>

        {/* Scroll Indicator Animation */}
        <motion.div
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="absolute bottom-8 left-1/2 transform -translate-x-1/2 z-10"
        >
          <ArrowDown className="text-white/70" size={24} />
        </motion.div>
      </section>

      {/* ============ ENHANCED PLANNER CARD SECTION ============ */}
      <section ref={formRef} className="relative -mt-20 z-20 px-4 sm:px-6 pb-20">
        <motion.div
          initial={{ opacity: 0, y: 40 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.7 }}
          className="max-w-5xl mx-auto"
        >
          {/* Glassmorphism Card */}
          <div className="rounded-3xl bg-white/80 backdrop-blur-2xl border border-white/20 shadow-2xl p-8 md:p-12 relative overflow-hidden">
            {/* Gradient Background Elements */}
            <div className="absolute -top-20 -right-20 w-64 h-64 bg-gradient-to-br from-emerald-200 to-transparent rounded-full blur-3xl opacity-40" />
            <div className="absolute -bottom-20 -left-20 w-64 h-64 bg-gradient-to-tr from-cyan-200 to-transparent rounded-full blur-3xl opacity-40" />

            {/* Content */}
            <div className="relative z-10">
              {/* Header */}
              <div className="text-center mb-10">
                <h2 className="text-4xl md:text-5xl font-serif font-bold text-slate-900 mb-3">
                  Smart Trip Planner
                </h2>
                <p className="text-slate-600">
                  Fill in your preferences and we will plan each day
                </p>
              </div>

              {/* Form Grid */}
              <motion.div
                variants={containerVariants}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true }}
                className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10 mb-10"
              >
                <motion.div variants={itemVariants}>
                  <label htmlFor="destination" className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                    <MapPin size={18} className="text-emerald-600" />
                    Destination
                  </label>
                  <select id="destination" className={fieldClass}>
                    <option>Sikkim</option>
                  </select>
                </motion.div>

                <motion.div variants={itemVariants}>
                  <label htmlFor="start-date" className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                    <CalendarDays size={18} className="text-sky-600" />
                    Start Date
                  </label>
                  <input
                    id="start-date"
                    type="date"
                    min={localISODate(new Date())}
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className={fieldClass}
                  />
                </motion.div>

                <motion.div variants={itemVariants}>
                  <label htmlFor="days" className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                    <Calendar size={18} className="text-teal-600" />
                    Number of Days (up to 10)
                  </label>
                  <input
                    id="days"
                    type="number"
                    min={1}
                    max={10}
                    value={days}
                    onChange={(e) => setDays(e.target.value)}
                    placeholder="e.g. 5"
                    className={fieldClass}
                  />
                </motion.div>

                <motion.div variants={itemVariants}>
                  <label htmlFor="budget" className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                    <Wallet size={18} className="text-amber-600" />
                    Total Budget for the Group (₹)
                  </label>
                  <input
                    id="budget"
                    type="number"
                    min={1}
                    value={budget}
                    onChange={(e) => setBudget(e.target.value)}
                    placeholder="e.g. 40000"
                    className={fieldClass}
                  />
                </motion.div>

                <motion.div variants={itemVariants}>
                  <label htmlFor="members" className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                    <Users size={18} className="text-purple-600" />
                    Number of Members
                  </label>
                  <input
                    id="members"
                    type="number"
                    min={1}
                    max={20}
                    value={members}
                    onChange={(e) => setMembers(e.target.value)}
                    placeholder="2"
                    className={fieldClass}
                  />
                </motion.div>

                {/* Travel Style Input */}
                <motion.div variants={itemVariants}>
                  <label htmlFor="travel-style" className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                    <Compass size={18} className="text-rose-600" />
                    Travel Style
                  </label>
                  <div className="relative group">
                    <select
                      id="travel-style"
                      value={travelType}
                      onChange={(e) => setTravelType(e.target.value as TravelStyle)}
                      className="w-full px-5 py-3.5 rounded-xl border-2 border-slate-200 bg-white/50 text-slate-900 font-medium outline-none transition-all duration-300 group-hover:border-rose-300 focus:border-rose-500 focus:ring-2 focus:ring-rose-200 appearance-none cursor-pointer"
                    >
                      <option value="budget">Budget</option>
                      <option value="family">Family</option>
                      <option value="adventure">Adventure</option>
                      <option value="honeymoon">Honeymoon</option>
                    </select>
                    <Compass className="absolute right-4 top-3.5 text-slate-400 pointer-events-none" size={20} />
                  </div>
                </motion.div>
              </motion.div>

              <label className="mb-8 flex items-center justify-center gap-3 text-slate-700">
                <input
                  type="checkbox"
                  checked={indianCitizens}
                  onChange={(e) => setIndianCitizens(e.target.checked)}
                  className="h-5 w-5 accent-emerald-600"
                />
                Everyone in the group is an Indian citizen (this affects permits)
              </label>

              {/* Error Message */}
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm font-medium flex items-center gap-2"
                >
                  <span className="w-2 h-2 rounded-full bg-red-500" />
                  {error}
                </motion.div>
              )}

              {/* Submit Button */}
              <div className="text-center">
                <motion.button
                  onClick={generatePlan}
                  disabled={loading}
                  whileHover={{ scale: loading ? 1 : 1.02 }}
                  whileTap={{ scale: loading ? 1 : 0.98 }}
                  className="relative px-10 py-4 rounded-full font-bold text-lg text-white overflow-hidden shadow-xl transition-all duration-300 disabled:opacity-70 group"
                >
                  {/* Gradient Background */}
                  <div className="absolute inset-0 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 transition-all duration-300 group-hover:scale-105 group-disabled:scale-100" />

                  {/* Shine Effect */}
                  <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent translate-x-[-100%] group-hover:translate-x-[100%] transition-transform duration-500" />

                  {/* Button Content */}
                  <span className="relative flex items-center justify-center gap-2">
                    {loading ? (
                      <>
                        <Loader2 size={20} className="animate-spin" />
                        Planning your trip...
                      </>
                    ) : (
                      <>
                        Generate Trip Plan
                        <ArrowDown size={18} className="group-hover:translate-y-1 transition-transform" />
                      </>
                    )}
                  </span>
                </motion.button>
              </div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* ============ ITINERARY RESULTS SECTION ============ */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 py-20">
        {plan && <TripPlanResults plan={plan} onReset={() => setPlan(null)} />}

        {/* Empty State */}
        {!plan && !loading && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="rounded-2xl border-2 border-dashed border-slate-300 p-12 md:p-16 text-center"
          >
            <Compass className="mx-auto mb-4 text-slate-400" size={48} />
            <p className="text-lg text-slate-600 font-medium">
              Your itinerary will appear here
            </p>
            <p className="text-slate-500 mt-2">
              Fill out the form above and click "Generate Trip Plan" to begin
            </p>
          </motion.div>
        )}
      </section>
    </div>
  );
};

export default TripPlanner;
