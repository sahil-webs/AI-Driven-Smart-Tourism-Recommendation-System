import { useState } from "react";
import { BookOpen } from "lucide-react";
import StoryDialog from "@/components/StoryDialog";
import { stories } from "@/data/stories";

/** Bigger tiles, by story id. The others take one cell. */
const SIZES: Record<string, string> = { "tsomgo-lake": "col-span-2 row-span-2", "spiti-valley": "col-span-2" };

const GallerySection = () => {
  const [open, setOpen] = useState<number | null>(null);

  return (
    <section className="page-section">
      <h2 className="section-title !mb-3">Stories from the mountains</h2>
      <p className="mb-10 text-center text-lg text-slate-200">Open a photo to read the history and legends of the place.</p>
      <div className="grid auto-rows-[180px] grid-cols-2 gap-4 md:auto-rows-[240px] md:grid-cols-4">
        {stories.map(({ id, name, image, teaser }, index) => (
          <button
            key={id}
            type="button"
            onClick={() => setOpen(index)}
            className={`group relative overflow-hidden rounded-2xl border border-white/15 text-left transition-colors hover:border-emerald-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300 ${SIZES[id] ?? ""}`}
          >
            <img
              src={image}
              alt=""
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <span className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/30 to-transparent" />
            <span className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-slate-950/70 transition-colors group-hover:bg-emerald-400 group-hover:text-slate-950">
              <BookOpen size={18} aria-hidden="true" />
            </span>
            <span className="absolute inset-x-0 bottom-0 p-4">
              <span className="block text-lg font-semibold">{name}</span>
              <span className="block text-sm leading-snug text-slate-200">{teaser}</span>
            </span>
          </button>
        ))}
      </div>
      <StoryDialog
        story={open === null ? null : stories[open]}
        onClose={() => setOpen(null)}
        onStep={(step) => setOpen((current) => current === null ? null : (current + step + stories.length) % stories.length)}
      />
    </section>
  );
};

export default GallerySection;
