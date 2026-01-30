/**
 * Simple test to verify export functionality integration
 * This test focuses on the core export methods without complex UI testing
 */

import { ExportService } from '../../services/ExportService';
import { FormStorageService } from '../../services/FormStorageService';
import { FormSchema } from '../../types';

// Mock FormStorageService
const mockFormStorageService = {
  getForm: jest.fn(),
  saveForm: jest.fn(),
  getAllForms: jest.fn(),
  deleteForm: jest.fn(),
} as unknown as FormStorageService;

const mockForm: FormSchema = {
  id: 'test-form-id',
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
      fontFamily: 'Arial, sans-serif',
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

describe('Export Service Integration', () => {
  let exportService: ExportService;

  beforeEach(() => {
    jest.clearAllMocks();
    (mockFormStorageService.getForm as jest.Mock).mockResolvedValue(mockForm);
    exportService = new ExportService(mockFormStorageService);
  });

  test('should export form as JSON with all options', async () => {
    const result = await exportService.exportAsJson('test-form-id', {
      format: 'json',
      includeStyles: true,
      includeValidation: true,
    });

    expect(result.success).toBe(true);
    expect(result.format).toBe('json');
    expect(result.data).toBeDefined();
    
    if (result.data) {
      const exportData = JSON.parse(result.data);
      expect(exportData.form.id).toBe(mockForm.id);
      expect(exportData.form.name).toBe(mockForm.name);
      expect(exportData.form.elements).toHaveLength(1);
      expect(exportData.exportedAt).toBeDefined();
      expect(exportData.exportVersion).toBeDefined();
    }
  });

  test('should export form as HTML with styling and validation', async () => {
    const result = await exportService.exportAsHtml('test-form-id', {
      format: 'html',
      includeStyles: true,
      includeValidation: true,
    });

    expect(result.success).toBe(true);
    expect(result.format).toBe('html');
    expect(result.data).toBeDefined();
    
    if (result.data) {
      expect(result.data).toContain('<!DOCTYPE html>');
      expect(result.data).toContain('Test Form');
      expect(result.data).toContain('Name');
      expect(result.data).toContain('<style>');
      expect(result.data).toContain('<script>');
    }
  });

  test('should generate shareable URL', async () => {
    const shareableLink = await exportService.generateShareableUrl('test-form-id', 'view-only');

    expect(shareableLink.url).toBeDefined();
    expect(shareableLink.embedCode).toBeDefined();
    expect(shareableLink.accessType).toBe('view-only');
    expect(shareableLink.url).toContain('/shared/');
    expect(shareableLink.embedCode).toContain('<iframe');
  });

  test('should handle export errors gracefully', async () => {
    (mockFormStorageService.getForm as jest.Mock).mockResolvedValue(null);

    const result = await exportService.exportAsJson('non-existent-form');

    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
    expect(result.format).toBe('json');
  });

  test('should export form structure only (minimal JSON)', async () => {
    const result = await exportService.exportAsJson('test-form-id', {
      format: 'json',
      includeStyles: false,
      includeValidation: false,
    });

    expect(result.success).toBe(true);
    expect(result.data).toBeDefined();
    
    if (result.data) {
      const exportData = JSON.parse(result.data);
      expect(exportData.form.id).toBe(mockForm.id);
      expect(exportData.form.elements).toHaveLength(1);
      // Should still have basic structure
      expect(exportData.exportedAt).toBeDefined();
    }
  });

  test('should export HTML without styles but with validation', async () => {
    const result = await exportService.exportAsHtml('test-form-id', {
      format: 'html',
      includeStyles: false,
      includeValidation: true,
    });

    expect(result.success).toBe(true);
    expect(result.data).toBeDefined();
    
    if (result.data) {
      expect(result.data).toContain('<!DOCTYPE html>');
      expect(result.data).toContain('Test Form');
      expect(result.data).toContain('<script>'); // Should have validation script
      expect(result.data).toContain('/* Styles disabled */'); // Should indicate styles are disabled
    }
  });
});

describe('Copy to Clipboard Functionality', () => {
  // Mock clipboard API
  const mockWriteText = jest.fn();
  
  beforeAll(() => {
    Object.assign(navigator, {
      clipboard: {
        writeText: mockWriteText,
      },
    });
    
    // Mock window.isSecureContext
    Object.defineProperty(window, 'isSecureContext', {
      writable: true,
      value: true,
    });
  });

  beforeEach(() => {
    mockWriteText.mockClear();
  });

  test('should copy text to clipboard using modern API', async () => {
    const testText = 'Test clipboard content';
    
    // Simulate the copyToClipboard function from FormEditorPage
    const copyToClipboard = async (text: string): Promise<void> => {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        throw new Error('Clipboard API not available');
      }
    };

    await copyToClipboard(testText);
    expect(mockWriteText).toHaveBeenCalledWith(testText);
  });

  test('should handle clipboard errors gracefully', async () => {
    mockWriteText.mockRejectedValue(new Error('Clipboard access denied'));
    
    const copyToClipboard = async (text: string): Promise<void> => {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(text);
        }
      } catch (error) {
        throw new Error('Failed to copy to clipboard');
      }
    };

    await expect(copyToClipboard('test')).rejects.toThrow('Failed to copy to clipboard');
  });
});

describe('File Download Functionality', () => {
  // Mock URL and DOM methods
  const mockCreateObjectURL = jest.fn(() => 'mock-blob-url');
  const mockRevokeObjectURL = jest.fn();
  const mockClick = jest.fn();
  const mockAppendChild = jest.fn();
  const mockRemoveChild = jest.fn();

  beforeAll(() => {
    global.URL.createObjectURL = mockCreateObjectURL;
    global.URL.revokeObjectURL = mockRevokeObjectURL;
    
    // Mock document.createElement for 'a' elements
    const originalCreateElement = document.createElement;
    document.createElement = jest.fn((tagName: string) => {
      if (tagName === 'a') {
        return {
          href: '',
          download: '',
          click: mockClick,
        } as unknown as HTMLAnchorElement;
      }
      return originalCreateElement.call(document, tagName);
    });
    
    document.body.appendChild = mockAppendChild;
    document.body.removeChild = mockRemoveChild;
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  test('should trigger file download', () => {
    const content = 'Test file content';
    const filename = 'test.json';
    const mimeType = 'application/json';

    // Simulate the downloadFile function from FormEditorPage
    const downloadFile = (content: string, filename: string, mimeType: string) => {
      const blob = new Blob([content], { type: mimeType });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    };

    downloadFile(content, filename, mimeType);

    expect(mockCreateObjectURL).toHaveBeenCalled();
    expect(mockAppendChild).toHaveBeenCalled();
    expect(mockClick).toHaveBeenCalled();
    expect(mockRemoveChild).toHaveBeenCalled();
    expect(mockRevokeObjectURL).toHaveBeenCalled();
  });
});