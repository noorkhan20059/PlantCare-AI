import React, { useState } from 'react';
import { Leaf, Menu, X } from 'lucide-react';

export type AppScreen = 'home' | 'detection' | 'report';

interface AppHeaderProps {
  currentScreen: AppScreen;
  onNavigate: (screen: AppScreen, hash?: string) => void;
}

export const AppHeader: React.FC<AppHeaderProps> = ({ currentScreen, onNavigate }) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (
    e: React.MouseEvent,
    screen: AppScreen,
    hash?: string,
  ) => {
    e.preventDefault();
    setMobileOpen(false);
    onNavigate(screen, hash);
  };

  const navLinkClass = (active: boolean) =>
    `font-label text-[14px] leading-5 font-semibold whitespace-nowrap shrink-0 py-1 transition-colors duration-150 ${
      active
        ? 'text-light-primary border-b-2 border-light-primary'
        : 'text-light-on-surface-variant hover:text-light-primary'
    }`;

  const mobileLinkClass = (active: boolean) =>
    `px-4 py-2.5 rounded-md font-label text-[14px] font-semibold text-left transition-colors ${
      active
        ? 'bg-light-primary-container text-light-on-primary-container'
        : 'text-light-on-surface-variant hover:bg-light-surface-container-low'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-light-surface/90 backdrop-blur-md border-b border-light-outline-variant/60">
      <div className="max-w-7xl mx-auto px-4 md:px-6 h-16 flex items-center justify-between gap-4">
        <a
          href="#home"
          onClick={(e) => handleLinkClick(e, 'home')}
          className="flex items-center gap-2 shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald rounded-md"
        >
          <div className="w-9 h-9 rounded-md bg-light-primary text-light-on-primary flex items-center justify-center shadow-sm">
            <Leaf className="w-5 h-5" aria-hidden="true" />
          </div>
          <span className="font-headline text-[18px] leading-6 font-semibold text-light-on-surface whitespace-nowrap">
            PlantCare AI
          </span>
        </a>

        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-6">
          <a
            href="#home"
            onClick={(e) => handleLinkClick(e, 'home')}
            className={navLinkClass(currentScreen === 'home')}
            aria-current={currentScreen === 'home' ? 'page' : undefined}
          >
            Home
          </a>
          <a
            href="#detection"
            onClick={(e) => handleLinkClick(e, 'detection')}
            className={navLinkClass(currentScreen === 'detection' || currentScreen === 'report')}
            aria-current={currentScreen === 'detection' || currentScreen === 'report' ? 'page' : undefined}
          >
            Disease Detection
          </a>
          <a
            href="#plant-library"
            onClick={(e) => handleLinkClick(e, 'home', 'plant-library')}
            className={navLinkClass(false)}
          >
            Plant Library
          </a>
          <a
            href="#recent-scans"
            onClick={(e) => handleLinkClick(e, 'detection', 'recent-scans')}
            className={navLinkClass(false)}
          >
            History
          </a>
          <a
            href="#about"
            onClick={(e) => handleLinkClick(e, 'home', 'about')}
            className={navLinkClass(false)}
          >
            About
          </a>
        </nav>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onNavigate('detection', 'upload-panel');
            }}
            className="hidden sm:inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-md bg-light-primary text-light-on-primary font-label text-[14px] font-semibold shadow-sm hover:bg-light-on-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Get Started
          </button>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-md bg-light-surface-container-low text-light-on-surface border border-light-outline-variant cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" aria-hidden="true" /> : <Menu className="w-5 h-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-light-outline-variant/60 bg-light-surface-bright px-4 py-4">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-2">
            <button
              type="button"
              onClick={(e) => handleLinkClick(e, 'home')}
              className={mobileLinkClass(currentScreen === 'home')}
            >
              Home
            </button>
            <button
              type="button"
              onClick={(e) => handleLinkClick(e, 'detection')}
              className={mobileLinkClass(currentScreen === 'detection' || currentScreen === 'report')}
            >
              Disease Detection
            </button>
            <button
              type="button"
              onClick={(e) => handleLinkClick(e, 'home', 'plant-library')}
              className={mobileLinkClass(false)}
            >
              Plant Library
            </button>
            <button
              type="button"
              onClick={(e) => handleLinkClick(e, 'detection', 'recent-scans')}
              className={mobileLinkClass(false)}
            >
              History
            </button>
            <button
              type="button"
              onClick={(e) => handleLinkClick(e, 'home', 'about')}
              className={mobileLinkClass(false)}
            >
              About
            </button>
          </nav>
        </div>
      )}
    </header>
  );
};
