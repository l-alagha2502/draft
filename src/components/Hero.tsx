interface HeroProps {
  onExploreTools: () => void;
}

export function Hero({ onExploreTools }: HeroProps) {
  return (
    <section className="px-6 pt-32 pb-24 sm:pt-44 sm:pb-32">
      <div className="draft-enter mx-auto max-w-2xl text-center">
        <h1 className="font-display text-balance text-[2.375rem] leading-[1.08] font-semibold tracking-[-0.032em] text-zinc-950 transition-colors duration-200 sm:text-5xl lg:text-[3.5rem] dark:text-zinc-50">
          Make room for what matters.
        </h1>

        <p className="mt-5 text-lg leading-snug font-medium tracking-[-0.012em] text-zinc-700 transition-colors duration-200 sm:text-xl dark:text-zinc-300">
          Tools for focus, study and productivity.
        </p>

        <p className="mx-auto mt-4 max-w-[34rem] text-[0.9375rem] leading-[1.68] text-zinc-600 transition-colors duration-200 sm:text-base dark:text-zinc-400">
          Draft brings together simple, thoughtfully designed tools to help you
          get things done. No subscriptions. No unnecessary distractions.
        </p>

        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={onExploreTools}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg border border-zinc-900/[0.11] bg-white/60 px-6 py-2.5 text-sm font-medium whitespace-nowrap text-zinc-900 shadow-[0_1px_2px_rgba(0,0,0,0.03)] backdrop-blur-md transition-[background-color,border-color,color,transform,opacity] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-zinc-900/[0.2] hover:bg-white/88 active:translate-y-px active:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f8f8f7] dark:border-white/[0.13] dark:bg-white/[0.06] dark:text-zinc-100 dark:shadow-none dark:hover:border-white/[0.24] dark:hover:bg-white/[0.11] dark:active:bg-white/[0.09] dark:focus-visible:ring-[#60a5fa] dark:focus-visible:ring-offset-[#0e0e10]"
          >
            Explore the tools
          </button>
        </div>
      </div>
    </section>
  );
}
