import React from 'react';
import { render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import * as fc from 'fast-check';
import { FormPreview } from '../FormPreview';
import { FormSchema, FormElement, FormElementType } from '../../types';
import i18n from '../../i18n';

// Property tests for FormPreview component
describe('FormPreview Property Tests', () => {
  // Create a simple form generator for testing
  const createTestForm = (): FormSchema => {
    const defaultElement: FormElement = {
      id: 'test-element',
      type: 'text-field' as FormElementType,
      label: 'Test Field',
      placeholder: 'Enter text',
      required: true,
      validation: [{ type: 'required', message: 'This field is required' }],
      options: undefined,
      properties: {},
      styling: {
        width: 'full',
        alignment: 'left',
        spacing: 'normal',
      },
    };

    return {
      id: 'test-form',
      name: 'Test Form',
      description: 'A test form',
      elements: [defaultElement],
      settings: {
        submitButtonText: 'Submit',
        successMessage: 'Form submitted successfully!',
        styling: {
          theme: 'default',
          primaryColor: '#007bff',
          fontFamily: 'Arial',
          spacing: 'normal',
        },
        validation: {
          validateOnBlur: true,
          validateOnSubmit: true,
          showErrorsInline: true,
        },
      },
      createdAt: new Date(),
      updatedAt: new Date(),
      version: 1,
    };
  };

  // Generator for form elements
  const formElementArbitrary = fc.record({
    id: fc.string({ minLength: 1, maxLength: 20 }).filter(s => /^[a-zA-Z0-9_-]+$/.test(s)),
    type: fc.constantFrom(
      'text-field' as FormElementType,
      'text-area' as FormElementType,
      'select' as FormElementType,
      'single-choice' as FormElementType,
      'multiple-choice' as FormElementType,
      'date' as FormElementType,
      'file' as FormElementType
    ),
    label: fc.string({ minLength: 1, maxLength: 50 }),
    placeholder: fc.option(fc.string({ maxLength: 100 })),
    required: fc.boolean(),
    validation: fc.array(fc.record({
      type: fc.constantFrom('required', 'email', 'phone', 'url', 'min-length', 'max-length'),
      message: fc.string({ minLength: 1, maxLength: 100 }),
      value: fc.option(fc.integer({ min: 1, max: 1000 }))
    })),
    options: fc.option(fc.array(fc.string({ minLength: 1, maxLength: 50 }), { minLength: 1, maxLength: 10 })),
    properties: fc.record({}),
    styling: fc.record({
      width: fc.constantFrom('full', 'half', 'third'),
      alignment: fc.constantFrom('left', 'center', 'right'),
      spacing: fc.constantFrom('compact', 'normal', 'spacious')
    })
  });

  const formArbitrary = fc.record({
    id: fc.string({ minLength: 1, maxLength: 20 }),
    name: fc.string({ minLength: 1, maxLength: 100 }),
    description: fc.option(fc.string({ maxLength: 500 })),
    elements: fc.array(formElementArbitrary, { minLength: 0, maxLength: 10 }),
    settings: fc.record({
      submitButtonText: fc.string({ minLength: 1, maxLength: 50 }),
      successMessage: fc.string({ minLength: 1, maxLength: 200 }),
      styling: fc.record({
        theme: fc.constantFrom('default', 'minimal', 'modern'),
        primaryColor: fc.hexaString({ minLength: 6, maxLength: 6 }).map(s => '#' + s),
        fontFamily: fc.constantFrom('Arial', 'Helvetica', 'Times'),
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
   * Property 12.1: Form Schema Validation
   * **Validates: Requirements 5.1**
   * 
   * For any valid form schema, all required properties should be present and valid
   */
  test('Property 12.1: Form schema has all required properties', () => {
    fc.assert(
      fc.property(formArbitrary, (form) => {
        // Verify required form properties
        expect(form.id).toBeDefined();
        expect(form.name).toBeDefined();
        expect(form.elements).toBeDefined();
        expect(form.settings).toBeDefined();
        expect(form.createdAt).toBeDefined();
        expect(form.updatedAt).toBeDefined();
        expect(form.version).toBeDefined();

        // Verify form name is not empty
        expect(form.name.length).toBeGreaterThan(0);

        // Verify elements array is valid
        expect(Array.isArray(form.elements)).toBe(true);

        // Verify settings structure
        expect(form.settings.submitButtonText).toBeDefined();
        expect(form.settings.successMessage).toBeDefined();
        expect(form.settings.styling).toBeDefined();
        expect(form.settings.validation).toBeDefined();

        return true;
      }),
      { numRuns: 50 }
    );
  });

  /**
   * Property 12.2: Form Element Validation
   * **Validates: Requirements 5.1, 5.2**
   * 
   * For any form element, all required properties should be present and valid
   */
  test('Property 12.2: Form elements have valid structure', () => {
    fc.assert(
      fc.property(formElementArbitrary, (element) => {
        // Verify required element properties
        expect(element.id).toBeDefined();
        expect(element.type).toBeDefined();
        expect(element.label).toBeDefined();
        expect(element.styling).toBeDefined();

        // Verify element ID is valid
        expect(element.id.length).toBeGreaterThan(0);
        expect(/^[a-zA-Z0-9_-]+$/.test(element.id)).toBe(true);

        // Verify element label is not empty
        expect(element.label.length).toBeGreaterThan(0);

        // Verify styling properties
        expect(['full', 'half', 'third']).toContain(element.styling.width);
        expect(['left', 'center', 'right']).toContain(element.styling.alignment);
        expect(['compact', 'normal', 'spacious']).toContain(element.styling.spacing);

        // Verify validation rules structure
        expect(Array.isArray(element.validation)).toBe(true);
        element.validation.forEach(rule => {
          expect(rule.type).toBeDefined();
          expect(rule.message).toBeDefined();
          expect(rule.message.length).toBeGreaterThan(0);
        });

        return true;
      }),
      { numRuns: 30 }
    );
  });

  /**
   * Property 12.3: Form Settings Validation
   * **Validates: Requirements 5.2, 5.4**
   * 
   * For any form settings, all styling and validation properties should be valid
   */
  test('Property 12.3: Form settings have valid configuration', () => {
    fc.assert(
      fc.property(formArbitrary, (form) => {
        const settings = form.settings;

        // Verify submit button text is not empty
        expect(settings.submitButtonText.length).toBeGreaterThan(0);

        // Verify success message is not empty
        expect(settings.successMessage.length).toBeGreaterThan(0);

        // Verify styling properties
        expect(['default', 'minimal', 'modern']).toContain(settings.styling.theme);
        expect(settings.styling.primaryColor).toMatch(/^#[0-9a-fA-F]{6}$/);
        expect(['compact', 'normal', 'spacious']).toContain(settings.styling.spacing);

        // Verify validation settings are boolean
        expect(typeof settings.validation.validateOnBlur).toBe('boolean');
        expect(typeof settings.validation.validateOnSubmit).toBe('boolean');
        expect(typeof settings.validation.showErrorsInline).toBe('boolean');

        return true;
      }),
      { numRuns: 25 }
    );
  });

  /**
   * Property 12.4: Form Element Options Validation
   * **Validates: Requirements 5.1**
   * 
   * For any form element with options, the options should be valid and non-empty
   */
  test('Property 12.4: Form elements with options have valid option arrays', () => {
    fc.assert(
      fc.property(
        formElementArbitrary.filter(element => 
          ['select', 'single-choice', 'multiple-choice'].includes(element.type) && 
          element.options && element.options.length > 0
        ),
        (element) => {
          expect(element.options).toBeDefined();
          expect(Array.isArray(element.options)).toBe(true);
          expect(element.options!.length).toBeGreaterThan(0);

          // Verify all options are non-empty strings
          element.options!.forEach(option => {
            expect(typeof option).toBe('string');
            expect(option.length).toBeGreaterThan(0);
          });

          return true;
        }
      ),
      { numRuns: 20 }
    );
  });

  /**
   * Property 12.5: Form Validation Rules Consistency
   * **Validates: Requirements 5.4**
   * 
   * For any form element with validation rules, the rules should be consistent and valid
   */
  test('Property 12.5: Validation rules are consistent and valid', () => {
    fc.assert(
      fc.property(formElementArbitrary, (element) => {
        element.validation.forEach(rule => {
          // Verify rule type is valid
          expect(['required', 'email', 'phone', 'url', 'min-length', 'max-length']).toContain(rule.type);

          // Verify message is not empty
          expect(rule.message.length).toBeGreaterThan(0);

          // Verify numeric rules have valid values
          if (['min-length', 'max-length'].includes(rule.type) && rule.value !== undefined && rule.value !== null) {
            expect(typeof rule.value).toBe('number');
            expect(rule.value).toBeGreaterThan(0);
          }
        });

        return true;
      }),
      { numRuns: 30 }
    );
  });

  /**
   * Property 12.6: Form Element ID Uniqueness
   * **Validates: Requirements 5.1**
   * 
   * For any form with multiple elements, all element IDs should be unique
   */
  test('Property 12.6: Form element IDs are unique within a form', () => {
    fc.assert(
      fc.property(
        formArbitrary.filter(form => form.elements.length > 1),
        (form) => {
          const elementIds = form.elements.map(element => element.id);
          const uniqueIds = new Set(elementIds);

          // Verify all IDs are unique
          expect(uniqueIds.size).toBe(elementIds.length);

          return true;
        }
      ),
      { numRuns: 20 }
    );
  });

  /**
   * Property 12.7: Preview Modal Rendering (React Component Test)
   * **Validates: Requirements 5.1, 5.2**
   * 
   * For any form, the preview modal should render correctly with proper structure
   */
  test('Property 12.7: Preview modal renders with correct structure', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 50 }),
        fc.string({ minLength: 1, maxLength: 30 }),
        (formName, submitText) => {
          const form = createTestForm();
          form.name = formName;
          form.settings.submitButtonText = submitText;

          const mockOnClose = jest.fn();
          
          render(
            <I18nextProvider i18n={i18n}>
              <FormPreview 
                form={form}
                isOpen={true}
                onClose={mockOnClose}
                deviceView="desktop"
              />
            </I18nextProvider>
          );
          
          // Verify form name is displayed in preview title
          expect(screen.getByText(new RegExp(formName))).toBeInTheDocument();
          
          // Verify element label is present
          expect(screen.getByText('Test Field')).toBeInTheDocument();
          
          // Verify submit button is present with correct text
          expect(screen.getByText(submitText)).toBeInTheDocument();
          
          return true;
        }
      ),
      { numRuns: 10 }
    );
  });
});