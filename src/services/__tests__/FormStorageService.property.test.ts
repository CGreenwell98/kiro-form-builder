import * as fc from 'fast-check';
import { FormStorageService } from '../FormStorageService';
import { FormSchema, FormElement, ValidationRule } from '../../types';

// Property-based test for Form Serialization Round Trip
// **Property 22: Form Serialization Round Trip**
// **Validates: Requirements 6.1, 6.2**

describe('FormStorageService Property Tests', () => {
  let storageService: FormStorageService;

  beforeEach(() => {
    // Clear localStorage before each test
    localStorage.clear();
    storageService = new FormStorageService();
  });

  afterEach(() => {
    localStorage.clear();
  });

  // Generators for property-based testing

  const validationRuleArb = fc.record({
    type: fc.constantFrom('required', 'email', 'phone', 'url', 'regex', 'min-length', 'max-length', 'min-value', 'max-value'),
    value: fc.option(fc.oneof(fc.string(), fc.integer())).map(val => val === null ? undefined : val),
    message: fc.string({ minLength: 1, maxLength: 100 }),
  }) as fc.Arbitrary<ValidationRule>;

  const formElementArb = fc.record({
    id: fc.uuid(),
    type: fc.constantFrom(
      'text-field', 'text-area', 'single-choice', 'multiple-choice', 
      'button', 'signature', 'switch', 'toggle', 'lead-capture', 
      'company', 'job-title', 'mobile-number', 'select', 'date', 'file'
    ),
    label: fc.string({ minLength: 1, maxLength: 50 }),
    placeholder: fc.option(fc.string({ maxLength: 100 })).map(val => val === null ? undefined : val),
    required: fc.boolean(),
    validation: fc.array(validationRuleArb, { maxLength: 3 }),
    options: fc.option(fc.array(fc.string({ minLength: 1, maxLength: 30 }), { maxLength: 10 })).map(val => val === null ? undefined : val),
    properties: fc.dictionary(fc.string(), fc.oneof(fc.string(), fc.integer(), fc.boolean())),
    styling: fc.record({
      width: fc.constantFrom('full', 'half', 'third'),
      alignment: fc.constantFrom('left', 'center', 'right'),
      spacing: fc.constantFrom('compact', 'normal', 'spacious'),
    }),
  }) as fc.Arbitrary<FormElement>;

  const formSchemaArb = fc.record({
    id: fc.uuid(),
    name: fc.string({ minLength: 1, maxLength: 100 }),
    description: fc.option(fc.string({ maxLength: 500 })).map(val => val === null ? undefined : val),
    elements: fc.array(formElementArb, { maxLength: 20 }),
    settings: fc.record({
      submitButtonText: fc.string({ minLength: 1, maxLength: 50 }),
      successMessage: fc.string({ minLength: 1, maxLength: 200 }),
      styling: fc.record({
        theme: fc.constantFrom('default', 'minimal', 'modern'),
        primaryColor: fc.hexaString({ minLength: 6, maxLength: 6 }).map(s => `#${s}`),
        fontFamily: fc.string({ minLength: 1, maxLength: 100 }),
        spacing: fc.constantFrom('compact', 'normal', 'spacious'),
      }),
      validation: fc.record({
        validateOnBlur: fc.boolean(),
        validateOnSubmit: fc.boolean(),
        showErrorsInline: fc.boolean(),
      }),
    }),
    createdAt: fc.date({ min: new Date('2020-01-01'), max: new Date() }),
    updatedAt: fc.date({ min: new Date('2020-01-01'), max: new Date() }),
    version: fc.integer({ min: 1, max: 100 }),
  }) as fc.Arbitrary<FormSchema>;

  test('Property 22: Form Serialization Round Trip - Any valid form schema should survive save/load cycle', () => {
    fc.assert(
      fc.asyncProperty(formSchemaArb, async (originalForm) => {
        // Save the form
        await storageService.saveForm(originalForm);

        // Load the form back
        const loadedForm = await storageService.getForm(originalForm.id);

        // The loaded form should not be null
        expect(loadedForm).not.toBeNull();

        if (loadedForm) {
          // Core properties should be preserved
          expect(loadedForm.id).toBe(originalForm.id);
          expect(loadedForm.name).toBe(originalForm.name);
          expect(loadedForm.description).toBe(originalForm.description);
          expect(loadedForm.elements).toEqual(originalForm.elements);
          expect(loadedForm.settings).toEqual(originalForm.settings);

          // Dates should be preserved (allowing for serialization/deserialization)
          expect(loadedForm.createdAt.getTime()).toBe(originalForm.createdAt.getTime());
          
          // Version should be incremented for existing forms or set to 1 for new forms
          expect(loadedForm.version).toBeGreaterThanOrEqual(1);

          // Updated timestamp should be recent (within last few seconds)
          const now = new Date();
          const timeDiff = now.getTime() - loadedForm.updatedAt.getTime();
          expect(timeDiff).toBeLessThan(5000); // Within 5 seconds
        }
      }),
      { 
        numRuns: 100,
        timeout: 10000,
        verbose: true 
      }
    );
  });

  test('Property: Form List Consistency - Saved forms should appear in form list', () => {
    fc.assert(
      fc.asyncProperty(fc.array(formSchemaArb, { minLength: 1, maxLength: 10 }), async (forms) => {
        // Save all forms
        for (const form of forms) {
          await storageService.saveForm(form);
        }

        // Get form list
        const formList = await storageService.getAllForms();

        // All saved forms should appear in the list
        expect(formList).toHaveLength(forms.length);

        // Each form should have correct metadata
        for (const originalForm of forms) {
          const listItem = formList.find(item => item.id === originalForm.id);
          expect(listItem).toBeDefined();
          
          if (listItem) {
            expect(listItem.name).toBe(originalForm.name);
            expect(listItem.elementCount).toBe(originalForm.elements.length);
            expect(listItem.status).toBeDefined();
          }
        }
      }),
      { 
        numRuns: 50,
        timeout: 15000 
      }
    );
  });

  test('Property: Form Deletion Integrity - Deleted forms should not exist in storage or list', () => {
    fc.assert(
      fc.asyncProperty(fc.array(formSchemaArb, { minLength: 2, maxLength: 5 }), async (forms) => {
        // Save all forms
        for (const form of forms) {
          await storageService.saveForm(form);
        }

        // Delete the first form
        const formToDelete = forms[0];
        await storageService.deleteForm(formToDelete.id);

        // Verify form is not in storage
        const deletedForm = await storageService.getForm(formToDelete.id);
        expect(deletedForm).toBeNull();

        // Verify form is not in list
        const formList = await storageService.getAllForms();
        const deletedFormInList = formList.find(item => item.id === formToDelete.id);
        expect(deletedFormInList).toBeUndefined();

        // Verify other forms still exist
        expect(formList).toHaveLength(forms.length - 1);
        for (let i = 1; i < forms.length; i++) {
          const remainingForm = formList.find(item => item.id === forms[i].id);
          expect(remainingForm).toBeDefined();
        }
      }),
      { 
        numRuns: 30,
        timeout: 10000 
      }
    );
  });

  test('Property: Form Duplication Accuracy - Duplicated forms should have identical content but unique IDs', () => {
    fc.assert(
      fc.asyncProperty(formSchemaArb, async (originalForm) => {
        // Save original form
        await storageService.saveForm(originalForm);

        // Duplicate the form
        const duplicatedForm = await storageService.duplicateForm(originalForm.id);

        // Should have different ID
        expect(duplicatedForm.id).not.toBe(originalForm.id);

        // Should have modified name
        expect(duplicatedForm.name).toBe(`${originalForm.name} (Copy)`);

        // Should have identical elements and settings
        expect(duplicatedForm.elements).toEqual(originalForm.elements);
        expect(duplicatedForm.settings).toEqual(originalForm.settings);
        expect(duplicatedForm.description).toBe(originalForm.description);

        // Should have version 1 (new form)
        expect(duplicatedForm.version).toBe(1);

        // Should be able to retrieve both forms
        const originalRetrieved = await storageService.getForm(originalForm.id);
        const duplicatedRetrieved = await storageService.getForm(duplicatedForm.id);

        expect(originalRetrieved).not.toBeNull();
        expect(duplicatedRetrieved).not.toBeNull();
      }),
      { 
        numRuns: 50,
        timeout: 10000 
      }
    );
  });

  test('Property: Export Format Correctness - Exported forms should contain all necessary data', () => {
    fc.assert(
      fc.asyncProperty(formSchemaArb, async (form) => {
        // Save the form
        await storageService.saveForm(form);

        // Export as JSON
        const jsonExport = await storageService.exportForm(form.id, 'json');
        const parsedForm = JSON.parse(jsonExport);

        // Should contain all form data
        expect(parsedForm.id).toBe(form.id);
        expect(parsedForm.name).toBe(form.name);
        expect(parsedForm.elements).toEqual(form.elements);
        expect(parsedForm.settings).toEqual(form.settings);

        // Export as HTML
        const htmlExport = await storageService.exportForm(form.id, 'html');

        // Should be valid HTML containing form name
        expect(htmlExport).toContain('<!DOCTYPE html>');
        expect(htmlExport).toContain(form.name);
        expect(htmlExport).toContain('<form>');
        expect(htmlExport).toContain('</form>');
      }),
      { 
        numRuns: 30,
        timeout: 10000 
      }
    );
  });
});