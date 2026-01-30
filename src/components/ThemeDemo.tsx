import React, { useState } from 'react';
import { ThemeService } from '../services/ThemeService';
import { ThemeSelector } from './ThemeSelector';
import { ThemeEditor } from './ThemeEditor';
import { themeConsistencyChecker } from '../utils/themeConsistencyChecker';
import './ThemeDemo.css';

interface ThemeDemoProps {
  themeService: ThemeService;
}

export const ThemeDemo: React.FC<ThemeDemoProps> = ({ themeService }) => {
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [consistencyReport, setConsistencyReport] = useState<string>('');

  const handleRunConsistencyCheck = () => {
    const report = themeConsistencyChecker.checkConsistency();
    const htmlReport = themeConsistencyChecker.generateHTMLReport(report);
    setConsistencyReport(htmlReport);
  };

  const handleExportTheme = () => {
    const css = themeService.exportThemeCSS();
    const blob = new Blob([css], { type: 'text/css' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'theme.css';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="theme-demo">
      <div className="theme-demo__header">
        <h1 className="theme-demo__title">Comprehensive CSS Theming System</h1>
        <p className="theme-demo__description">
          This demo showcases the complete theming system with CSS custom properties,
          smooth transitions, and accessibility features.
        </p>
      </div>

      <div className="theme-demo__controls">
        <div className="theme-demo__control-group">
          <h2>Theme Selection</h2>
          <ThemeSelector themeService={themeService} />
        </div>

        <div className="theme-demo__control-group">
          <h2>Theme Actions</h2>
          <div className="theme-demo__actions">
            <button
              className="theme-demo__button primary"
              onClick={() => setIsEditorOpen(true)}
            >
              Open Theme Editor
            </button>
            <button
              className="theme-demo__button secondary"
              onClick={handleExportTheme}
            >
              Export Current Theme
            </button>
            <button
              className="theme-demo__button secondary"
              onClick={handleRunConsistencyCheck}
            >
              Run Consistency Check
            </button>
          </div>
        </div>
      </div>

      <div className="theme-demo__showcase">
        <h2>Theme Showcase</h2>
        <div className="theme-demo__grid">
          {/* Color Showcase */}
          <div className="theme-demo__section">
            <h3>Colors</h3>
            <div className="theme-demo__color-grid">
              <div className="theme-demo__color-item">
                <div className="theme-demo__color-swatch primary-color"></div>
                <span>Primary</span>
              </div>
              <div className="theme-demo__color-item">
                <div className="theme-demo__color-swatch accent-color"></div>
                <span>Accent</span>
              </div>
              <div className="theme-demo__color-item">
                <div className="theme-demo__color-swatch success-color"></div>
                <span>Success</span>
              </div>
              <div className="theme-demo__color-item">
                <div className="theme-demo__color-swatch error-color"></div>
                <span>Error</span>
              </div>
              <div className="theme-demo__color-item">
                <div className="theme-demo__color-swatch warning-color"></div>
                <span>Warning</span>
              </div>
            </div>
          </div>

          {/* Typography Showcase */}
          <div className="theme-demo__section">
            <h3>Typography</h3>
            <div className="theme-demo__typography">
              <h1 className="theme-demo__heading-1">Heading 1</h1>
              <h2 className="theme-demo__heading-2">Heading 2</h2>
              <h3 className="theme-demo__heading-3">Heading 3</h3>
              <p className="theme-demo__body">
                Body text with normal line height and font family.
              </p>
              <p className="theme-demo__body-secondary">
                Secondary text with muted color.
              </p>
              <code className="theme-demo__code">
                Code text with monospace font
              </code>
            </div>
          </div>

          {/* Interactive Elements */}
          <div className="theme-demo__section">
            <h3>Interactive Elements</h3>
            <div className="theme-demo__interactive">
              <button className="theme-demo__button primary">Primary Button</button>
              <button className="theme-demo__button secondary">Secondary Button</button>
              <button className="theme-demo__button danger">Danger Button</button>
              
              <div className="theme-demo__form-group">
                <label htmlFor="demo-input">Input Field</label>
                <input
                  id="demo-input"
                  type="text"
                  placeholder="Enter text here"
                  className="theme-demo__input"
                />
              </div>
              
              <div className="theme-demo__form-group">
                <label htmlFor="demo-select">Select Field</label>
                <select id="demo-select" className="theme-demo__select">
                  <option>Option 1</option>
                  <option>Option 2</option>
                  <option>Option 3</option>
                </select>
              </div>
            </div>
          </div>

          {/* Status Messages */}
          <div className="theme-demo__section">
            <h3>Status Messages</h3>
            <div className="theme-demo__status-messages">
              <div className="theme-demo__message success">
                <strong>Success:</strong> Operation completed successfully!
              </div>
              <div className="theme-demo__message error">
                <strong>Error:</strong> Something went wrong.
              </div>
              <div className="theme-demo__message warning">
                <strong>Warning:</strong> Please check your input.
              </div>
              <div className="theme-demo__message info">
                <strong>Info:</strong> Here's some helpful information.
              </div>
            </div>
          </div>

          {/* Cards and Surfaces */}
          <div className="theme-demo__section">
            <h3>Cards & Surfaces</h3>
            <div className="theme-demo__cards">
              <div className="theme-demo__card">
                <h4>Primary Card</h4>
                <p>This card uses the primary background color.</p>
              </div>
              <div className="theme-demo__card secondary">
                <h4>Secondary Card</h4>
                <p>This card uses the secondary background color.</p>
              </div>
              <div className="theme-demo__card elevated">
                <h4>Elevated Card</h4>
                <p>This card has elevation with shadow.</p>
              </div>
            </div>
          </div>

          {/* Spacing Showcase */}
          <div className="theme-demo__section">
            <h3>Spacing System</h3>
            <div className="theme-demo__spacing">
              <div className="theme-demo__spacing-item xs">XS (4px)</div>
              <div className="theme-demo__spacing-item sm">SM (8px)</div>
              <div className="theme-demo__spacing-item md">MD (16px)</div>
              <div className="theme-demo__spacing-item lg">LG (24px)</div>
              <div className="theme-demo__spacing-item xl">XL (32px)</div>
            </div>
          </div>
        </div>
      </div>

      {/* Consistency Report */}
      {consistencyReport && (
        <div className="theme-demo__report">
          <h2>Theme Consistency Report</h2>
          <div
            className="theme-demo__report-content"
            dangerouslySetInnerHTML={{ __html: consistencyReport }}
          />
        </div>
      )}

      {/* Theme Editor Modal */}
      <ThemeEditor
        themeService={themeService}
        isOpen={isEditorOpen}
        onClose={() => setIsEditorOpen(false)}
      />
    </div>
  );
};