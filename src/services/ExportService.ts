import { FormSchema, FormElement, ExportOptions } from '../types';
import { FormStorageService } from './FormStorageService';

export interface ShareableLink {
  url: string;
  embedCode: string;
  accessType: 'view-only' | 'editable';
  expiresAt?: Date;
}

export interface ExportResult {
  success: boolean;
  data?: string;
  error?: string;
  format: 'json' | 'html' | 'embed';
}

export class ExportService {
  private formStorageService: FormStorageService;
  private baseUrl: string;

  constructor(formStorageService?: FormStorageService, baseUrl?: string) {
    this.formStorageService = formStorageService || new FormStorageService();
    this.baseUrl = baseUrl || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost');
  }

  /**
   * Export form in JSON format with complete structure
   */
  async exportAsJson(formId: string, options: Partial<ExportOptions> = {}): Promise<ExportResult> {
    try {
      const form = await this.formStorageService.getForm(formId);
      
      if (!form) {
        return {
          success: false,
          error: `Form with ID ${formId} not found`,
          format: 'json'
        };
      }

      // Create export data with metadata
      const exportData = {
        exportedAt: new Date().toISOString(),
        exportVersion: '1.0',
        formBuilder: 'React Form Builder',
        form: this.sanitizeFormForExport(form, options),
        ...(options.includeStyles && { styles: this.extractFormStyles(form) }),
        ...(options.includeValidation && { validation: this.extractValidationRules(form) })
      };

      return {
        success: true,
        data: JSON.stringify(exportData, null, 2),
        format: 'json'
      };
    } catch (error) {
      console.error('Error exporting form as JSON:', error);
      return {
        success: false,
        error: `Failed to export form as JSON: ${error instanceof Error ? error.message : 'Unknown error'}`,
        format: 'json'
      };
    }
  }

  /**
   * Export form as HTML with embedded styling and validation
   */
  async exportAsHtml(formId: string, options: Partial<ExportOptions> = {}): Promise<ExportResult> {
    try {
      const form = await this.formStorageService.getForm(formId);
      
      if (!form) {
        return {
          success: false,
          error: `Form with ID ${formId} not found`,
          format: 'html'
        };
      }

      const html = this.generateAdvancedHtmlExport(form, options);

      return {
        success: true,
        data: html,
        format: 'html'
      };
    } catch (error) {
      console.error('Error exporting form as HTML:', error);
      return {
        success: false,
        error: `Failed to export form as HTML: ${error instanceof Error ? error.message : 'Unknown error'}`,
        format: 'html'
      };
    }
  }

