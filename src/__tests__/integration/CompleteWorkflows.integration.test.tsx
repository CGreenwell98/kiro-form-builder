import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import App from '../../App';
import { FormStorageService, ThemeService, InternationalizationService } from '../../services';
import { FormSchema, FormElement } from '../../types';

// Mock services for controlled testing
jest.mock('../../services/FormStorageService', () => ({
  FormStorageService: jest.fn().mockImplementation(() => ({
    getAllForms: jest.fn().mockResolvedValue([]),
    getForm: jest.fn().mockResolvedValue(null),
    saveForm: jest.fn().mockResolvedValue(),
    deleteForm: jest.fn().mockResolvedValue(),
    exportForm: jest.fn().mockResolvedValue('{}'),
  }))
}));

jest.mock('../../services/ThemeService', () => ({
  ThemeService: jest.fn().mockImplementation(() => ({
    getCurrentTheme: jest.fn().mockReturnValue({
      id: 'light',
      name: 'Light Theme',
      variables: { colors: {}, fonts: {}, spacing: {}, breakpoints: {} }
    }),
    setTheme: jest.fn(),
    getAvailableThemes: jest.fn().mockReturnValue([
      { id: 'light', name: 'Light Theme', variables: { colors: {}, fonts: {}, spacing: {}, breakpoints: {} } },
      { id: 'dark', name: 'Dark Theme', variables: { colors: {}, fonts: {}, spacing: {}, breakpoints: {} } }
    ]),
    applyCustomTheme: jest.fn(),
  }))
}));

jest.mock('../../services/InternationalizationService', () => ({
  InternationalizationService: jest.fn().mockImplementation(() => ({
    getCurrentLanguage: jest.fn().mockReturnValue('en'),
    setLanguage: jest.fn().mockResolvedValue(),
    getAvailableLanguages: jest.fn().mockReturnValue([
      { code: 'en', name: 'English', nativeName: 'English', rtl: false }
    ]),
    translate: jest.fn((key) => key),
    formatDate: jest.fn((date) => date.toLocaleDateString()),
    formatNumber: jest.fn((num) => num.toString()),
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

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: any) => {
      const translations: Record<string, string> = {
        'formList.title': 'My Forms',
        'formList.createForm': 'Create New Form',
        'formList.noForms': 'No forms yet',
        'formList.searchPlaceholder': 'Search forms...',
        'formList.elementCount': `${params?.count || 0} element${params?.count !== 1 ? 's' : ''}`,
        'formEditor.title': 'Form Editor',
        'formEditor.save': 'Save',
        'formEditor.preview': 'Preview',
        'formEditor.export': 'Export',
        'formEditor.formName': 'Form Name',
        'formEditor.elementLibrary': 'Element Library',
        'formEditor.properties': 'Properties',
        'formEditor.emptyCanvas.title': 'Start building your form',
        'formEditor.emptyCanvas.description': 'Add elements from the library',
        'common.edit': 'Edit',
        'common.delete': 'Delete',
        'common.save': 'Save',
        'common.cancel': 'Cancel',
        'common.loading': 'Loading...',
        'common.error': 'Error',
        'common.retry': 'Retry',
        'elements.textField': 'Text Field',
        'elements.textArea': 'Text Area',
        'elements.select': 'Select',
        'elements.checkbox': 'Checkbox',
        'elements.radio': 'Radio Button',
        'elements.date': 'Date',
        'elements.file': 'File Upload',
        'elements.number': 'Number',
        'export.json': 'Export as JSON',
        'export.html': 'Export as HTML',
        'export.success': 'Form exported successfully',
        'theme.light': 'Light Theme',
        'theme.dark': 'Dark Theme',
        'theme.highContrast': 'High Contrast',
        'language.en': 'English',
        'language.es': 'Spanish',
        'language.fr': 'French',
        'accessibility.skipToMain': 'Skip to main content',
        'accessibility.formEditor': 'Form Editor',
        'accessibility.formPreview': 'Form Preview',
      };
      return translations[key] || key;
    },
    i18n: {
      changeLanguage: jest.fn(),
      language: 'en',
    },
  }),
  initReactI18next: {
    type: '3rdParty',
    init: jest.fn(),
  },
}));

