import { FormSchema, FormListItem } from '../types';
import { v4 as uuidv4 } from 'uuid';

export interface StorageOperationResult<T = void> {
  success: boolean;
  data?: T;
  error?: string;
  progress?: number;
  alternatives?: string[];
}

export type StorageOperationCallback = (progress: number, message?: string) => void;

export class FormStorageService {
  private static readonly STORAGE_KEY = 'form-builder-forms';
  private static readonly STORAGE_VERSION = '1.0';

  /**
   * Get all forms from storage with progress callback
   */
  async getAllForms(onProgress?: StorageOperationCallback): Promise<FormListItem[]> {
    try {
      onProgress?.(10, 'Checking storage availability...');
      
      // Check storage availability first
      if (!this.isStorageAvailable()) {
        throw new Error('Storage is not available. Please check your browser settings.');
      }

      onProgress?.(30, 'Reading form data...');
      
      const data = this.getStorageData();
      
      onProgress?.(70, 'Processing form list...');
      
      const formList = data.forms.map(form => ({
        id: form.id,
        name: form.name,
        createdAt: new Date(form.createdAt),
        updatedAt: new Date(form.updatedAt),
        elementCount: form.elements.length,
        status: this.determineFormStatus(form),
      }));

      onProgress?.(100, 'Forms loaded successfully');
      
      return formList;
    } catch (error) {
      console.error('Error getting forms:', error);
      
      if (error instanceof Error) {
        if (error.message.includes('not available') || error.message.includes('SecurityError')) {
          throw new Error('Storage access denied or unavailable');
        }
        if (error.message.includes('corrupted') || error.message.includes('Invalid')) {
          throw new Error('Storage data corruption detected');
        }
      }
      
      throw new Error('Failed to retrieve forms from storage');
    }
  }

  /**
   * Get a specific form by ID with progress callback
   */
  async getForm(id: string, onProgress?: StorageOperationCallback): Promise<FormSchema | null> {
    try {
      onProgress?.(20, 'Locating form...');
      
      const data = this.getStorageData();
      
      onProgress?.(60, 'Loading form data...');
      
      const form = data.forms.find(f => f.id === id);
      
      if (!form) {
        onProgress?.(100, 'Form not found');
        return null;
      }

      onProgress?.(90, 'Processing form structure...');

      // Convert date strings back to Date objects
      const processedForm = {
        ...form,
        createdAt: new Date(form.createdAt),
        updatedAt: new Date(form.updatedAt),
      };

      onProgress?.(100, 'Form loaded successfully');
      
      return processedForm;
    } catch (error) {
      console.error('Error getting form:', error);
      throw new Error(`Failed to retrieve form with ID: ${id}`);
    }
  }

  /**
   * Save a form to storage with progress callback
   */
  async saveForm(form: FormSchema, onProgress?: StorageOperationCallback): Promise<void> {
    try {
      onProgress?.(10, 'Validating form data...');
      
      // Check storage availability first
      if (!this.isStorageAvailable()) {
        throw new Error('Storage is not available. Please check your browser settings.');
      }

      onProgress?.(20, 'Checking storage quota...');

      // Check quota before attempting to save
      const storageInfo = this.getStorageInfo();
      if (storageInfo.quota && storageInfo.usage) {
        const estimatedSize = JSON.stringify(form).length * 2; // Rough estimate with overhead
        if (storageInfo.usage + estimatedSize > storageInfo.quota * 0.9) {
          throw new DOMException('Storage quota would be exceeded', 'QuotaExceededError');
        }
      }

      onProgress?.(40, 'Preparing form data...');

      const data = this.getStorageData();
      const existingIndex = data.forms.findIndex(f => f.id === form.id);
      
      // Update timestamp and version
      const updatedForm = {
        ...form,
        updatedAt: new Date(),
        version: existingIndex >= 0 ? form.version + 1 : 1,
      };

      onProgress?.(60, 'Updating form collection...');

      if (existingIndex >= 0) {
        // Update existing form
        data.forms[existingIndex] = updatedForm;
      } else {
        // Add new form
        if (!form.id) {
          updatedForm.id = uuidv4();
        }
        updatedForm.createdAt = new Date();
        data.forms.push(updatedForm);
      }

      onProgress?.(80, 'Saving to storage...');

      this.setStorageData(data);
      
      onProgress?.(100, 'Form saved successfully');
    } catch (error) {
      console.error('Error saving form:', error);
      
      if (error instanceof DOMException) {
        if (error.name === 'QuotaExceededError') {
          throw new Error('Storage quota exceeded. Please delete some forms or clear browser data.');
        }
        if (error.name === 'SecurityError') {
          throw new Error('Storage access denied. Please check your browser privacy settings.');
        }
      }
      
      if (error instanceof Error) {
        if (error.message.includes('not available')) {
          throw new Error('Storage is not available. Please check your browser settings.');
        }
        if (error.message.includes('quota')) {
          throw error; // Re-throw quota errors as-is
        }
      }
      
      throw new Error('Failed to save form to storage');
    }
  }