  /**
   * Generate shareable URL for form access
   */
  async generateShareableUrl(formId: string, accessType: 'view-only' | 'editable' = 'view-only', expiresInDays?: number): Promise<ShareableLink> {
    try {
      const form = await this.formStorageService.getForm(formId);
      
      if (!form) {
        throw new Error(`Form with ID ${formId} not found`);
      }

      // Generate a unique share token
      const shareToken = this.generateShareToken(formId, accessType);
      
      // Store sharing configuration in localStorage (in a real app, this would be server-side)
      const shareConfig = {
        formId,
        accessType,
        createdAt: new Date().toISOString(),
        expiresAt: expiresInDays ? new Date(Date.now() + expiresInDays * 24 * 60 * 60 * 1000).toISOString() : undefined,
        token: shareToken
      };

      this.storeShareConfig(shareToken, shareConfig);

      // Generate URLs
      const shareUrl = `${this.baseUrl}/shared/${shareToken}`;
      const embedCode = this.generateEmbedCode(shareToken, form);

      return {
        url: shareUrl,
        embedCode,
        accessType,
        expiresAt: shareConfig.expiresAt ? new Date(shareConfig.expiresAt) : undefined
      };
    } catch (error) {
      console.error('Error generating shareable URL:', error);
      throw new Error(`Failed to generate shareable URL: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Generate embed code for external websites
   */
  generateEmbedCode(shareToken: string, form: FormSchema): string {
    const embedUrl = `${this.baseUrl}/embed/${shareToken}`;
    
    return `<!-- Form Builder Embed Code -->
<iframe 
  src="${embedUrl}"
  width="100%" 
  height="600"
  frameborder="0"
  title="${this.escapeHtml(form.name)}"
  style="border: 1px solid #e1e5e9; border-radius: 8px;">
  <p>Your browser does not support iframes. Please visit <a href="${embedUrl}">this link</a> to view the form.</p>
</iframe>

<script>
  // Auto-resize iframe based on content
  window.addEventListener('message', function(event) {
    if (event.origin !== '${this.baseUrl}') return;
    if (event.data.type === 'form-resize') {
      const iframe = document.querySelector('iframe[src*="${shareToken}"]');
      if (iframe) {
        iframe.style.height = event.data.height + 'px';
      }
    }
  });
</script>`;
  }

  /**
   * Validate share token and get form access
   */
  async getSharedForm(shareToken: string): Promise<{ form: FormSchema; accessType: 'view-only' | 'editable' } | null> {
    try {
      const shareConfig = this.getShareConfig(shareToken);
      
      if (!shareConfig) {
        return null;
      }

      // Check if share link has expired
      if (shareConfig.expiresAt && new Date() > new Date(shareConfig.expiresAt)) {
        this.removeShareConfig(shareToken);
        return null;
      }

      const form = await this.formStorageService.getForm(shareConfig.formId);
      
      if (!form) {
        return null;
      }

      return {
        form,
        accessType: shareConfig.accessType
      };
    } catch (error) {
      console.error('Error getting shared form:', error);
      return null;
    }
  }

  /**
   * Revoke a shareable link
   */
  revokeShareableUrl(shareToken: string): boolean {
    try {
      return this.removeShareConfig(shareToken);
    } catch (error) {
      console.error('Error revoking shareable URL:', error);
      return false;
    }
  }

  /**
   * Get all active shares for a form
   */
  getFormShares(formId: string): Array<{ token: string; accessType: string; createdAt: Date; expiresAt?: Date }> {
    try {
      const allShares = this.getAllShareConfigs();
      return allShares
        .filter(share => share.formId === formId)
        .map(share => ({
          token: share.token,
          accessType: share.accessType,
          createdAt: new Date(share.createdAt),
          expiresAt: share.expiresAt ? new Date(share.expiresAt) : undefined
        }));
    } catch (error) {
      console.error('Error getting form shares:', error);
      return [];
    }
  }

  // Private helper methods

  private sanitizeFormForExport(form: FormSchema, options: Partial<ExportOptions>): FormSchema {
    // Create a clean copy for export
    const sanitized = {
      ...form,
      elements: form.elements.map(element => ({
        ...element,
        // Remove internal properties that shouldn't be exported
        properties: Object.fromEntries(
          Object.entries(element.properties).filter(([key]) => !key.startsWith('_'))
        )
      }))
    };

    return sanitized;
  }

  private extractFormStyles(form: FormSchema): Record<string, any> {
    return {
      theme: form.settings.styling.theme,
      primaryColor: form.settings.styling.primaryColor,
      fontFamily: form.settings.styling.fontFamily,
      spacing: form.settings.styling.spacing,
      elementStyles: form.elements.map(element => ({
        id: element.id,
        styling: element.styling
      }))
    };
  }

  private extractValidationRules(form: FormSchema): Record<string, any> {
    return {
      global: form.settings.validation,
      elements: form.elements
        .filter(element => element.validation.length > 0)
        .map(element => ({
          id: element.id,
          required: element.required,
          validation: element.validation
        }))
    };
  }

  private generateAdvancedHtmlExport(form: FormSchema, options: Partial<ExportOptions>): string {
    const styles = this.generateFormStyles(form, options.includeStyles !== false);
    const validationScript = options.includeValidation !== false ? this.generateValidationScript(form) : '';
    const formElements = this.generateFormElements(form);

    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${this.escapeHtml(form.name)}</title>
    ${styles}
</head>
<body>
    <div class="form-container">
        <header class="form-header">
            <h1>${this.escapeHtml(form.name)}</h1>
            ${form.description ? `<p class="form-description">${this.escapeHtml(form.description)}</p>` : ''}
        </header>
        
        <form id="exported-form" class="form-content" novalidate>
            ${formElements}
            
            <div class="form-actions">
                <button type="submit" class="submit-button">
                    ${this.escapeHtml(form.settings.submitButtonText)}
                </button>
            </div>
        </form>
        
        <div id="success-message" class="success-message" style="display: none;">
            ${this.escapeHtml(form.settings.successMessage)}
        </div>
    </div>
    
    ${validationScript}
    
    <!-- Form Builder Export Info -->
    <div class="export-info">
        <small>Generated by React Form Builder on ${new Date().toLocaleDateString()}</small>
    </div>
</body>
</html>`;
  }

  private generateFormStyles(form: FormSchema, includeStyles: boolean): string {
    if (!includeStyles) {
      return '<style>/* Styles disabled */</style>';
    }

    const theme = form.settings?.styling || {
      primaryColor: '#007bff',
      fontFamily: 'Arial, sans-serif',
      spacing: 'normal'
    };
    
    return `<style>
        :root {
            --primary-color: ${theme.primaryColor};
            --font-family: ${theme.fontFamily};
            --spacing: ${theme.spacing === 'compact' ? '8px' : theme.spacing === 'spacious' ? '24px' : '16px'};
        }
        
        * {
            box-sizing: border-box;
        }
        
        body {
            font-family: var(--font-family), -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            line-height: 1.6;
            color: #333;
            background-color: #f8f9fa;
            margin: 0;
            padding: 20px;
        }
        
        .form-container {
            max-width: 600px;
            margin: 0 auto;
            background: white;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
            overflow: hidden;
        }
        
        .form-header {
            background: var(--primary-color);
            color: white;
            padding: 24px;
            text-align: center;
        }
        
        .form-header h1 {
            margin: 0 0 8px 0;
            font-size: 24px;
            font-weight: 600;
        }
        
        .form-description {
            margin: 0;
            opacity: 0.9;
        }
        
        .form-content {
            padding: 24px;
        }
        
        .form-field {
            margin-bottom: var(--spacing);
        }
        
        .field-label {
            display: block;
            margin-bottom: 6px;
            font-weight: 500;
            color: #374151;
        }
        
        .field-label.required::after {
            content: ' *';
            color: #ef4444;
        }
        
        .field-input {
            width: 100%;
            padding: 12px;
            border: 2px solid #e5e7eb;
            border-radius: 6px;
            font-size: 16px;
            transition: border-color 0.2s;
        }
        
        .field-input:focus {
            outline: none;
            border-color: var(--primary-color);
            box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
        }
        
        .field-input.error {
            border-color: #ef4444;
        }
        
        .field-error {
            color: #ef4444;
            font-size: 14px;
            margin-top: 4px;
            display: none;
        }
        
        .field-error.show {
            display: block;
        }
        
        .form-actions {
            margin-top: 32px;
            text-align: center;
        }
        
        .submit-button {
            background: var(--primary-color);
            color: white;
            border: none;
            padding: 14px 32px;
            border-radius: 6px;
            font-size: 16px;
            font-weight: 500;
            cursor: pointer;
            transition: background-color 0.2s;
        }
        
        .submit-button:hover {
            background: color-mix(in srgb, var(--primary-color) 90%, black);
        }
        
        .submit-button:disabled {
            background: #9ca3af;
            cursor: not-allowed;
        }
        
        .success-message {
            background: #10b981;
            color: white;
            padding: 16px;
            text-align: center;
            font-weight: 500;
        }
        
        .export-info {
            text-align: center;
            margin-top: 16px;
            color: #6b7280;
        }
        
        /* Responsive design */
        @media (max-width: 640px) {
            body {
                padding: 10px;
            }
            
            .form-header, .form-content {
                padding: 16px;
            }
        }
    </style>`;
  }

  private generateFormElements(form: FormSchema): string {
    return form.elements.map(element => {
      const fieldClass = `form-field field-${element.type}`;
      const inputClass = 'field-input';
      const labelClass = `field-label${element.required ? ' required' : ''}`;
      
      let inputHtml = '';
      
      switch (element.type) {
        case 'text-field':
          inputHtml = `<input type="text" id="${element.id}" name="${element.id}" class="${inputClass}" placeholder="${this.escapeHtml(element.placeholder || '')}" ${element.required ? 'required' : ''} />`;
          break;
          
        case 'text-area':
          inputHtml = `<textarea id="${element.id}" name="${element.id}" class="${inputClass}" placeholder="${this.escapeHtml(element.placeholder || '')}" rows="4" ${element.required ? 'required' : ''}></textarea>`;
          break;
          
        case 'select':
          const options = element.options?.map(opt => 
            `<option value="${this.escapeHtml(opt)}">${this.escapeHtml(opt)}</option>`
          ).join('') || '';
          inputHtml = `<select id="${element.id}" name="${element.id}" class="${inputClass}" ${element.required ? 'required' : ''}><option value="">Choose an option...</option>${options}</select>`;
          break;
          
        case 'single-choice':
          inputHtml = element.options?.map((opt, index) => 
            `<label class="radio-option"><input type="radio" name="${element.id}" value="${this.escapeHtml(opt)}" ${element.required ? 'required' : ''} /> ${this.escapeHtml(opt)}</label>`
          ).join('') || '<p>No options available</p>';
          break;
          
        case 'multiple-choice':
          inputHtml = element.options?.map((opt, index) => 
            `<label class="checkbox-option"><input type="checkbox" name="${element.id}[]" value="${this.escapeHtml(opt)}" /> ${this.escapeHtml(opt)}</label>`
          ).join('') || '<p>No options available</p>';
          break;
          
        case 'date':
          inputHtml = `<input type="date" id="${element.id}" name="${element.id}" class="${inputClass}" ${element.required ? 'required' : ''} />`;
          break;
          
        case 'file':
          inputHtml = `<input type="file" id="${element.id}" name="${element.id}" class="${inputClass}" ${element.required ? 'required' : ''} />`;
          break;
          
        default:
          inputHtml = `<input type="text" id="${element.id}" name="${element.id}" class="${inputClass}" placeholder="${this.escapeHtml(element.placeholder || element.label)}" ${element.required ? 'required' : ''} />`;
      }
      
      return `<div class="${fieldClass}">
        <label for="${element.id}" class="${labelClass}">${this.escapeHtml(element.label)}</label>
        ${inputHtml}
        <div class="field-error" id="${element.id}-error"></div>
      </div>`;
    }).join('\n            ');
  }

  private generateValidationScript(form: FormSchema): string {
    const validationRules = form.elements
      .filter(element => element.required || element.validation.length > 0)
      .map(element => ({
        id: element.id,
        required: element.required,
        rules: element.validation
      }));

    return `<script>
        document.addEventListener('DOMContentLoaded', function() {
            const form = document.getElementById('exported-form');
            const validationRules = ${JSON.stringify(validationRules)};
            
            // Validation functions
            function validateField(fieldId, value) {
                const rules = validationRules.find(r => r.id === fieldId);
                if (!rules) return { valid: true, message: '' };
                
                const errors = [];
                
                if (rules.required && (!value || value.trim() === '')) {
                    errors.push('This field is required');
                }
                
                for (const rule of rules.rules) {
                    if (!value) continue; // Skip validation for empty non-required fields
                    
                    switch (rule.type) {
                        case 'email':
                            if (!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(value)) {
                                errors.push(rule.message || 'Please enter a valid email address');
                            }
                            break;
                        case 'phone':
                            if (!/^[\\+]?[1-9][\\d\\s\\-\\(\\)]{7,}$/.test(value)) {
                                errors.push(rule.message || 'Please enter a valid phone number');
                            }
                            break;
                        case 'url':
                            if (!/^https?:\\/\\/.+/.test(value)) {
                                errors.push(rule.message || 'Please enter a valid URL');
                            }
                            break;
                        case 'min-length':
                            if (value.length < rule.value) {
                                errors.push(rule.message || \`Minimum length is \${rule.value} characters\`);
                            }
                            break;
                        case 'max-length':
                            if (value.length > rule.value) {
                                errors.push(rule.message || \`Maximum length is \${rule.value} characters\`);
                            }
                            break;
                        case 'regex':
                            if (!new RegExp(rule.value).test(value)) {
                                errors.push(rule.message || 'Invalid format');
                            }
                            break;
                    }
                }
                
                return {
                    valid: errors.length === 0,
                    message: errors[0] || ''
                };
            }
            
            function showFieldError(fieldId, message) {
                const field = document.getElementById(fieldId);
                const errorDiv = document.getElementById(fieldId + '-error');
                
                if (field && errorDiv) {
                    field.classList.add('error');
                    errorDiv.textContent = message;
                    errorDiv.classList.add('show');
                }
            }
            
            function clearFieldError(fieldId) {
                const field = document.getElementById(fieldId);
                const errorDiv = document.getElementById(fieldId + '-error');
                
                if (field && errorDiv) {
                    field.classList.remove('error');
                    errorDiv.classList.remove('show');
                }
            }
            
            // Add real-time validation
            validationRules.forEach(rule => {
                const field = document.getElementById(rule.id);
                if (field) {
                    field.addEventListener('blur', function() {
                        const result = validateField(rule.id, this.value);
                        if (result.valid) {
                            clearFieldError(rule.id);
                        } else {
                            showFieldError(rule.id, result.message);
                        }
                    });
                    
                    field.addEventListener('input', function() {
                        if (field.classList.contains('error')) {
                            const result = validateField(rule.id, this.value);
                            if (result.valid) {
                                clearFieldError(rule.id);
                            }
                        }
                    });
                }
            });
            
            // Form submission
            form.addEventListener('submit', function(e) {
                e.preventDefault();
                
                let isValid = true;
                const formData = new FormData(form);
                
                // Validate all fields
                validationRules.forEach(rule => {
                    const value = formData.get(rule.id) || '';
                    const result = validateField(rule.id, value);
                    
                    if (result.valid) {
                        clearFieldError(rule.id);
                    } else {
                        showFieldError(rule.id, result.message);
                        isValid = false;
                    }
                });
                
                if (isValid) {
                    // Show success message
                    form.style.display = 'none';
                    document.getElementById('success-message').style.display = 'block';
                    
                    // In a real implementation, you would submit the data to a server
                    console.log('Form submitted successfully:', Object.fromEntries(formData));
                }
            });
        });
    </script>`;
  }

  private generateShareToken(formId: string, accessType: string): string {
    const timestamp = Date.now().toString(36);
    const random = Math.random().toString(36).substring(2);
    const hash = btoa(`${formId}-${accessType}-${timestamp}`).replace(/[+/=]/g, '');
    return `${hash.substring(0, 8)}-${timestamp}-${random}`;
  }

  private storeShareConfig(token: string, config: any): void {
    const key = `form-share-${token}`;
    localStorage.setItem(key, JSON.stringify(config));
  }

  private getShareConfig(token: string): any {
    const key = `form-share-${token}`;
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) : null;
  }

  private removeShareConfig(token: string): boolean {
    const key = `form-share-${token}`;
    const existed = localStorage.getItem(key) !== null;
    localStorage.removeItem(key);
    return existed;
  }

  private getAllShareConfigs(): any[] {
    const configs = [];
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith('form-share-')) {
        const config = localStorage.getItem(key);
        if (config) {
          try {
            configs.push(JSON.parse(config));
          } catch (error) {
            console.warn(`Invalid share config for key ${key}:`, error);
          }
        }
      }
    }
    return configs;
  }

  private escapeHtml(text: string): string {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }
}