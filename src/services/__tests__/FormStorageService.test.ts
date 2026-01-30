import { FormStorageService } from '../FormStorageService';
import { FormSchema } from '../../types';

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};

  return {
    getItem: jest.fn((key: string) => store[key] || null),
    setItem: jest.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: jest.fn((key: string) => {
      delete store[key];
    }),
    clear: jest.fn(() => {
      store = {};
    }),
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

describe('FormStorageService Unit Tests', () => {
  let storageService: FormStorageService;
  let mockForm: FormSchema;

  beforeEach(() => {
    localStorageMock.clear();
    jest.clearAllMocks();
    storageService = new FormStorageService();

    mockForm = {
      id: 'test-form-1',
      name: 'Test Form',
      description: 'A test form',
      elements: [
        {
          id: 'element-1',
          type: 'text-field',
          label: 'Name',
          placeholder: 'Enter your name',
          required: true,
          validation: [],
          properties: {},
          styling: {
            width: 'full',
            alignment: 'left',
            spacing: 'normal',
          },
        },
      ],
      settings: {
        submitButtonText: 'Submit',
        successMessage: 'Thank you!',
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
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-01'),
      version: 1,
    };
  });

  describe('getAllForms', () => {
    test('should return empty array when no forms exist', async () => {
      const forms = await storageService.getAllForms();
      expect(forms).toEqual([]);
    });

    test('should return forms with correct metadata', async () => {
      await storageService.saveForm(mockForm);
      const forms = await storageService.getAllForms();

      expect(forms).toHaveLength(1);
      expect(forms[0]).toMatchObject({
        id: mockForm.id,
        name: mockForm.name,
        elementCount: 1,
        status: 'draft',
      });
    });

    test('should handle corrupted storage data gracefully', async () => {
      localStorageMock.setItem('form-builder-forms', 'invalid-json');
      const forms = await storageService.getAllForms();
      expect(forms).toEqual([]);
    });
  });

  describe('getForm', () => {
    test('should return null for non-existent form', async () => {
      const form = await storageService.getForm('non-existent');
      expect(form).toBeNull();
    });

    test('should return form with correct data', async () => {
      await storageService.saveForm(mockForm);
      const retrievedForm = await storageService.getForm(mockForm.id);

      expect(retrievedForm).not.toBeNull();
      expect(retrievedForm?.id).toBe(mockForm.id);
      expect(retrievedForm?.name).toBe(mockForm.name);
      expect(retrievedForm?.elements).toEqual(mockForm.elements);
    });

    test('should convert date strings back to Date objects', async () => {
      await storageService.saveForm(mockForm);
      const retrievedForm = await storageService.getForm(mockForm.id);

      expect(retrievedForm?.createdAt).toBeInstanceOf(Date);
      expect(retrievedForm?.updatedAt).toBeInstanceOf(Date);
    });
  });

  describe('saveForm', () => {
    test('should save new form with generated ID', async () => {
      const formWithoutId = { ...mockForm, id: '' };
      await storageService.saveForm(formWithoutId);

      const forms = await storageService.getAllForms();
      expect(forms).toHaveLength(1);
      expect(forms[0].id).toBeTruthy();
    });

    test('should update existing form and increment version', async () => {
      await storageService.saveForm(mockForm);
      
      const updatedForm = { ...mockForm, name: 'Updated Form' };
      await storageService.saveForm(updatedForm);

      const retrievedForm = await storageService.getForm(mockForm.id);
      expect(retrievedForm?.name).toBe('Updated Form');
      expect(retrievedForm?.version).toBe(2);
    });

    test('should update timestamp on save', async () => {
      const originalTime = mockForm.updatedAt.getTime();
      
      // Wait a bit to ensure timestamp difference
      await new Promise(resolve => setTimeout(resolve, 10));
      
      await storageService.saveForm(mockForm);
      const retrievedForm = await storageService.getForm(mockForm.id);

      expect(retrievedForm?.updatedAt.getTime()).toBeGreaterThan(originalTime);
    });
  });

  describe('deleteForm', () => {
    test('should remove form from storage', async () => {
      await storageService.saveForm(mockForm);
      await storageService.deleteForm(mockForm.id);

      const retrievedForm = await storageService.getForm(mockForm.id);
      expect(retrievedForm).toBeNull();

      const forms = await storageService.getAllForms();
      expect(forms).toHaveLength(0);
    });

    test('should throw error for non-existent form', async () => {
      await expect(storageService.deleteForm('non-existent')).rejects.toThrow();
    });
  });

  describe('duplicateForm', () => {
    test('should create copy with new ID and modified name', async () => {
      await storageService.saveForm(mockForm);
      const duplicatedForm = await storageService.duplicateForm(mockForm.id);

      expect(duplicatedForm.id).not.toBe(mockForm.id);
      expect(duplicatedForm.name).toBe(`${mockForm.name} (Copy)`);
      expect(duplicatedForm.elements).toEqual(mockForm.elements);
      expect(duplicatedForm.version).toBe(1);
    });

    test('should throw error for non-existent form', async () => {
      await expect(storageService.duplicateForm('non-existent')).rejects.toThrow();
    });
  });

  describe('exportForm', () => {
    beforeEach(async () => {
      await storageService.saveForm(mockForm);
    });

    test('should export form as JSON', async () => {
      const jsonExport = await storageService.exportForm(mockForm.id, 'json');
      const parsedForm = JSON.parse(jsonExport);

      expect(parsedForm.id).toBe(mockForm.id);
      expect(parsedForm.name).toBe(mockForm.name);
    });

    test('should export form as HTML', async () => {
      const htmlExport = await storageService.exportForm(mockForm.id, 'html');

      expect(htmlExport).toContain('<!DOCTYPE html>');
      expect(htmlExport).toContain(mockForm.name);
      expect(htmlExport).toContain('<form>');
      expect(htmlExport).toContain('name="element-1"');
    });

    test('should throw error for non-existent form', async () => {
      await expect(storageService.exportForm('non-existent', 'json')).rejects.toThrow();
    });

    test('should throw error for unsupported format', async () => {
      await expect(storageService.exportForm(mockForm.id, 'xml' as any)).rejects.toThrow();
    });
  });

  describe('Error Handling', () => {
    test('should handle localStorage quota exceeded error', async () => {
      // Mock quota exceeded error
      const quotaError = new Error('QuotaExceededError');
      quotaError.name = 'QuotaExceededError';
      Object.setPrototypeOf(quotaError, DOMException.prototype);
      
      localStorageMock.setItem.mockImplementation(() => {
        throw quotaError;
      });

      await expect(storageService.saveForm(mockForm)).rejects.toThrow('Storage quota exceeded');
    });

    test('should handle localStorage unavailable', () => {
      // Mock localStorage unavailable
      localStorageMock.getItem.mockImplementation(() => {
        throw new Error('localStorage not available');
      });

      const storageInfo = storageService.getStorageInfo();
      expect(storageInfo.available).toBe(false);
    });
  });

  describe('Storage Info', () => {
    test('should return storage availability and usage info', () => {
      // Reset mocks to normal behavior for this test
      localStorageMock.setItem.mockImplementation((_key: string, _value: string) => {
        // Normal implementation
      });
      localStorageMock.getItem.mockImplementation((_key: string) => {
        return null; // Empty storage
      });
      localStorageMock.removeItem.mockImplementation((_key: string) => {
        // Normal implementation
      });

      const storageInfo = storageService.getStorageInfo();

      expect(storageInfo.available).toBe(true);
      expect(typeof storageInfo.usage).toBe('number');
      expect(typeof storageInfo.quota).toBe('number');
    });
  });

  describe('Clear All Forms', () => {
    test('should remove all forms from storage', async () => {
      // Reset mocks to normal behavior for this test
      localStorageMock.setItem.mockImplementation((_key: string, _value: string) => {
        // Normal implementation
      });

      await storageService.saveForm(mockForm);
      await storageService.saveForm({ ...mockForm, id: 'form-2', name: 'Form 2' });

      await storageService.clearAllForms();

      const forms = await storageService.getAllForms();
      expect(forms).toHaveLength(0);
    });
  });
});