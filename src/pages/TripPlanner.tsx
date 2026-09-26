import Navbar from "@/components/Navbar";
import { motion } from "framer-motion";
import { useState } from "react";
import {
  MapPin,
  Calendar,
  DollarSign,
  Compass,
  ArrowDown,
  Loader2,
  CheckCircle2,
  MapPinned,
  Home,
  TrendingUp,
  Download,
  Share2,
} from "lucide-react";
import tripPlannerAPI from "@/lib/tripPlannerAPI";

const TripPlanner = () => {
  const [destination, setDestination] = useState("Sikkim");
  const [days, setDays] = useState("");
  const [budget, setBudget] = useState("");
  const [members, setMembers] = useState(1);
  const [travelType, setTravelType] = useState("family");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [plan, setPlan] = useState<any>(null);

  const generatePlan = async () => {
    setLoading(true);
    setError("");
    setPlan(null);

    try {
      const result = await tripPlannerAPI.planTrip({
        destination,
        days,
        budget,
        members,
        travel_style: travelType as "budget" | "family" | "adventure" | "honeymoon",
      });

      if (!result.success) {
        throw new Error(result.error || "Failed to generate itinerary");
      }

      setPlan(result.data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleExportJSON = () => {
    if (plan) {
      tripPlannerAPI.exportItineraryAsJSON(plan);
    }
  };

  const handleExportCSV = () => {
    if (plan) {
      tripPlannerAPI.exportItineraryAsCSV(plan);
    }
  };

  const handleShareWhatsApp = () => {
    if (plan) {
      tripPlannerAPI.shareViWhatsApp(plan);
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
      transition: { duration: 0.6, ease: "easeOut" },
    },
  };

  const slideUpVariants = {
    hidden: { opacity: 0, y: 40 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: 0.8, ease: "easeOut" },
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
            src="/hero-mountains.jpg"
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
              AI-POWERED TRAVEL PLANNER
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
            Personalized itineraries crafted with AI intelligence, comfort, and
            unforgettable exploration.
          </p>

          {/* CTA Button Group */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="flex flex-col sm:flex-row gap-4 justify-center pt-4"
          >
            <button className="group relative px-8 py-4 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 text-white font-semibold overflow-hidden shadow-xl hover:shadow-2xl transition-all duration-300 hover:scale-105">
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
      <section className="relative -mt-20 z-20 px-4 sm:px-6 pb-20">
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
                  Fill in your preferences and let AI craft your perfect journey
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
                {/* Destination Input */}
                <motion.div variants={itemVariants}>
                  <label className="block text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                    <MapPin size={18} className="text-emerald-600" />
                    Destination
                  </label>
                  <div className="relative group">
                    <input
                      type="text"
                      value={destination}
                      onChange={(e) => setDestination(e.target.value)}
                      placeholder="e.g., Sikkim, Goa, Kerala"
                      className="w-full px-5 py-3.5 rounded-xl border-2 border-slate-200 bg-white/50 text-slate-900 font-medium outline-none transition-all duration-300 group-hover:border-emerald-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-200"
                    />
                  </div>
                </motion.div>

                {/* Days Input */}
                <motion.div variants={itemVariants}>
                  <label className="block text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                    <Calendar size={18} className="text-teal-600" />
                    Number of Days
                  </label>
                  <div className="relative group">
                    <input
                      type="number"
                      min={1}
                      value={days}
                      onChange={(e) => setDays(+e.target.value)}
                      className="w-full px-5 py-3.5 rounded-xl border-2 border-slate-200 bg-white/50 text-slate-900 font-medium outline-none transition-all duration-300 group-hover:border-teal-300 focus:border-teal-500 focus:ring-2 focus:ring-teal-200"
                      placeholder="Enter number of days"
                    />
                  </div>
                </motion.div>

                {/* Budget Input */}
                <motion.div variants={itemVariants}>
                  <label className="block text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                    <DollarSign size={18} className="text-amber-600" />
                    Budget (₹)
                  </label>
                  <div className="relative group">
                    <input
                      type="number"
                      value={budget}
                      onChange={(e) => setBudget(+e.target.value)}
                      className="w-full px-5 py-3.5 rounded-xl border-2 border-slate-200 bg-white/50 text-slate-900 font-medium outline-none transition-all duration-300 group-hover:border-amber-300 focus:border-amber-500 focus:ring-2 focus:ring-amber-200"
                      placeholder="Enter your budget (₹)"
                    />
                  </div>
                </motion.div>

                {/* Number of Members Input */}
                <motion.div variants={itemVariants}>
                  <label className="block text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                    <MapPinned size={18} className="text-purple-600" />
                    Number of Members
                  </label>
                  <div className="relative group">
                    <input
                      type="number"
                      min={1}
                      value={members}
                      onChange={(e) => setMembers(+e.target.value)}
                      className="w-full px-5 py-3.5 rounded-xl border-2 border-slate-200 bg-white/50 text-slate-900 font-medium outline-none transition-all duration-300 group-hover:border-purple-300 focus:border-purple-500 focus:ring-2 focus:ring-purple-200"
                      placeholder="1"
                    />
                  </div>
                </motion.div>

                {/* Travel Style Input */}
                <motion.div variants={itemVariants}>
                  <label className="block text-sm font-semibold text-slate-700 mb-3 flex items-center gap-2">
                    <Compass size={18} className="text-rose-600" />
                    Travel Style
                  </label>
                  <div className="relative group">
                    <select
                      value={travelType}
                      onChange={(e) => setTravelType(e.target.value)}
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
                        Generating Your Perfect Plan...
                      </>
                    ) : (
                      <>
                        Generate AI Trip Plan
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
        {plan?.plan && (
          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="space-y-8"
          >
            {/* Results Header */}
            <div className="text-center mb-12">
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-50 border border-emerald-200 mb-4"
              >
                <CheckCircle2 size={18} className="text-emerald-600" />
                <p className="text-emerald-700 font-semibold">Plan Generated Successfully</p>
              </motion.div>
              <h2 className="text-4xl md:text-5xl font-serif font-bold text-slate-900 mb-6">
                Your Personalized Itinerary
              </h2>

              {/* Trip Stats */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
                <div className="rounded-lg bg-gradient-to-br from-emerald-50 to-teal-50 p-4 border border-emerald-200">
                  <p className="text-slate-600 text-sm font-semibold">Total Places</p>
                  <p className="text-2xl font-bold text-emerald-600">{plan.total_places}</p>
                </div>
                <div className="rounded-lg bg-gradient-to-br from-teal-50 to-cyan-50 p-4 border border-teal-200">
                  <p className="text-slate-600 text-sm font-semibold">Total Distance</p>
                  <p className="text-2xl font-bold text-teal-600">{plan.total_distance_km.toFixed(1)} km</p>
                </div>
                <div className="rounded-lg bg-gradient-to-br from-amber-50 to-orange-50 p-4 border border-amber-200">
                  <p className="text-slate-600 text-sm font-semibold">Geocoded</p>
                  <p className="text-2xl font-bold text-amber-600">{plan.successfully_geocoded}/{plan.total_places}</p>
                </div>
                <div className="rounded-lg bg-gradient-to-br from-rose-50 to-pink-50 p-4 border border-rose-200">
                  <p className="text-slate-600 text-sm font-semibold">Method</p>
                  <p className="text-sm font-bold text-rose-600">Smart Clustering</p>
                </div>
              </div>
            </div>

            {/* Itinerary Cards */}
            {Object.entries(plan.plan).map(([day, activities]: any, index: number) => (
              <motion.div
                key={day}
                variants={itemVariants}
                className="group rounded-2xl bg-gradient-to-br from-white to-slate-50/50 backdrop-blur border border-slate-200/50 p-8 md:p-10 shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden relative"
              >
                {/* Accent Background */}
                <div className="absolute -top-10 -right-10 w-40 h-40 bg-gradient-to-br from-emerald-100 to-transparent rounded-full blur-2xl opacity-0 group-hover:opacity-100 transition-opacity duration-300" />

                <div className="relative z-10 space-y-6">
                  {/* Day Header */}
                  <div className="flex items-center gap-3 pb-6 border-b border-slate-200">
                    <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-gradient-to-br from-emerald-400 to-teal-500 text-white font-bold">
                      {String(index + 1).padStart(2, "0")}
                    </div>
                    <h3 className="text-2xl font-semibold text-slate-900">{day}</h3>
                    <span className="ml-auto text-sm font-semibold text-slate-600 bg-slate-100 rounded-full px-3 py-1">
                      {activities.length} places
                    </span>
                  </div>

                  {/* Activities List */}
                  <div className="space-y-5">
                    {activities.map((activity: any, idx: number) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-slate-50/50 border border-slate-200 p-5 hover:bg-slate-100/50 transition-colors"
                      >
                        {/* Activity Header */}
                        <div className="flex items-start justify-between mb-3">
                          <h4 className="text-lg font-semibold text-slate-900">{activity.destination}</h4>
                          <span className="text-sm font-medium text-teal-600 bg-teal-50 rounded-full px-3 py-1">
                            {activity.timing}
                          </span>
                        </div>

                        {/* Activity Description */}
                        <p className="text-slate-700 mb-4 leading-relaxed">{activity.description}</p>

                        {/* Activity Meta */}
                        <div className="flex flex-wrap gap-4 text-sm">
                          <div className="flex items-center gap-2">
                            <Home size={16} className="text-amber-600" />
                            <span className="text-slate-700">{activity.stay}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <TrendingUp size={16} className="text-rose-600" />
                            <span className="font-semibold text-slate-900">{activity.estimated_cost}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </motion.div>
            ))}

            {/* Travel Tips Section */}
            {plan.travel_tips && (
              <motion.div
                variants={itemVariants}
                className="rounded-2xl bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200 p-8 md:p-10"
              >
                <h3 className="text-2xl font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <span className="text-2xl">💡</span>
                  Travel Tips & Guidance
                </h3>
                <p className="text-slate-700 leading-relaxed">{plan.travel_tips}</p>
              </motion.div>
            )}

            {/* Failed Places Warning (if any) */}
            {plan.failed_places && plan.failed_places.length > 0 && (
              <motion.div
                variants={itemVariants}
                className="rounded-2xl bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 p-8"
              >
                <h3 className="text-lg font-bold text-amber-900 mb-3 flex items-center gap-2">
                  ⚠️ Places Not Geocoded
                </h3>
                <p className="text-amber-800 mb-3">
                  Couldn't find exact coordinates for these places:
                </p>
                <div className="flex flex-wrap gap-2">
                  {plan.failed_places.map((place: string, idx: number) => (
                    <span
                      key={idx}
                      className="px-3 py-1 rounded-full bg-amber-100 text-amber-700 text-sm font-medium"
                    >
                      {place}
                    </span>
                  ))}
                </div>
              </motion.div>
            )}

            {/* Action Buttons */}
            <motion.div
              variants={itemVariants}
              className="flex flex-wrap gap-4 justify-center pt-8"
            >
              <button
                onClick={handleExportJSON}
                className="flex items-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-blue-500 to-blue-600 text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
              >
                <Download size={18} />
                Download as JSON
              </button>
              <button
                onClick={handleExportCSV}
                className="flex items-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-green-500 to-green-600 text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
              >
                <Download size={18} />
                Download as CSV
              </button>
              <button
                onClick={handleShareWhatsApp}
                className="flex items-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
              >
                <Share2 size={18} />
                Share on WhatsApp
              </button>
              <button
                onClick={() => setPlan(null)}
                className="flex items-center gap-2 px-6 py-3 rounded-lg bg-gradient-to-r from-slate-500 to-slate-600 text-white font-semibold shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
              >
                <Compass size={18} />
                Plan Another Trip
              </button>
            </motion.div>
          </motion.div>
        )}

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
              Your AI-generated itinerary will appear here
            </p>
            <p className="text-slate-500 mt-2">
              Fill out the form above and click "Generate AI Trip Plan" to begin
            </p>
          </motion.div>
        )}
      </section>
    </div>
  );
};

export default TripPlanner;
