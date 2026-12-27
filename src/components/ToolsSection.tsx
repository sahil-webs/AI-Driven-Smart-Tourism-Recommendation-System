import { Link } from "react-router-dom";
import { Route, Users } from "lucide-react";
import { MigoFace } from "@/components/MigoFace";
import { OPEN_CHAT_EVENT } from "@/lib/chatAPI";

const card = "glass-card block p-6 text-left transition-colors hover:border-emerald-300 md:p-8";
const title = "mt-5 font-sans text-xl font-semibold";
const text = "mt-2 text-slate-300";

const ToolsSection = () => (
  <section className="page-section">
    <h2 className="section-title">Plan your trip with us</h2>
    <div className="grid gap-6 md:grid-cols-3">
      <Link to="/planner" className={card}>
        <Route size={40} className="text-emerald-300" />
        <h3 className={title}>Trip planner</h3>
        <p className={text}>A plan for each day that fits road times, opening days, permits and your budget.</p>
      </Link>
      <button onClick={() => window.dispatchEvent(new Event(OPEN_CHAT_EVENT))} className={card}>
        <MigoFace className="h-10 w-10" />
        <h3 className={title}>Ask Migo</h3>
        <p className={text}>A yeti who answers questions about Sikkim and Himachal and shows you where the facts come from.</p>
      </button>
      <Link to="/state/sikkim" className={card}>
        <Users size={40} className="text-emerald-300" />
        <h3 className={title}>Crowd predictor</h3>
        <p className={text}>An estimate of how busy a place could be on the date you want to visit.</p>
      </Link>
    </div>
  </section>
);

export default ToolsSection;
