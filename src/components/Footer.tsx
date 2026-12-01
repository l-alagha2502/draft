interface FooterProps {
  onNavigateHome: () => void;
}

export function Footer({ onNavigateHome }: FooterProps) {
  return (
    <footer className="border-t border-zinc-900/[0.07] px-6 py-12 transition-colors duration-200 dark:border-white/[0.08]">
      <div className="mx-auto max-w-5xl">
        <div className="flex justify-center">
          <a
            href="/"
            aria-label="Draft™ home"
            onClick={(e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
              e.preventDefault();
              onNavigateHome();
            }}
            className="inline-flex rounded-md p-1 transition-opacity duration-150 hover:opacity-75 active:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f8f8f7] dark:focus-visible:ring-[#60a5fa] dark:focus-visible:ring-offset-[#0e0e10]"
          >
            <img
              src="./files/logo.svg"
              alt=""
              aria-hidden="true"
              className="h-9 w-9 shrink-0 object-contain opacity-90 transition-[filter,opacity] duration-200 dark:invert"
            />
          </a>
        </div>

        <div className="mt-8 flex items-center justify-between gap-4 border-t border-zinc-900/[0.06] pt-6 transition-colors duration-200 dark:border-white/[0.07]">
          <p className="text-xs text-zinc-600 transition-colors duration-200 dark:text-zinc-400">
            © 2026 Draft™.
          </p>

          <a
            href="https://lqmn.page"
            aria-label="Luqa"
            className="inline-flex shrink-0 rounded-md transition-opacity duration-150 hover:opacity-75 active:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f8f8f7] dark:focus-visible:ring-[#60a5fa] dark:focus-visible:ring-offset-[#0e0e10]"
          >
            <img
              src="./files/luqa-logo.svg"
              alt=""
              aria-hidden="true"
              className="h-14 w-auto shrink-0 object-contain opacity-90 transition-[filter,opacity] duration-200 dark:invert"
            />
          </a>
        </div>
      </div>
    </footer>
  );
}
