import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

interface PhotoCardProps {
  to: string;
  name: string;
  tagline: string;
  image: string;
  index: number;
}

/** A photo that links to a state or a place. */
const PhotoCard = ({ to, name, tagline, image, index }: PhotoCardProps) => (
  <motion.div
    initial={{ opacity: 0, y: 30 }}
    whileInView={{ opacity: 1, y: 0 }}
    viewport={{ once: true }}
    transition={{ duration: 0.5, delay: index * 0.1 }}
  >
    <Link
      to={to}
      className="group relative block h-[380px] overflow-hidden rounded-3xl border border-white/15 shadow-xl transition-colors hover:border-emerald-300"
    >
      <img
        src={image}
        alt=""
        loading="lazy"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-6 md:p-8">
        <h3 className="font-serif text-3xl font-bold md:text-4xl">{name}</h3>
        <p className="mt-2 text-slate-200">{tagline}</p>
        <p className="mt-4 flex items-center gap-2 font-semibold text-emerald-300">
          Explore
          <ArrowRight size={18} className="transition-transform group-hover:translate-x-1" />
        </p>
      </div>
    </Link>
  </motion.div>
);

export default PhotoCard;
