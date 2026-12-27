import heroImage from "@/assets/hero-main.jpg";
import FeaturedStates from "@/components/FeaturedStates";
import GallerySection from "@/components/GallerySection";
import HeroSection from "@/components/HeroSection";
import PageLayout from "@/components/PageLayout";
import ToolsSection from "@/components/ToolsSection";

const Index = () => (
  <PageLayout image={heroImage}>
    <HeroSection />
    <FeaturedStates />
    <ToolsSection />
    <GallerySection />
  </PageLayout>
);

export default Index;
