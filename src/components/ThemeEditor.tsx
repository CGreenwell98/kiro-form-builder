import React, { useState, useEffect } from 'react';
import { ThemeService } from '../services/ThemeService';
import { Theme, ThemeVariables } from '../types';
import './ThemeEditor.css';

interface ThemeEditorProps {
  themeService: ThemeService;
  isOpen: boolean;
  onClose: () => void;
  onThemeChange?: (theme: Theme) => void;
}

interface ColorGroup {
  title: string;
  variables: Array<{ key: string; label: string; value: string }>;
}

export const ThemeEditor: React.FC<ThemeEditorProps> = ({
  themeService,
  isOpen,
  onClose,
  onThemeChange,
}) => {
  const [currentTheme, setCurrentTheme] = useState<Theme>(themeService.getCurrentTheme());
  const [customVariables, setCustomVariables] = useState<Partial<ThemeVariables>>({});
  const [activeTab, setActiveTab] = useState<'colors' | 'fonts' | 'spacing'>('colors');
  const [previewMode, setPreviewMode] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setCurrentTheme(themeService.getCurrentTheme());
      setCustomVariables({});
      setPreviewMode(false);
    }
  }, [isOpen, themeService]);

  const handleVariableChange = (category: keyof ThemeVariables, key: string, value: string) => {
    const newCustomVariables = {
      ...customVariables,
      [category]: {
        ...customVariables[category],
        [key]: value,
      },
    };
    
    setCustomVariables(newCustomVariables);
    
    if (previewMode) {
      themeService.applyCustomTheme(newCustomVariables);
    }
  };

  const handlePreviewToggle = () => {
    if (!previewMode) {
      themeService.applyCustomTheme(customVariables);
      setPreviewMode(true);
    } else {
      themeService.setTheme(currentTheme.id);
      setPreviewMode(false);
    }
  };

  const handleApplyChanges = () => {
    themeService.applyCustomTheme(customVariables);
    const newTheme = themeService.getCurrentTheme();
    onThemeChange?.(newTheme);
    onClose();
  };

  const handleReset = () => {
    setCustomVariables({});
    themeService.setTheme(currentTheme.id);
    setPreviewMode(false);
  };

  const handleExportTheme = () => {
    const css = themeService.exportThemeCSS();
    const blob = new Blob([css], { type: 'text/css' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${currentTheme.name.toLowerCase().replace(/\s+/g, '-')}-theme.css`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportTheme = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const css = e.target?.result as string;
        const importedTheme = themeService.importThemeFromCSS(css);
        
        // Apply the imported theme variables as custom overrides
        setCustomVariables(importedTheme.variables);
        
        if (previewMode) {
          themeService.applyCustomTheme(importedTheme.variables);
        }
      } catch (error) {
        console.error('Failed to import theme:', error);
        alert('Failed to import theme. Please check the file format.');
      }
    };
    reader.readAsText(file);
  };

  const getColorGroups = (): ColorGroup[] => {
    const colors = { ...currentTheme.variables.colors, ...customVariables.colors };
    
    return [
      {
        title: 'Background Colors',
        variables: [
          { key: 'bg-primary', label: 'Primary Background', value: colors['bg-primary'] || '' },
          { key: 'bg-secondary', label: 'Secondary Background', value: colors['bg-secondary'] || '' },
          { key: 'bg-card', label: 'Card Background', value: colors['bg-card'] || '' },
          { key: 'hover-bg', label: 'Hover Background', value: colors['hover-bg'] || '' },
        ],
      },
      {
        title: 'Text Colors',
        variables: [
          { key: 'text-primary', label: 'Primary Text', value: colors['text-primary'] || '' },
          { key: 'text-secondary', label: 'Secondary Text', value: colors['text-secondary'] || '' },
          { key: 'text-muted', label: 'Muted Text', value: colors['text-muted'] || '' },
        ],
      },
      {
        title: 'Accent Colors',
        variables: [
          { key: 'primary-color', label: 'Primary Color', value: colors['primary-color'] || '' },
          { key: 'accent-color', label: 'Accent Color', value: colors['accent-color'] || '' },
          { key: 'focus-ring', label: 'Focus Ring', value: colors['focus-ring'] || '' },
        ],
      },
      {
        title: 'Status Colors',
        variables: [
          { key: 'success-color', label: 'Success', value: colors['success-color'] || '' },
          { key: 'error-color', label: 'Error', value: colors['error-color'] || '' },
          { key: 'warning-color', label: 'Warning', value: colors['warning-color'] || '' },
        ],
      },
      {
        title: 'Border & Shadow',
        variables: [
          { key: 'border-color', label: 'Border Color', value: colors['border-color'] || '' },
          { key: 'shadow-color', label: 'Shadow Color', value: colors['shadow-color'] || '' },
        ],
      },
    ];
  };

  if (!isOpen) return null;

  return (
    <div className="theme-editor-overlay" onClick={onClose}>
      <div className="theme-editor" onClick={(e) => e.stopPropagation()}>
        <div className="theme-editor__header">
          <h2 className="theme-editor__title">Theme Editor</h2>
          <div className="theme-editor__actions">
            <button
              className={`theme-editor__preview-btn ${previewMode ? 'theme-editor__preview-btn--active' : ''}`}
              onClick={handlePreviewToggle}
            >
              {previewMode ? 'Stop Preview' : 'Preview Changes'}
            </button>
            <button className="theme-editor__close" onClick={onClose} aria-label="Close theme editor">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708z" />
              </svg>
            </button>
          </div>
        </div>

        <div className="theme-editor__tabs">
          <button
            className={`theme-editor__tab ${activeTab === 'colors' ? 'theme-editor__tab--active' : ''}`}
            onClick={() => setActiveTab('colors')}
          >
            Colors
          </button>
          <button
            className={`theme-editor__tab ${activeTab === 'fonts' ? 'theme-editor__tab--active' : ''}`}
            onClick={() => setActiveTab('fonts')}
          >
            Typography
          </button>
          <button
            className={`theme-editor__tab ${activeTab === 'spacing' ? 'theme-editor__tab--active' : ''}`}
            onClick={() => setActiveTab('spacing')}
          >
            Spacing
          </button>
        </div>

        <div className="theme-editor__content">
          {activeTab === 'colors' && (
            <div className="theme-editor__colors">
              {getColorGroups().map((group) => (
                <div key={group.title} className="theme-editor__color-group">
                  <h3 className="theme-editor__group-title">{group.title}</h3>
                  <div className="theme-editor__color-grid">
                    {group.variables.map((variable) => (
                      <div key={variable.key} className="theme-editor__color-item">
                        <label className="theme-editor__color-label">
                          <span className="theme-editor__color-name">{variable.label}</span>
                          <div className="theme-editor__color-input-wrapper">
                            <input
                              type="color"
                              className="theme-editor__color-input"
                              value={variable.value}
                              onChange={(e) => handleVariableChange('colors', variable.key, e.target.value)}
                            />
                            <input
                              type="text"
                              className="theme-editor__color-text"
                              value={variable.value}
                              onChange={(e) => handleVariableChange('colors', variable.key, e.target.value)}
                              placeholder="#000000"
                            />
                          </div>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {activeTab === 'fonts' && (
            <div className="theme-editor__fonts">
              <div className="theme-editor__font-group">
                <h3 className="theme-editor__group-title">Font Families</h3>
                <div className="theme-editor__font-item">
                  <label className="theme-editor__font-label">
                    <span>Primary Font</span>
                    <input
                      type="text"
                      className="theme-editor__font-input"
                      value={customVariables.fonts?.['font-primary'] || currentTheme.variables.fonts['font-primary']}
                      onChange={(e) => handleVariableChange('fonts', 'font-primary', e.target.value)}
                      placeholder="Font family"
                    />
                  </label>
                </div>
                <div className="theme-editor__font-item">
                  <label className="theme-editor__font-label">
                    <span>Secondary Font</span>
                    <input
                      type="text"
                      className="theme-editor__font-input"
                      value={customVariables.fonts?.['font-secondary'] || currentTheme.variables.fonts['font-secondary']}
                      onChange={(e) => handleVariableChange('fonts', 'font-secondary', e.target.value)}
                      placeholder="Font family"
                    />
                  </label>
                </div>
              </div>
              
              <div className="theme-editor__font-group">
                <h3 className="theme-editor__group-title">Line Heights</h3>
                <div className="theme-editor__font-item">
                  <label className="theme-editor__font-label">
                    <span>Base Line Height</span>
                    <input
                      type="text"
                      className="theme-editor__font-input"
                      value={customVariables.fonts?.['line-height-base'] || currentTheme.variables.fonts['line-height-base']}
                      onChange={(e) => handleVariableChange('fonts', 'line-height-base', e.target.value)}
                      placeholder="1.5"
                    />
                  </label>
                </div>
                <div className="theme-editor__font-item">
                  <label className="theme-editor__font-label">
                    <span>Heading Line Height</span>
                    <input
                      type="text"
                      className="theme-editor__font-input"
                      value={customVariables.fonts?.['line-height-heading'] || currentTheme.variables.fonts['line-height-heading']}
                      onChange={(e) => handleVariableChange('fonts', 'line-height-heading', e.target.value)}
                      placeholder="1.2"
                    />
                  </label>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'spacing' && (
            <div className="theme-editor__spacing">
              <div className="theme-editor__spacing-group">
                <h3 className="theme-editor__group-title">Spacing Scale</h3>
                {Object.entries(currentTheme.variables.spacing).map(([key, value]) => (
                  <div key={key} className="theme-editor__spacing-item">
                    <label className="theme-editor__spacing-label">
                      <span className="theme-editor__spacing-name">{key.replace(/-/g, ' ')}</span>
                      <input
                        type="text"
                        className="theme-editor__spacing-input"
                        value={customVariables.spacing?.[key] || value}
                        onChange={(e) => handleVariableChange('spacing', key, e.target.value)}
                        placeholder={value}
                      />
                    </label>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="theme-editor__footer">
          <div className="theme-editor__import-export">
            <input
              type="file"
              id="theme-import"
              accept=".css"
              onChange={handleImportTheme}
              style={{ display: 'none' }}
            />
            <label htmlFor="theme-import" className="theme-editor__import-btn">
              Import Theme
            </label>
            <button className="theme-editor__export-btn" onClick={handleExportTheme}>
              Export Theme
            </button>
          </div>
          
          <div className="theme-editor__main-actions">
            <button className="theme-editor__reset-btn" onClick={handleReset}>
              Reset
            </button>
            <button className="theme-editor__apply-btn" onClick={handleApplyChanges}>
              Apply Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};