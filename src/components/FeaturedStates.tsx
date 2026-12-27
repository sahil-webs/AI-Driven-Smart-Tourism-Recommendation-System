import PhotoCard from "@/components/PhotoCard";
import { states } from "@/data/destinations";
import { stateImages } from "@/data/images";

const FeaturedStates = () => (
  <section className="page-section">
    <h2 className="section-title">Choose your destination</h2>
    <div className="grid gap-6 md:grid-cols-2">
      {states.map(({ id, name, tagline }, index) => (
        <PhotoCard key={id} to={`/state/${id}`} name={name} tagline={tagline} image={stateImages[id]} index={index} />
      ))}
    </div>
  </section>
);

export default FeaturedStates;
