import type { ReactNode } from "react";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";

/** Menu, footer and a photo that stays in place while the page scrolls over it. */
const PageLayout = ({ image, children }: { image: string; children: ReactNode }) => (
  <div className="relative isolate flex min-h-screen flex-col bg-slate-950 text-white">
    <div className="fixed inset-0 -z-10">
      <img src={image} alt="" className="h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-b from-slate-950/50 via-slate-950/60 to-emerald-950/80" />
    </div>
    <Navbar />
    <main className="flex-1">{children}</main>
    <Footer />
  </div>
);

export default PageLayout;
