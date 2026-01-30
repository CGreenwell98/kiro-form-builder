import React, { useState, useEffect } from 'react';
import { Theme } from '../types';
import { ThemeService } from '../services/ThemeService';
import { ThemeSelector } from './ThemeSelector';
import { ThemeEditor } from './ThemeEditor';
import { ThemeImportExport } from './ThemeImportExport';
import './ThemeCustomization.css';

interface ThemeCustomizationProps {
  themeService: ThemeService;
  isOpen: boolean;
  onClose: () => void;
  className?: string;
}

export const ThemeCustomization: React.FC<ThemeCustomizationProps> = ({
  themeService,
  isOpen,
  onClose,
  className = '',
}) => {
  const [currentTheme, setCurrentTheme] = useState<Theme>(themeService.getCurrentTheme());
  const [activeView, setActiveView] = useState<'selector' | 'editor' | 'import-export'>('selector');
  const [isEditorOpen, setIsEditorOpen] = useState(false);

  useEffect(() => {
    const handleThemeChange = (event: CustomEvent) => {
      setCurrentTheme(event.detail.theme);
    };

    window.addEventListener('themeChanged', handleThemeChange as EventListener);
    return () => {
      window.removeEventListener('themeChanged', handleThemeChange as EventListener);
    };
  }, []);

  const handleThemeChange = (theme: Theme) => {
    setCurrentTheme(theme);
  };

  const handleOpenEditor = () => {
    setIsEditorOpen(true);
  };

  const handleCloseEditor = () => {
    setIsEditorOpen(false);
  };

  const handleThemeImported = (theme: Theme) => {
    setCurrentTheme(theme);
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="theme-customization-overlay" onClick={onClose}>
        <div 
          className={`theme-customization ${className}`}
          onClick={(e) => e.stopPropagation()}
          onKeyDown={handleKeyDown}
          role="dialog"
          aria-labelledby="theme-customization-title"
          aria-modal="true"
        >
          <div className="theme-customization-header">
            <h2 id="theme-customization-title">Theme Customization</h2>
            <button
              className="theme-customization-close"
              onClick={onClose}
              aria-label="Close theme customization"
              type="button"
            >
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path d="M18 6L6 18M6 6l12 12" stroke="currentColor" strokeWidth="2" />
              </svg>
            </button>
          </div>

          <div className="theme-customization-nav">
            <button
              className={`theme-customization-nav-button ${activeView === 'selector' ? 'active' : ''}`}
              onClick={() => setActiveView('selector')}
              type="button"
            >
              Theme Selector
            </button>
            <button
              className={`theme-customization-nav-button ${activeView === 'editor' ? 'active' : ''}`}
              onClick={() => setActiveView('editor')}
              type="button"
            >
              Custom Editor
            </button>
            <button
              className={`theme-customization-nav-button ${activeView === 'import-export' ? 'active' : ''}`}
              onClick={() => setActiveView('import-export')}
              type="button"
            >
              Import/Export
            </button>
          </div>

          <div className="theme-customization-content">
            {activeView === 'selector' && (
              <div className="theme-customization-section">
                <div className="theme-customization-current">
                  <h3>Current Theme</h3>
                  <div className="theme-customization-current-info">
                    <div className="theme-preview-large">
                      <div className="theme-preview-colors">
                        <div 
                          className="theme-preview-color-large" 
                          style={{ backgroundColor: currentTheme.variables.colors['bg-primary'] }}
                        />
                        <div 
                          className="theme-preview-color-large" 
                          style={{ backgroundColor: currentTheme.variables.colors['primary-color'] }}
                        />
                        <div 
                          className="theme-preview-color-large" 
                          style={{ backgroundColor: currentTheme.variables.colors['accent-color'] }}
                        />
                      </div>
                      <div className="theme-preview-info">
                        <h4>{currentTheme.name}</h4>
                        <p>ID: {currentTheme.id}</p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="theme-customization-selector">
                  <h3>Select Theme</h3>
                  <ThemeSelector 
                    themeService={themeService}
                    onThemeChange={handleThemeChange}
                    className="theme-customization-selector-component"
                  />
                </div>

                <div className="theme-customization-actions">
                  <button
                    className="theme-customization-button primary"
                    onClick={handleOpenEditor}
                    type="button"
                  >
                    Customize Current Theme
                  </button>
                  <button
                    className="theme-customization-button secondary"
                    onClick={() => themeService.resetToDefault()}
                    type="button"
                  >
                    Reset to Default
                  </button>
                </div>
              </div>
            )}

            {activeView === 'editor' && (
              <div className="theme-customization-section">
                <div className="theme-customization-editor-info">
                  <h3>Theme Editor</h3>
                  <p>
                    Customize colors, typography, and spacing for the current theme. 
                    Changes will create a custom theme based on "{currentTheme.name}".
                  </p>
                </div>
                
                <div className="theme-customization-actions">
                  <button
                    className="theme-customization-button primary large"
                    onClick={handleOpenEditor}
                    type="button"
                  >
                    Open Theme Editor
                  </button>
                </div>
              </div>
            )}

            {activeView === 'import-export' && (
              <div className="theme-customization-section">
                <ThemeImportExport
                  themeService={themeService}
                  currentTheme={currentTheme}
                  onThemeImported={handleThemeImported}
                />
              </div>
            )}
          </div>
        </div>
      </div>

      <ThemeEditor
        themeService={themeService}
        isOpen={isEditorOpen}
        onClose={handleCloseEditor}
        onThemeChange={handleThemeChange}
      />
    </>
  );
};