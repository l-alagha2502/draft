import { useCallback, useEffect, useState } from 'react';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { Navbar } from './components/Navbar';
import { PhilosophySection } from './components/PhilosophySection';
import { ProductsSection } from './components/ProductsSection';
import {
  getNextTheme,
  persistAndApplyTheme,
  readStoredTheme,
  type Theme,
} from './utils/theme';

export default function App() {
  const [theme, setTheme] = useState<Theme>(() => readStoredTheme());

  useEffect(() => {
    persistAndApplyTheme(theme);
  }, [theme]);

  const handleToggleTheme = useCallback(() => {
    setTheme((current) => getNextTheme(current));
  }, []);

  const scrollToElement = useCallback((sectionId: 'products' | 'about') => {
    const element = document.getElementById(sectionId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleNavigateHome = useCallback(() => {
    if (window.location.pathname !== '/') {
      window.history.pushState({}, '', '/');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNavigateSection = useCallback(
    (sectionId: 'products' | 'about') => {
      if (window.location.pathname !== '/') {
        window.history.pushState({}, '', `/#${sectionId}`);
      }
      scrollToElement(sectionId);
    },
    [scrollToElement],
  );

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar
        theme={theme}
        onToggleTheme={handleToggleTheme}
        onNavigateHome={handleNavigateHome}
        onNavigateSection={handleNavigateSection}
      />

      <main className="flex-1">
        <Hero onExploreTools={() => handleNavigateSection('products')} />
        <ProductsSection />
        <PhilosophySection />
      </main>

      <Footer onNavigateHome={handleNavigateHome} />
    </div>
  );
}
