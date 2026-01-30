import React, { useState, useRef } from 'react';
import { ThemeService } from '../services/ThemeService';
import { Theme } from '../types';
import './ThemeImportExport.css';

interface ThemeImportExportProps {
  themeService: ThemeService;
  currentTheme: Theme;
  onThemeImported?: (theme: Theme) => void;
  className?: string;
}

export const ThemeImportExport: React.FC<ThemeImportExportProps> = ({
  themeService,
  currentTheme,
  onThemeImported,
  className,
}) => {
  const [importStatus, setImportStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [importMessage, setImportMessage] = useState('');
  const [exportStatus, setExportStatus] = useState<'idle' | 'success'>('idle');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExportCSS = () => {
    try {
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
      
      setExportStatus('success');
      setTimeout(() => setExportStatus('idle'), 3000);
    } catch (error) {
      console.error('Failed to export theme:', error);
    }
  };

  const handleExportJSON = () => {
    try {
      const themeData = {
        ...currentTheme,
        exportedAt: new Date().toISOString(),
        version: '1.0.0',
      };
      
      const json = JSON.stringify(themeData, null, 2);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${currentTheme.name.toLowerCase().replace(/\s+/g, '-')}-theme.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      setExportStatus('success');
      setTimeout(() => setExportStatus('idle'), 3000);
    } catch (error) {
      console.error('Failed to export theme:', error);
    }
  };

  const handleImportFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        let importedTheme: Theme;

        if (file.name.endsWith('.css')) {
          importedTheme = themeService.importThemeFromCSS(content);
        } else if (file.name.endsWith('.json')) {
          const themeData = JSON.parse(content);
          importedTheme = {
            id: themeData.id || 'imported',
            name: themeData.name || 'Imported Theme',
            variables: themeData.variables,
          };
        } else {
          throw new Error('Unsupported file format. Please use .css or .json files.');
        }

        // Apply the imported theme
        themeService.applyCustomTheme(importedTheme.variables);
        onThemeImported?.(importedTheme);
        
        setImportStatus('success');
        setImportMessage(`Successfully imported theme: ${importedTheme.name}`);
        setTimeout(() => {
          setImportStatus('idle');
          setImportMessage('');
        }, 5000);
      } catch (error) {
        console.error('Failed to import theme:', error);
        setImportStatus('error');
        setImportMessage(
          error instanceof Error 
            ? error.message 
            : 'Failed to import theme. Please check the file format.'
        );
        setTimeout(() => {
          setImportStatus('idle');
          setImportMessage('');
        }, 5000);
      }
    };

    reader.readAsText(file);
    
    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleImportClick = () => {
    fileInputRef.current?.click();
  };

  const handleCopyCSS = async () => {
    try {
      const css = themeService.exportThemeCSS();
      await navigator.clipboard.writeText(css);
      setExportStatus('success');
      setTimeout(() => setExportStatus('idle'), 3000);
    } catch (error) {
      console.error('Failed to copy CSS to clipboard:', error);
    }
  };

  const handleCopyJSON = async () => {
    try {
      const themeData = {
        ...currentTheme,
        exportedAt: new Date().toISOString(),
        version: '1.0.0',
      };
      
      const json = JSON.stringify(themeData, null, 2);
      await navigator.clipboard.writeText(json);
      setExportStatus('success');
      setTimeout(() => setExportStatus('idle'), 3000);
    } catch (error) {
      console.error('Failed to copy JSON to clipboard:', error);
    }
  };

  return (
    <div className={`theme-import-export${className ? ` ${className}` : ''}`}>
      <div className="theme-import-export-section">
        <h3 className="theme-import-export-title">Export Theme</h3>
        <p className="theme-import-export-description">
          Export your current theme to share with others or backup your customizations.
        </p>
        
        <div className="theme-import-export-actions">
          <div className="theme-import-export-group">
            <h4>Download Files</h4>
            <div className="theme-import-export-buttons">
              <button
                className="theme-import-export-button primary"
                onClick={handleExportCSS}
                type="button"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M8.5 1.5A1.5 1.5 0 0 0 7 0H4.5A1.5 1.5 0 0 0 3 1.5v13A1.5 1.5 0 0 0 4.5 16h7a1.5 1.5 0 0 0 1.5-1.5V4.707a1 1 0 0 0-.293-.707L9.293 1.586A1 1 0 0 0 8.5 1.5zM11 14H5a1 1 0 0 1 0-2h6a1 1 0 0 1 0 2zm0-3H5a1 1 0 0 1 0-2h6a1 1 0 0 1 0 2zm0-3H5a1 1 0 0 1 0-2h6a1 1 0 0 1 0 2z"/>
                </svg>
                Export as CSS
              </button>
              <button
                className="theme-import-export-button secondary"
                onClick={handleExportJSON}
                type="button"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M8.5 1.5A1.5 1.5 0 0 0 7 0H4.5A1.5 1.5 0 0 0 3 1.5v13A1.5 1.5 0 0 0 4.5 16h7a1.5 1.5 0 0 0 1.5-1.5V4.707a1 1 0 0 0-.293-.707L9.293 1.586A1 1 0 0 0 8.5 1.5zM11 14H5a1 1 0 0 1 0-2h6a1 1 0 0 1 0 2zm0-3H5a1 1 0 0 1 0-2h6a1 1 0 0 1 0 2zm0-3H5a1 1 0 0 1 0-2h6a1 1 0 0 1 0 2z"/>
                </svg>
                Export as JSON
              </button>
            </div>
          </div>

          <div className="theme-import-export-group">
            <h4>Copy to Clipboard</h4>
            <div className="theme-import-export-buttons">
              <button
                className="theme-import-export-button outline"
                onClick={handleCopyCSS}
                type="button"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M4 1.5H3a2 2 0 0 0-2 2V14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V3.5a2 2 0 0 0-2-2h-1v1h1a1 1 0 0 1 1 1V14a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1h1v-1z"/>
                  <path d="M9.5 1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-3a.5.5 0 0 1-.5-.5v-1a.5.5 0 0 1 .5-.5h3zm-3-1A1.5 1.5 0 0 0 5 1.5v1A1.5 1.5 0 0 0 6.5 4h3A1.5 1.5 0 0 0 11 2.5v-1A1.5 1.5 0 0 0 9.5 0h-3z"/>
                </svg>
                Copy CSS
              </button>
              <button
                className="theme-import-export-button outline"
                onClick={handleCopyJSON}
                type="button"
              >
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                  <path d="M4 1.5H3a2 2 0 0 0-2 2V14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V3.5a2 2 0 0 0-2-2h-1v1h1a1 1 0 0 1 1 1V14a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V3.5a1 1 0 0 1 1-1h1v-1z"/>
                  <path d="M9.5 1a.5.5 0 0 1 .5.5v1a.5.5 0 0 1-.5.5h-3a.5.5 0 0 1-.5-.5v-1a.5.5 0 0 1 .5-.5h3zm-3-1A1.5 1.5 0 0 0 5 1.5v1A1.5 1.5 0 0 0 6.5 4h3A1.5 1.5 0 0 0 11 2.5v-1A1.5 1.5 0 0 0 9.5 0h-3z"/>
                </svg>
                Copy JSON
              </button>
            </div>
          </div>
        </div>

        {exportStatus === 'success' && (
          <div className="theme-import-export-status success">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0z"/>
            </svg>
            Theme exported successfully!
          </div>
        )}
      </div>

      <div className="theme-import-export-divider" />

      <div className="theme-import-export-section">
        <h3 className="theme-import-export-title">Import Theme</h3>
        <p className="theme-import-export-description">
          Import a theme from a CSS or JSON file. Supported formats: .css (CSS variables) and .json (theme data).
        </p>
        
        <div className="theme-import-export-actions">
          <input
            ref={fileInputRef}
            type="file"
            accept=".css,.json"
            onChange={handleImportFile}
            style={{ display: 'none' }}
            aria-label="Import theme file"
          />
          
          <button
            className="theme-import-export-button primary large"
            onClick={handleImportClick}
            type="button"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
              <path d="M.5 9.9a.5.5 0 0 1 .5.5v2.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5a.5.5 0 0 1 1 0v2.5a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2v-2.5a.5.5 0 0 1 .5-.5z"/>
              <path d="M7.646 1.146a.5.5 0 0 1 .708 0l3 3a.5.5 0 0 1-.708.708L8.5 2.707V11.5a.5.5 0 0 1-1 0V2.707L5.354 4.854a.5.5 0 1 1-.708-.708l3-3z"/>
            </svg>
            Choose File to Import
          </button>
        </div>

        {importStatus !== 'idle' && (
          <div className={`theme-import-export-status ${importStatus}`}>
            {importStatus === 'success' ? (
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0z"/>
              </svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                <path d="M8.982 1.566a1.13 1.13 0 0 0-1.96 0L.165 13.233c-.457.778.091 1.767.98 1.767h13.713c.889 0 1.438-.99.98-1.767L8.982 1.566zM8 5c.535 0 .954.462.9.995l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 5.995A.905.905 0 0 1 8 5zm.002 6a1 1 0 1 1 0 2 1 1 0 0 1 0-2z"/>
              </svg>
            )}
            {importMessage}
          </div>
        )}
      </div>

      <div className="theme-import-export-section">
        <h3 className="theme-import-export-title">Theme Preview</h3>
        <div className="theme-import-export-preview">
          <div className="theme-preview-card">
            <div className="theme-preview-header">
              <h4>{currentTheme.name}</h4>
              <span className="theme-preview-id">ID: {currentTheme.id}</span>
            </div>
            <div className="theme-preview-colors">
              <div className="theme-preview-color-row">
                <span>Background:</span>
                <div className="theme-preview-color-samples">
                  <div 
                    className="theme-preview-color-sample"
                    style={{ backgroundColor: currentTheme.variables.colors['bg-primary'] }}
                    title={`Primary: ${currentTheme.variables.colors['bg-primary']}`}
                  />
                  <div 
                    className="theme-preview-color-sample"
                    style={{ backgroundColor: currentTheme.variables.colors['bg-secondary'] }}
                    title={`Secondary: ${currentTheme.variables.colors['bg-secondary']}`}
                  />
                  <div 
                    className="theme-preview-color-sample"
                    style={{ backgroundColor: currentTheme.variables.colors['bg-card'] }}
                    title={`Card: ${currentTheme.variables.colors['bg-card']}`}
                  />
                </div>
              </div>
              <div className="theme-preview-color-row">
                <span>Text:</span>
                <div className="theme-preview-color-samples">
                  <div 
                    className="theme-preview-color-sample"
                    style={{ backgroundColor: currentTheme.variables.colors['text-primary'] }}
                    title={`Primary: ${currentTheme.variables.colors['text-primary']}`}
                  />
                  <div 
                    className="theme-preview-color-sample"
                    style={{ backgroundColor: currentTheme.variables.colors['text-secondary'] }}
                    title={`Secondary: ${currentTheme.variables.colors['text-secondary']}`}
                  />
                  <div 
                    className="theme-preview-color-sample"
                    style={{ backgroundColor: currentTheme.variables.colors['text-muted'] }}
                    title={`Muted: ${currentTheme.variables.colors['text-muted']}`}
                  />
                </div>
              </div>
              <div className="theme-preview-color-row">
                <span>Accent:</span>
                <div className="theme-preview-color-samples">
                  <div 
                    className="theme-preview-color-sample"
                    style={{ backgroundColor: currentTheme.variables.colors['primary-color'] }}
                    title={`Primary: ${currentTheme.variables.colors['primary-color']}`}
                  />
                  <div 
                    className="theme-preview-color-sample"
                    style={{ backgroundColor: currentTheme.variables.colors['accent-color'] }}
                    title={`Accent: ${currentTheme.variables.colors['accent-color']}`}
                  />
                  <div 
                    className="theme-preview-color-sample"
                    style={{ backgroundColor: currentTheme.variables.colors['focus-ring'] }}
                    title={`Focus: ${currentTheme.variables.colors['focus-ring']}`}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};