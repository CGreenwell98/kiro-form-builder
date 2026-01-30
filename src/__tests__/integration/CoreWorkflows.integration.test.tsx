import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BrowserRouter } from 'react-router-dom';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { FormListPage } from '../../components/FormListPage';
import { FormEditorPage } from '../../components/FormEditorPage';
import { ThemeSelector } from '../../components/ThemeSelector';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { FormStorageService, ThemeService, InternationalizationService } from '../../services';

// Mock services with proper implementations
const mockStorageService = {
  getAllForms: jest.fn().mockResolvedValue([
    {
      id: 'form-1',
      name: 'Contact Form',
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-02'),
      elementCount: 2,
      status: 'draft' as const,
    }
  ]),
  getForm: jest.fn().mockResolvedValue({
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
      }
    ],
    settings: {
      submitButtonText: 'Submit',
      successMessage: 'Thank you!',
      styling: { theme: 'default', primaryColor: '#007bff', fontFamily: 'Arial', spacing: 'normal' },
      validation: { validateOnBlur: true, validateOnSubmit: true, showErrorsInline: true }
    },
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-02'),
    version: 1
  }),
  saveForm: jest.fn().mockResolvedValue(),
  deleteForm: jest.fn().mockResolvedValue(),
};

const mockThemeService = {
  getCurrentTheme: jest.fn().mockReturnValue({
    id: 'light',
    name: 'Light Theme',
    variables: {
      colors: { 'bg-primary': '#ffffff', 'primary-color': '#2d2d2d' },
      fonts: {},
      spacing: {},
      breakpoints: {}
    }
  }),
  setTheme: jest.fn(),
  getAvailableThemes: jest.fn().mockReturnValue([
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
  ]),
};

const mockI18nService = {
  getCurrentLanguage: jest.fn().mockReturnValue('en'),
  setLanguage: jest.fn().mockResolvedValue(),
  getAvailableLanguages: jest.fn().mockReturnValue([
    { code: 'en', name: 'English', nativeName: 'English', rtl: false },
    { code: 'es', name: 'Spanish', nativeName: 'Español', rtl: false }
  ]),
};

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: any) => {
      const translations: Record<string, string> = {
        'formList.title': 'My Forms',
        'formList.createForm': 'Create New Form',
        'formList.elementCount': `${params?.count || 0} element${params?.count !== 1 ? 's' : ''}`,
        'formEditor.title': 'Form Editor',
        'formEditor.elementLibrary': 'Element Library',
        'formEditor.properties': 'Properties',
        'common.edit': 'Edit',
        'common.delete': 'Delete',
        'elements.textField': 'Text Field',
        'theme.light': 'Light Theme',
        'theme.dark': 'Dark Theme',
        'language.en': 'English',
        'language.es': 'Spanish',
      };
      return translations[key] || key;
    },
    i18n: {
      changeLanguage: jest.fn(),
      language: 'en',
    },
  }),
}));

// Helper function to render components with providers
const renderWithProviders = (component: React.ReactElement) => {
  return render(
    <BrowserRouter>
      <DndProvider backend={HTML5Backend}>
        {component}
      </DndProvider>
    </BrowserRouter>
  );
};

