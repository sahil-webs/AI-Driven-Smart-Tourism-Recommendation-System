import { Link } from "react-router-dom";

const LINKS = [
  ["Home", "/"],
  ["Sikkim", "/state/sikkim"],
  ["Himachal Pradesh", "/state/himachal-pradesh"],
  ["Plan Trip", "/planner"],
];

const Footer = () => (
  <footer className="border-t border-white/15 bg-slate-950/80 py-12 backdrop-blur-xl">
    <div className="container mx-auto px-4 text-center">
      <p className="font-serif text-3xl font-bold">Explore the Unexplored</p>
      <nav className="mt-5 flex flex-wrap justify-center gap-x-8 gap-y-2" aria-label="Footer">
        {LINKS.map(([label, to]) => (
          <Link key={to} to={to} className="text-slate-300 transition-colors hover:text-white">
            {label}
          </Link>
        ))}
      </nav>
      <p className="mt-8 text-sm text-slate-400">
        © {new Date().getFullYear()} Explore the Unexplored. Check permits, prices and road conditions before you travel.
      </p>
    </div>
  </footer>
);

export default Footer;
