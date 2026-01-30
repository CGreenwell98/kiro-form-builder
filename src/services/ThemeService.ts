import { Theme, ThemeVariables } from '../types';

export class ThemeService {
  private static readonly STORAGE_KEY = 'form-builder-theme';
  private static readonly DEFAULT_THEME_ID = 'light';

  private themes: Map<string, Theme> = new Map();
  private currentTheme: Theme;

  constructor() {
    this.initializeThemes();
    this.currentTheme = this.loadSavedTheme();
    this.applyTheme(this.currentTheme);
  }

  /**
   * Get the currently active theme
   */
  getCurrentTheme(): Theme {
    return this.currentTheme;
  }

  /**
   * Apply theme with smooth transitions
   */
  setTheme(themeId: string): void {
    const theme = this.themes.get(themeId);
    
    if (!theme) {
      throw new Error(`Theme with ID '${themeId}' not found`);
    }

    // Add theme switching class to prevent transition flicker
    document.documentElement.classList.add('theme-switching');

    this.currentTheme = theme;
    this.applyTheme(theme);
    this.saveThemePreference(themeId);

    // Remove theme switching class after a brief delay
    setTimeout(() => {
      document.documentElement.classList.remove('theme-switching');
      document.documentElement.classList.add('theme-transition-enter');
      
      // Remove transition class after animation
      setTimeout(() => {
        document.documentElement.classList.remove('theme-transition-enter');
      }, 300);
    }, 50);
  }

  /**
   * Get all available themes
   */
  getAvailableThemes(): Theme[] {
    return Array.from(this.themes.values());
  }

  /**
   * Apply custom theme variables with smooth transitions
   */
  applyCustomTheme(variables: Partial<ThemeVariables>): void {
    // Add theme switching class to prevent transition flicker
    document.documentElement.classList.add('theme-switching');

    const customTheme: Theme = {
      id: 'custom',
      name: 'Custom Theme',
      variables: {
        colors: {
          ...this.currentTheme.variables.colors,
          ...(variables.colors || {}),
        },
        fonts: {
          ...this.currentTheme.variables.fonts,
          ...(variables.fonts || {}),
        },
        spacing: {
          ...this.currentTheme.variables.spacing,
          ...(variables.spacing || {}),
        },
        breakpoints: {
          ...this.currentTheme.variables.breakpoints,
          ...(variables.breakpoints || {}),
        },
      },
    };

    this.applyTheme(customTheme);
    this.currentTheme = customTheme;

    // Remove theme switching class after a brief delay
    setTimeout(() => {
      document.documentElement.classList.remove('theme-switching');
      document.documentElement.classList.add('theme-transition-enter');
      
      // Remove transition class after animation
      setTimeout(() => {
        document.documentElement.classList.remove('theme-transition-enter');
      }, 300);
    }, 50);
  }

  /**
   * Reset to default theme
   */
  resetToDefault(): void {
    this.setTheme(ThemeService.DEFAULT_THEME_ID);
  }

  /**
   * Export current theme as CSS variables
   */
  exportThemeCSS(): string {
    const variables = this.currentTheme.variables;
    let css = ':root {\n';

    // Add color variables
    Object.entries(variables.colors).forEach(([key, value]) => {
      css += `  --${key}: ${value};\n`;
    });

    // Add font variables
    Object.entries(variables.fonts).forEach(([key, value]) => {
      css += `  --${key}: ${value};\n`;
    });

    // Add spacing variables
    Object.entries(variables.spacing).forEach(([key, value]) => {
      css += `  --${key}: ${value};\n`;
    });

    // Add breakpoint variables
    Object.entries(variables.breakpoints).forEach(([key, value]) => {
      css += `  --${key}: ${value};\n`;
    });

    css += '}\n';
    return css;
  }

