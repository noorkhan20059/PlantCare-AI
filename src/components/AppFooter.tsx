import React from 'react';
import { Leaf } from 'lucide-react';
import { AppScreen } from './AppHeader';

interface AppFooterProps {
  onNavigate: (screen: AppScreen, hash?: string) => void;
}

export const AppFooter: React.FC<AppFooterProps> = ({ onNavigate }) => {
  const handleNav = (e: React.MouseEvent, screen: AppScreen, hash?: string) => {
    e.preventDefault();
    onNavigate(screen, hash);
  };

  return (
    <footer id="about" className="bg-light-surface-container-low border-t border-light-outline-variant/60 py-8">
      <div className="max-w-7xl mx-auto px-4 md:px-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex flex-col gap-1 max-w-md">
          <div className="flex items-center gap-2">
            <Leaf className="w-5 h-5 text-light-primary" aria-hidden="true" />
            <span className="font-headline text-[18px] leading-6 font-semibold text-light-on-surface">
              PlantCare AI
            </span>
          </div>
          <p className="text-[13px] leading-[19px] text-light-on-surface-variant">
            AI predictions assist agricultural scouting and are not a substitute for confirmed laboratory plant pathology.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-6 text-[13px] leading-[19px] text-light-on-surface-variant">
          <a
            href="#home"
            onClick={(e) => handleNav(e, 'home')}
            className="hover:text-light-primary transition-colors"
          >
            Home
          </a>
          <a
            href="#detection"
            onClick={(e) => handleNav(e, 'detection')}
            className="hover:text-light-primary transition-colors"
          >
            Disease Detection
          </a>
          <a
            href="#plant-library"
            onClick={(e) => handleNav(e, 'home', 'plant-library')}
            className="hover:text-light-primary transition-colors"
          >
            Plant Library
          </a>
          <span className="font-mono text-[12px] leading-4 font-medium">
            v1.0 • Local Storage Ready
          </span>
        </div>
      </div>
    </footer>
  );
};
