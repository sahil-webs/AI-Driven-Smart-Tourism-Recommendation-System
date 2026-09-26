import Navbar from "@/components/Navbar";
import HeroSection from "@/components/HeroSection";
import FeaturedStates from "@/components/FeaturedStates";
import WhyTravelSection from "@/components/WhyTravelSection";
import GallerySection from "@/components/GallerySection";
import Footer from "@/components/Footer";

const Index = () => {
  return (
    <div className="min-h-screen bg-background">
      <Navbar />
      <HeroSection />
      <FeaturedStates />
      <WhyTravelSection />
      <GallerySection />
      <Footer />
    </div>
  );
};

export default Index;
