import React, { useCallback, useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import draftLogoUrl from '../assets/logo.svg';
import { DraftEtApp } from './components/et/DraftEtApp';
import type { AccentColorId, EtSettings, ThemeMode } from './types/et';
import { getAccentTokens } from './utils/accentColor';
import { migrateEtStorage, saveSettings } from './utils/etStorage';
import { useOnlineStatus } from './utils/usePWA';

export default function App() {
  const [migratedInitial] = useState(() => migrateEtStorage());
  const [settings, setSettings] = useState<EtSettings>(() => migratedInitial.settings);
  const [migrationNotices, setMigrationNotices] = useState<string[]>(
    () => migratedInitial.migrationNotices,
  );
  const isOnline = useOnlineStatus();

  // Sync browser favicon to the bundled assets/logo.svg asset
  useEffect(() => {
    const iconLink = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (iconLink) {
      iconLink.href = draftLogoUrl;
    } else {
      const link = document.createElement('link');
      link.rel = 'icon';
      link.type = 'image/svg+xml';
      link.href = draftLogoUrl;
      document.head.appendChild(link);
    }
    document.title = 'Draft ET';
  }, []);

  // Apply light/dark class, theme-color meta, and accent CSS variables to <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-accent', settings.accentColor);

    const themeMeta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.content = settings.theme === 'dark' ? '#09090b' : '#fafafa';
    }

    const tokens = getAccentTokens(
      settings.accentColor,
      settings.customAccentHex,
      settings.theme,
    );
    root.style.setProperty('--et-accent', tokens.accent);
    root.style.setProperty('--et-accent-fg', tokens.accentFg);
    root.style.setProperty('--et-accent-subtle', tokens.accentSubtle);
    root.style.setProperty('--et-accent-subtle-fg', tokens.accentSubtleFg);

    saveSettings(settings);
  }, [settings]);

  const handleChangeTheme = useCallback((theme: ThemeMode) => {
    setSettings((prev) => ({ ...prev, theme }));
  }, []);

  const handleChangeAccent = useCallback((accentColor: AccentColorId) => {
    setSettings((prev) => ({ ...prev, accentColor }));
  }, []);

  const handleChangeCustomAccent = useCallback((customAccentHex: string) => {
    setSettings((prev) => ({
      ...prev,
      accentColor: 'custom',
      customAccentHex,
    }));
  }, []);

  const handleUpdateAcademic = useCallback((patch: Partial<EtSettings['academic']>) => {
    setSettings((prev) => ({
      ...prev,
      academic: { ...prev.academic, ...patch },
    }));
  }, []);

  const handleUpdateCalculations = useCallback(
    (patch: Partial<EtSettings['calculations']>) => {
      setSettings((prev) => ({
        ...prev,
        calculations: { ...prev.calculations, ...patch },
      }));
    },
    [],
  );

  const handleUpdateOverview = useCallback((patch: Partial<EtSettings['overview']>) => {
    setSettings((prev) => ({
      ...prev,
      overview: { ...prev.overview, ...patch },
    }));
  }, []);

  return (
    <>
      {!isOnline && (
        <div
          role="status"
          data-testid="offline-indicator"
          className="fixed right-4 bottom-20 z-50 inline-flex items-center gap-2 rounded-md border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 shadow-sm md:bottom-4 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-200"
        >
          <WifiOff className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" aria-hidden="true" />
          <span>Offline mode — changes saved locally</span>
        </div>
      )}

      <DraftEtApp
        settings={settings}
        initialSubjects={migratedInitial.subjects}
        initialExams={migratedInitial.exams}
        initialSemesters={migratedInitial.semesters}
        initialCalculatorState={migratedInitial.calculatorState}
        migrationNotices={migrationNotices}
        onDismissMigrationNotices={() => setMigrationNotices([])}
        onReplaceSettings={setSettings}
        onChangeTheme={handleChangeTheme}
        onChangeAccent={handleChangeAccent}
        onChangeCustomAccent={handleChangeCustomAccent}
        onUpdateAcademic={handleUpdateAcademic}
        onUpdateCalculations={handleUpdateCalculations}
        onUpdateOverview={handleUpdateOverview}
      />
    </>
  );
}