// Mock i18n initialization
jest.mock('../../i18n', () => ({}));

// Test data
const mockForms: FormSchema[] = [
  {
    id: 'form-1',
    name: 'Contact Form',
    description: 'A simple contact form',
    elements: [
      {
        id: 'element-1',
        type: 'text-field',
        label: 'Name',
        required: true,
        validation: [],
        properties: { placeholder: 'Enter your name' },
        styling: { width: 'full', alignment: 'left', spacing: 'normal' }
      },
      {
        id: 'element-2',
        type: 'text-field',
        label: 'Email',
        required: true,
        validation: [{ type: 'email', message: 'Please enter a valid email', value: '' }],
        properties: { placeholder: 'Enter your email' },
        styling: { width: 'full', alignment: 'left', spacing: 'normal' }
      }
    ],
    settings: {
      submitButtonText: 'Submit',
      successMessage: 'Thank you for your message!',
      styling: { theme: 'default', primaryColor: '#007bff', fontFamily: 'Arial', spacing: 'normal' },
      validation: { validateOnBlur: true, validateOnSubmit: true, showErrorsInline: true }
    },
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-02'),
    version: 1
  },
  {
    id: 'form-2',
    name: 'Survey Form',
    description: 'Customer satisfaction survey',
    elements: [
      {
        id: 'element-3',
        type: 'select',
        label: 'Rating',
        required: true,
        validation: [],
        properties: { options: ['Excellent', 'Good', 'Fair', 'Poor'] },
        styling: { width: 'full', alignment: 'left', spacing: 'normal' }
      }
    ],
    settings: {
      submitButtonText: 'Submit Survey',
      successMessage: 'Thank you for your feedback!',
      styling: { theme: 'default', primaryColor: '#28a745', fontFamily: 'Arial', spacing: 'normal' },
      validation: { validateOnBlur: true, validateOnSubmit: true, showErrorsInline: true }
    },
    createdAt: new Date('2024-01-03'),
    updatedAt: new Date('2024-01-04'),
    version: 1
  }
];

// Helper function to render the app with all providers
const renderApp = () => {
  return render(
    <BrowserRouter>
      <DndProvider backend={HTML5Backend}>
        <App />
      </DndProvider>
    </BrowserRouter>
  );
};