  /**
   * Delete a form from storage with progress callback
   */
  async deleteForm(id: string, onProgress?: StorageOperationCallback): Promise<void> {
    try {
      onProgress?.(20, 'Locating form...');
      
      const data = this.getStorageData();
      const initialLength = data.forms.length;
      
      onProgress?.(50, 'Removing form...');
      
      data.forms = data.forms.filter(f => f.id !== id);
      
      if (data.forms.length === initialLength) {
        throw new Error(`Form with ID ${id} not found`);
      }
      
      onProgress?.(80, 'Updating storage...');
      
      this.setStorageData(data);
      
      onProgress?.(100, 'Form deleted successfully');
    } catch (error) {
      console.error('Error deleting form:', error);
      throw new Error(`Failed to delete form with ID: ${id}`);
    }
  }

  /**
   * Export a form in the specified format with progress callback
   */
  async exportForm(id: string, format: 'json' | 'html', onProgress?: StorageOperationCallback): Promise<string> {
    try {
      onProgress?.(10, 'Loading form...');
      
      const form = await this.getForm(id);
      
      if (!form) {
        throw new Error(`Form with ID ${id} not found`);
      }

      onProgress?.(40, `Generating ${format.toUpperCase()} export...`);

      let result: string;
      switch (format) {
        case 'json':
          onProgress?.(70, 'Serializing form data...');
          result = JSON.stringify(form, null, 2);
          break;
        
        case 'html':
          onProgress?.(70, 'Generating HTML structure...');
          result = this.generateHtmlExport(form);
          break;
        
        default:
          throw new Error(`Unsupported export format: ${format}`);
      }

      onProgress?.(100, 'Export completed successfully');
      
      return result;
    } catch (error) {
      console.error('Error exporting form:', error);
      throw new Error(`Failed to export form with ID: ${id}`);
    }
  }

  /**
   * Duplicate an existing form with progress callback
   */
  async duplicateForm(id: string, onProgress?: StorageOperationCallback): Promise<FormSchema> {
    try {
      onProgress?.(20, 'Loading original form...');
      
      const originalForm = await this.getForm(id);
      
      if (!originalForm) {
        throw new Error(`Form with ID ${id} not found`);
      }

      onProgress?.(50, 'Creating duplicate...');

      const duplicatedForm: FormSchema = {
        ...originalForm,
        id: uuidv4(),
        name: `${originalForm.name} (Copy)`,
        createdAt: new Date(),
        updatedAt: new Date(),
        version: 1,
      };

      onProgress?.(80, 'Saving duplicate...');

      await this.saveForm(duplicatedForm, (progress, message) => {
        // Scale the save progress to the remaining 20%
        onProgress?.(80 + (progress * 0.2), message);
      });
      
      onProgress?.(100, 'Form duplicated successfully');
      
      return duplicatedForm;
    } catch (error) {
      console.error('Error duplicating form:', error);
      throw new Error(`Failed to duplicate form with ID: ${id}`);
    }
  }

  /**
   * Check storage availability and quota
   */
  getStorageInfo(): { available: boolean; quota?: number; usage?: number } {
    try {
      // Test if localStorage is available
      const testKey = '__storage_test__';
      localStorage.setItem(testKey, 'test');
      localStorage.removeItem(testKey);

      // Estimate storage usage
      const data = JSON.stringify(this.getStorageData());
      const usage = new Blob([data]).size;

      return {
        available: true,
        usage,
        quota: this.estimateQuota(),
      };
    } catch (error) {
      return { available: false };
    }
  }

