import { Link, useParams } from "react-router-dom";
import { ArrowLeft, CalendarDays } from "lucide-react";
import PageHero from "@/components/PageHero";
import PageLayout from "@/components/PageLayout";
import { getLocationById, getStateById } from "@/data/destinations";
import { locationImages } from "@/data/images";
import NotFound from "@/pages/NotFound";

const List = ({ title, items }: { title: string; items: string[] }) => (
  <section className="glass-card p-6 md:p-8">
    <h2 className="font-serif text-3xl font-bold">{title}</h2>
    <ul className="mt-4 divide-y divide-white/10">
      {items.map((item) => {
        // Attractions are written as "Name - what it is"
        const [name, ...rest] = item.split(" - ");
        return (
          <li key={item} className="py-3 text-slate-200">
            {rest.length > 0 ? (
              <>
                <span className="block font-semibold text-white">{name}</span>
                {rest.join(" - ")}
              </>
            ) : (
              name
            )}
          </li>
        );
      })}
    </ul>
  </section>
);

const LocationPage = () => {
  const { stateName = "", locationName = "" } = useParams();
  const state = getStateById(stateName.toLowerCase());
  const location = getLocationById(stateName.toLowerCase(), locationName.toLowerCase());
  if (!state || !location) return <NotFound />;

  return (
    <PageLayout image={locationImages[location.id]}>
      <PageHero title={location.name} text={location.description}>
        {state.id === "sikkim" && (
          <Link to="/planner" className="btn-primary">Plan a trip</Link>
        )}
        <Link to={`/state/${state.id}`} className="btn-glass">
          <ArrowLeft size={18} /> All of {state.name}
        </Link>
      </PageHero>

      <div className="page-section grid items-start gap-6 md:grid-cols-2">
        <p className="glass-card flex items-start gap-4 p-6 md:col-span-2 md:p-8">
          <CalendarDays className="mt-0.5 shrink-0 text-emerald-300" />
          <span>
            <strong className="block">Best time to visit</strong>
            <span className="text-slate-200">{location.bestTime}</span>
          </span>
        </p>
        <List title="Top attractions" items={location.topAttractions} />
        <div className="space-y-6">
          <List title={`Why visit ${location.name}`} items={location.whyVisit} />
          <List title="Things to do" items={location.thingsToDo} />
        </div>
      </div>
    </PageLayout>
  );
};

export default LocationPage;
