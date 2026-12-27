import kasol from "@/assets/kasol.jpg";
import pelling from "@/assets/pelling.jpg";
import { locationImages } from "@/data/images";

const PHOTOS = [
  { name: "Tsomgo Lake", image: locationImages["tsomgo-lake"], size: "col-span-2 row-span-2" },
  { name: "Gangtok", image: locationImages.gangtok },
  { name: "Yumthang Valley", image: locationImages["yumthang-valley"] },
  { name: "Pelling", image: pelling },
  { name: "Manali", image: locationImages.manali },
  { name: "Dharamshala", image: locationImages.dharamshala },
  { name: "Kasol", image: kasol },
  { name: "Spiti Valley", image: locationImages["spiti-valley"], size: "col-span-2" },
];

const GallerySection = () => (
  <section className="page-section">
    <h2 className="section-title">Get inspired</h2>
    <div className="grid auto-rows-[160px] grid-cols-2 gap-4 md:auto-rows-[220px] md:grid-cols-4">
      {PHOTOS.map(({ name, image, size = "" }) => (
        <figure key={name} className={`group relative overflow-hidden rounded-2xl border border-white/15 ${size}`}>
          <img
            src={image}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/90 to-transparent px-4 pb-3 pt-10 font-medium">
            {name}
          </figcaption>
        </figure>
      ))}
    </div>
  </section>
);

export default GallerySection;
