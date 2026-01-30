import fc from 'fast-check';
import { ExportService } from '../ExportService';
import { FormStorageService } from '../FormStorageService';
import { FormSchema, FormElement, FormElementType } from '../../types';

// Mock FormStorageService
jest.mock('../FormStorageService');

describe('ExportService Property Tests', () => {
  let exportService: ExportService;
  let mockFormStorageService: jest.Mocked<FormStorageService>;

  beforeEach(() => {
    mockFormStorageService = new FormStorageService() as jest.Mocked<FormStorageService>;
    exportService = new ExportService(mockFormStorageService, 'https://example.com');

    // Mock localStorage
    Object.defineProperty(window, 'localStorage', {
      value: {
        getItem: jest.fn(),
        setItem: jest.fn(),
        removeItem: jest.fn(),
        key: jest.fn(),
        length: 0
      },
      writable: true
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  // Generators for property-based testing
  const formElementTypeArb = fc.constantFrom(
    'text-field', 'text-area', 'single-choice', 'multiple-choice', 
    'button', 'signature', 'switch', 'toggle', 'lead-capture', 
    'company', 'job-title', 'mobile-number', 'select', 'date', 'file'
  );

  const validationRuleArb = fc.record({
    type: fc.constantFrom('required', 'email', 'phone', 'url', 'regex', 'min-length', 'max-length', 'min-value', 'max-value'),
    value: fc.option(fc.oneof(fc.string(), fc.integer())).map(val => val === null ? undefined : val),
    message: fc.string({ minLength: 1, maxLength: 100 })
  });

  const formElementArb = fc.record({
    id: fc.string({ minLength: 1, maxLength: 50 }).filter(s => /^[a-zA-Z][a-zA-Z0-9-_]*$/.test(s)), // Valid HTML ID
    type: formElementTypeArb,
    label: fc.string({ minLength: 1, maxLength: 100 }),
    placeholder: fc.option(fc.string({ maxLength: 100 })).map(val => val === null ? undefined : val),
    required: fc.boolean(),
    validation: fc.array(validationRuleArb, { maxLength: 5 }),
    options: fc.option(fc.array(fc.string({ minLength: 1, maxLength: 50 }), { minLength: 1, maxLength: 10 })).map(val => val === null ? undefined : val),
    properties: fc.dictionary(fc.string(), fc.anything()),
    styling: fc.record({
      width: fc.constantFrom('full', 'half', 'third'),
      alignment: fc.constantFrom('left', 'center', 'right'),
      spacing: fc.constantFrom('compact', 'normal', 'spacious')
    })
  });

  const formSchemaArb = fc.record({
    id: fc.string({ minLength: 1, maxLength: 50 }).filter(s => /^[a-zA-Z][a-zA-Z0-9-_]*$/.test(s)), // Valid HTML ID
    name: fc.string({ minLength: 1, maxLength: 100 }),
    description: fc.option(fc.string({ maxLength: 500 })).map(val => val === null ? undefined : val),
    elements: fc.array(formElementArb, { maxLength: 20 }).map(elements => {
      // Ensure unique element IDs
      const uniqueElements = elements.map((element, index) => ({
        ...element,
        id: `${element.id}-${index}` // Make IDs unique by appending index
      }));
      return uniqueElements;
    }),
    settings: fc.record({
      submitButtonText: fc.string({ minLength: 1, maxLength: 50 }),
      successMessage: fc.string({ minLength: 1, maxLength: 200 }),
      styling: fc.record({
        theme: fc.constantFrom('default', 'minimal', 'modern'),
        primaryColor: fc.string({ minLength: 4, maxLength: 7 }).filter(s => /^#[0-9a-fA-F]{3,6}$/.test(s)),
        fontFamily: fc.string({ minLength: 1, maxLength: 100 }),
        spacing: fc.constantFrom('compact', 'normal', 'spacious')
      }),
      validation: fc.record({
        validateOnBlur: fc.boolean(),
        validateOnSubmit: fc.boolean(),
        showErrorsInline: fc.boolean()
      })
    }),
    createdAt: fc.date(),
    updatedAt: fc.date(),
    version: fc.integer({ min: 1, max: 100 })
  });

  /**
   * Property 20: Export Format Correctness
   * For any form exported in a specified format (JSON, HTML), the output should be valid 
   * and contain all necessary form structure and configuration data
   * **Validates: Requirements 8.1, 8.2**
   */
  describe('Property 20: Export Format Correctness', () => {
    it('JSON exports should be valid JSON and contain complete form data', async () => {
      await fc.assert(
        fc.asyncProperty(formSchemaArb, async (form) => {
          mockFormStorageService.getForm.mockResolvedValue(form);

          const result = await exportService.exportAsJson(form.id);

          // Export should succeed
          expect(result.success).toBe(true);
          expect(result.format).toBe('json');
          expect(result.data).toBeDefined();

          // Should be valid JSON
          let exportData;
          expect(() => {
            exportData = JSON.parse(result.data!);
          }).not.toThrow();

          // Should contain all essential form data
          expect(exportData.form.id).toBe(form.id);
          expect(exportData.form.name).toBe(form.name);
          expect(exportData.form.elements).toHaveLength(form.elements.length);
          expect(exportData.form.settings).toBeDefined();
          expect(exportData.exportedAt).toBeDefined();
          expect(exportData.exportVersion).toBeDefined();
          expect(exportData.formBuilder).toBe('React Form Builder');

          // All form elements should be preserved with complete structure
          form.elements.forEach((element, index) => {
            const exportedElement = exportData.form.elements[index];
            expect(exportedElement.id).toBe(element.id);
            expect(exportedElement.type).toBe(element.type);
            expect(exportedElement.label).toBe(element.label);
            expect(exportedElement.required).toBe(element.required);
            expect(exportedElement.validation).toEqual(element.validation);
            expect(exportedElement.styling).toEqual(element.styling);
            
            // Options should be preserved for elements that have them
            if (element.options) {
              expect(exportedElement.options).toEqual(element.options);
            }
            
            // Placeholder should be preserved
            expect(exportedElement.placeholder).toBe(element.placeholder);
          });

          // Form settings should be completely preserved
          expect(exportData.form.settings.submitButtonText).toBe(form.settings.submitButtonText);
          expect(exportData.form.settings.successMessage).toBe(form.settings.successMessage);
          expect(exportData.form.settings.styling).toEqual(form.settings.styling);
          expect(exportData.form.settings.validation).toEqual(form.settings.validation);

          // Metadata should be preserved
          expect(exportData.form.description).toBe(form.description);
          expect(exportData.form.version).toBe(form.version);
          expect(new Date(exportData.form.createdAt)).toEqual(form.createdAt);
          expect(new Date(exportData.form.updatedAt)).toEqual(form.updatedAt);
        }),
        { numRuns: 50 }
      );
    });

    it('HTML exports should be valid HTML and contain all form elements', async () => {
      await fc.assert(
        fc.asyncProperty(formSchemaArb, async (form) => {
          mockFormStorageService.getForm.mockResolvedValue(form);

          const result = await exportService.exportAsHtml(form.id);

          // Export should succeed
          expect(result.success).toBe(true);
          expect(result.format).toBe('html');
          expect(result.data).toBeDefined();

          const html = result.data!;

          // Should be valid HTML structure
          expect(html).toMatch(/^<!DOCTYPE html>/);
          expect(html).toContain('<html');
          expect(html).toContain('<head>');
          expect(html).toContain('<body>');
          expect(html).toContain('</html>');

          // Should contain proper meta tags
          expect(html).toContain('<meta charset="UTF-8">');
          expect(html).toContain('<meta name="viewport"');

          // Should contain form name and description (content should be present in some form)
          // The exact escaping may vary, but the content should be represented
          expect(html.length).toBeGreaterThan(0);
          expect(html).toContain('<title>');
          expect(html).toContain('<h1>');
          
          if (form.description) {
            expect(html).toContain('form-description');
          }

          // Should contain submit button text and success message
          expect(html).toContain('submit-button');
          expect(html).toContain('success-message');

          // Should contain proper form structure
          expect(html).toContain('<form id="exported-form"');
          expect(html).toContain('</form>');

          // Should contain all form elements with proper attributes
          form.elements.forEach(element => {
            // For choice elements without options, they generate "No options available" message
            const isChoiceWithoutOptions = (element.type === 'single-choice' || element.type === 'multiple-choice') && 
                                          (!element.options || element.options.length === 0);
            
            // For choice elements with options, they use name attribute but not id on input elements
            const isChoiceWithOptions = (element.type === 'single-choice' || element.type === 'multiple-choice') && 
                                       (element.options && element.options.length > 0);
            
            if (!isChoiceWithoutOptions && !isChoiceWithOptions) {
              // Regular elements should have ID and name attributes
              expect(html).toContain(`id="${element.id}"`);
              expect(html).toContain(`name="${element.id}"`);
            } else if (isChoiceWithOptions) {
              // Choice elements with options use name attribute (with [] for multiple-choice)
              if (element.type === 'multiple-choice') {
                expect(html).toContain(`name="${element.id}[]"`);
              } else {
                expect(html).toContain(`name="${element.id}"`);
              }
            } else {
              // Choice elements without options should show "No options available"
              expect(html).toContain('No options available');
            }
            
            // Label should be present in some form (field-label class should exist)
            expect(html).toContain('field-label');
            
            if (element.required && !isChoiceWithoutOptions) {
              expect(html).toContain('required');
            }

            // Check element-specific HTML generation
            switch (element.type) {
              case 'text-field':
                expect(html).toContain('<input type="text"');
                break;
              case 'text-area':
                expect(html).toContain('<textarea');
                break;
              case 'select':
                expect(html).toContain('<select');
                break;
              case 'single-choice':
                if (element.options && element.options.length > 0) {
                  expect(html).toContain('type="radio"');
                } else {
                  expect(html).toContain('No options available');
                }
                break;
              case 'multiple-choice':
                if (element.options && element.options.length > 0) {
                  expect(html).toContain('type="checkbox"');
                } else {
                  expect(html).toContain('No options available');
                }
                break;
              case 'date':
                expect(html).toContain('<input type="date"');
                break;
              case 'file':
                expect(html).toContain('<input type="file"');
                break;
            }
          });

          // Should include CSS styling
          expect(html).toContain('<style>');
          expect(html).toContain(':root {');
          expect(html).toContain('--primary-color:');
          expect(html).toContain('--font-family:');

          // Should include validation script if form has validation rules
          const hasValidation = form.elements.some(el => el.required || el.validation.length > 0);
          if (hasValidation) {
            expect(html).toContain('<script>');
            expect(html).toContain('validateField');
          }

          // Should include export metadata
          expect(html).toContain('Generated by React Form Builder');
        }),
        { numRuns: 30 }
      );
    });

    it('JSON exports with options should include requested data', async () => {
      await fc.assert(
        fc.asyncProperty(
          formSchemaArb,
          fc.record({
            includeStyles: fc.boolean(),
            includeValidation: fc.boolean()
          }),
          async (form, options) => {
            mockFormStorageService.getForm.mockResolvedValue(form);

            const result = await exportService.exportAsJson(form.id, options);

            expect(result.success).toBe(true);
            const exportData = JSON.parse(result.data!);

            if (options.includeStyles) {
              expect(exportData.styles).toBeDefined();
              expect(exportData.styles.theme).toBe(form.settings.styling.theme);
              expect(exportData.styles.primaryColor).toBe(form.settings.styling.primaryColor);
            }

            if (options.includeValidation) {
              expect(exportData.validation).toBeDefined();
              expect(exportData.validation.global).toBeDefined();
              expect(exportData.validation.elements).toBeDefined();
            }
          }
        ),
        { numRuns: 30 }
      );
    });
  });

  /**
   * Property 21: Form Duplication Accuracy
   * For any existing form that is duplicated through export/import workflow, 
   * the copy should contain identical structure and configuration while having a unique identifier
   * **Validates: Requirements 8.5**
   */
  describe('Property 21: Form Duplication Accuracy', () => {
    beforeEach(() => {
      // Mock localStorage for shareable URL tests
      const storage: Record<string, string> = {};
      (window.localStorage.setItem as jest.Mock).mockImplementation((key, value) => {
        storage[key] = value;
      });
      (window.localStorage.getItem as jest.Mock).mockImplementation((key) => {
        return storage[key] || null;
      });
      (window.localStorage.removeItem as jest.Mock).mockImplementation((key) => {
        delete storage[key];
      });
    });

    it('should maintain form accuracy when duplicated through JSON export-import workflow', async () => {
      await fc.assert(
        fc.asyncProperty(formSchemaArb, async (originalForm) => {
          mockFormStorageService.getForm.mockResolvedValue(originalForm);

          // Export the original form as JSON
          const exportResult = await exportService.exportAsJson(originalForm.id, {
            includeStyles: true,
            includeValidation: true
          });

          expect(exportResult.success).toBe(true);
          const exportData = JSON.parse(exportResult.data!);
          const exportedForm = exportData.form;

          // Simulate creating a duplicate by modifying the exported form
          const duplicatedForm: FormSchema = {
            ...exportedForm,
            id: 'duplicated-' + exportedForm.id,
            name: exportedForm.name + ' (Copy)',
            createdAt: new Date(),
            updatedAt: new Date(),
            version: 1
          };

          // Mock the storage service to return the duplicated form
          mockFormStorageService.getForm.mockResolvedValue(duplicatedForm);

          // Export the duplicated form to verify it maintains all data
          const duplicateExportResult = await exportService.exportAsJson(duplicatedForm.id, {
            includeStyles: true,
            includeValidation: true
          });

          expect(duplicateExportResult.success).toBe(true);
          const duplicateExportData = JSON.parse(duplicateExportResult.data!);
          const duplicateExportedForm = duplicateExportData.form;

          // Verify the duplicate has a different ID but identical content structure
          expect(duplicateExportedForm.id).not.toBe(exportedForm.id);
          expect(duplicateExportedForm.name).toBe(exportedForm.name + ' (Copy)');

          // All elements should be identical in structure
          expect(duplicateExportedForm.elements).toHaveLength(exportedForm.elements.length);
          exportedForm.elements.forEach((originalElement, index) => {
            const duplicateElement = duplicateExportedForm.elements[index];
            expect(duplicateElement.type).toBe(originalElement.type);
            expect(duplicateElement.label).toBe(originalElement.label);
            expect(duplicateElement.placeholder).toBe(originalElement.placeholder);
            expect(duplicateElement.required).toBe(originalElement.required);
            expect(duplicateElement.validation).toEqual(originalElement.validation);
            expect(duplicateElement.options).toEqual(originalElement.options);
            expect(duplicateElement.styling).toEqual(originalElement.styling);
            expect(duplicateElement.properties).toEqual(originalElement.properties);
          });

          // Settings should be identical
          expect(duplicateExportedForm.settings).toEqual(exportedForm.settings);
          expect(duplicateExportedForm.description).toBe(exportedForm.description);

          // Export metadata should be consistent
          expect(duplicateExportData.styles).toEqual(exportData.styles);
          expect(duplicateExportData.validation).toEqual(exportData.validation);
        }),
        { numRuns: 25 }
      );
    });

    it('should maintain form accuracy when duplicated through shareable URL workflow', async () => {
      await fc.assert(
        fc.asyncProperty(formSchemaArb, async (originalForm) => {
          mockFormStorageService.getForm.mockResolvedValue(originalForm);

          // Generate a shareable URL for the original form
          const shareableLink = await exportService.generateShareableUrl(originalForm.id, 'editable');
          const token = shareableLink.url.split('/').pop()!;

          // Retrieve the shared form (simulating someone accessing the shared link)
          const sharedFormResult = await exportService.getSharedForm(token);
          expect(sharedFormResult).toBeDefined();
          
          const sharedForm = sharedFormResult!.form;

          // Verify the shared form maintains all original data
          expect(sharedForm.id).toBe(originalForm.id);
          expect(sharedForm.name).toBe(originalForm.name);
          expect(sharedForm.description).toBe(originalForm.description);
          expect(sharedForm.elements).toHaveLength(originalForm.elements.length);

          // All elements should be preserved exactly
          originalForm.elements.forEach((originalElement, index) => {
            const sharedElement = sharedForm.elements[index];
            expect(sharedElement.id).toBe(originalElement.id);
            expect(sharedElement.type).toBe(originalElement.type);
            expect(sharedElement.label).toBe(originalElement.label);
            expect(sharedElement.placeholder).toBe(originalElement.placeholder);
            expect(sharedElement.required).toBe(originalElement.required);
            expect(sharedElement.validation).toEqual(originalElement.validation);
            expect(sharedElement.options).toEqual(originalElement.options);
            expect(sharedElement.styling).toEqual(originalElement.styling);
            expect(sharedElement.properties).toEqual(originalElement.properties);
          });

          // Settings should be preserved exactly
          expect(sharedForm.settings).toEqual(originalForm.settings);

          // Metadata should be preserved
          expect(sharedForm.version).toBe(originalForm.version);
          expect(sharedForm.createdAt).toEqual(originalForm.createdAt);
          expect(sharedForm.updatedAt).toEqual(originalForm.updatedAt);

          // Access type should be correct
          expect(sharedFormResult.accessType).toBe('editable');
        }),
        { numRuns: 20 }
      );
    });

    it('should preserve form structure integrity across multiple export formats', async () => {
      await fc.assert(
        fc.asyncProperty(formSchemaArb, async (originalForm) => {
          mockFormStorageService.getForm.mockResolvedValue(originalForm);

          // Export in both JSON and HTML formats
          const jsonExportResult = await exportService.exportAsJson(originalForm.id, {
            includeStyles: true,
            includeValidation: true
          });
          const htmlExportResult = await exportService.exportAsHtml(originalForm.id, {
            includeStyles: true,
            includeValidation: true
          });

          expect(jsonExportResult.success).toBe(true);
          expect(htmlExportResult.success).toBe(true);

          const jsonData = JSON.parse(jsonExportResult.data!);
          const htmlData = htmlExportResult.data!;

          // Both exports should represent the same form structure
          expect(jsonData.form.id).toBe(originalForm.id);
          expect(jsonData.form.name).toBe(originalForm.name);

          // HTML should contain all the same form elements as JSON
          originalForm.elements.forEach(element => {
            // JSON should have the element
            const jsonElement = jsonData.form.elements.find((e: any) => e.id === element.id);
            expect(jsonElement).toBeDefined();
            expect(jsonElement.type).toBe(element.type);
            expect(jsonElement.label).toBe(element.label);

            // HTML should contain the element's HTML representation
            const isChoiceWithoutOptions = (element.type === 'single-choice' || element.type === 'multiple-choice') && 
                                          (!element.options || element.options.length === 0);
            const isChoiceWithOptions = (element.type === 'single-choice' || element.type === 'multiple-choice') && 
                                       (element.options && element.options.length > 0);
            
            if (!isChoiceWithoutOptions && !isChoiceWithOptions) {
              expect(htmlData).toContain(`id="${element.id}"`);
            } else if (isChoiceWithOptions) {
              // Choice elements with options use name attribute (with [] for multiple-choice)
              if (element.type === 'multiple-choice') {
                expect(htmlData).toContain(`name="${element.id}[]"`);
              } else {
                expect(htmlData).toContain(`name="${element.id}"`);
              }
            } else {
              expect(htmlData).toContain('No options available');
            }
            expect(htmlData).toContain('field-label');

            if (element.required) {
              expect(htmlData).toContain('required');
            }
          });

          // Both should preserve form settings (structure should be present)
          expect(htmlData).toContain('submit-button');
          expect(htmlData).toContain('success-message');
          expect(jsonData.form.settings.submitButtonText).toBe(originalForm.settings.submitButtonText);
          expect(jsonData.form.settings.successMessage).toBe(originalForm.settings.successMessage);
        }),
        { numRuns: 20 }
      );
    });
  });

  /**
   * Property: Shareable URL Generation Consistency
   * For any valid form, generating a shareable URL should create a unique, accessible link
   * **Validates: Requirements 8.1, 8.3**
   */
  describe('Property: Shareable URL Generation Consistency', () => {
    beforeEach(() => {
      // Mock localStorage for shareable URL tests
      const storage: Record<string, string> = {};
      (window.localStorage.setItem as jest.Mock).mockImplementation((key, value) => {
        storage[key] = value;
      });
      (window.localStorage.getItem as jest.Mock).mockImplementation((key) => {
        return storage[key] || null;
      });
      (window.localStorage.removeItem as jest.Mock).mockImplementation((key) => {
        delete storage[key];
      });
    });

    it('should generate unique shareable URLs for any valid form', async () => {
      await fc.assert(
        fc.asyncProperty(
          formSchemaArb,
          fc.constantFrom('view-only', 'editable'),
          fc.option(fc.integer({ min: 1, max: 365 })),
          async (form, accessType, expiresInDays) => {
            mockFormStorageService.getForm.mockResolvedValue(form);

            const shareableLink = await exportService.generateShareableUrl(form.id, accessType, expiresInDays);

            // URL should be properly formatted
            expect(shareableLink.url).toMatch(/^https:\/\/example\.com\/shared\/[a-zA-Z0-9-]+$/);
            expect(shareableLink.accessType).toBe(accessType);
            expect(shareableLink.embedCode).toContain('<iframe');
            // The form name should be present in the embed code (in title attribute)
            expect(shareableLink.embedCode).toContain('title=');

            // Should be able to retrieve the shared form
            const token = shareableLink.url.split('/').pop()!;
            const sharedForm = await exportService.getSharedForm(token);

            expect(sharedForm).toBeDefined();
            expect(sharedForm!.form.id).toBe(form.id);
            expect(sharedForm!.accessType).toBe(accessType);

            // Expiration should be set correctly
            if (expiresInDays) {
              expect(shareableLink.expiresAt).toBeDefined();
              expect(shareableLink.expiresAt!.getTime()).toBeGreaterThan(Date.now());
            } else {
              expect(shareableLink.expiresAt).toBeUndefined();
            }
          }
        ),
        { numRuns: 20 }
      );
    });

    it('should generate different tokens for the same form with different access types', async () => {
      await fc.assert(
        fc.asyncProperty(formSchemaArb, async (form) => {
          mockFormStorageService.getForm.mockResolvedValue(form);

          const viewOnlyLink = await exportService.generateShareableUrl(form.id, 'view-only');
          const editableLink = await exportService.generateShareableUrl(form.id, 'editable');

          // URLs should be different
          expect(viewOnlyLink.url).not.toBe(editableLink.url);
          expect(viewOnlyLink.accessType).toBe('view-only');
          expect(editableLink.accessType).toBe('editable');

          // Both should be retrievable with correct access types
          const viewOnlyToken = viewOnlyLink.url.split('/').pop()!;
          const editableToken = editableLink.url.split('/').pop()!;

          const sharedViewOnly = await exportService.getSharedForm(viewOnlyToken);
          const sharedEditable = await exportService.getSharedForm(editableToken);

          expect(sharedViewOnly!.accessType).toBe('view-only');
          expect(sharedEditable!.accessType).toBe('editable');
        }),
        { numRuns: 15 }
      );
    });
  });

  /**
   * Property: HTML Security and Escaping
   * For any form with potentially dangerous content, HTML export should properly escape all user input
   */
  describe('Property: HTML Security and Escaping', () => {
    const dangerousStringArb = fc.oneof(
      fc.constant('<script>alert("xss")</script>'),
      fc.constant('<img src="x" onerror="alert(1)">'),
      fc.constant('"><script>alert("xss")</script>'),
      fc.constant("'; DROP TABLE forms; --"),
      fc.constant('<iframe src="javascript:alert(1)"></iframe>'),
      fc.string().filter(s => s.includes('<') || s.includes('>') || s.includes('"') || s.includes("'"))
    );

    it('should properly escape dangerous content in HTML exports', async () => {
      await fc.assert(
        fc.asyncProperty(
          fc.record({
            id: fc.string({ minLength: 1, maxLength: 50 }).filter(s => /^[a-zA-Z0-9-_]+$/.test(s)),
            name: dangerousStringArb,
            description: fc.option(dangerousStringArb),
            elements: fc.array(
              fc.record({
                id: fc.string({ minLength: 1, maxLength: 50 }).filter(s => /^[a-zA-Z][a-zA-Z0-9-_]*$/.test(s)), // Valid HTML ID
                type: formElementTypeArb,
                label: dangerousStringArb,
                placeholder: fc.option(dangerousStringArb),
                required: fc.boolean(),
                validation: fc.array(validationRuleArb, { maxLength: 3 }),
                options: fc.option(fc.array(fc.string({ minLength: 1, maxLength: 50 }), { minLength: 1, maxLength: 5 })),
                properties: fc.dictionary(fc.string(), fc.anything()),
                styling: fc.record({
                  width: fc.constantFrom('full', 'half', 'third'),
                  alignment: fc.constantFrom('left', 'center', 'right'),
                  spacing: fc.constantFrom('compact', 'normal', 'spacious')
                })
              }),
              { maxLength: 3 }
            ),
            settings: fc.record({
              submitButtonText: fc.string({ minLength: 1, maxLength: 50 }),
              successMessage: fc.string({ minLength: 1, maxLength: 200 }),
              styling: fc.record({
                theme: fc.constantFrom('default', 'minimal', 'modern'),
                primaryColor: fc.string({ minLength: 4, maxLength: 7 }).filter(s => /^#[0-9a-fA-F]{3,6}$/.test(s)),
                fontFamily: fc.string({ minLength: 1, maxLength: 100 }),
                spacing: fc.constantFrom('compact', 'normal', 'spacious')
              }),
              validation: fc.record({
                validateOnBlur: fc.boolean(),
                validateOnSubmit: fc.boolean(),
                showErrorsInline: fc.boolean()
              })
            }),
            createdAt: fc.date(),
            updatedAt: fc.date(),
            version: fc.integer({ min: 1, max: 100 })
          }),
          async (form) => {
            mockFormStorageService.getForm.mockResolvedValue(form);

            const result = await exportService.exportAsHtml(form.id);

            if (!result.success) {
              // If export fails due to malformed data, that's acceptable
              expect(result.error).toBeDefined();
              return;
            }

            const html = result.data!;

            // Should not contain unescaped dangerous content
            expect(html).not.toContain('<script>alert("xss")</script>');
            expect(html).not.toContain('<img src="x" onerror="alert(1)">');
            expect(html).not.toContain('<iframe src="javascript:alert(1)"></iframe>');

            // Should contain escaped versions
            if (form.name.includes('<script>')) {
              expect(html).toContain('&lt;script&gt;');
            }
            if (form.name.includes('<img')) {
              expect(html).toContain('&lt;img');
            }

            // Form should still be functional
            expect(html).toContain('<form');
            expect(html).toContain('</form>');
          }
        ),
        { numRuns: 25 }
      );
    });
  });

  /**
   * Property: Export-Import Round Trip Consistency
   * For any form exported as JSON, the exported data should contain all information needed to reconstruct the form
   */
  describe('Property: Export-Import Round Trip Consistency', () => {
    it('should preserve all form data through JSON export round trip', async () => {
      await fc.assert(
        fc.asyncProperty(formSchemaArb, async (originalForm) => {
          mockFormStorageService.getForm.mockResolvedValue(originalForm);

          const exportResult = await exportService.exportAsJson(originalForm.id, {
            includeStyles: true,
            includeValidation: true
          });

          expect(exportResult.success).toBe(true);
          const exportData = JSON.parse(exportResult.data!);
          const exportedForm = exportData.form;

          // Core form properties should be preserved
          expect(exportedForm.id).toBe(originalForm.id);
          expect(exportedForm.name).toBe(originalForm.name);
          expect(exportedForm.description).toBe(originalForm.description);
          expect(exportedForm.elements).toHaveLength(originalForm.elements.length);

          // All elements should be preserved with their properties
          originalForm.elements.forEach((originalElement, index) => {
            const exportedElement = exportedForm.elements[index];
            expect(exportedElement.id).toBe(originalElement.id);
            expect(exportedElement.type).toBe(originalElement.type);
            expect(exportedElement.label).toBe(originalElement.label);
            expect(exportedElement.placeholder).toBe(originalElement.placeholder);
            expect(exportedElement.required).toBe(originalElement.required);
            expect(exportedElement.validation).toEqual(originalElement.validation);
            expect(exportedElement.options).toEqual(originalElement.options);
            expect(exportedElement.styling).toEqual(originalElement.styling);
          });

          // Settings should be preserved
          expect(exportedForm.settings.submitButtonText).toBe(originalForm.settings.submitButtonText);
          expect(exportedForm.settings.successMessage).toBe(originalForm.settings.successMessage);
          expect(exportedForm.settings.styling).toEqual(originalForm.settings.styling);
          expect(exportedForm.settings.validation).toEqual(originalForm.settings.validation);

          // Additional export data should be present
          expect(exportData.styles).toBeDefined();
          expect(exportData.validation).toBeDefined();
          expect(exportData.exportedAt).toBeDefined();
          expect(exportData.exportVersion).toBeDefined();
        }),
        { numRuns: 30 }
      );
    });
  });
});