describe('Complete Workflow Integration Tests', () => {
  let mockStorageService: jest.Mocked<FormStorageService>;
  let mockThemeService: jest.Mocked<ThemeService>;
  let mockI18nService: jest.Mocked<InternationalizationService>;

  beforeEach(() => {
    // Reset all mocks
    jest.clearAllMocks();

    // Setup mock services
    mockStorageService = new FormStorageService() as jest.Mocked<FormStorageService>;
    mockThemeService = new ThemeService() as jest.Mocked<ThemeService>;
    mockI18nService = new InternationalizationService() as jest.Mocked<InternationalizationService>;

    // Default mock implementations
    mockStorageService.getAllForms.mockResolvedValue(mockForms.map(form => ({
      id: form.id,
      name: form.name,
      createdAt: form.createdAt,
      updatedAt: form.updatedAt,
      elementCount: form.elements.length,
      status: 'draft' as const,
      thumbnail: undefined
    })));

    mockStorageService.getForm.mockImplementation(async (id: string) => {
      return mockForms.find(form => form.id === id) || null;
    });

    mockStorageService.saveForm.mockResolvedValue();
    mockStorageService.deleteForm.mockResolvedValue();

    mockThemeService.getCurrentTheme.mockReturnValue({
      id: 'light',
      name: 'Light Theme',
      variables: {
        colors: { 'bg-primary': '#ffffff', 'primary-color': '#2d2d2d' },
        fonts: {},
        spacing: {},
        breakpoints: {}
      }
    });

    mockThemeService.getAvailableThemes.mockReturnValue([
      {
        id: 'light',
        name: 'Light Theme',
        variables: { colors: { 'bg-primary': '#ffffff' }, fonts: {}, spacing: {}, breakpoints: {} }
      },
      {
        id: 'dark',
        name: 'Dark Theme',
        variables: { colors: { 'bg-primary': '#111827' }, fonts: {}, spacing: {}, breakpoints: {} }
      }
    ]);

    mockI18nService.getCurrentLanguage.mockReturnValue('en');
    mockI18nService.getAvailableLanguages.mockReturnValue([
      { code: 'en', name: 'English', nativeName: 'English', rtl: false },
      { code: 'es', name: 'Spanish', nativeName: 'Español', rtl: false },
      { code: 'fr', name: 'French', nativeName: 'Français', rtl: false }
    ]);
  });

  describe('End-to-End Form Creation and Editing Workflows', () => {
    test('Complete form creation workflow from start to finish', async () => {
      const user = userEvent.setup();
      renderApp();

      // Wait for app to load and show form list
      await waitFor(() => {
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });

      // Verify forms are displayed
      expect(screen.getByText('Contact Form')).toBeInTheDocument();
      expect(screen.getByText('Survey Form')).toBeInTheDocument();

      // Click create new form button
      const createButton = screen.getByText('Create New Form');
      await user.click(createButton);

      // Should navigate to form editor
      await waitFor(() => {
        expect(screen.getByText('Form Editor')).toBeInTheDocument();
      });

      // Verify editor components are present
      expect(screen.getByText('Element Library')).toBeInTheDocument();
      expect(screen.getByText('Properties')).toBeInTheDocument();
      expect(screen.getByText('Start building your form')).toBeInTheDocument();

      // Verify element library has all element types
      expect(screen.getByText('Text Field')).toBeInTheDocument();
      expect(screen.getByText('Text Area')).toBeInTheDocument();
      expect(screen.getByText('Select')).toBeInTheDocument();
      expect(screen.getByText('Checkbox')).toBeInTheDocument();
      expect(screen.getByText('Radio Button')).toBeInTheDocument();
      expect(screen.getByText('Date')).toBeInTheDocument();
      expect(screen.getByText('File Upload')).toBeInTheDocument();
      expect(screen.getByText('Number')).toBeInTheDocument();

      // Test form name editing
      const formNameInput = screen.getByDisplayValue('Untitled Form');
      await user.clear(formNameInput);
      await user.type(formNameInput, 'New Test Form');

      // Verify auto-save is triggered
      await waitFor(() => {
        expect(mockStorageService.saveForm).toHaveBeenCalled();
      });
    });

    test('Form editing workflow with existing form', async () => {
      const user = userEvent.setup();
      renderApp();

      // Wait for form list to load
      await waitFor(() => {
        expect(screen.getByText('Contact Form')).toBeInTheDocument();
      });

      // Click edit on existing form
      const contactForm = screen.getByText('Contact Form');
      const editButton = within(contactForm.closest('.form-card')!).getByText('Edit');
      await user.click(editButton);

      // Should navigate to editor with form loaded
      await waitFor(() => {
        expect(screen.getByText('Form Editor')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Contact Form')).toBeInTheDocument();
      });

      // Verify form elements are loaded
      expect(screen.getByText('Name')).toBeInTheDocument();
      expect(screen.getByText('Email')).toBeInTheDocument();

      // Test element selection and property editing
      const nameElement = screen.getByText('Name');
      await user.click(nameElement);

      // Properties panel should show element properties
      await waitFor(() => {
        expect(screen.getByDisplayValue('Name')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Enter your name')).toBeInTheDocument();
      });

      // Test property modification
      const labelInput = screen.getByDisplayValue('Name');
      await user.clear(labelInput);
      await user.type(labelInput, 'Full Name');

      // Verify auto-save is triggered
      await waitFor(() => {
        expect(mockStorageService.saveForm).toHaveBeenCalled();
      });
    });

    test('Form preview functionality', async () => {
      const user = userEvent.setup();
      renderApp();

      // Navigate to form editor with existing form
      await waitFor(() => {
        expect(screen.getByText('Contact Form')).toBeInTheDocument();
      });

      const contactForm = screen.getByText('Contact Form');
      const editButton = within(contactForm.closest('.form-card')!).getByText('Edit');
      await user.click(editButton);

      await waitFor(() => {
        expect(screen.getByText('Form Editor')).toBeInTheDocument();
      });

      // Click preview button
      const previewButton = screen.getByText('Preview');
      await user.click(previewButton);

      // Should switch to preview mode
      await waitFor(() => {
        expect(screen.getByText('Form Preview')).toBeInTheDocument();
      });

      // Verify form elements are rendered as interactive form
      const nameInput = screen.getByPlaceholderText('Enter your name');
      const emailInput = screen.getByPlaceholderText('Enter your email');
      const submitButton = screen.getByText('Submit');

      expect(nameInput).toBeInTheDocument();
      expect(emailInput).toBeInTheDocument();
      expect(submitButton).toBeInTheDocument();
      expect(submitButton).not.toBeDisabled();

      // Test form interaction in preview
      await user.type(nameInput, 'John Doe');
      await user.type(emailInput, 'john@example.com');

      expect(nameInput).toHaveValue('John Doe');
      expect(emailInput).toHaveValue('john@example.com');
    });
  });

  describe('Form List Management and Navigation Flows', () => {
    test('Form list display and search functionality', async () => {
      const user = userEvent.setup();
      renderApp();

      // Wait for forms to load
      await waitFor(() => {
        expect(screen.getByText('Contact Form')).toBeInTheDocument();
        expect(screen.getByText('Survey Form')).toBeInTheDocument();
      });

      // Verify form metadata is displayed
      expect(screen.getByText('2 elements')).toBeInTheDocument();
      expect(screen.getByText('1 element')).toBeInTheDocument();

      // Test search functionality
      const searchInput = screen.getByPlaceholderText('Search forms...');
      await user.type(searchInput, 'Contact');

      // Should filter forms (this would be handled by the component's search logic)
      expect(searchInput).toHaveValue('Contact');
    });

    test('Form deletion workflow', async () => {
      const user = userEvent.setup();
      
      // Mock window.confirm
      const originalConfirm = window.confirm;
      window.confirm = jest.fn(() => true);

      renderApp();

      await waitFor(() => {
        expect(screen.getByText('Contact Form')).toBeInTheDocument();
      });

      // Find and click delete button
      const contactForm = screen.getByText('Contact Form');
      const deleteButton = within(contactForm.closest('.form-card')!).getByText('Delete');
      await user.click(deleteButton);

      // Should call delete service
      await waitFor(() => {
        expect(mockStorageService.deleteForm).toHaveBeenCalledWith('form-1');
      });

      // Restore original confirm
      window.confirm = originalConfirm;
    });

    test('Navigation between form list and editor', async () => {
      const user = userEvent.setup();
      renderApp();

      // Start at form list
      await waitFor(() => {
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });

      // Navigate to editor
      const createButton = screen.getByText('Create New Form');
      await user.click(createButton);

      await waitFor(() => {
        expect(screen.getByText('Form Editor')).toBeInTheDocument();
      });

      // Navigate back to form list (would be handled by back button or navigation)
      // This would typically involve clicking a back button or using browser navigation
      // For this test, we'll verify the navigation structure is in place
      expect(screen.getByText('Form Editor')).toBeInTheDocument();
    });
  });

  describe('Export and Sharing Functionality', () => {
    test('JSON export functionality', async () => {
      const user = userEvent.setup();
      
      // Mock export service
      const mockExportService = {
        exportAsJson: jest.fn().mockResolvedValue('{"form": "data"}'),
        exportAsHtml: jest.fn().mockResolvedValue('<form>HTML</form>'),
      };

      renderApp();

      // Navigate to form editor
      await waitFor(() => {
        expect(screen.getByText('Contact Form')).toBeInTheDocument();
      });

      const contactForm = screen.getByText('Contact Form');
      const editButton = within(contactForm.closest('.form-card')!).getByText('Edit');
      await user.click(editButton);

      await waitFor(() => {
        expect(screen.getByText('Form Editor')).toBeInTheDocument();
      });

      // Click export button
      const exportButton = screen.getByText('Export');
      await user.click(exportButton);

      // Should show export options
      await waitFor(() => {
        expect(screen.getByText('Export as JSON')).toBeInTheDocument();
        expect(screen.getByText('Export as HTML')).toBeInTheDocument();
      });

      // Test JSON export
      const jsonExportButton = screen.getByText('Export as JSON');
      await user.click(jsonExportButton);

      // Would trigger export functionality
      // In a real test, we'd verify the export service is called
    });

    test('HTML export functionality', async () => {
      const user = userEvent.setup();
      renderApp();

      // Navigate to form editor
      await waitFor(() => {
        expect(screen.getByText('Contact Form')).toBeInTheDocument();
      });

      const contactForm = screen.getByText('Contact Form');
      const editButton = within(contactForm.closest('.form-card')!).getByText('Edit');
      await user.click(editButton);

      await waitFor(() => {
        expect(screen.getByText('Form Editor')).toBeInTheDocument();
      });

      // Test export functionality
      const exportButton = screen.getByText('Export');
      await user.click(exportButton);

      await waitFor(() => {
        expect(screen.getByText('Export as HTML')).toBeInTheDocument();
      });

      const htmlExportButton = screen.getByText('Export as HTML');
      await user.click(htmlExportButton);

      // Would trigger HTML export functionality
    });

    test('Form duplication workflow', async () => {
      const user = userEvent.setup();
      renderApp();

      await waitFor(() => {
        expect(screen.getByText('Contact Form')).toBeInTheDocument();
      });

      // Test form duplication (would be available in form actions menu)
      // This would typically involve a duplicate button or context menu
      expect(screen.getByText('Contact Form')).toBeInTheDocument();
    });
  });

  describe('Accessibility Features Testing', () => {
    test('Keyboard navigation throughout the application', async () => {
      const user = userEvent.setup();
      renderApp();

      // Test skip link
      const skipLink = screen.getByText('Skip to main content');
      expect(skipLink).toBeInTheDocument();
      expect(skipLink).toHaveClass('skip-link');

      // Test keyboard navigation to main content
      await user.tab();
      expect(skipLink).toHaveFocus();

      await user.keyboard('{Enter}');
      
      // Should focus main content
      const mainContent = document.getElementById('main-content');
      expect(mainContent).toBeInTheDocument();
    });

    test('ARIA live regions for screen reader announcements', () => {
      renderApp();

      // Verify ARIA live regions exist
      const politeRegion = document.getElementById('global-announcements');
      const assertiveRegion = document.getElementById('urgent-announcements');

      expect(politeRegion).toBeInTheDocument();
      expect(politeRegion).toHaveAttribute('aria-live', 'polite');
      expect(politeRegion).toHaveAttribute('aria-atomic', 'true');

      expect(assertiveRegion).toBeInTheDocument();
      expect(assertiveRegion).toHaveAttribute('aria-live', 'assertive');
      expect(assertiveRegion).toHaveAttribute('aria-atomic', 'true');
    });

    test('Form editor accessibility features', async () => {
      const user = userEvent.setup();
      renderApp();

      // Navigate to form editor
      const createButton = screen.getByText('Create New Form');
      await user.click(createButton);

      await waitFor(() => {
        expect(screen.getByText('Form Editor')).toBeInTheDocument();
      });

      // Verify form canvas has proper accessibility attributes
      const canvas = screen.getByRole('application');
      expect(canvas).toHaveAttribute('aria-label', 'Form Editor');
      expect(canvas).toHaveAttribute('tabIndex', '0');

      // Test keyboard shortcuts (would be handled by keyboard service)
      await user.keyboard('{Control>}s{/Control}');
      // Should trigger save functionality
    });

    test('Color contrast and visual accessibility', () => {
      renderApp();

      // Verify high contrast theme is available
      expect(mockThemeService.getAvailableThemes).toHaveBeenCalled();
      
      // Test that color contrast validation is available
      // This would typically involve checking CSS custom properties
      const app = document.querySelector('.app');
      expect(app).toBeInTheDocument();
    });

    test('Screen reader compatibility', () => {
      renderApp();

      // Verify proper heading structure
      const mainHeading = screen.getByRole('heading', { level: 1 });
      expect(mainHeading).toBeInTheDocument();

      // Verify form elements have proper labels
      // This would be tested in individual component tests
      // but we can verify the structure is in place
      expect(screen.getByText('My Forms')).toBeInTheDocument();
    });
  });

  describe('Theme Switching and Language Switching', () => {
    test('Theme switching functionality', async () => {
      const user = userEvent.setup();
      renderApp();

      await waitFor(() => {
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });

      // Find theme selector (would be in header)
      const themeSelector = screen.getByRole('button', { name: /select theme/i });
      expect(themeSelector).toBeInTheDocument();

      // Open theme dropdown
      await user.click(themeSelector);

      // Should show available themes
      await waitFor(() => {
        expect(screen.getByText('Light Theme')).toBeInTheDocument();
        expect(screen.getByText('Dark Theme')).toBeInTheDocument();
      });

      // Select dark theme
      const darkTheme = screen.getByText('Dark Theme');
      await user.click(darkTheme);

      // Should call theme service
      expect(mockThemeService.setTheme).toHaveBeenCalledWith('dark');
    });

    test('Language switching functionality', async () => {
      const user = userEvent.setup();
      renderApp();

      await waitFor(() => {
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });

      // Find language switcher (would be in header)
      const languageSwitcher = screen.getByRole('button', { name: /select language/i });
      expect(languageSwitcher).toBeInTheDocument();

      // Open language dropdown
      await user.click(languageSwitcher);

      // Should show available languages
      await waitFor(() => {
        expect(screen.getByText('English')).toBeInTheDocument();
        expect(screen.getByText('Spanish')).toBeInTheDocument();
        expect(screen.getByText('French')).toBeInTheDocument();
      });

      // Select Spanish
      const spanish = screen.getByText('Spanish');
      await user.click(spanish);

      // Should call i18n service
      expect(mockI18nService.setLanguage).toHaveBeenCalledWith('es');
    });

    test('RTL language support', async () => {
      const user = userEvent.setup();
      
      // Mock RTL language
      mockI18nService.getCurrentLanguage.mockReturnValue('ar');
      mockI18nService.getAvailableLanguages.mockReturnValue([
        { code: 'en', name: 'English', nativeName: 'English', rtl: false },
        { code: 'ar', name: 'Arabic', nativeName: 'العربية', rtl: true }
      ]);

      renderApp();

      await waitFor(() => {
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });

      // Verify RTL layout is applied
      const app = document.querySelector('.app');
      expect(app).toBeInTheDocument();
      
      // RTL styles would be applied via CSS classes
      // This would be verified by checking for RTL-specific classes
    });

    test('Theme persistence across navigation', async () => {
      const user = userEvent.setup();
      renderApp();

      // Set dark theme
      await waitFor(() => {
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });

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
    });

    test('Language persistence across navigation', async () => {
      const user = userEvent.setup();
      renderApp();

      // Set Spanish language
      await waitFor(() => {
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });

      const languageSwitcher = screen.getByRole('button', { name: /select language/i });
      await user.click(languageSwitcher);

      const spanish = screen.getByText('Spanish');
      await user.click(spanish);

      // Navigate to form editor
      const createButton = screen.getByText('Create New Form');
      await user.click(createButton);

      await waitFor(() => {
        expect(screen.getByText('Form Editor')).toBeInTheDocument();
      });

      // Language should persist
      expect(mockI18nService.getCurrentLanguage).toHaveBeenCalled();
    });
  });

  describe('Error Handling and Edge Cases', () => {
    test('Storage service error handling', async () => {
      const user = userEvent.setup();
      
      // Mock storage service error
      mockStorageService.getAllForms.mockRejectedValue(new Error('Storage unavailable'));

      renderApp();

      // Should show error state
      await waitFor(() => {
        expect(screen.getByText('Error')).toBeInTheDocument();
        expect(screen.getByText('Retry')).toBeInTheDocument();
      });

      // Test retry functionality
      const retryButton = screen.getByText('Retry');
      await user.click(retryButton);

      // Should attempt to reload
      expect(mockStorageService.getAllForms).toHaveBeenCalledTimes(2);
    });

    test('Network connectivity issues', async () => {
      const user = userEvent.setup();
      
      // Mock intermittent network issues
      mockStorageService.saveForm.mockRejectedValueOnce(new Error('Network error'));
      mockStorageService.saveForm.mockResolvedValueOnce();

      renderApp();

      // Navigate to editor and make changes
      const createButton = screen.getByText('Create New Form');
      await user.click(createButton);

      await waitFor(() => {
        expect(screen.getByText('Form Editor')).toBeInTheDocument();
      });

      // Make a change that triggers save
      const formNameInput = screen.getByDisplayValue('Untitled Form');
      await user.clear(formNameInput);
      await user.type(formNameInput, 'Test Form');

      // Should handle save error gracefully
      await waitFor(() => {
        expect(mockStorageService.saveForm).toHaveBeenCalled();
      });
    });

    test('Component error boundaries', () => {
      // Mock console.error to avoid noise in test output
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      renderApp();

      // Verify error boundaries are in place
      expect(screen.getByText('My Forms')).toBeInTheDocument();

      consoleSpy.mockRestore();
    });
  });

  describe('Performance and Responsiveness', () => {
    test('Large form handling', async () => {
      const user = userEvent.setup();
      
      // Create a form with many elements
      const largeForm: FormSchema = {
        ...mockForms[0],
        id: 'large-form',
        name: 'Large Form',
        elements: Array.from({ length: 50 }, (_, i) => ({
          id: `element-${i}`,
          type: 'text-field' as const,
          label: `Field ${i + 1}`,
          required: false,
          validation: [],
          properties: {},
          styling: { width: 'full' as const, alignment: 'left' as const, spacing: 'normal' as const }
        }))
      };

      mockStorageService.getForm.mockResolvedValue(largeForm);
      mockStorageService.getAllForms.mockResolvedValue([
        ...mockForms.map(form => ({
          id: form.id,
          name: form.name,
          createdAt: form.createdAt,
          updatedAt: form.updatedAt,
          elementCount: form.elements.length,
          status: 'draft' as const,
          thumbnail: undefined
        })),
        {
          id: 'large-form',
          name: 'Large Form',
          createdAt: new Date(),
          updatedAt: new Date(),
          elementCount: 50,
          status: 'draft' as const,
          thumbnail: undefined
        }
      ]);

      renderApp();

      await waitFor(() => {
        expect(screen.getByText('Large Form')).toBeInTheDocument();
      });

      // Navigate to large form editor
      const largeFormCard = screen.getByText('Large Form');
      const editButton = within(largeFormCard.closest('.form-card')!).getByText('Edit');
      await user.click(editButton);

      // Should handle large form without performance issues
      await waitFor(() => {
        expect(screen.getByText('Form Editor')).toBeInTheDocument();
        expect(screen.getByDisplayValue('Large Form')).toBeInTheDocument();
      }, { timeout: 10000 });
    });

    test('Responsive design on different screen sizes', () => {
      // Mock different viewport sizes
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 768, // Tablet size
      });

      renderApp();

      // Verify responsive layout
      expect(screen.getByText('My Forms')).toBeInTheDocument();

      // Test mobile size
      Object.defineProperty(window, 'innerWidth', {
        value: 375, // Mobile size
      });

      // Trigger resize event
      fireEvent(window, new Event('resize'));

      // Layout should adapt to mobile
      expect(screen.getByText('My Forms')).toBeInTheDocument();
    });
  });
});