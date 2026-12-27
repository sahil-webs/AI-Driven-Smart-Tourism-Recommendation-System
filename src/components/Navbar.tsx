import { Link, useLocation } from "react-router-dom";
import { motion } from "framer-motion";
import { Menu, X } from "lucide-react";
import { useState, useEffect } from "react";

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location]);

  return (
    <motion.nav
      initial={{ y: -100 }}
      animate={{ y: 0 }}
      transition={{ duration: 0.6 }}
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        isScrolled
          ? "bg-slate-950/80 backdrop-blur-md shadow-md py-4"
          : "bg-transparent py-6"
      }`}
    >
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between">

          {/* Desktop Navigation */}
          <div className="hidden md:flex items-center gap-10">
            <Link
              to="/"
              className="font-medium text-white/90 transition-colors duration-300 link-underline hover:text-white"
            >
              Home
            </Link>

            <Link
              to="/state/sikkim"
              className="font-medium text-white/90 transition-colors duration-300 link-underline hover:text-white"
            >
              Sikkim
            </Link>

            <Link
              to="/state/himachal-pradesh"
              className="font-medium text-white/90 transition-colors duration-300 link-underline hover:text-white"
            >
              Himachal Pradesh
            </Link>

            {/* ✅ NEW: PLAN TRIP */}
            <Link
              to="/planner"
              className="font-medium text-white/90 transition-colors duration-300 link-underline hover:text-white"
            >
              Plan Trip
            </Link>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="p-2 text-white md:hidden"
            aria-label="Toggle menu"
          >
            {isMobileMenuOpen ? (
              <X className="w-6 h-6" />
            ) : (
              <Menu className="w-6 h-6" />
            )}
          </button>
        </div>

        {/* Mobile Menu */}
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="md:hidden absolute top-full left-0 right-0 bg-slate-950/95 shadow-lg"
          >
            <div className="container mx-auto px-4 py-6 flex flex-col gap-4">
              <Link
                to="/"
                className="py-2 font-medium text-white hover:text-emerald-300 transition-colors"
              >
                Home
              </Link>

              <Link
                to="/state/sikkim"
                className="py-2 font-medium text-white hover:text-emerald-300 transition-colors"
              >
                Sikkim
              </Link>

              <Link
                to="/state/himachal-pradesh"
                className="py-2 font-medium text-white hover:text-emerald-300 transition-colors"
              >
                Himachal Pradesh
              </Link>

              {/* ✅ NEW: PLAN TRIP (Mobile) */}
              <Link
                to="/planner"
                className="py-2 font-medium text-white hover:text-emerald-300 transition-colors"
              >
                Plan Trip
              </Link>
            </div>
          </motion.div>
        )}
      </div>
    </motion.nav>
  );
};

export default Navbar;
