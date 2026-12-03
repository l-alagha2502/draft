import React from 'react';
import {
  BookOpen,
  Calculator,
  CalendarDays,
  LayoutDashboard,
  Moon,
  Settings,
  Sun,
} from 'lucide-react';
import draftLogoUrl from '../../../assets/logo.svg';
import type { EtTab, ThemeMode } from '../../types/et';

interface EtSidebarProps {
  activeTab: EtTab;
  onSelectTab: (tab: EtTab) => void;
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const MAIN_NAV_ITEMS: {
  id: Exclude<EtTab, 'settings'>;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'calculators', label: 'Calculators', icon: Calculator },
  { id: 'subjects', label: 'Subjects', icon: BookOpen },
  { id: 'exams', label: 'Exams', icon: CalendarDays },
];

export function EtSidebar({
  activeTab,
  onSelectTab,
  theme,
  onToggleTheme,
}: EtSidebarProps) {
  return (
    <>
      {/* Desktop: Fixed compact vertical left sidebar */}
      <aside
        aria-label="Draft ET Sidebar"
        className="hidden md:fixed md:inset-y-0 md:left-0 md:z-30 md:flex md:w-56 md:flex-col md:border-r md:border-zinc-200/80 md:bg-white dark:md:border-zinc-800/80 dark:md:bg-zinc-950"
      >
        {/* Top: Draft logo + ET label */}
        <div className="flex h-14 shrink-0 items-center px-4">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onSelectTab('overview');
            }}
            title="Draft ET Overview"
            className="inline-flex items-center gap-2.5 rounded-md py-1 pr-2 transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--et-accent)]"
          >
            <img
              src={draftLogoUrl}
              alt="Draft"
              className="h-6 w-6 shrink-0 object-contain dark:invert"
            />
            <span className="font-display text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
              Draft
            </span>
            <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
              /
            </span>
            <span className="font-display text-xs font-semibold tracking-wide text-zinc-500 dark:text-zinc-400">
              ET
            </span>
          </a>
        </div>

        {/* Main navigation */}
        <nav
          aria-label="Exam Tools Navigation"
          className="flex-1 space-y-1 overflow-y-auto px-3 py-3"
        >
          {MAIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                style={
                  isActive
                    ? {
                        backgroundColor: 'var(--et-accent-subtle)',
                        color: 'var(--et-accent-subtle-fg)',
                      }
                    : undefined
                }
                className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--et-accent)] ${
                  isActive
                    ? 'font-semibold'
                    : 'text-zinc-600 hover:bg-zinc-100/80 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Bottom: Settings & Theme toggle */}
        <div className="shrink-0 space-y-1 border-t border-zinc-200/70 p-3 dark:border-zinc-800/70">
          <button
            type="button"
            onClick={() => onSelectTab('settings')}
            aria-current={activeTab === 'settings' ? 'page' : undefined}
            style={
              activeTab === 'settings'
                ? {
                    backgroundColor: 'var(--et-accent-subtle)',
                    color: 'var(--et-accent-subtle-fg)',
                  }
                : undefined
            }
            className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--et-accent)] ${
              activeTab === 'settings'
                ? 'font-semibold'
                : 'text-zinc-600 hover:bg-zinc-100/80 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100'
            }`}
          >
            <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Settings</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium text-zinc-600 whitespace-nowrap hover:bg-zinc-100/80 hover:text-zinc-950 dark:text-zinc-400 dark:hover:bg-zinc-900 dark:hover:text-zinc-100 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--et-accent)]"
          >
            {theme === 'light' ? (
              <>
                <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Dark mode</span>
              </>
            ) : (
              <>
                <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Light mode</span>
              </>
            )}
          </button>
        </div>
      </aside>

      {/* Mobile: Compact top utility bar */}
      <header className="sticky top-0 z-30 flex h-13 items-center justify-between border-b border-zinc-200 bg-white/95 px-4 backdrop-blur-sm md:hidden dark:border-zinc-800 dark:bg-zinc-950/95">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('overview');
          }}
          title="Draft ET Overview"
          className="inline-flex items-center gap-2 py-1 pr-2"
        >
          <img
            src={draftLogoUrl}
            alt="Draft"
            className="h-5 w-5 shrink-0 object-contain dark:invert"
          />
          <span className="font-display text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Draft
          </span>
          <span className="text-zinc-300 dark:text-zinc-700" aria-hidden="true">
            /
          </span>
          <span className="font-display text-xs font-semibold text-zinc-500 dark:text-zinc-400">
            ET
          </span>
        </a>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            aria-label={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 cursor-pointer"
          >
            {theme === 'light' ? (
              <Moon className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Sun className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('settings')}
            title="Settings"
            aria-label="Open settings"
            aria-current={activeTab === 'settings' ? 'page' : undefined}
            style={
              activeTab === 'settings'
                ? {
                    backgroundColor: 'var(--et-accent-subtle)',
                    color: 'var(--et-accent-subtle-fg)',
                  }
                : undefined
            }
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-zinc-200 bg-white text-zinc-600 transition-colors hover:bg-zinc-100 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 cursor-pointer"
          >
            <Settings className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Mobile: Compact bottom navigation bar */}
      <nav
        aria-label="Mobile Exam Tools Navigation"
        className="fixed inset-x-0 bottom-0 z-30 flex h-14 items-center justify-around border-t border-zinc-200 bg-white/95 px-2 backdrop-blur-sm md:hidden dark:border-zinc-800 dark:bg-zinc-950/95"
      >
        {MAIN_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              style={isActive ? { color: 'var(--et-accent-subtle-fg)' } : undefined}
              className={`flex min-w-[64px] flex-col items-center justify-center gap-0.5 rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? 'font-semibold'
                  : 'text-zinc-500 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
}