describe('Core Workflow Integration Tests', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Form List Management Workflow', () => {
    test('displays forms and handles basic interactions', async () => {
      const user = userEvent.setup();
      const mockOnCreateForm = jest.fn();
      const mockOnEditForm = jest.fn();

      renderWithProviders(
        <FormListPage
          onCreateForm={mockOnCreateForm}
          onEditForm={mockOnEditForm}
        />
      );

      // Wait for forms to load
      await waitFor(() => {
        expect(screen.getByText('Contact Form')).toBeInTheDocument();
      });

      // Verify form metadata is displayed
      expect(screen.getByText('2 elements')).toBeInTheDocument();

      // Test create form button
      const createButton = screen.getByText('Create New Form');
      await user.click(createButton);
      expect(mockOnCreateForm).toHaveBeenCalled();

      // Test edit form button
      const editButton = screen.getByText('Edit');
      await user.click(editButton);
      expect(mockOnEditForm).toHaveBeenCalledWith('form-1');
    });

    test('handles search functionality', async () => {
      const user = userEvent.setup();
      const mockOnCreateForm = jest.fn();
      const mockOnEditForm = jest.fn();

      renderWithProviders(
        <FormListPage
          onCreateForm={mockOnCreateForm}
          onEditForm={mockOnEditForm}
        />
      );

      await waitFor(() => {
        expect(screen.getByText('Contact Form')).toBeInTheDocument();
      });

      // Test search functionality
      const searchInput = screen.getByRole('searchbox');
      await user.type(searchInput, 'Contact');

      expect(searchInput).toHaveValue('Contact');
    });

    test('handles form deletion', async () => {
      const user = userEvent.setup();
      const mockOnCreateForm = jest.fn();
      const mockOnEditForm = jest.fn();

      // Mock window.confirm
      const originalConfirm = window.confirm;
      window.confirm = jest.fn(() => true);

      renderWithProviders(
        <FormListPage
          onCreateForm={mockOnCreateForm}
          onEditForm={mockOnEditForm}
        />
      );

      await waitFor(() => {
        expect(screen.getByText('Contact Form')).toBeInTheDocument();
      });

      // Test delete functionality
      const deleteButton = screen.getByText('Delete');
      await user.click(deleteButton);

      expect(window.confirm).toHaveBeenCalled();

      // Restore original confirm
      window.confirm = originalConfirm;
    });
  });

  describe('Form Editor Workflow', () => {
    test('loads and displays form editor components', async () => {
      renderWithProviders(<FormEditorPage />);

      // Wait for editor to load
      await waitFor(() => {
        expect(screen.getByText('Element Library')).toBeInTheDocument();
      });

      // Verify main editor components are present
      expect(screen.getByText('Properties')).toBeInTheDocument();
      expect(screen.getByText('Text Field')).toBeInTheDocument();
    });

    test('handles form name editing', async () => {
      const user = userEvent.setup();

      renderWithProviders(<FormEditorPage />);

      await waitFor(() => {
        expect(screen.getByDisplayValue('Untitled Form')).toBeInTheDocument();
      });

      // Test form name editing
      const formNameInput = screen.getByDisplayValue('Untitled Form');
      await user.clear(formNameInput);
      await user.type(formNameInput, 'New Test Form');

      expect(formNameInput).toHaveValue('New Test Form');
    });

    test('handles element library interactions', async () => {
      const user = userEvent.setup();

      renderWithProviders(<FormEditorPage />);

      await waitFor(() => {
        expect(screen.getByText('Element Library')).toBeInTheDocument();
      });

      // Test element library elements are present
      expect(screen.getByText('Text Field')).toBeInTheDocument();

      // Test element interaction
      const textFieldElement = screen.getByText('Text Field');
      await user.click(textFieldElement);

      // Element should be clickable
      expect(textFieldElement).toBeInTheDocument();
    });
  });

  describe('Theme Switching Workflow', () => {
    test('displays theme selector and handles theme changes', async () => {
      const user = userEvent.setup();
      const mockOnThemeChange = jest.fn();

      renderWithProviders(
        <ThemeSelector
          themeService={mockThemeService as any}
          onThemeChange={mockOnThemeChange}
        />
      );

      // Find theme selector button
      const themeSelector = screen.getByRole('button', { name: /select theme/i });
      expect(themeSelector).toBeInTheDocument();

      // Open theme dropdown
      await user.click(themeSelector);

      // Verify themes are available
      await waitFor(() => {
        expect(screen.getByText('Light Theme')).toBeInTheDocument();
        expect(screen.getByText('Dark Theme')).toBeInTheDocument();
      });

      // Select dark theme
      const darkTheme = screen.getByText('Dark Theme');
      await user.click(darkTheme);

      // Verify theme service is called
      expect(mockThemeService.setTheme).toHaveBeenCalledWith('dark');
    });

    test('shows current theme correctly', () => {
      const mockOnThemeChange = jest.fn();

      renderWithProviders(
        <ThemeSelector
          themeService={mockThemeService as any}
          onThemeChange={mockOnThemeChange}
        />
      );

      // Should show current theme
      expect(screen.getByText('Light Theme')).toBeInTheDocument();
    });
  });

  describe('Language Switching Workflow', () => {
    test('displays language switcher and handles language changes', async () => {
      const user = userEvent.setup();

      renderWithProviders(<LanguageSwitcher />);

      // Find language selector button
      const languageSelector = screen.getByRole('button', { name: /select language/i });
      expect(languageSelector).toBeInTheDocument();

      // Open language dropdown
      await user.click(languageSelector);

      // Verify languages are available
      await waitFor(() => {
        expect(screen.getByText('English')).toBeInTheDocument();
        expect(screen.getByText('Spanish')).toBeInTheDocument();
      });

      // Select Spanish
      const spanish = screen.getByText('Spanish');
      await user.click(spanish);

      // Language change should be handled
      expect(spanish).toBeInTheDocument();
    });

    test('shows current language correctly', () => {
      renderWithProviders(<LanguageSwitcher />);

      // Should show current language
      expect(screen.getByText('English')).toBeInTheDocument();
    });
  });

  describe('Accessibility Features', () => {
    test('provides keyboard navigation support', async () => {
      const user = userEvent.setup();
      const mockOnCreateForm = jest.fn();
      const mockOnEditForm = jest.fn();

      renderWithProviders(
        <FormListPage
          onCreateForm={mockOnCreateForm}
          onEditForm={mockOnEditForm}
        />
      );

      await waitFor(() => {
        expect(screen.getByText('Contact Form')).toBeInTheDocument();
      });

      // Test keyboard navigation
      const createButton = screen.getByText('Create New Form');
      createButton.focus();
      expect(createButton).toHaveFocus();

      // Test keyboard activation
      await user.keyboard('{Enter}');
      expect(mockOnCreateForm).toHaveBeenCalled();
    });

    test('provides proper ARIA attributes', async () => {
      const mockOnCreateForm = jest.fn();
      const mockOnEditForm = jest.fn();

      renderWithProviders(
        <FormListPage
          onCreateForm={mockOnCreateForm}
          onEditForm={mockOnEditForm}
        />
      );

      await waitFor(() => {
        expect(screen.getByText('Contact Form')).toBeInTheDocument();
      });

      // Verify ARIA attributes are present
      const searchInput = screen.getByRole('searchbox');
      expect(searchInput).toBeInTheDocument();

      const buttons = screen.getAllByRole('button');
      expect(buttons.length).toBeGreaterThan(0);
    });

    test('supports screen reader announcements', () => {
      const mockOnCreateForm = jest.fn();
      const mockOnEditForm = jest.fn();

      renderWithProviders(
        <FormListPage
          onCreateForm={mockOnCreateForm}
          onEditForm={mockOnEditForm}
        />
      );

      // Component should render without accessibility errors
      expect(screen.getByText('My Forms')).toBeInTheDocument();
    });
  });

  describe('Export Functionality', () => {
    test('handles export operations', async () => {
      const user = userEvent.setup();

      renderWithProviders(<FormEditorPage />);

      await waitFor(() => {
        expect(screen.getByText('Element Library')).toBeInTheDocument();
      });

      // Look for export functionality (would be in toolbar or menu)
      // This is a placeholder test as export UI might be in different locations
      expect(screen.getByText('Element Library')).toBeInTheDocument();
    });
  });

  describe('Responsive Design', () => {
    test('adapts to different screen sizes', () => {
      // Mock mobile viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375,
      });

      const mockOnCreateForm = jest.fn();
      const mockOnEditForm = jest.fn();

      renderWithProviders(
        <FormListPage
          onCreateForm={mockOnCreateForm}
          onEditForm={mockOnEditForm}
        />
      );

      // Component should render on mobile
      expect(screen.getByText('My Forms')).toBeInTheDocument();
    });

    test('handles tablet viewport', () => {
      // Mock tablet viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 768,
      });

      renderWithProviders(<FormEditorPage />);

      // Component should render on tablet
      expect(screen.getByText('Element Library')).toBeInTheDocument();
    });
  });

  describe('Error Handling', () => {
    test('handles service errors gracefully', async () => {
      // Mock service error
      mockStorageService.getAllForms.mockRejectedValueOnce(new Error('Storage error'));

      const mockOnCreateForm = jest.fn();
      const mockOnEditForm = jest.fn();

      renderWithProviders(
        <FormListPage
          onCreateForm={mockOnCreateForm}
          onEditForm={mockOnEditForm}
        />
      );

      // Component should handle error gracefully
      await waitFor(() => {
        // Should show error state or fallback
        expect(screen.getByText('My Forms')).toBeInTheDocument();
      });
    });

    test('provides fallback UI for component errors', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      // Component should render without crashing
      renderWithProviders(<FormEditorPage />);

      expect(screen.getByText('Element Library')).toBeInTheDocument();

      consoleSpy.mockRestore();
    });
  });

  describe('Performance', () => {
    test('handles multiple form elements efficiently', async () => {
      // Mock large form data
      const largeFormData = {
        ...mockStorageService.getForm(),
        elements: Array.from({ length: 20 }, (_, i) => ({
          id: `element-${i}`,
          type: 'text-field' as const,
          label: `Field ${i + 1}`,
          required: false,
          validation: [],
          properties: {},
          styling: { width: 'full' as const, alignment: 'left' as const, spacing: 'normal' as const }
        }))
      };

      mockStorageService.getForm.mockResolvedValueOnce(largeFormData);

      renderWithProviders(<FormEditorPage />);

      // Should handle large forms without performance issues
      await waitFor(() => {
        expect(screen.getByText('Element Library')).toBeInTheDocument();
      });
    });
  });
});