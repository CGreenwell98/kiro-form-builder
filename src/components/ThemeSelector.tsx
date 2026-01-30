import React, { useState, useEffect } from 'react';
import { ThemeService } from '../services/ThemeService';
import { Theme } from '../types';
import './ThemeSelector.css';

interface ThemeSelectorProps {
  themeService: ThemeService;
  onThemeChange?: (theme: Theme) => void;
}

export const ThemeSelector: React.FC<ThemeSelectorProps> = ({
  themeService,
  onThemeChange,
}) => {
  const [currentTheme, setCurrentTheme] = useState<Theme>(themeService.getCurrentTheme());
  const [availableThemes, setAvailableThemes] = useState<Theme[]>(themeService.getAvailableThemes());
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleThemeChange = (event: CustomEvent) => {
      const newTheme = event.detail.theme;
      setCurrentTheme(newTheme);
      onThemeChange?.(newTheme);
    };

    window.addEventListener('themeChanged', handleThemeChange as EventListener);
    return () => {
      window.removeEventListener('themeChanged', handleThemeChange as EventListener);
    };
  }, [onThemeChange]);

  const handleThemeSelect = (themeId: string) => {
    try {
      themeService.setTheme(themeId);
      setIsOpen(false);
    } catch (error) {
      console.error('Failed to set theme:', error);
    }
  };

  const handleToggleDarkMode = () => {
    themeService.toggleDarkMode();
  };

  return (
    <div className="theme-selector">
      <button
        className="theme-selector__trigger"
        onClick={() => setIsOpen(!isOpen)}
        aria-label="Select theme"
        aria-expanded={isOpen}
        aria-haspopup="listbox"
      >
        <span className="theme-selector__current">
          <span className="theme-selector__preview" data-theme={currentTheme.id} />
          <span className="theme-selector__name">{currentTheme.name}</span>
        </span>
        <svg
          className={`theme-selector__arrow ${isOpen ? 'theme-selector__arrow--open' : ''}`}
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="currentColor"
        >
          <path d="M4 6l4 4 4-4H4z" />
        </svg>
      </button>

      {isOpen && (
        <div className="theme-selector__dropdown" role="listbox">
          {availableThemes.map((theme) => (
            <button
              key={theme.id}
              className={`theme-selector__option ${
                theme.id === currentTheme.id ? 'theme-selector__option--selected' : ''
              }`}
              onClick={() => handleThemeSelect(theme.id)}
              role="option"
              aria-selected={theme.id === currentTheme.id}
            >
              <span className="theme-selector__option-preview" data-theme={theme.id} />
              <span className="theme-selector__option-name">{theme.name}</span>
              {theme.id === currentTheme.id && (
                <svg
                  className="theme-selector__check"
                  width="16"
                  height="16"
                  viewBox="0 0 16 16"
                  fill="currentColor"
                >
                  <path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0z" />
                </svg>
              )}
            </button>
          ))}
          
          <div className="theme-selector__divider" />
          
          <button
            className="theme-selector__quick-toggle"
            onClick={handleToggleDarkMode}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              {themeService.isDarkMode() ? (
                <path d="M8 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM8 0a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 0zm0 13a.5.5 0 0 1 .5.5v2a.5.5 0 0 1-1 0v-2A.5.5 0 0 1 8 13zm8-5a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2a.5.5 0 0 1 .5.5zM3 8a.5.5 0 0 1-.5.5h-2a.5.5 0 0 1 0-1h2A.5.5 0 0 1 3 8zm10.657-5.657a.5.5 0 0 1 0 .707l-1.414 1.415a.5.5 0 1 1-.707-.708l1.414-1.414a.5.5 0 0 1 .707 0zm-9.193 9.193a.5.5 0 0 1 0 .707L3.05 13.657a.5.5 0 0 1-.707-.707l1.414-1.414a.5.5 0 0 1 .707 0zm9.193 2.121a.5.5 0 0 1-.707 0l-1.414-1.414a.5.5 0 0 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .707zM4.464 4.465a.5.5 0 0 1-.707 0L2.343 3.05a.5.5 0 1 1 .707-.707l1.414 1.414a.5.5 0 0 1 0 .708z" />
              ) : (
                <path d="M6 .278a.768.768 0 0 1 .08.858 7.208 7.208 0 0 0-.878 3.46c0 4.021 3.278 7.277 7.318 7.277.527 0 1.04-.055 1.533-.16a.787.787 0 0 1 .81.316.733.733 0 0 1-.031.893A8.349 8.349 0 0 1 8.344 16C3.734 16 0 12.286 0 7.71 0 4.266 2.114 1.312 5.124.06A.752.752 0 0 1 6 .278z" />
              )}
            </svg>
            {themeService.isDarkMode() ? 'Switch to Light' : 'Switch to Dark'}
          </button>
        </div>
      )}
    </div>
  );
};