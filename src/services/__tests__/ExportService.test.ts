import { ExportService, ShareableLink, ExportResult } from '../ExportService';
import { FormStorageService } from '../FormStorageService';
import { FormSchema, FormElement } from '../../types';

// Mock FormStorageService
jest.mock('../FormStorageService');

describe('ExportService', () => {
  let exportService: ExportService;
  let mockFormStorageService: jest.Mocked<FormStorageService>;
  let mockForm: FormSchema;

  beforeEach(() => {
    mockFormStorageService = new FormStorageService() as jest.Mocked<FormStorageService>;
    exportService = new ExportService(mockFormStorageService, 'https://example.com');

    // Create a mock form for testing
    mockForm = {
      id: 'test-form-1',
      name: 'Test Form',
      description: 'A test form for unit testing',
      elements: [
        {
          id: 'field-1',
          type: 'text-field',
          label: 'Full Name',
          placeholder: 'Enter your full name',
          required: true,
          validation: [
            { type: 'min-length', value: 2, message: 'Name must be at least 2 characters' }
          ],
          options: [],
          properties: {},
          styling: { width: 'full', alignment: 'left', spacing: 'normal' }
        },
        {
          id: 'field-2',
          type: 'select',
          label: 'Country',
          placeholder: '',
          required: false,
          validation: [],
          options: ['USA', 'Canada', 'UK'],
          properties: {},
          styling: { width: 'half', alignment: 'left', spacing: 'normal' }
        }
      ],
      settings: {
        submitButtonText: 'Submit Form',
        successMessage: 'Thank you for your submission!',
        styling: {
          theme: 'default',
          primaryColor: '#007bff',
          fontFamily: 'Arial, sans-serif',
          spacing: 'normal'
        },
        validation: {
          validateOnBlur: true,
          validateOnSubmit: true,
          showErrorsInline: true
        }
      },
      createdAt: new Date('2024-01-01'),
      updatedAt: new Date('2024-01-02'),
      version: 1
    };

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

  describe('exportAsJson', () => {
    it('should export form as JSON with complete structure', async () => {
      mockFormStorageService.getForm.mockResolvedValue(mockForm);

      const result = await exportService.exportAsJson('test-form-1');

      expect(result.success).toBe(true);
      expect(result.format).toBe('json');
      expect(result.data).toBeDefined();

      const exportData = JSON.parse(result.data!);
      expect(exportData.form.id).toBe('test-form-1');
      expect(exportData.form.name).toBe('Test Form');
      expect(exportData.form.elements).toHaveLength(2);
      expect(exportData.exportedAt).toBeDefined();
      expect(exportData.exportVersion).toBe('1.0');
    });

    it('should include styles when requested', async () => {
      mockFormStorageService.getForm.mockResolvedValue(mockForm);

      const result = await exportService.exportAsJson('test-form-1', { includeStyles: true });

      expect(result.success).toBe(true);
      const exportData = JSON.parse(result.data!);
      expect(exportData.styles).toBeDefined();
      expect(exportData.styles.theme).toBe('default');
      expect(exportData.styles.primaryColor).toBe('#007bff');
    });

    it('should include validation when requested', async () => {
      mockFormStorageService.getForm.mockResolvedValue(mockForm);

      const result = await exportService.exportAsJson('test-form-1', { includeValidation: true });

      expect(result.success).toBe(true);
      const exportData = JSON.parse(result.data!);
      expect(exportData.validation).toBeDefined();
      expect(exportData.validation.global).toBeDefined();
      expect(exportData.validation.elements).toHaveLength(1); // Only field-1 has validation
    });

    it('should handle form not found', async () => {
      mockFormStorageService.getForm.mockResolvedValue(null);

      const result = await exportService.exportAsJson('nonexistent-form');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Form with ID nonexistent-form not found');
      expect(result.format).toBe('json');
    });

    it('should handle storage errors', async () => {
      mockFormStorageService.getForm.mockRejectedValue(new Error('Storage error'));

      const result = await exportService.exportAsJson('test-form-1');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Failed to export form as JSON');
      expect(result.format).toBe('json');
    });
  });

  describe('exportAsHtml', () => {
    it('should export form as HTML with embedded styling', async () => {
      mockFormStorageService.getForm.mockResolvedValue(mockForm);

      const result = await exportService.exportAsHtml('test-form-1');

      expect(result.success).toBe(true);
      expect(result.format).toBe('html');
      expect(result.data).toBeDefined();
      expect(result.data).toContain('<!DOCTYPE html>');
      expect(result.data).toContain('Test Form');
      expect(result.data).toContain('Full Name');
      expect(result.data).toContain('Country');
      expect(result.data).toContain('Submit Form');
    });

    it('should include validation script when requested', async () => {
      mockFormStorageService.getForm.mockResolvedValue(mockForm);

      const result = await exportService.exportAsHtml('test-form-1', { includeValidation: true });

      expect(result.success).toBe(true);
      expect(result.data).toContain('<script>');
      expect(result.data).toContain('validateField');
      expect(result.data).toContain('min-length');
    });

    it('should handle form not found', async () => {
      mockFormStorageService.getForm.mockResolvedValue(null);

      const result = await exportService.exportAsHtml('nonexistent-form');

      expect(result.success).toBe(false);
      expect(result.error).toContain('Form with ID nonexistent-form not found');
      expect(result.format).toBe('html');
    });
  });

  describe('generateShareableUrl', () => {
    beforeEach(() => {
      // Mock localStorage methods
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

    it('should generate shareable URL for view-only access', async () => {
      mockFormStorageService.getForm.mockResolvedValue(mockForm);

      const shareableLink = await exportService.generateShareableUrl('test-form-1', 'view-only');

      expect(shareableLink.url).toContain('https://example.com/shared/');
      expect(shareableLink.accessType).toBe('view-only');
      expect(shareableLink.embedCode).toContain('<iframe');
      expect(shareableLink.embedCode).toContain('Test Form');
      expect(shareableLink.expiresAt).toBeUndefined();
    });

    it('should generate shareable URL for editable access', async () => {
      mockFormStorageService.getForm.mockResolvedValue(mockForm);

      const shareableLink = await exportService.generateShareableUrl('test-form-1', 'editable');

      expect(shareableLink.url).toContain('https://example.com/shared/');
      expect(shareableLink.accessType).toBe('editable');
      expect(shareableLink.embedCode).toContain('<iframe');
    });

    it('should generate shareable URL with expiration', async () => {
      mockFormStorageService.getForm.mockResolvedValue(mockForm);

      const shareableLink = await exportService.generateShareableUrl('test-form-1', 'view-only', 7);

      expect(shareableLink.url).toContain('https://example.com/shared/');
      expect(shareableLink.expiresAt).toBeDefined();
      expect(shareableLink.expiresAt!.getTime()).toBeGreaterThan(Date.now());
    });

    it('should handle form not found', async () => {
      mockFormStorageService.getForm.mockResolvedValue(null);

      await expect(exportService.generateShareableUrl('nonexistent-form')).rejects.toThrow(
        'Form with ID nonexistent-form not found'
      );
    });
  });

  describe('getSharedForm', () => {
    beforeEach(() => {
      const storage: Record<string, string> = {};
      (window.localStorage.setItem as jest.Mock).mockImplementation((key, value) => {
        storage[key] = value;
      });
      (window.localStorage.getItem as jest.Mock).mockImplementation((key) => {
        return storage[key] || null;
      });
    });

    it('should retrieve shared form with valid token', async () => {
      mockFormStorageService.getForm.mockResolvedValue(mockForm);

      // First generate a shareable URL to create the share config
      const shareableLink = await exportService.generateShareableUrl('test-form-1', 'view-only');
      const token = shareableLink.url.split('/').pop()!;

      // Then retrieve the shared form
      const sharedForm = await exportService.getSharedForm(token);

      expect(sharedForm).toBeDefined();
      expect(sharedForm!.form.id).toBe('test-form-1');
      expect(sharedForm!.accessType).toBe('view-only');
    });

    it('should return null for invalid token', async () => {
      const sharedForm = await exportService.getSharedForm('invalid-token');

      expect(sharedForm).toBeNull();
    });

    it('should return null for expired token', async () => {
      mockFormStorageService.getForm.mockResolvedValue(mockForm);

      // Create an expired share config manually
      const expiredConfig = {
        formId: 'test-form-1',
        accessType: 'view-only',
        createdAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() - 1000).toISOString(), // Expired 1 second ago
        token: 'expired-token'
      };

      (window.localStorage.getItem as jest.Mock).mockReturnValue(JSON.stringify(expiredConfig));

      const sharedForm = await exportService.getSharedForm('expired-token');

      expect(sharedForm).toBeNull();
    });
  });

  describe('revokeShareableUrl', () => {
    beforeEach(() => {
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

    it('should revoke existing shareable URL', async () => {
      mockFormStorageService.getForm.mockResolvedValue(mockForm);

      // Generate a shareable URL first
      const shareableLink = await exportService.generateShareableUrl('test-form-1', 'view-only');
      const token = shareableLink.url.split('/').pop()!;

      // Revoke it
      const revoked = exportService.revokeShareableUrl(token);

      expect(revoked).toBe(true);

      // Verify it's no longer accessible
      const sharedForm = await exportService.getSharedForm(token);
      expect(sharedForm).toBeNull();
    });

    it('should return false for non-existent token', () => {
      const revoked = exportService.revokeShareableUrl('non-existent-token');

      expect(revoked).toBe(false);
    });
  });

  describe('getFormShares', () => {
    beforeEach(() => {
      const storage: Record<string, string> = {};
      (window.localStorage.setItem as jest.Mock).mockImplementation((key, value) => {
        storage[key] = value;
      });
      (window.localStorage.getItem as jest.Mock).mockImplementation((key) => {
        return storage[key] || null;
      });
      (window.localStorage.key as jest.Mock).mockImplementation((index) => {
        const keys = Object.keys(storage);
        return keys[index] || null;
      });
      Object.defineProperty(window.localStorage, 'length', {
        get: () => Object.keys(storage).length
      });
    });

    it('should return all shares for a form', async () => {
      mockFormStorageService.getForm.mockResolvedValue(mockForm);

      // Generate multiple shareable URLs
      await exportService.generateShareableUrl('test-form-1', 'view-only');
      await exportService.generateShareableUrl('test-form-1', 'editable');

      const shares = exportService.getFormShares('test-form-1');

      expect(shares).toHaveLength(2);
      expect(shares.some(share => share.accessType === 'view-only')).toBe(true);
      expect(shares.some(share => share.accessType === 'editable')).toBe(true);
    });

    it('should return empty array for form with no shares', () => {
      const shares = exportService.getFormShares('form-with-no-shares');

      expect(shares).toHaveLength(0);
    });
  });

  describe('HTML generation', () => {
    it('should properly escape HTML in form content', async () => {
      const formWithSpecialChars = {
        ...mockForm,
        name: 'Form with <script>alert("xss")</script>',
        description: 'Description with & special chars',
        elements: [
          {
            ...mockForm.elements[0],
            label: 'Label with <b>HTML</b>',
            placeholder: 'Placeholder with "quotes"'
          }
        ]
      };

      mockFormStorageService.getForm.mockResolvedValue(formWithSpecialChars);

      const result = await exportService.exportAsHtml('test-form-1');

      expect(result.success).toBe(true);
      expect(result.data).not.toContain('<script>alert("xss")</script>');
      expect(result.data).not.toContain('<b>HTML</b>');
      expect(result.data).toContain('&lt;script&gt;');
      expect(result.data).toContain('&lt;b&gt;HTML&lt;/b&gt;');
    });

    it('should generate proper form elements for different types', async () => {
      const formWithVariousElements = {
        ...mockForm,
        elements: [
          { ...mockForm.elements[0], type: 'text-field' as const },
          { ...mockForm.elements[0], type: 'text-area' as const, id: 'textarea-1' },
          { ...mockForm.elements[1], type: 'select' as const, id: 'select-1' },
          { ...mockForm.elements[0], type: 'date' as const, id: 'date-1' },
          { ...mockForm.elements[0], type: 'file' as const, id: 'file-1' }
        ]
      };

      mockFormStorageService.getForm.mockResolvedValue(formWithVariousElements);

      const result = await exportService.exportAsHtml('test-form-1');

      expect(result.success).toBe(true);
      expect(result.data).toContain('<input type="text"');
      expect(result.data).toContain('<textarea');
      expect(result.data).toContain('<select');
      expect(result.data).toContain('<input type="date"');
      expect(result.data).toContain('<input type="file"');
    });
  });
});