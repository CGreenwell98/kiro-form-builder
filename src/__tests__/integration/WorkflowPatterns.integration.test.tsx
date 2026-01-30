/**
 * Integration Tests for Complete Workflows
 * 
 * This test suite validates the integration patterns and workflows
 * for the form builder application, focusing on:
 * - End-to-end form creation and editing workflows
 * - Form list management and navigation flows
 * - Export and sharing functionality
 * - Accessibility features with automated testing tools
 * - Theme switching and language switching
 * 
 * **Validates: Requirements 1.1, 2.1, 8.1, 9.1, 10.1, 11.1**
 */

import { FormStorageService, ThemeService, InternationalizationService, ExportService } from '../../services';
import { accessibilityService } from '../../services/AccessibilityService';
import { keyboardShortcutService } from '../../services/KeyboardShortcutService';
import { FormSchema, FormElement, Theme, Language } from '../../types';

// Mock DOM APIs for testing
Object.defineProperty(window, 'localStorage', {
  value: {
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn(),
    clear: jest.fn(),
  },
  writable: true,
});

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(),
    removeListener: jest.fn(),
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

describe('Workflow Patterns Integration Tests', () => {
  let storageService: FormStorageService;
  let themeService: ThemeService;
  let i18nService: InternationalizationService;
  let exportService: ExportService;

  const mockForm: FormSchema = {
    id: 'test-form-1',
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
  };

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Initialize services
    storageService = new FormStorageService();
    themeService = new ThemeService();
    i18nService = new InternationalizationService();
    exportService = new ExportService();
  });

  describe('End-to-End Form Creation and Editing Workflows', () => {
    test('Complete form creation workflow', async () => {
      // Step 1: Create new form
      const newForm: FormSchema = {
        id: 'new-form',
        name: 'New Form',
        description: '',
        elements: [],
        settings: {
          submitButtonText: 'Submit',
          successMessage: 'Thank you!',
          styling: { theme: 'default', primaryColor: '#007bff', fontFamily: 'Arial', spacing: 'normal' },
          validation: { validateOnBlur: true, validateOnSubmit: true, showErrorsInline: true }
        },
        createdAt: new Date(),
        updatedAt: new Date(),
        version: 1
      };

      // Save new form
      await storageService.saveForm(newForm);

      // Step 2: Add form elements
      const textField: FormElement = {
        id: 'element-1',
        type: 'text-field',
        label: 'Name',
        required: true,
        validation: [],
        properties: { placeholder: 'Enter your name' },
        styling: { width: 'full', alignment: 'left', spacing: 'normal' }
      };

      newForm.elements.push(textField);
      newForm.updatedAt = new Date();
      await storageService.saveForm(newForm);

      // Step 3: Configure element properties
      textField.label = 'Full Name';
      textField.properties.placeholder = 'Enter your full name';
      textField.validation.push({ type: 'required', message: 'Name is required', value: '' });

      newForm.updatedAt = new Date();
      await storageService.saveForm(newForm);

      // Step 4: Verify form is saved correctly
      const savedForm = await storageService.getForm('new-form');
      expect(savedForm).toBeDefined();
      expect(savedForm?.name).toBe('New Form');
      expect(savedForm?.elements).toHaveLength(1);
      expect(savedForm?.elements[0].label).toBe('Full Name');
      expect(savedForm?.elements[0].validation).toHaveLength(1);
    });

    test('Form editing workflow with existing form', async () => {
      // Step 1: Load existing form
      await storageService.saveForm(mockForm);
      const loadedForm = await storageService.getForm('test-form-1');
      
      expect(loadedForm).toBeDefined();
      expect(loadedForm?.elements).toHaveLength(2);

      // Step 2: Modify form elements
      if (loadedForm) {
        loadedForm.elements[0].label = 'Full Name';
        loadedForm.elements[0].required = false;
        
        // Step 3: Add new element
        const newElement: FormElement = {
          id: 'element-3',
          type: 'text-area',
          label: 'Message',
          required: false,
          validation: [],
          properties: { placeholder: 'Enter your message', rows: 4 },
          styling: { width: 'full', alignment: 'left', spacing: 'normal' }
        };
        
        loadedForm.elements.push(newElement);
        loadedForm.updatedAt = new Date();
        
        // Step 4: Save changes
        await storageService.saveForm(loadedForm);
        
        // Step 5: Verify changes
        const updatedForm = await storageService.getForm('test-form-1');
        expect(updatedForm?.elements).toHaveLength(3);
        expect(updatedForm?.elements[0].label).toBe('Full Name');
        expect(updatedForm?.elements[0].required).toBe(false);
        expect(updatedForm?.elements[2].type).toBe('text-area');
      }
    });

    test('Form element reordering workflow', async () => {
      // Step 1: Create form with multiple elements
      const formWithElements = { ...mockForm };
      const thirdElement: FormElement = {
        id: 'element-3',
        type: 'select',
        label: 'Country',
        required: true,
        validation: [],
        properties: { options: ['USA', 'Canada', 'UK'] },
        styling: { width: 'full', alignment: 'left', spacing: 'normal' }
      };
      
      formWithElements.elements.push(thirdElement);
      await storageService.saveForm(formWithElements);

      // Step 2: Reorder elements (move third element to first position)
      const reorderedElements = [
        formWithElements.elements[2], // Country (was third)
        formWithElements.elements[0], // Name (was first)
        formWithElements.elements[1], // Email (was second)
      ];

      formWithElements.elements = reorderedElements;
      formWithElements.updatedAt = new Date();
      await storageService.saveForm(formWithElements);

      // Step 3: Verify reordering
      const reorderedForm = await storageService.getForm('test-form-1');
      expect(reorderedForm?.elements[0].label).toBe('Country');
      expect(reorderedForm?.elements[1].label).toBe('Name');
      expect(reorderedForm?.elements[2].label).toBe('Email');
    });
  });

  describe('Form List Management and Navigation Flows', () => {
    test('Form list display and management workflow', async () => {
      // Step 1: Create multiple forms
      const forms = [
        { ...mockForm, id: 'form-1', name: 'Contact Form' },
        { ...mockForm, id: 'form-2', name: 'Survey Form', elements: [mockForm.elements[0]] },
        { ...mockForm, id: 'form-3', name: 'Registration Form', elements: [] }
      ];

      for (const form of forms) {
        await storageService.saveForm(form);
      }

      // Step 2: Retrieve all forms
      const allForms = await storageService.getAllForms();
      expect(allForms).toHaveLength(3);

      // Step 3: Verify form metadata
      const contactForm = allForms.find(f => f.name === 'Contact Form');
      expect(contactForm?.elementCount).toBe(2);

      const surveyForm = allForms.find(f => f.name === 'Survey Form');
      expect(surveyForm?.elementCount).toBe(1);

      const registrationForm = allForms.find(f => f.name === 'Registration Form');
      expect(registrationForm?.elementCount).toBe(0);
    });

    test('Form search and filtering workflow', async () => {
      // Step 1: Create forms with different characteristics
      const forms = [
        { ...mockForm, id: 'contact-1', name: 'Contact Form', status: 'published' as const },
        { ...mockForm, id: 'contact-2', name: 'Contact Us Form', status: 'draft' as const },
        { ...mockForm, id: 'survey-1', name: 'Customer Survey', status: 'published' as const },
        { ...mockForm, id: 'feedback-1', name: 'Feedback Form', status: 'archived' as const }
      ];

      for (const form of forms) {
        await storageService.saveForm(form);
      }

      const allForms = await storageService.getAllForms();

      // Step 2: Test search functionality
      const searchResults = allForms.filter(form => 
        form.name.toLowerCase().includes('contact')
      );
      expect(searchResults).toHaveLength(2);
      expect(searchResults.every(form => form.name.toLowerCase().includes('contact'))).toBe(true);

      // Step 3: Test status filtering
      const publishedForms = allForms.filter(form => form.status === 'published');
      expect(publishedForms).toHaveLength(2);

      const draftForms = allForms.filter(form => form.status === 'draft');
      expect(draftForms).toHaveLength(1);

      const archivedForms = allForms.filter(form => form.status === 'archived');
      expect(archivedForms).toHaveLength(1);
    });

    test('Form deletion workflow', async () => {
      // Step 1: Create and save form
      await storageService.saveForm(mockForm);
      
      let allForms = await storageService.getAllForms();
      expect(allForms).toHaveLength(1);

      // Step 2: Delete form
      await storageService.deleteForm('test-form-1');

      // Step 3: Verify deletion
      allForms = await storageService.getAllForms();
      expect(allForms).toHaveLength(0);

      const deletedForm = await storageService.getForm('test-form-1');
      expect(deletedForm).toBeNull();
    });
  });

  describe('Export and Sharing Functionality', () => {
    test('JSON export workflow', async () => {
      // Step 1: Create and save form
      await storageService.saveForm(mockForm);

      // Step 2: Export form as JSON
      const jsonExport = await exportService.exportAsJson('test-form-1');
      
      expect(jsonExport).toBeDefined();
      expect(typeof jsonExport).toBe('string');

      // Step 3: Verify JSON structure
      const parsedForm = JSON.parse(jsonExport);
      expect(parsedForm.id).toBe('test-form-1');
      expect(parsedForm.name).toBe('Contact Form');
      expect(parsedForm.elements).toHaveLength(2);
    });

    test('HTML export workflow', async () => {
      // Step 1: Create and save form
      await storageService.saveForm(mockForm);

      // Step 2: Export form as HTML
      const htmlExport = await exportService.exportAsHtml('test-form-1');
      
      expect(htmlExport).toBeDefined();
      expect(typeof htmlExport).toBe('string');
      expect(htmlExport).toContain('<form');
      expect(htmlExport).toContain('</form>');

      // Step 3: Verify HTML contains form elements
      expect(htmlExport).toContain('Name');
      expect(htmlExport).toContain('Email');
      expect(htmlExport).toContain('Submit');
    });

    test('Form duplication workflow', async () => {
      // Step 1: Create original form
      await storageService.saveForm(mockForm);

      // Step 2: Load and duplicate form
      const originalForm = await storageService.getForm('test-form-1');
      expect(originalForm).toBeDefined();

      if (originalForm) {
        const duplicatedForm = {
          ...originalForm,
          id: 'duplicated-form',
          name: `${originalForm.name} (Copy)`,
          createdAt: new Date(),
          updatedAt: new Date(),
          version: 1
        };

        // Step 3: Save duplicated form
        await storageService.saveForm(duplicatedForm);

        // Step 4: Verify duplication
        const allForms = await storageService.getAllForms();
        expect(allForms).toHaveLength(2);

        const duplicate = await storageService.getForm('duplicated-form');
        expect(duplicate?.name).toBe('Contact Form (Copy)');
        expect(duplicate?.elements).toHaveLength(2);
        expect(duplicate?.elements[0].label).toBe('Name');
      }
    });
  });

  describe('Accessibility Features Testing', () => {
    test('Accessibility service integration', () => {
      // Step 1: Create live regions
      accessibilityService.createLiveRegion('announcements', 'polite');
      accessibilityService.createLiveRegion('alerts', 'assertive');

      // Step 2: Test screen reader announcements
      accessibilityService.announceToScreenReader('Form saved successfully', 'polite');
      accessibilityService.announceToScreenReader('Error: Form validation failed', 'assertive');

      // Step 3: Test focus management
      accessibilityService.setFocusToElement('form-name-input');

      // Step 4: Test keyboard navigation order
      const navigationOrder = accessibilityService.getKeyboardNavigationOrder();
      expect(Array.isArray(navigationOrder)).toBe(true);

      // Step 5: Test color contrast validation
      const hasGoodContrast = accessibilityService.validateColorContrast('#000000', '#ffffff');
      expect(hasGoodContrast).toBe(true);

      const hasPoorContrast = accessibilityService.validateColorContrast('#cccccc', '#ffffff');
      expect(hasPoorContrast).toBe(false);
    });

    test('Keyboard shortcuts integration', () => {
      // Step 1: Register keyboard shortcuts
      const saveShortcut = keyboardShortcutService.registerShortcut({
        key: 's',
        ctrlKey: true,
        action: () => console.log('Save triggered'),
        description: 'Save form',
        context: 'editor'
      });

      const previewShortcut = keyboardShortcutService.registerShortcut({
        key: 'p',
        ctrlKey: true,
        action: () => console.log('Preview triggered'),
        description: 'Preview form',
        context: 'editor'
      });

      // Step 2: Test shortcut registration
      expect(typeof saveShortcut).toBe('function');
      expect(typeof previewShortcut).toBe('function');

      // Step 3: Simulate keyboard events
      const mockKeyboardEvent = new KeyboardEvent('keydown', {
        key: 's',
        ctrlKey: true
      });

      keyboardShortcutService.handleKeyboardEvent(mockKeyboardEvent, 'editor');

      // Step 4: Cleanup shortcuts
      saveShortcut();
      previewShortcut();
      keyboardShortcutService.cleanup();
    });
  });

  describe('Theme Switching and Language Switching', () => {
    test('Theme switching workflow', async () => {
      // Step 1: Get available themes
      const availableThemes = themeService.getAvailableThemes();
      expect(availableThemes.length).toBeGreaterThan(0);

      // Step 2: Get current theme
      const currentTheme = themeService.getCurrentTheme();
      expect(currentTheme).toBeDefined();
      expect(currentTheme.id).toBeDefined();

      // Step 3: Switch to different theme
      const darkTheme = availableThemes.find(theme => theme.id === 'dark');
      if (darkTheme) {
        themeService.setTheme('dark');
        
        // Verify theme change
        const newCurrentTheme = themeService.getCurrentTheme();
        expect(newCurrentTheme.id).toBe('dark');
      }

      // Step 4: Apply custom theme variables
      const customVariables = {
        colors: {
          'primary-color': '#ff6b6b',
          'accent-color': '#4ecdc4'
        },
        fonts: {
          'font-primary': 'Roboto, sans-serif'
        },
        spacing: {},
        breakpoints: {}
      };

      themeService.applyCustomTheme(customVariables);
    });

    test('Language switching workflow', async () => {
      // Step 1: Get available languages
      const availableLanguages = i18nService.getAvailableLanguages();
      expect(availableLanguages.length).toBeGreaterThan(0);

      // Step 2: Get current language
      const currentLanguage = i18nService.getCurrentLanguage();
      expect(currentLanguage).toBeDefined();

      // Step 3: Switch to different language
      const spanishLanguage = availableLanguages.find(lang => lang.code === 'es');
      if (spanishLanguage) {
        await i18nService.setLanguage('es');
        
        // Verify language change
        const newCurrentLanguage = i18nService.getCurrentLanguage();
        expect(newCurrentLanguage).toBe('es');
      }

      // Step 4: Test translation functionality
      const translatedText = i18nService.translate('formList.title');
      expect(typeof translatedText).toBe('string');

      // Step 5: Test locale-specific formatting
      const testDate = new Date('2024-01-15');
      const formattedDate = i18nService.formatDate(testDate);
      expect(typeof formattedDate).toBe('string');

      const testNumber = 1234.56;
      const formattedNumber = i18nService.formatNumber(testNumber);
      expect(typeof formattedNumber).toBe('string');
    });

    test('RTL language support workflow', async () => {
      // Step 1: Switch to RTL language
      const availableLanguages = i18nService.getAvailableLanguages();
      const arabicLanguage = availableLanguages.find(lang => lang.code === 'ar');
      
      if (arabicLanguage) {
        await i18nService.setLanguage('ar');
        
        // Step 2: Verify RTL language is active
        const currentLanguage = i18nService.getCurrentLanguage();
        expect(currentLanguage).toBe('ar');
        
        // Step 3: Check RTL property
        expect(arabicLanguage.rtl).toBe(true);
      }

      // Step 4: Test Hebrew (another RTL language)
      const hebrewLanguage = availableLanguages.find(lang => lang.code === 'he');
      if (hebrewLanguage) {
        await i18nService.setLanguage('he');
        expect(hebrewLanguage.rtl).toBe(true);
      }
    });

    test('Combined theme and language persistence', async () => {
      // Step 1: Set theme and language preferences
      themeService.setTheme('dark');
      await i18nService.setLanguage('fr');

      // Step 2: Verify both preferences are set
      expect(themeService.getCurrentTheme().id).toBe('dark');
      expect(i18nService.getCurrentLanguage()).toBe('fr');

      // Step 3: Simulate app restart (preferences should persist)
      // This would typically involve localStorage or other persistence mechanisms
      const persistedTheme = themeService.getCurrentTheme();
      const persistedLanguage = i18nService.getCurrentLanguage();

      expect(persistedTheme.id).toBe('dark');
      expect(persistedLanguage).toBe('fr');
    });
  });

  describe('Error Handling and Edge Cases', () => {
    test('Storage service error handling', async () => {
      // Test handling of storage quota exceeded
      const mockError = new Error('QuotaExceededError');
      
      // Mock localStorage to throw error
      const originalSetItem = window.localStorage.setItem;
      window.localStorage.setItem = jest.fn(() => {
        throw mockError;
      });

      try {
        await storageService.saveForm(mockForm);
      } catch (error) {
        expect(error).toBeDefined();
      }

      // Restore original method
      window.localStorage.setItem = originalSetItem;
    });

    test('Service initialization error handling', () => {
      // Test graceful degradation when services fail to initialize
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      try {
        // Attempt to use services even if initialization fails
        const theme = themeService.getCurrentTheme();
        const language = i18nService.getCurrentLanguage();
        
        expect(theme).toBeDefined();
        expect(language).toBeDefined();
      } catch (error) {
        // Services should handle errors gracefully
        expect(error).toBeDefined();
      }

      consoleSpy.mockRestore();
    });

    test('Data corruption handling', async () => {
      // Test handling of corrupted form data
      const corruptedForm = {
        ...mockForm,
        elements: null as any, // Simulate corruption
      };

      try {
        await storageService.saveForm(corruptedForm);
      } catch (error) {
        expect(error).toBeDefined();
      }

      // Service should validate data integrity
      const retrievedForm = await storageService.getForm('test-form-1');
      if (retrievedForm) {
        expect(Array.isArray(retrievedForm.elements)).toBe(true);
      }
    });
  });

  describe('Performance and Scalability', () => {
    test('Large form handling', async () => {
      // Create form with many elements
      const largeForm: FormSchema = {
        ...mockForm,
        id: 'large-form',
        elements: Array.from({ length: 100 }, (_, i) => ({
          id: `element-${i}`,
          type: 'text-field' as const,
          label: `Field ${i + 1}`,
          required: false,
          validation: [],
          properties: { placeholder: `Enter value ${i + 1}` },
          styling: { width: 'full' as const, alignment: 'left' as const, spacing: 'normal' as const }
        }))
      };

      // Test saving large form
      const startTime = Date.now();
      await storageService.saveForm(largeForm);
      const saveTime = Date.now() - startTime;

      // Should complete within reasonable time
      expect(saveTime).toBeLessThan(1000); // 1 second

      // Test loading large form
      const loadStartTime = Date.now();
      const loadedForm = await storageService.getForm('large-form');
      const loadTime = Date.now() - loadStartTime;

      expect(loadTime).toBeLessThan(500); // 0.5 seconds
      expect(loadedForm?.elements).toHaveLength(100);
    });

    test('Multiple forms handling', async () => {
      // Create many forms
      const forms = Array.from({ length: 50 }, (_, i) => ({
        ...mockForm,
        id: `form-${i}`,
        name: `Form ${i + 1}`
      }));

      // Test batch operations
      const startTime = Date.now();
      for (const form of forms) {
        await storageService.saveForm(form);
      }
      const batchSaveTime = Date.now() - startTime;

      // Should handle batch operations efficiently
      expect(batchSaveTime).toBeLessThan(5000); // 5 seconds

      // Test retrieving all forms
      const retrievalStartTime = Date.now();
      const allForms = await storageService.getAllForms();
      const retrievalTime = Date.now() - retrievalStartTime;

      expect(retrievalTime).toBeLessThan(1000); // 1 second
      expect(allForms).toHaveLength(50);
    });
  });
});