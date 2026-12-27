import { Link } from "react-router-dom";
import heroImage from "@/assets/hero-main.jpg";
import PageHero from "@/components/PageHero";
import PageLayout from "@/components/PageLayout";

const NotFound = () => (
  <PageLayout image={heroImage}>
    <PageHero title="Page not found" text="This page doesn't exist, or the link has a mistake in it.">
      <Link to="/" className="btn-primary">Go to Home</Link>
    </PageHero>
  </PageLayout>
);

export default NotFound;
