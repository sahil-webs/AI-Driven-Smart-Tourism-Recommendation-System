import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import PageHero from "@/components/PageHero";

const HeroSection = () => (
  <PageHero
    title={
      <>
        Explore the Unexplored
        <br />
        <span className="text-emerald-300">Like Never Before</span>
      </>
    }
    text="Glacial lakes, monasteries and mountain passes. See where to go, ask what you need to know, and get a plan for every day."
  >
    <Link to="/planner" className="btn-primary group">
      Plan a trip
      <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
    </Link>
    <Link to="/state/sikkim" className="btn-glass">
      Explore Sikkim
    </Link>
  </PageHero>
);

export default HeroSection;
