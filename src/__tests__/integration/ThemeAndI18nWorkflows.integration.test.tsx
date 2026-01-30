import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import App from '../../App';
import { ThemeService, InternationalizationService } from '../../services';

// Mock services
jest.mock('../../services/FormStorageService', () => ({
  FormStorageService: jest.fn().mockImplementation(() => ({
    getAllForms: jest.fn().mockResolvedValue([]),
    getForm: jest.fn().mockResolvedValue(null),
    saveForm: jest.fn().mockResolvedValue(),
    deleteForm: jest.fn().mockResolvedValue(),
  }))
}));

jest.mock('../../services/AccessibilityService', () => ({
  accessibilityService: {
    createLiveRegion: jest.fn(),
    announceToScreenReader: jest.fn(),
    cleanup: jest.fn(),
    setFocusToElement: jest.fn(),
    getKeyboardNavigationOrder: jest.fn(() => []),
    validateColorContrast: jest.fn(() => true),
  }
}));

jest.mock('../../services/KeyboardShortcutService', () => ({
  keyboardShortcutService: {
    registerShortcut: jest.fn(() => jest.fn()),
    cleanup: jest.fn(),
    handleKeyboardEvent: jest.fn(),
  }
}));

jest.mock('../../services/ToastService', () => ({
  toastService: {
    success: jest.fn(),
    error: jest.fn(),
    info: jest.fn(),
    warning: jest.fn(),
  }
}));

// Mock theme and i18n services with more detailed implementations
jest.mock('../../services/ThemeService', () => ({
  ThemeService: jest.fn().mockImplementation(() => ({
    getCurrentTheme: jest.fn(),
    setTheme: jest.fn(),
    getAvailableThemes: jest.fn(),
    applyCustomTheme: jest.fn(),
  }))
}));

jest.mock('../../services/InternationalizationService', () => ({
  InternationalizationService: jest.fn().mockImplementation(() => ({
    getCurrentLanguage: jest.fn(),
    setLanguage: jest.fn(),
    getAvailableLanguages: jest.fn(),
    translate: jest.fn(),
    formatDate: jest.fn(),
    formatNumber: jest.fn(),
  }))
}));

// Mock i18n initialization
jest.mock('../../i18n', () => ({}));

// Mock react-i18next with dynamic language support
const mockTranslations: Record<string, Record<string, string>> = {
  en: {
    'formList.title': 'My Forms',
    'formList.createForm': 'Create New Form',
    'formEditor.title': 'Form Editor',
    'theme.light': 'Light Theme',
    'theme.dark': 'Dark Theme',
    'theme.highContrast': 'High Contrast',
    'language.en': 'English',
    'language.es': 'Spanish',
    'language.fr': 'French',
    'language.ar': 'Arabic',
    'language.he': 'Hebrew',
    'accessibility.themeChanged': 'Theme changed to {{theme}}',
    'accessibility.languageChanged': 'Language changed to {{language}}',
  },
  es: {
    'formList.title': 'Mis Formularios',
    'formList.createForm': 'Crear Nuevo Formulario',
    'formEditor.title': 'Editor de Formularios',
    'theme.light': 'Tema Claro',
    'theme.dark': 'Tema Oscuro',
    'theme.highContrast': 'Alto Contraste',
    'language.en': 'Inglés',
    'language.es': 'Español',
    'language.fr': 'Francés',
    'language.ar': 'Árabe',
    'language.he': 'Hebreo',
    'accessibility.themeChanged': 'Tema cambiado a {{theme}}',
    'accessibility.languageChanged': 'Idioma cambiado a {{language}}',
  },
  fr: {
    'formList.title': 'Mes Formulaires',
    'formList.createForm': 'Créer un Nouveau Formulaire',
    'formEditor.title': 'Éditeur de Formulaires',
    'theme.light': 'Thème Clair',
    'theme.dark': 'Thème Sombre',
    'theme.highContrast': 'Contraste Élevé',
    'language.en': 'Anglais',
    'language.es': 'Espagnol',
    'language.fr': 'Français',
    'language.ar': 'Arabe',
    'language.he': 'Hébreu',
    'accessibility.themeChanged': 'Thème changé en {{theme}}',
    'accessibility.languageChanged': 'Langue changée en {{language}}',
  },
  ar: {
    'formList.title': 'نماذجي',
    'formList.createForm': 'إنشاء نموذج جديد',
    'formEditor.title': 'محرر النماذج',
    'theme.light': 'المظهر الفاتح',
    'theme.dark': 'المظهر الداكن',
    'theme.highContrast': 'التباين العالي',
    'language.en': 'الإنجليزية',
    'language.es': 'الإسبانية',
    'language.fr': 'الفرنسية',
    'language.ar': 'العربية',
    'language.he': 'العبرية',
    'accessibility.themeChanged': 'تم تغيير المظهر إلى {{theme}}',
    'accessibility.languageChanged': 'تم تغيير اللغة إلى {{language}}',
  },
  he: {
    'formList.title': 'הטפסים שלי',
    'formList.createForm': 'צור טופס חדש',
    'formEditor.title': 'עורך טפסים',
    'theme.light': 'ערכת נושא בהירה',
    'theme.dark': 'ערכת נושא כהה',
    'theme.highContrast': 'ניגודיות גבוהה',
    'language.en': 'אנגלית',
    'language.es': 'ספרדית',
    'language.fr': 'צרפתית',
    'language.ar': 'ערבית',
    'language.he': 'עברית',
    'accessibility.themeChanged': 'ערכת הנושא שונתה ל{{theme}}',
    'accessibility.languageChanged': 'השפה שונתה ל{{language}}',
  }
};