  /**
   * Import theme from CSS variables
   */
  importThemeFromCSS(css: string): Theme {
    const variables: ThemeVariables = {
      colors: {},
      fonts: {},
      spacing: {},
      breakpoints: {},
    };

    // Parse CSS variables (simplified parser)
    const variableRegex = /--([^:]+):\s*([^;]+);/g;
    let match;

    while ((match = variableRegex.exec(css)) !== null) {
      const [, name, value] = match;
      const cleanName = name.trim();
      const cleanValue = value.trim();

      // Categorize variables based on naming convention
      if (cleanName.includes('color') || cleanName.includes('bg-') || cleanName.includes('text-')) {
        variables.colors[cleanName] = cleanValue;
      } else if (cleanName.includes('font')) {
        variables.fonts[cleanName] = cleanValue;
      } else if (cleanName.includes('space') || cleanName.includes('gap') || cleanName.includes('padding')) {
        variables.spacing[cleanName] = cleanValue;
      } else if (cleanName.includes('breakpoint')) {
        variables.breakpoints[cleanName] = cleanValue;
      } else {
        // Default to colors for unknown variables
        variables.colors[cleanName] = cleanValue;
      }
    }

    return {
      id: 'imported',
      name: 'Imported Theme',
      variables,
    };
  }

  /**
   * Toggle between light and dark themes
   */
  toggleDarkMode(): void {
    const isDark = this.currentTheme.id === 'dark';
    this.setTheme(isDark ? 'light' : 'dark');
  }

  /**
   * Check if current theme is dark mode
   */
  isDarkMode(): boolean {
    return this.currentTheme.id === 'dark';
  }

  // Private methods

