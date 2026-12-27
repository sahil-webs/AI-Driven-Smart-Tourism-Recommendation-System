import type { KeyboardEvent } from "react";
import { Link } from "react-router-dom";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, Lightbulb, Mountain, ScrollText, X } from "lucide-react";
import { getLocationById, getStateById } from "@/data/destinations";
import type { Story } from "@/data/stories";

interface StoryDialogProps {
  story: Story | null;
  onClose: () => void;
  /** Moves to the next (1) or previous (-1) story */
  onStep: (step: 1 | -1) => void;
}

const round =
  "flex h-11 w-11 items-center justify-center rounded-full border border-white/25 bg-slate-950/70 text-white transition-colors hover:bg-slate-800";

const StoryDialog = ({ story, onClose, onStep }: StoryDialogProps) => {
  const handleKeys = (event: KeyboardEvent) => {
    if (event.key === "ArrowRight") onStep(1);
    if (event.key === "ArrowLeft") onStep(-1);
  };

  return (
    <Dialog.Root open={story !== null} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm animate-in fade-in-0" />
        {story && (
          <Dialog.Content
            onKeyDown={handleKeys}
            className="fixed inset-x-3 inset-y-4 z-50 mx-auto max-w-3xl overflow-hidden rounded-3xl border border-white/15 bg-slate-950 text-white shadow-2xl outline-none animate-in fade-in-0 zoom-in-95 sm:inset-y-8"
          >
            {/* The key starts each story at the top */}
            <div key={story.id} className="h-full overflow-y-auto overscroll-contain">
              <div className="relative h-64 sm:h-80">
                <img src={story.image} alt="" className="h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 px-6 pb-4 sm:px-10">
                  <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-200">
                    {getStateById(story.stateId)?.name}
                    <span className="flex items-center gap-1.5"><Mountain size={16} aria-hidden="true" /> {story.height}</span>
                  </p>
                  <Dialog.Title className="font-serif text-4xl font-bold sm:text-5xl">{story.name}</Dialog.Title>
                  <p className="mt-1 text-lg text-emerald-300">{story.teaser}</p>
                </div>
              </div>

              <div className="space-y-8 px-6 pb-10 pt-4 sm:px-10">
                <Dialog.Description className="text-lg leading-relaxed text-slate-200">{story.intro}</Dialog.Description>

                <section>
                  <h3 className="mb-5 font-serif text-2xl font-bold">{story.timeline.title}</h3>
                  <ol className="ml-1.5 space-y-5 border-l-2 border-emerald-400/40">
                    {story.timeline.events.map(([when, what]) => (
                      <li key={when} className="relative pl-6">
                        <span className="absolute -left-[7px] top-2 h-3 w-3 rounded-full bg-emerald-400" aria-hidden="true" />
                        <p className="font-semibold text-emerald-300">{when}</p>
                        <p className="text-slate-200">{what}</p>
                      </li>
                    ))}
                  </ol>
                </section>

                {story.legend && (
                  <section className="rounded-2xl border border-amber-300/30 bg-amber-950/40 p-5">
                    <h3 className="mb-2 flex items-center gap-2 font-semibold text-amber-200">
                      <ScrollText size={20} aria-hidden="true" /> The legend
                    </h3>
                    <p className="text-amber-50">{story.legend}</p>
                  </section>
                )}

                <section>
                  <h3 className="mb-3 flex items-center gap-2 font-serif text-2xl font-bold">
                    <Lightbulb size={22} className="text-emerald-300" aria-hidden="true" /> Did you know?
                  </h3>
                  <ul className="list-disc space-y-2 pl-5 text-slate-200 marker:text-emerald-400">
                    {story.didYouKnow.map((fact) => <li key={fact}>{fact}</li>)}
                  </ul>
                </section>

                <div className="flex flex-wrap gap-3">
                  <Link to={`/planner?state=${story.stateId}`} className="btn-primary">Plan a trip</Link>
                  {getLocationById(story.stateId, story.id) && (
                    <Link to={`/state/${story.stateId}/location/${story.id}`} className="btn-glass">See travel tips</Link>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t border-white/15 pt-5">
                  <p className="text-sm text-slate-400">
                    From Wikipedia:{" "}
                    {story.sources.map(([title, page], index) => (
                      <span key={page}>
                        {index > 0 && ", "}
                        <a
                          href={`https://en.wikipedia.org/wiki/${page}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="underline hover:text-white"
                        >
                          {title}
                        </a>
                      </span>
                    ))}
                  </p>
                  <div className="flex gap-2">
                    <button type="button" onClick={() => onStep(-1)} aria-label="Previous place" className={round}><ChevronLeft /></button>
                    <button type="button" onClick={() => onStep(1)} aria-label="Next place" className={round}><ChevronRight /></button>
                  </div>
                </div>
              </div>
            </div>
            <Dialog.Close aria-label="Close" className={`absolute right-4 top-4 ${round}`}><X /></Dialog.Close>
          </Dialog.Content>
        )}
      </Dialog.Portal>
    </Dialog.Root>
  );
};

export default StoryDialog;
