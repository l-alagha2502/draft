import { Gift, Lock, WifiOff } from 'lucide-react';
import { PRINCIPLES, type DraftPrinciple } from '../data/draftContent';
import { useRevealOnce } from '../hooks/useRevealOnce';

function PrincipleIcon({ id }: { id: DraftPrinciple['id'] }) {
  const iconClass = 'h-[1.125rem] w-[1.125rem] stroke-[1.75]';
  switch (id) {
    case 'free':
      return <Gift className={iconClass} aria-hidden="true" />;
    case 'private':
      return <Lock className={iconClass} aria-hidden="true" />;
    case 'offline':
      return <WifiOff className={iconClass} aria-hidden="true" />;
  }
}

export function PhilosophySection() {
  const { ref, visible } = useRevealOnce<HTMLDivElement>();

  return (
    <section
      id="about"
      className="scroll-mt-16 border-t border-zinc-900/[0.07] px-6 py-20 transition-colors duration-200 sm:py-28 dark:border-white/[0.08]"
    >
      <div
        ref={ref}
        className={`draft-reveal mx-auto max-w-5xl ${
          visible ? 'translate-y-0 opacity-100' : 'translate-y-2.5 opacity-0'
        }`}
      >
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="font-display text-balance text-2xl font-semibold tracking-[-0.022em] text-zinc-950 transition-colors duration-200 sm:text-3xl dark:text-zinc-50">
            Your tools. Your work. Your rules.
          </h2>
        </div>

        <div className="mt-14 grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-12">
          {PRINCIPLES.map((principle) => (
            <div key={principle.id} className="flex flex-col items-start">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-900/[0.07] bg-white/75 text-zinc-800 transition-[background-color,border-color,color] duration-200 dark:border-white/[0.08] dark:bg-zinc-900/60 dark:text-zinc-200">
                <PrincipleIcon id={principle.id} />
              </div>

              <h3 className="font-display mt-5 text-base font-semibold tracking-[-0.01em] text-zinc-950 transition-colors duration-200 dark:text-zinc-50">
                {principle.title}
              </h3>

              <p className="mt-2 text-sm leading-[1.65] text-zinc-600 transition-colors duration-200 dark:text-zinc-400">
                {principle.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