  private initializeThemes(): void {
    // Light theme (default) - Enhanced with comprehensive color system
    this.themes.set('light', {
      id: 'light',
      name: 'Light Theme',
      variables: {
        colors: {
          'primary-color': '#2d2d2d',
          'primary-color-light': '#4a4a4a',
          'primary-color-dark': '#1a1a1a',
          'accent-color': '#fbbf24',
          'accent-color-light': '#fcd34d',
          'accent-color-dark': '#f59e0b',
          'bg-primary': '#ffffff',
          'bg-secondary': '#f8fafc',
          'bg-tertiary': '#f1f5f9',
          'bg-card': '#ffffff',
          'bg-overlay': 'rgba(0, 0, 0, 0.5)',
          'text-primary': '#1e293b',
          'text-secondary': '#64748b',
          'text-tertiary': '#94a3b8',
          'text-muted': '#cbd5e1',
          'text-inverse': '#ffffff',
          'border-color': '#e2e8f0',
          'border-color-light': '#f1f5f9',
          'border-color-dark': '#cbd5e1',
          'hover-bg': '#f1f5f9',
          'hover-bg-secondary': '#e2e8f0',
          'active-bg': '#e2e8f0',
          'focus-ring': '#3b82f6',
          'success-color': '#10b981',
          'success-color-light': '#34d399',
          'success-color-dark': '#059669',
          'success-bg': '#ecfdf5',
          'success-border': '#a7f3d0',
          'error-color': '#ef4444',
          'error-color-light': '#f87171',
          'error-color-dark': '#dc2626',
          'error-bg': '#fef2f2',
          'error-border': '#fecaca',
          'warning-color': '#f59e0b',
          'warning-color-light': '#fbbf24',
          'warning-color-dark': '#d97706',
          'warning-bg': '#fffbeb',
          'warning-border': '#fed7aa',
          'info-color': '#3b82f6',
          'info-color-light': '#60a5fa',
          'info-color-dark': '#2563eb',
          'info-bg': '#eff6ff',
          'info-border': '#bfdbfe',
        },
        fonts: {
          'font-primary': '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Oxygen", "Ubuntu", "Cantarell", sans-serif',
          'font-secondary': '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
          'font-mono': '"SF Mono", "Monaco", "Inconsolata", "Roboto Mono", "Courier New", monospace',
          'font-display': '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
          'line-height-normal': '1.5',
          'line-height-tight': '1.25',
          'line-height-relaxed': '1.625',
        },
        spacing: {
          'space-xs': '0.25rem',
          'space-sm': '0.5rem',
          'space-md': '1rem',
          'space-lg': '1.5rem',
          'space-xl': '2rem',
          'space-2xl': '3rem',
          'component-height-md': '2.5rem',
          'sidebar-width': '18rem',
          'header-height': '4rem',
        },
        breakpoints: {
          'breakpoint-sm': '640px',
          'breakpoint-md': '768px',
          'breakpoint-lg': '1024px',
          'breakpoint-xl': '1280px',
        },
      },
    });

    // Dark theme - Enhanced with comprehensive color system
    this.themes.set('dark', {
      id: 'dark',
      name: 'Dark Theme',
      variables: {
        colors: {
          'primary-color': '#1e293b',
          'primary-color-light': '#334155',
          'primary-color-dark': '#0f172a',
          'accent-color': '#fbbf24',
          'accent-color-light': '#fcd34d',
          'accent-color-dark': '#f59e0b',
          'bg-primary': '#0f172a',
          'bg-secondary': '#1e293b',
          'bg-tertiary': '#334155',
          'bg-card': '#1e293b',
          'bg-overlay': 'rgba(0, 0, 0, 0.8)',
          'text-primary': '#f8fafc',
          'text-secondary': '#cbd5e1',
          'text-tertiary': '#94a3b8',
          'text-muted': '#64748b',
          'text-inverse': '#0f172a',
          'border-color': '#334155',
          'border-color-light': '#475569',
          'border-color-dark': '#1e293b',
          'hover-bg': '#334155',
          'hover-bg-secondary': '#475569',
          'active-bg': '#475569',
          'focus-ring': '#60a5fa',
          'success-color': '#22c55e',
          'success-color-light': '#4ade80',
          'success-color-dark': '#16a34a',
          'success-bg': '#0f2419',
          'success-border': '#166534',
          'error-color': '#f87171',
          'error-color-light': '#fca5a5',
          'error-color-dark': '#ef4444',
          'error-bg': '#2d1b1b',
          'error-border': '#991b1b',
          'warning-color': '#fbbf24',
          'warning-color-light': '#fcd34d',
          'warning-color-dark': '#f59e0b',
          'warning-bg': '#2d1b0f',
          'warning-border': '#92400e',
          'info-color': '#60a5fa',
          'info-color-light': '#93c5fd',
          'info-color-dark': '#3b82f6',
          'info-bg': '#1e2a3a',
          'info-border': '#1e40af',
        },
        fonts: {
          'font-primary': '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Oxygen", "Ubuntu", "Cantarell", sans-serif',
          'font-secondary': '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
          'font-mono': '"SF Mono", "Monaco", "Inconsolata", "Roboto Mono", "Courier New", monospace',
          'font-display': '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
          'line-height-normal': '1.5',
          'line-height-tight': '1.25',
          'line-height-relaxed': '1.625',
        },
        spacing: {
          'space-xs': '0.25rem',
          'space-sm': '0.5rem',
          'space-md': '1rem',
          'space-lg': '1.5rem',
          'space-xl': '2rem',
          'space-2xl': '3rem',
          'component-height-md': '2.5rem',
          'sidebar-width': '18rem',
          'header-height': '4rem',
        },
        breakpoints: {
          'breakpoint-sm': '640px',
          'breakpoint-md': '768px',
          'breakpoint-lg': '1024px',
          'breakpoint-xl': '1280px',
        },
      },
    });

    // High contrast theme - Enhanced for WCAG AAA compliance
    this.themes.set('high-contrast', {
      id: 'high-contrast',
      name: 'High Contrast Theme',
      variables: {
        colors: {
          'primary-color': '#000000',
          'primary-color-light': '#333333',
          'primary-color-dark': '#000000',
          'accent-color': '#0066cc',
          'accent-color-light': '#3399ff',
          'accent-color-dark': '#004499',
          'bg-primary': '#ffffff',
          'bg-secondary': '#ffffff',
          'bg-tertiary': '#f0f0f0',
          'bg-card': '#ffffff',
          'bg-overlay': 'rgba(0, 0, 0, 0.9)',
          'text-primary': '#000000',
          'text-secondary': '#000000',
          'text-tertiary': '#333333',
          'text-muted': '#666666',
          'text-inverse': '#ffffff',
          'border-color': '#000000',
          'border-color-light': '#333333',
          'border-color-dark': '#000000',
          'hover-bg': '#e6e6e6',
          'hover-bg-secondary': '#cccccc',
          'active-bg': '#cccccc',
          'focus-ring': '#ff0000',
          'success-color': '#006600',
          'success-color-light': '#009900',
          'success-color-dark': '#004400',
          'success-bg': '#ffffff',
          'success-border': '#006600',
          'error-color': '#cc0000',
          'error-color-light': '#ff0000',
          'error-color-dark': '#990000',
          'error-bg': '#ffffff',
          'error-border': '#cc0000',
          'warning-color': '#cc6600',
          'warning-color-light': '#ff8800',
          'warning-color-dark': '#994400',
          'warning-bg': '#ffffff',
          'warning-border': '#cc6600',
          'info-color': '#0066cc',
          'info-color-light': '#3399ff',
          'info-color-dark': '#004499',
          'info-bg': '#ffffff',
          'info-border': '#0066cc',
        },
        fonts: {
          'font-primary': '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Oxygen", "Ubuntu", "Cantarell", sans-serif',
          'font-secondary': '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
          'font-mono': '"SF Mono", "Monaco", "Inconsolata", "Roboto Mono", "Courier New", monospace',
          'font-display': '"Inter", -apple-system, BlinkMacSystemFont, sans-serif',
          'line-height-normal': '1.6',
          'line-height-tight': '1.3',
          'line-height-relaxed': '1.75',
        },
        spacing: {
          'space-xs': '0.25rem',
          'space-sm': '0.5rem',
          'space-md': '1rem',
          'space-lg': '1.5rem',
          'space-xl': '2rem',
          'space-2xl': '3rem',
          'component-height-md': '3rem',
          'sidebar-width': '20rem',
          'header-height': '4.5rem',
        },
        breakpoints: {
          'breakpoint-sm': '640px',
          'breakpoint-md': '768px',
          'breakpoint-lg': '1024px',
          'breakpoint-xl': '1280px',
        },
      },
    });
  }