  /**
   * Clear all forms from storage (with confirmation)
   */
  async clearAllForms(): Promise<void> {
    try {
      const emptyData = {
        version: FormStorageService.STORAGE_VERSION,
        forms: [],
        lastModified: new Date().toISOString(),
      };
      
      this.setStorageData(emptyData);
    } catch (error) {
      console.error('Error clearing forms:', error);
      throw new Error('Failed to clear all forms from storage');
    }
  }

  // Private helper methods

  private getStorageData(): { version: string; forms: FormSchema[]; lastModified: string } {
    try {
      const stored = localStorage.getItem(FormStorageService.STORAGE_KEY);
      
      if (!stored) {
        return this.createEmptyStorage();
      }

      const data = JSON.parse(stored);
      
      // Validate storage structure
      if (!this.validateStorageData(data)) {
        console.warn('Invalid storage data detected, creating new storage');
        throw new Error('Storage data corruption detected');
      }

      return data;
    } catch (error) {
      if (error instanceof SyntaxError) {
        console.warn('Corrupted JSON in storage, creating new storage');
        throw new Error('Storage data corruption detected - invalid JSON');
      }
      
      if (error instanceof Error && error.message.includes('corruption')) {
        throw error; // Re-throw corruption errors
      }
      
      console.warn('Unknown storage error, creating new storage');
      throw new Error('Storage data corruption detected - unknown error');
    }
  }

  private setStorageData(data: { version: string; forms: FormSchema[]; lastModified: string }): void {
    try {
      data.lastModified = new Date().toISOString();
      const serialized = JSON.stringify(data);
      localStorage.setItem(FormStorageService.STORAGE_KEY, serialized);
    } catch (error) {
      if (error instanceof DOMException) {
        if (error.name === 'QuotaExceededError') {
          throw new DOMException('Storage quota exceeded', 'QuotaExceededError');
        }
        if (error.name === 'SecurityError') {
          throw new DOMException('Storage access denied', 'SecurityError');
        }
      }
      throw new Error('Failed to write to storage');
    }
  }

  private isStorageAvailable(): boolean {
    try {
      const testKey = '__storage_test__';
      localStorage.setItem(testKey, 'test');
      localStorage.removeItem(testKey);
      return true;
    } catch (error) {
      return false;
    }
  }

  private createEmptyStorage(): { version: string; forms: FormSchema[]; lastModified: string } {
    return {
      version: FormStorageService.STORAGE_VERSION,
      forms: [],
      lastModified: new Date().toISOString(),
    };
  }

  private validateStorageData(data: any): boolean {
    return (
      data &&
      typeof data === 'object' &&
      typeof data.version === 'string' &&
      Array.isArray(data.forms) &&
      typeof data.lastModified === 'string'
    );
  }

  private determineFormStatus(form: FormSchema): 'draft' | 'published' | 'archived' {
    // Simple logic for now - can be enhanced later
    if (form.elements.length === 0) {
      return 'draft';
    }
    return 'draft'; // Default to draft for now
  }

  private generateHtmlExport(form: FormSchema): string {
    const elements = form.elements.map(element => {
      switch (element.type) {
        case 'text-field':
          return `<input type="text" name="${element.id}" placeholder="${element.placeholder || ''}" ${element.required ? 'required' : ''} />`;
        case 'text-area':
          return `<textarea name="${element.id}" placeholder="${element.placeholder || ''}" ${element.required ? 'required' : ''}></textarea>`;
        case 'select':
          const options = element.options?.map(opt => `<option value="${opt}">${opt}</option>`).join('') || '';
          return `<select name="${element.id}" ${element.required ? 'required' : ''}>${options}</select>`;
        default:
          return `<input type="text" name="${element.id}" placeholder="${element.label}" />`;
      }
    }).join('\n    ');

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${form.name}</title>
    <style>
        body { font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; }
        form { display: flex; flex-direction: column; gap: 15px; }
        input, textarea, select { padding: 10px; border: 1px solid #ccc; border-radius: 4px; }
        button { padding: 12px; background: #007bff; color: white; border: none; border-radius: 4px; cursor: pointer; }
    </style>
</head>
<body>
    <h1>${form.name}</h1>
    ${form.description ? `<p>${form.description}</p>` : ''}
    <form>
        ${elements}
        <button type="submit">${form.settings.submitButtonText}</button>
    </form>
</body>
</html>`;
  }

  private estimateQuota(): number {
    // Rough estimate - actual quota varies by browser
    return 5 * 1024 * 1024; // 5MB
  }
}