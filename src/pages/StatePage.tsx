import { Link, useParams } from "react-router-dom";
import PageHero from "@/components/PageHero";
import PageLayout from "@/components/PageLayout";
import PhotoCard from "@/components/PhotoCard";
import PredictionSection from "@/components/PredictionSection";
import { getStateById } from "@/data/destinations";
import { locationImages, stateImages } from "@/data/images";
import NotFound from "@/pages/NotFound";

const StatePage = () => {
  const { stateName = "" } = useParams();
  const state = getStateById(stateName.toLowerCase());
  if (!state) return <NotFound />;

  return (
    <PageLayout image={stateImages[state.id]}>
      <PageHero title={state.name} text={state.description}>
        {state.id === "sikkim" && (
          <Link to="/planner" className="btn-primary">Plan a trip</Link>
        )}
        <button
          onClick={() => document.getElementById("crowds")?.scrollIntoView({ behavior: "smooth" })}
          className="btn-glass"
        >
          Check crowds
        </button>
      </PageHero>

      <section className="page-section">
        <h2 className="section-title">Places to visit</h2>
        <div className="grid gap-6 md:grid-cols-3">
          {state.locations.map(({ id, name, tagline }, index) => (
            <PhotoCard
              key={id}
              to={`/state/${state.id}/location/${id}`}
              name={name}
              tagline={tagline}
              image={locationImages[id]}
              index={index}
            />
          ))}
        </div>
      </section>

      {/* The key resets the form when moving from one state to the other */}
      <PredictionSection key={state.id} stateName={state.name} locations={state.locations} />
    </PageLayout>
  );
};

export default StatePage;