  private applyTheme(theme: Theme): void {
    const root = document.documentElement;

    // Apply all CSS custom properties
    Object.entries(theme.variables.colors).forEach(([key, value]) => {
      root.style.setProperty(`--${key}`, value);
    });

    Object.entries(theme.variables.fonts).forEach(([key, value]) => {
      root.style.setProperty(`--${key}`, value);
    });

    Object.entries(theme.variables.spacing).forEach(([key, value]) => {
      root.style.setProperty(`--${key}`, value);
    });

    Object.entries(theme.variables.breakpoints).forEach(([key, value]) => {
      root.style.setProperty(`--${key}`, value);
    });

    // Set data attribute for theme-specific CSS selectors
    root.setAttribute('data-theme', theme.id);

    // Dispatch theme change event
    window.dispatchEvent(new CustomEvent('themeChanged', { 
      detail: { theme } 
    }));
  }

  private loadSavedTheme(): Theme {
    try {
      const savedThemeId = localStorage.getItem(ThemeService.STORAGE_KEY);
      
      if (savedThemeId && this.themes.has(savedThemeId)) {
        return this.themes.get(savedThemeId)!;
      }
    } catch (error) {
      console.warn('Failed to load saved theme preference:', error);
    }

    return this.themes.get(ThemeService.DEFAULT_THEME_ID)!;
  }

  private saveThemePreference(themeId: string): void {
    try {
      localStorage.setItem(ThemeService.STORAGE_KEY, themeId);
    } catch (error) {
      console.warn('Failed to save theme preference:', error);
    }
  }
}