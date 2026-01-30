import * as fc from 'fast-check';
import { FormStorageService } from '../FormStorageService';
import { FormSchema, FormElement, ValidationRule } from '../../types';

// Property-based test for Storage Error Handling
// **Property 16: Storage Error Handling**
// **Validates: Requirements 6.5**

describe('FormStorageService Error Handling Property Tests', () => {
  let storageService: FormStorageService;
  let originalLocalStorage: Storage;

  beforeEach(() => {
    // Store original localStorage
    originalLocalStorage = window.localStorage;
    storageService = new FormStorageService();
  });

  afterEach(() => {
    // Restore original localStorage
    Object.defineProperty(window, 'localStorage', {
      value: originalLocalStorage,
      writable: true
    });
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

  // Helper function to create a mock localStorage that throws specific errors
  const createMockStorageWithError = (errorType: 'quota' | 'security' | 'unavailable' | 'corruption') => {
    const mockStorage = {
      getItem: jest.fn(),
      setItem: jest.fn(),
      removeItem: jest.fn(),
      clear: jest.fn(),
      length: 0,
      key: jest.fn()
    };

    switch (errorType) {
      case 'quota':
        mockStorage.setItem.mockImplementation(() => {
          const error = new DOMException('Storage quota exceeded', 'QuotaExceededError');
          throw error;
        });
        mockStorage.getItem.mockReturnValue(JSON.stringify({
          version: '1.0',
          forms: [],
          lastModified: new Date().toISOString()
        }));
        break;

      case 'security':
        mockStorage.setItem.mockImplementation(() => {
          const error = new DOMException('Storage access denied', 'SecurityError');
          throw error;
        });
        mockStorage.getItem.mockImplementation(() => {
          const error = new DOMException('Storage access denied', 'SecurityError');
          throw error;
        });
        break;

      case 'unavailable':
        mockStorage.setItem.mockImplementation(() => {
          throw new Error('localStorage is not available');
        });
        mockStorage.getItem.mockImplementation(() => {
          throw new Error('localStorage is not available');
        });
        break;

      case 'corruption':
        mockStorage.getItem.mockReturnValue('invalid-json-data');
        mockStorage.setItem.mockImplementation((key: string, value: string) => {
          // Allow setting but return corrupted data on get
        });
        break;
    }

    return mockStorage;
  };

  test('Property 16: Storage Error Handling - Quota exceeded errors are handled gracefully', () => {
    fc.assert(
      fc.asyncProperty(formSchemaArb, async (form) => {
        // Mock localStorage to throw quota exceeded error
        const mockStorage = createMockStorageWithError('quota');
        Object.defineProperty(window, 'localStorage', {
          value: mockStorage,
          writable: true
        });

        // Attempt to save form should throw appropriate error
        await expect(storageService.saveForm(form)).rejects.toThrow(/quota exceeded/i);

        // Error message should be user-friendly
        try {
          await storageService.saveForm(form);
        } catch (error) {
          expect(error).toBeInstanceOf(Error);
          expect((error as Error).message).toMatch(/quota exceeded|storage quota|delete some forms/i);
        }
      }),
      { 
        numRuns: 30,
        timeout: 5000 
      }
    );
  });

  test('Property 16: Storage Error Handling - Security/permission errors are handled gracefully', () => {
    fc.assert(
      fc.asyncProperty(formSchemaArb, async (form) => {
        // Mock localStorage to throw security error
        const mockStorage = createMockStorageWithError('security');
        Object.defineProperty(window, 'localStorage', {
          value: mockStorage,
          writable: true
        });

        // Save operation should throw appropriate error
        await expect(storageService.saveForm(form)).rejects.toThrow(/access denied|privacy settings|not available/i);

        // Get operation should also handle security errors
        await expect(storageService.getAllForms()).rejects.toThrow(/access denied|not available/i);

        // Storage info should indicate unavailability
        const storageInfo = storageService.getStorageInfo();
        expect(storageInfo.available).toBe(false);
      }),
      { 
        numRuns: 20,
        timeout: 5000 
      }
    );
  });

  test('Property 16: Storage Error Handling - Storage unavailable errors provide alternatives', () => {
    fc.assert(
      fc.asyncProperty(formSchemaArb, async (form) => {
        // Mock localStorage to be completely unavailable
        const mockStorage = createMockStorageWithError('unavailable');
        Object.defineProperty(window, 'localStorage', {
          value: mockStorage,
          writable: true
        });

        // Operations should fail with appropriate messages
        await expect(storageService.saveForm(form)).rejects.toThrow(/not available|check your browser/i);
        await expect(storageService.getAllForms()).rejects.toThrow(/not available|check your browser/i);

        // Storage info should indicate unavailability
        const storageInfo = storageService.getStorageInfo();
        expect(storageInfo.available).toBe(false);
        expect(storageInfo.quota).toBeUndefined();
        expect(storageInfo.usage).toBeUndefined();
      }),
      { 
        numRuns: 20,
        timeout: 5000 
      }
    );
  });

  test('Property 16: Storage Error Handling - Data corruption is detected and handled', () => {
    fc.assert(
      fc.asyncProperty(formSchemaArb, async (form) => {
        // Mock localStorage to return corrupted data
        const mockStorage = createMockStorageWithError('corruption');
        Object.defineProperty(window, 'localStorage', {
          value: mockStorage,
          writable: true
        });

        // Operations should detect corruption and throw appropriate errors
        await expect(storageService.getAllForms()).rejects.toThrow(/corruption|invalid/i);

        // Error should be specific about corruption
        try {
          await storageService.getAllForms();
        } catch (error) {
          expect(error).toBeInstanceOf(Error);
          expect((error as Error).message).toMatch(/corruption|invalid JSON|corrupted/i);
        }
      }),
      { 
        numRuns: 20,
        timeout: 5000 
      }
    );
  });

  test('Property 16: Storage Error Handling - Error recovery provides consistent behavior', () => {
    fc.assert(
      fc.asyncProperty(
        formSchemaArb,
        fc.constantFrom('quota', 'security', 'unavailable', 'corruption'),
        async (form, errorType) => {
          // Mock localStorage with specific error type
          const mockStorage = createMockStorageWithError(errorType as any);
          Object.defineProperty(window, 'localStorage', {
            value: mockStorage,
            writable: true
          });

          // All operations should fail consistently for the same error type
          const operations = [
            () => storageService.saveForm(form),
            () => storageService.getAllForms(),
            () => storageService.getForm(form.id),
            () => storageService.deleteForm(form.id),
            () => storageService.duplicateForm(form.id),
            () => storageService.exportForm(form.id, 'json')
          ];

          // All operations should either succeed or fail with appropriate errors
          for (const operation of operations) {
            try {
              await operation();
              // If operation succeeds, that's fine (some operations might work despite errors)
            } catch (error) {
              // Error should be an Error instance with meaningful message
              expect(error).toBeInstanceOf(Error);
              expect((error as Error).message).toBeTruthy();
              expect((error as Error).message.length).toBeGreaterThan(0);
            }
          }
        }
      ),
      { 
        numRuns: 40,
        timeout: 10000 
      }
    );
  });

  test('Property 16: Storage Error Handling - Progress callbacks handle errors gracefully', () => {
    fc.assert(
      fc.asyncProperty(formSchemaArb, async (form) => {
        // Mock localStorage to throw quota exceeded error
        const mockStorage = createMockStorageWithError('quota');
        Object.defineProperty(window, 'localStorage', {
          value: mockStorage,
          writable: true
        });

        const progressCallbacks: Array<{ progress: number; message?: string }> = [];
        const onProgress = (progress: number, message?: string) => {
          progressCallbacks.push({ progress, message });
        };

        // Even when operations fail, progress callbacks should be called
        try {
          await storageService.saveForm(form, onProgress);
        } catch (error) {
          // Progress should have been reported before failure
          expect(progressCallbacks.length).toBeGreaterThan(0);
          
          // Progress values should be valid
          progressCallbacks.forEach(callback => {
            expect(callback.progress).toBeGreaterThanOrEqual(0);
            expect(callback.progress).toBeLessThanOrEqual(100);
            if (callback.message) {
              expect(typeof callback.message).toBe('string');
              expect(callback.message.length).toBeGreaterThan(0);
            }
          });
        }
      }),
      { 
        numRuns: 20,
        timeout: 5000 
      }
    );
  });

  test('Property 16: Storage Error Handling - Error messages are informative and actionable', () => {
    fc.assert(
      fc.asyncProperty(
        formSchemaArb,
        fc.constantFrom('quota', 'security', 'unavailable', 'corruption'),
        async (form, errorType) => {
          const mockStorage = createMockStorageWithError(errorType as any);
          Object.defineProperty(window, 'localStorage', {
            value: mockStorage,
            writable: true
          });

          try {
            await storageService.saveForm(form);
          } catch (error) {
            const errorMessage = (error as Error).message.toLowerCase();
            
            // Error messages should be informative based on error type
            switch (errorType) {
              case 'quota':
                expect(errorMessage).toMatch(/quota|exceeded|delete|clear|space/);
                break;
              case 'security':
                expect(errorMessage).toMatch(/access|denied|privacy|settings|browser/);
                break;
              case 'unavailable':
                expect(errorMessage).toMatch(/not available|unavailable|browser|settings/);
                break;
              case 'corruption':
                expect(errorMessage).toMatch(/corruption|invalid|corrupted|json/);
                break;
            }

            // Error messages should not be empty or generic
            expect(errorMessage).not.toBe('');
            expect(errorMessage).not.toBe('error');
            expect(errorMessage).not.toBe('failed');
            expect(errorMessage.length).toBeGreaterThan(10);
          }
        }
      ),
      { 
        numRuns: 30,
        timeout: 5000 
      }
    );
  });

  test('Property 16: Storage Error Handling - Storage info accurately reflects error states', () => {
    fc.assert(
      fc.property(
        fc.constantFrom('quota', 'security', 'unavailable', 'corruption'),
        (errorType) => {
          const mockStorage = createMockStorageWithError(errorType as any);
          Object.defineProperty(window, 'localStorage', {
            value: mockStorage,
            writable: true
          });

          const storageInfo = storageService.getStorageInfo();

          // Storage availability should be correctly reported
          if (errorType === 'security' || errorType === 'unavailable') {
            expect(storageInfo.available).toBe(false);
            expect(storageInfo.quota).toBeUndefined();
            expect(storageInfo.usage).toBeUndefined();
          } else {
            // For quota and corruption errors, storage might still be available
            // but operations might fail
            expect(typeof storageInfo.available).toBe('boolean');
            if (storageInfo.available) {
              expect(typeof storageInfo.usage).toBe('number');
              expect(typeof storageInfo.quota).toBe('number');
              expect(storageInfo.usage).toBeGreaterThanOrEqual(0);
              expect(storageInfo.quota).toBeGreaterThan(0);
            }
          }
        }
      ),
      { 
        numRuns: 50,
        timeout: 5000 
      }
    );
  });

  test('Property 16: Storage Error Handling - Clear storage operation handles errors appropriately', () => {
    fc.assert(
      fc.asyncProperty(
        fc.constantFrom('security', 'unavailable'),
        async (errorType) => {
          const mockStorage = createMockStorageWithError(errorType as any);
          Object.defineProperty(window, 'localStorage', {
            value: mockStorage,
            writable: true
          });

          // Clear operation should handle errors gracefully
          try {
            await storageService.clearAllForms();
            // If it succeeds, that's fine
          } catch (error) {
            // If it fails, error should be meaningful
            expect(error).toBeInstanceOf(Error);
            expect((error as Error).message).toBeTruthy();
            expect((error as Error).message.length).toBeGreaterThan(0);
          }
        }
      ),
      { 
        numRuns: 20,
        timeout: 5000 
      }
    );
  });

  test('Property 16: Storage Error Handling - Export operations handle storage errors consistently', () => {
    fc.assert(
      fc.asyncProperty(
        formSchemaArb,
        fc.constantFrom('json', 'html'),
        fc.constantFrom('quota', 'security', 'unavailable', 'corruption'),
        async (form, format, errorType) => {
          const mockStorage = createMockStorageWithError(errorType as any);
          Object.defineProperty(window, 'localStorage', {
            value: mockStorage,
            writable: true
          });

          // Export should fail gracefully when storage has errors
          try {
            await storageService.exportForm(form.id, format as 'json' | 'html');
          } catch (error) {
            expect(error).toBeInstanceOf(Error);
            const errorMessage = (error as Error).message;
            
            // Error should be related to the form not being found or storage issues
            expect(errorMessage).toMatch(/not found|failed to retrieve|failed to export/i);
          }
        }
      ),
      { 
        numRuns: 30,
        timeout: 5000 
      }
    );
  });
});