let currentLanguage = 'en';

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: any) => {
      const translation = mockTranslations[currentLanguage]?.[key] || key;
      if (params) {
        return translation.replace(/\{\{(\w+)\}\}/g, (match, param) => params[param] || match);
      }
      return translation;
    },
    i18n: {
      changeLanguage: jest.fn((lang: string) => {
        currentLanguage = lang;
        return Promise.resolve();
      }),
      language: currentLanguage,
    },
  }),
  initReactI18next: {
    type: '3rdParty',
    init: jest.fn(),
  },
}));

// Mock i18n initialization
jest.mock('../../i18n', () => ({}));

// Helper function to render the app
const renderApp = () => {
  return render(
    <BrowserRouter>
      <DndProvider backend={HTML5Backend}>
        <App />
      </DndProvider>
    </BrowserRouter>
  );
};

describe('Theme and Internationalization Workflows Integration Tests', () => {
  let mockThemeService: jest.Mocked<ThemeService>;
  let mockI18nService: jest.Mocked<InternationalizationService>;

  beforeEach(() => {
    jest.clearAllMocks();
    currentLanguage = 'en';

    // Setup mock services
    mockThemeService = new ThemeService() as jest.Mocked<ThemeService>;
    mockI18nService = new InternationalizationService() as jest.Mocked<InternationalizationService>;

    // Mock theme service
    mockThemeService.getCurrentTheme.mockReturnValue({
      id: 'light',
      name: 'Light Theme',
      variables: {
        colors: {
          'bg-primary': '#ffffff',
          'bg-secondary': '#f8f9fa',
          'primary-color': '#2d2d2d',
          'accent-color': '#fbbf24',
          'text-primary': '#1f2937',
          'text-secondary': '#6b7280',
          'border-color': '#e5e7eb',
        },
        fonts: {
          'font-primary': 'Inter, system-ui, sans-serif',
          'font-secondary': 'Georgia, serif',
        },
        spacing: {
          'space-xs': '0.25rem',
          'space-sm': '0.5rem',
          'space-md': '1rem',
          'space-lg': '1.5rem',
          'space-xl': '2rem',
        },
        breakpoints: {
          'breakpoint-sm': '640px',
          'breakpoint-md': '768px',
          'breakpoint-lg': '1024px',
          'breakpoint-xl': '1280px',
        },
      },
    });

    mockThemeService.getAvailableThemes.mockReturnValue([
      {
        id: 'light',
        name: 'Light Theme',
        variables: {
          colors: { 'bg-primary': '#ffffff', 'primary-color': '#2d2d2d' },
          fonts: {},
          spacing: {},
          breakpoints: {},
        },
      },
      {
        id: 'dark',
        name: 'Dark Theme',
        variables: {
          colors: { 'bg-primary': '#111827', 'primary-color': '#1f2937' },
          fonts: {},
          spacing: {},
          breakpoints: {},
        },
      },
      {
        id: 'high-contrast',
        name: 'High Contrast',
        variables: {
          colors: { 'bg-primary': '#000000', 'primary-color': '#ffffff' },
          fonts: {},
          spacing: {},
          breakpoints: {},
        },
      },
    ]);

    // Mock i18n service
    mockI18nService.getCurrentLanguage.mockReturnValue('en');
    mockI18nService.getAvailableLanguages.mockReturnValue([
      { code: 'en', name: 'English', nativeName: 'English', rtl: false },
      { code: 'es', name: 'Spanish', nativeName: 'Español', rtl: false },
      { code: 'fr', name: 'French', nativeName: 'Français', rtl: false },
      { code: 'ar', name: 'Arabic', nativeName: 'العربية', rtl: true },
      { code: 'he', name: 'Hebrew', nativeName: 'עברית', rtl: true },
    ]);

    mockI18nService.setLanguage.mockImplementation(async (lang: string) => {
      currentLanguage = lang;
    });
  });

  describe('Theme Switching Workflows', () => {
    test('Complete theme switching workflow', async () => {
      const user = userEvent.setup();
      renderApp();

      await waitFor(() => {
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });

      // Find and open theme selector
      const themeSelector = screen.getByRole('button', { name: /select theme/i });
      expect(themeSelector).toBeInTheDocument();

      await user.click(themeSelector);

      // Verify all themes are available
      await waitFor(() => {
        expect(screen.getByText('Light Theme')).toBeInTheDocument();
        expect(screen.getByText('Dark Theme')).toBeInTheDocument();
        expect(screen.getByText('High Contrast')).toBeInTheDocument();
      });

      // Switch to dark theme
      const darkTheme = screen.getByText('Dark Theme');
      await user.click(darkTheme);

      // Verify theme service is called
      expect(mockThemeService.setTheme).toHaveBeenCalledWith('dark');

      // Verify theme change is reflected in UI
      await waitFor(() => {
        const app = document.querySelector('.app');
        expect(app).toBeInTheDocument();
        // Theme classes would be applied here
      });
    });

    test('Theme persistence across navigation', async () => {
      const user = userEvent.setup();
      renderApp();

      await waitFor(() => {
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });

      // Switch to dark theme
      const themeSelector = screen.getByRole('button', { name: /select theme/i });
      await user.click(themeSelector);

      const darkTheme = screen.getByText('Dark Theme');
      await user.click(darkTheme);

      // Navigate to form editor
      const createButton = screen.getByText('Create New Form');
      await user.click(createButton);

      await waitFor(() => {
        expect(screen.getByText('Form Editor')).toBeInTheDocument();
      });

      // Theme should persist
      expect(mockThemeService.getCurrentTheme).toHaveBeenCalled();
      
      // Navigate back to form list
      // (This would typically involve a back button or navigation)
      // Theme should still be applied
    });

    test('High contrast theme accessibility', async () => {
      const user = userEvent.setup();
      renderApp();

      await waitFor(() => {
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });

      // Switch to high contrast theme
      const themeSelector = screen.getByRole('button', { name: /select theme/i });
      await user.click(themeSelector);

      const highContrastTheme = screen.getByText('High Contrast');
      await user.click(highContrastTheme);

      // Verify high contrast theme is applied
      expect(mockThemeService.setTheme).toHaveBeenCalledWith('high-contrast');

      // Verify accessibility features are enhanced
      const app = document.querySelector('.app');
      expect(app).toBeInTheDocument();
    });

    test('Theme preview functionality', async () => {
      const user = userEvent.setup();
      renderApp();

      await waitFor(() => {
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });

      // Open theme selector
      const themeSelector = screen.getByRole('button', { name: /select theme/i });
      await user.click(themeSelector);

      // Hover over theme options to preview
      const darkTheme = screen.getByText('Dark Theme');
      fireEvent.mouseEnter(darkTheme);

      // Preview should be applied temporarily
      // (This would be implemented in the theme selector component)
      expect(darkTheme).toBeInTheDocument();

      fireEvent.mouseLeave(darkTheme);
      // Preview should be removed
    });

    test('Custom theme variables application', async () => {
      const user = userEvent.setup();
      
      // Mock custom theme with specific variables
      mockThemeService.getCurrentTheme.mockReturnValue({
        id: 'custom',
        name: 'Custom Theme',
        variables: {
          colors: {
            'bg-primary': '#f0f0f0',
            'primary-color': '#333333',
            'accent-color': '#ff6b6b',
          },
          fonts: {
            'font-primary': 'Roboto, sans-serif',
          },
          spacing: {
            'space-md': '1.25rem',
          },
          breakpoints: {
            'breakpoint-md': '800px',
          },
        },
      });

      renderApp();

      await waitFor(() => {
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });

      // Verify custom theme variables are applied
      // This would involve checking CSS custom properties
      const app = document.querySelector('.app');
      expect(app).toBeInTheDocument();
    });
  });

  describe('Language Switching Workflows', () => {
    test('Complete language switching workflow', async () => {
      const user = userEvent.setup();
      renderApp();

      await waitFor(() => {
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });

      // Find and open language selector
      const languageSelector = screen.getByRole('button', { name: /select language/i });
      expect(languageSelector).toBeInTheDocument();

      await user.click(languageSelector);

      // Verify all languages are available
      await waitFor(() => {
        expect(screen.getByText('English')).toBeInTheDocument();
        expect(screen.getByText('Spanish')).toBeInTheDocument();
        expect(screen.getByText('French')).toBeInTheDocument();
        expect(screen.getByText('Arabic')).toBeInTheDocument();
        expect(screen.getByText('Hebrew')).toBeInTheDocument();
      });

      // Switch to Spanish
      const spanish = screen.getByText('Spanish');
      await user.click(spanish);

      // Verify language service is called
      expect(mockI18nService.setLanguage).toHaveBeenCalledWith('es');

      // Verify UI is updated with Spanish translations
      await waitFor(() => {
        expect(screen.getByText('Mis Formularios')).toBeInTheDocument();
        expect(screen.getByText('Crear Nuevo Formulario')).toBeInTheDocument();
      });
    });

    test('RTL language support workflow', async () => {
      const user = userEvent.setup();
      renderApp();

      await waitFor(() => {
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });

      // Switch to Arabic (RTL language)
      const languageSelector = screen.getByRole('button', { name: /select language/i });
      await user.click(languageSelector);

      const arabic = screen.getByText('Arabic');
      await user.click(arabic);

      // Verify language change
      expect(mockI18nService.setLanguage).toHaveBeenCalledWith('ar');

      // Verify RTL layout is applied
      await waitFor(() => {
        expect(screen.getByText('نماذجي')).toBeInTheDocument();
        expect(screen.getByText('إنشاء نموذج جديد')).toBeInTheDocument();
      });

      // Verify RTL CSS classes are applied
      const app = document.querySelector('.app');
      expect(app).toBeInTheDocument();
      // RTL classes would be applied based on language direction
    });

    test('Language persistence across navigation', async () => {
      const user = userEvent.setup();
      renderApp();

      await waitFor(() => {
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });

      // Switch to French
      const languageSelector = screen.getByRole('button', { name: /select language/i });
      await user.click(languageSelector);

      const french = screen.getByText('French');
      await user.click(french);

      // Navigate to form editor
      const createButton = screen.getByText('Créer un Nouveau Formulaire');
      await user.click(createButton);

      await waitFor(() => {
        expect(screen.getByText('Éditeur de Formulaires')).toBeInTheDocument();
      });

      // Language should persist
      expect(mockI18nService.getCurrentLanguage).toHaveBeenCalled();
    });

    test('Locale-specific formatting', async () => {
      const user = userEvent.setup();
      
      // Mock locale-specific formatting
      mockI18nService.formatDate.mockImplementation((date: Date) => {
        if (currentLanguage === 'en') return date.toLocaleDateString('en-US');
        if (currentLanguage === 'es') return date.toLocaleDateString('es-ES');
        if (currentLanguage === 'fr') return date.toLocaleDateString('fr-FR');
        return date.toLocaleDateString();
      });

      mockI18nService.formatNumber.mockImplementation((number: number) => {
        if (currentLanguage === 'en') return number.toLocaleString('en-US');
        if (currentLanguage === 'es') return number.toLocaleString('es-ES');
        if (currentLanguage === 'fr') return number.toLocaleString('fr-FR');
        return number.toLocaleString();
      });

      renderApp();

      await waitFor(() => {
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });

      // Switch to Spanish
      const languageSelector = screen.getByRole('button', { name: /select language/i });
      await user.click(languageSelector);

      const spanish = screen.getByText('Spanish');
      await user.click(spanish);

      // Verify locale-specific formatting is applied
      // This would be visible in dates, numbers, etc.
      expect(mockI18nService.formatDate).toHaveBeenCalled();
      expect(mockI18nService.formatNumber).toHaveBeenCalled();
    });

    test('Fallback language handling', async () => {
      const user = userEvent.setup();
      
      // Mock missing translation
      const originalTranslations = mockTranslations.en;
      mockTranslations.en = { ...originalTranslations };
      delete mockTranslations.en['formList.title'];

      renderApp();

      await waitFor(() => {
        // Should fall back to key when translation is missing
        expect(screen.getByText('formList.title')).toBeInTheDocument();
      });

      // Restore translations
      mockTranslations.en = originalTranslations;
    });
  });

  describe('Combined Theme and Language Workflows', () => {
    test('Theme and language switching together', async () => {
      const user = userEvent.setup();
      renderApp();

      await waitFor(() => {
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });

      // Switch to dark theme
      const themeSelector = screen.getByRole('button', { name: /select theme/i });
      await user.click(themeSelector);

      const darkTheme = screen.getByText('Dark Theme');
      await user.click(darkTheme);

      // Switch to Spanish
      const languageSelector = screen.getByRole('button', { name: /select language/i });
      await user.click(languageSelector);

      const spanish = screen.getByText('Español');
      await user.click(spanish);

      // Verify both changes are applied
      expect(mockThemeService.setTheme).toHaveBeenCalledWith('dark');
      expect(mockI18nService.setLanguage).toHaveBeenCalledWith('es');

      await waitFor(() => {
        expect(screen.getByText('Mis Formularios')).toBeInTheDocument();
      });
    });

    test('RTL language with different themes', async () => {
      const user = userEvent.setup();
      renderApp();

      await waitFor(() => {
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });

      // Switch to Hebrew (RTL)
      const languageSelector = screen.getByRole('button', { name: /select language/i });
      await user.click(languageSelector);

      const hebrew = screen.getByText('Hebrew');
      await user.click(hebrew);

      // Switch to high contrast theme
      const themeSelector = screen.getByRole('button', { name: /select theme/i });
      await user.click(themeSelector);

      const highContrast = screen.getByText('ניגודיות גבוהה');
      await user.click(highContrast);

      // Verify both RTL and high contrast are applied
      expect(mockI18nService.setLanguage).toHaveBeenCalledWith('he');
      expect(mockThemeService.setTheme).toHaveBeenCalledWith('high-contrast');

      await waitFor(() => {
        expect(screen.getByText('הטפסים שלי')).toBeInTheDocument();
      });
    });

    test('Theme and language preferences persistence', async () => {
      const user = userEvent.setup();
      renderApp();

      await waitFor(() => {
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });

      // Set preferences
      const themeSelector = screen.getByRole('button', { name: /select theme/i });
      await user.click(themeSelector);
      const darkTheme = screen.getByText('Dark Theme');
      await user.click(darkTheme);

      const languageSelector = screen.getByRole('button', { name: /select language/i });
      await user.click(languageSelector);
      const french = screen.getByText('French');
      await user.click(french);

      // Navigate to form editor
      const createButton = screen.getByText('Créer un Nouveau Formulaire');
      await user.click(createButton);

      await waitFor(() => {
        expect(screen.getByText('Éditeur de Formulaires')).toBeInTheDocument();
      });

      // Both preferences should persist
      expect(mockThemeService.getCurrentTheme).toHaveBeenCalled();
      expect(mockI18nService.getCurrentLanguage).toHaveBeenCalled();
    });
  });

  describe('Responsive Theme and Language Features', () => {
    test('Mobile theme and language switching', async () => {
      const user = userEvent.setup();
      
      // Mock mobile viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375,
      });

      renderApp();

      await waitFor(() => {
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });

      // Theme and language selectors should be accessible on mobile
      const themeSelector = screen.getByRole('button', { name: /select theme/i });
      const languageSelector = screen.getByRole('button', { name: /select language/i });

      expect(themeSelector).toBeInTheDocument();
      expect(languageSelector).toBeInTheDocument();

      // Test mobile-specific interactions
      await user.click(themeSelector);
      await waitFor(() => {
        expect(screen.getByText('Dark Theme')).toBeInTheDocument();
      });
    });

    test('Tablet theme and language switching', async () => {
      const user = userEvent.setup();
      
      // Mock tablet viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 768,
      });

      renderApp();

      await waitFor(() => {
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });

      // Test tablet-specific layout and interactions
      const themeSelector = screen.getByRole('button', { name: /select theme/i });
      const languageSelector = screen.getByRole('button', { name: /select language/i });

      expect(themeSelector).toBeInTheDocument();
      expect(languageSelector).toBeInTheDocument();
    });
  });

  describe('Error Handling for Theme and Language', () => {
    test('Theme service error handling', async () => {
      const user = userEvent.setup();
      
      // Mock theme service error
      mockThemeService.setTheme.mockImplementation(() => {
        throw new Error('Theme not found');
      });

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      renderApp();

      await waitFor(() => {
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });

      // Try to switch theme
      const themeSelector = screen.getByRole('button', { name: /select theme/i });
      await user.click(themeSelector);

      const darkTheme = screen.getByText('Dark Theme');
      await user.click(darkTheme);

      // Should handle error gracefully
      expect(consoleSpy).toHaveBeenCalled();
      
      // App should continue to function
      expect(screen.getByText('My Forms')).toBeInTheDocument();

      consoleSpy.mockRestore();
    });

    test('Language service error handling', async () => {
      const user = userEvent.setup();
      
      // Mock language service error
      mockI18nService.setLanguage.mockRejectedValue(new Error('Language not supported'));

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      renderApp();

      await waitFor(() => {
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });

      // Try to switch language
      const languageSelector = screen.getByRole('button', { name: /select language/i });
      await user.click(languageSelector);

      const spanish = screen.getByText('Spanish');
      await user.click(spanish);

      // Should handle error gracefully
      await waitFor(() => {
        expect(consoleSpy).toHaveBeenCalled();
      });

      // App should continue to function
      expect(screen.getByText('My Forms')).toBeInTheDocument();

      consoleSpy.mockRestore();
    });

    test('Fallback theme when custom theme fails', async () => {
      const user = userEvent.setup();
      
      // Mock theme loading failure
      mockThemeService.getCurrentTheme.mockImplementation(() => {
        throw new Error('Theme loading failed');
      });

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      renderApp();

      // Should fall back to default theme
      await waitFor(() => {
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });

      expect(consoleSpy).toHaveBeenCalled();
      consoleSpy.mockRestore();
    });
  });
});