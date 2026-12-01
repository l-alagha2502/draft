import { useEffect, useState } from 'react';
import { Menu, Moon, Sun, X } from 'lucide-react';
import { isNavbarScrolled } from '../utils/scroll';
import type { Theme } from '../utils/theme';

interface NavbarProps {
  theme: Theme;
  onToggleTheme: () => void;
  onNavigateHome: () => void;
  onNavigateSection: (sectionId: 'products' | 'about') => void;
}

export function Navbar({
  theme,
  onToggleTheme,
  onNavigateHome,
  onNavigateSection,
}: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(() =>
    typeof window !== 'undefined' ? isNavbarScrolled(window.scrollY) : false,
  );

  useEffect(() => {
    const handleScroll = () => {
      const next = isNavbarScrolled(window.scrollY);
      setScrolled((prev) => (prev === next ? prev : next));
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const handleBrandClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigateHome();
  };

  const handleSectionClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    sectionId: 'products' | 'about',
  ) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    setMobileMenuOpen(false);
    onNavigateSection(sectionId);
  };

  const themeLabel =
    theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';

  const showGlassBar = scrolled || mobileMenuOpen;

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 border-b transition-[background-color,border-color,backdrop-filter] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        showGlassBar
          ? 'border-zinc-900/[0.07] bg-[#f8f8f7]/80 backdrop-blur-md dark:border-white/[0.08] dark:bg-[#0e0e10]/80'
          : 'border-transparent bg-transparent'
      }`}
    >
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-8 px-6">
        <a
          href="/"
          onClick={handleBrandClick}
          className="font-display inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap text-[0.9375rem] font-semibold tracking-[-0.015em] text-zinc-900 transition-opacity duration-150 hover:opacity-75 active:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f8f8f7] dark:text-zinc-100 dark:focus-visible:ring-[#60a5fa] dark:focus-visible:ring-offset-[#0e0e10]"
        >
          <img
            src="./files/logo.svg"
            alt=""
            aria-hidden="true"
            className="h-7 w-7 shrink-0 object-contain opacity-90 transition-[filter,opacity] duration-200 dark:invert"
          />
          <span>Draft™</span>
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-7 sm:flex"
        >
          <a
            href="#products"
            onClick={(e) => handleSectionClick(e, 'products')}
            className="shrink-0 py-1 whitespace-nowrap text-sm font-medium text-zinc-600 transition-colors duration-150 hover:text-zinc-950 active:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f8f8f7] dark:text-zinc-400 dark:hover:text-zinc-50 dark:focus-visible:ring-[#60a5fa] dark:focus-visible:ring-offset-[#0e0e10]"
          >
            Tools
          </a>
          <a
            href="#about"
            onClick={(e) => handleSectionClick(e, 'about')}
            className="shrink-0 py-1 whitespace-nowrap text-sm font-medium text-zinc-600 transition-colors duration-150 hover:text-zinc-950 active:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f8f8f7] dark:text-zinc-400 dark:hover:text-zinc-50 dark:focus-visible:ring-[#60a5fa] dark:focus-visible:ring-offset-[#0e0e10]"
          >
            About
          </a>
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={themeLabel}
            title={themeLabel}
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-zinc-900/[0.08] bg-white/55 text-zinc-700 transition-[background-color,border-color,color,opacity] duration-200 hover:border-zinc-900/[0.16] hover:bg-white/85 hover:text-zinc-950 active:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] dark:border-white/[0.09] dark:bg-zinc-900/55 dark:text-zinc-300 dark:hover:border-white/[0.18] dark:hover:bg-zinc-900/85 dark:hover:text-zinc-50 dark:focus-visible:ring-[#60a5fa]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </nav>

        <div className="flex items-center gap-2 sm:hidden">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={themeLabel}
            title={themeLabel}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-zinc-900/[0.08] bg-white/55 text-zinc-700 transition-[background-color,border-color,color,opacity] duration-200 active:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] dark:border-white/[0.09] dark:bg-zinc-900/55 dark:text-zinc-300 dark:focus-visible:ring-[#60a5fa]"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            aria-label={
              mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'
            }
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-zinc-900/[0.08] bg-white/55 text-zinc-700 transition-[background-color,border-color,color,opacity] duration-200 active:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] dark:border-white/[0.09] dark:bg-zinc-900/55 dark:text-zinc-300 dark:focus-visible:ring-[#60a5fa]"
          >
            {mobileMenuOpen ? (
              <X className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Menu className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav
          id="mobile-navigation"
          aria-label="Mobile navigation"
          className="border-t border-zinc-900/[0.08] bg-[#f8f8f7]/95 px-6 py-3 backdrop-blur-md transition-colors duration-200 sm:hidden dark:border-white/[0.09] dark:bg-[#0e0e10]/95"
        >
          <div className="flex flex-col gap-1">
            <a
              href="#products"
              onClick={(e) => handleSectionClick(e, 'products')}
              className="flex min-h-[44px] items-center rounded-lg px-2 text-sm font-medium text-zinc-700 transition-colors duration-150 active:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] dark:text-zinc-300 dark:focus-visible:ring-[#60a5fa]"
            >
              Tools
            </a>
            <a
              href="#about"
              onClick={(e) => handleSectionClick(e, 'about')}
              className="flex min-h-[44px] items-center rounded-lg px-2 text-sm font-medium text-zinc-700 transition-colors duration-150 active:opacity-75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1d4ed8] dark:text-zinc-300 dark:focus-visible:ring-[#60a5fa]"
            >
              About
            </a>
          </div>
        </nav>
      )}
    </header>
  );
}
