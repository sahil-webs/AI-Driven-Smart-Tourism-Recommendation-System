import type { ReactNode } from "react";
import { motion } from "framer-motion";

interface PageHeroProps {
  title: ReactNode;
  text: string;
  /** Buttons */
  children?: ReactNode;
}

const PageHero = ({ title, text, children }: PageHeroProps) => (
  <section className="flex min-h-[80vh] flex-col items-center justify-center px-6 pb-16 pt-28 text-center">
    <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
      <h1 className="font-serif text-5xl font-bold leading-tight drop-shadow-lg md:text-7xl">{title}</h1>
      <p className="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-white/90 drop-shadow md:text-xl">{text}</p>
      {children && <div className="mt-8 flex flex-wrap justify-center gap-4">{children}</div>}
    </motion.div>
  </section>
);

export default PageHero;
