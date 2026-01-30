import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { FormSchema, FormElement, ValidationResult } from '../types';
import { FormElementRenderer } from './FormElementRenderer';
import './FormPreview.css';

interface FormPreviewProps {
  form: FormSchema;
  isOpen: boolean;
  onClose: () => void;
  deviceView?: 'desktop' | 'tablet' | 'mobile';
}

type DeviceView = 'desktop' | 'tablet' | 'mobile';

export function FormPreview({ form, isOpen, onClose, deviceView = 'desktop' }: FormPreviewProps) {
  const { t } = useTranslation();
  const [currentDeviceView, setCurrentDeviceView] = useState<DeviceView>(deviceView);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [validationErrors, setValidationErrors] = useState<Record<string, string[]>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // Focus management for accessibility
  useEffect(() => {
    if (isOpen) {
      previousFocusRef.current = document.activeElement as HTMLElement;
      modalRef.current?.focus();
    } else {
      previousFocusRef.current?.focus();
    }
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = 'unset';
    };
  }, [isOpen, onClose]);

  const validateElement = (element: FormElement, value: any): ValidationResult => {
    const errors: string[] = [];

    for (const rule of element.validation) {
      switch (rule.type) {
        case 'required':
          if (!value || (typeof value === 'string' && value.trim() === '')) {
            errors.push(rule.message || t('formEditor.validation.messages.required'));
          }
          break;
        case 'email':
          if (value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
            errors.push(rule.message || t('formEditor.validation.messages.email'));
          }
          break;
        case 'phone':
          if (value && !/^[\+]?[1-9][\d]{0,15}$/.test(value.replace(/[\s\-\(\)]/g, ''))) {
            errors.push(rule.message || t('formEditor.validation.messages.phone'));
          }
          break;
        case 'url':
          if (value && !/^https?:\/\/.+\..+/.test(value)) {
            errors.push(rule.message || t('formEditor.validation.messages.url'));
          }
          break;
        case 'min-length':
          if (value && value.length < (rule.value as number)) {
            errors.push(rule.message || t('formEditor.validation.messages.minLength', { value: rule.value }));
          }
          break;
        case 'max-length':
          if (value && value.length > (rule.value as number)) {
            errors.push(rule.message || t('formEditor.validation.messages.maxLength', { value: rule.value }));
          }
          break;
        case 'min-value':
          if (value && Number(value) < (rule.value as number)) {
            errors.push(rule.message || t('formEditor.validation.messages.minValue', { value: rule.value }));
          }
          break;
        case 'max-value':
          if (value && Number(value) > (rule.value as number)) {
            errors.push(rule.message || t('formEditor.validation.messages.maxValue', { value: rule.value }));
          }
          break;
        case 'regex':
          if (value && rule.value && !new RegExp(rule.value as string).test(value)) {
            errors.push(rule.message || t('formEditor.validation.messages.regex'));
          }
          break;
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  };

  const handleInputChange = (elementId: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [elementId]: value,
    }));

    // Clear validation errors for this field
    if (validationErrors[elementId]) {
      setValidationErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[elementId];
        return newErrors;
      });
    }

    // Validate on blur if enabled
    if (form.settings.validation.validateOnBlur) {
      const element = form.elements.find(el => el.id === elementId);
      if (element) {
        const validation = validateElement(element, value);
        if (!validation.isValid) {
          setValidationErrors(prev => ({
            ...prev,
            [elementId]: validation.errors,
          }));
        }
      }
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);

    // Validate all elements
    const newErrors: Record<string, string[]> = {};
    let hasErrors = false;

    for (const element of form.elements) {
      if (element.type === 'button') continue; // Skip button elements
      
      const value = formData[element.id];
      const validation = validateElement(element, value);
      
      if (!validation.isValid) {
        newErrors[element.id] = validation.errors;
        hasErrors = true;
      }
    }

    setValidationErrors(newErrors);

    if (hasErrors && form.settings.validation.validateOnSubmit) {
      setIsSubmitting(false);
      return;
    }

    // Simulate form submission
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    setIsSubmitting(false);
    setShowSuccessMessage(true);
    
    // Hide success message after 3 seconds
    setTimeout(() => {
      setShowSuccessMessage(false);
      setFormData({});
      setValidationErrors({});
    }, 3000);
  };

  const renderFormElement = (element: FormElement) => {
    const value = formData[element.id] || '';
    const errors = validationErrors[element.id] || [];
    const hasError = errors.length > 0;

    const commonProps = {
      id: element.id,
      name: element.id,
      required: element.required,
      placeholder: element.placeholder,
      'aria-label': element.label,
      'aria-invalid': hasError,
      'aria-describedby': hasError ? `${element.id}-error` : undefined,
      className: `form-element-input ${element.styling.width} ${hasError ? 'error' : ''}`,
      style: {
        borderColor: hasError ? 'var(--error-color)' : (element.properties.color ? `${element.properties.color}33` : undefined),
        '--focus-color': element.properties.color || 'var(--focus-ring)',
      } as React.CSSProperties,
    };

    switch (element.type) {
      case 'text-field':
        return (
          <input
            type="text"
            {...commonProps}
            value={value}
            onChange={(e) => handleInputChange(element.id, e.target.value)}
          />
        );

      case 'text-area':
        return (
          <textarea
            {...commonProps}
            rows={element.properties.rows || 3}
            value={value}
            onChange={(e) => handleInputChange(element.id, e.target.value)}
          />
        );

      case 'select':
        return (
          <select
            {...commonProps}
            value={value}
            onChange={(e) => handleInputChange(element.id, e.target.value)}
          >
            {!element.required && (
              <option value="">{t('formEditor.selectPlaceholder')}</option>
            )}
            {element.options?.map((option, idx) => (
              <option key={idx} value={option}>
                {option}
              </option>
            ))}
          </select>
        );

      case 'single-choice':
        return (
          <div className="radio-group">
            {element.options?.map((option, idx) => (
              <label key={idx} className="radio-option">
                <input
                  type="radio"
                  name={element.id}
                  value={option}
                  checked={value === option}
                  required={element.required}
                  onChange={(e) => handleInputChange(element.id, e.target.value)}
                  style={{ accentColor: element.properties.color || 'var(--accent-color)' }}
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
        );

      case 'multiple-choice':
        return (
          <div className="checkbox-group">
            {element.options?.map((option, idx) => (
              <label key={idx} className="checkbox-option">
                <input
                  type="checkbox"
                  name={`${element.id}[]`}
                  value={option}
                  checked={Array.isArray(value) ? value.includes(option) : false}
                  onChange={(e) => {
                    const currentValues = Array.isArray(value) ? value : [];
                    const newValues = e.target.checked
                      ? [...currentValues, option]
                      : currentValues.filter(v => v !== option);
                    handleInputChange(element.id, newValues);
                  }}
                  style={{ accentColor: element.properties.color || 'var(--accent-color)' }}
                />
                <span>{option}</span>
              </label>
            ))}
          </div>
        );

      case 'date':
        return (
          <input
            type="date"
            {...commonProps}
            value={value}
            onChange={(e) => handleInputChange(element.id, e.target.value)}
          />
        );

      case 'file':
        return (
          <input
            type="file"
            {...commonProps}
            accept={element.properties.acceptedTypes || '*'}
            multiple={element.properties.multiple || false}
            onChange={(e) => handleInputChange(element.id, e.target.files)}
          />
        );

      case 'button':
        return (
          <button
            type={element.properties.buttonType || 'button'}
            className="form-button"
            style={{
              backgroundColor: element.properties.color || 'var(--accent-color)',
              borderColor: element.properties.color || 'var(--accent-color)',
            }}
          >
            {element.label}
          </button>
        );

      default:
        return (
          <input
            type="text"
            {...commonProps}
            value={value}
            onChange={(e) => handleInputChange(element.id, e.target.value)}
          />
        );
    }
  };

  if (!isOpen) return null;

  return (
    <div className="form-preview-overlay" onClick={onClose}>
      <div
        ref={modalRef}
        className={`form-preview-modal ${currentDeviceView}`}
        onClick={(e) => e.stopPropagation()}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="preview-title"
      >
        {/* Modal Header */}
        <div className="preview-header">
          <div className="preview-title-section">
            <h2 id="preview-title">{t('formEditor.preview')}: {form.name}</h2>
            <span className="preview-subtitle">
              {t('formEditor.formPreview')} - {currentDeviceView}
            </span>
          </div>

          <div className="preview-controls">
            {/* Device View Toggle */}
            <div className="device-toggle">
              <button
                className={`device-btn ${currentDeviceView === 'desktop' ? 'active' : ''}`}
                onClick={() => setCurrentDeviceView('desktop')}
                aria-label={t('formEditor.desktopView')}
                title={t('formEditor.desktopView')}
              >
                🖥️
              </button>
              <button
                className={`device-btn ${currentDeviceView === 'tablet' ? 'active' : ''}`}
                onClick={() => setCurrentDeviceView('tablet')}
                aria-label={t('formEditor.tabletView')}
                title={t('formEditor.tabletView')}
              >
                📱
              </button>
              <button
                className={`device-btn ${currentDeviceView === 'mobile' ? 'active' : ''}`}
                onClick={() => setCurrentDeviceView('mobile')}
                aria-label={t('formEditor.mobileView')}
                title={t('formEditor.mobileView')}
              >
                📱
              </button>
            </div>

            <button
              className="close-btn"
              onClick={onClose}
              aria-label={t('common.cancel')}
              title={t('formEditor.exitPreview')}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Modal Content */}
        <div className="preview-content">
          <div className={`preview-viewport ${currentDeviceView}`}>
            <form onSubmit={handleSubmit} className="preview-form">
              {form.description && (
                <div className="form-description">
                  <p>{form.description}</p>
                </div>
              )}

              {showSuccessMessage && (
                <div className="success-message" role="alert">
                  <div className="success-icon">✓</div>
                  <p>{form.settings.successMessage}</p>
                </div>
              )}

              {!showSuccessMessage && (
                <>
                  <div className="form-elements">
                    {form.elements.map((element) => {
                      if (element.type === 'button') return null; // Skip button elements in form body
                      
                      const errors = validationErrors[element.id] || [];
                      const hasError = errors.length > 0;

                      return (
                        <div
                          key={element.id}
                          className={`form-element-wrapper ${element.styling.width}`}
                          style={{
                            textAlign: element.styling.alignment as 'left' | 'center' | 'right',
                            marginBottom: element.styling.spacing === 'compact' ? '0.5rem' : 
                                         element.styling.spacing === 'spacious' ? '2rem' : '1rem',
                          }}
                        >
                          <div className="form-element">
                            {element.label && (
                              <label htmlFor={element.id} className="form-element-label">
                                {element.label}
                                {element.required && <span className="required-indicator">*</span>}
                              </label>
                            )}

                            <div className="form-element-input-wrapper">
                              {renderFormElement(element)}
                              
                              {/* Validation indicators */}
                              {element.validation.length > 0 && (
                                <div className="validation-indicators">
                                  {element.validation.map((rule, idx) => (
                                    <div key={idx} className={`validation-indicator ${rule.type}`}>
                                      <span className="indicator-icon">
                                        {rule.type === 'required' && '●'}
                                        {rule.type === 'email' && '@'}
                                        {rule.type === 'phone' && '📞'}
                                        {rule.type === 'url' && '🔗'}
                                        {['min-length', 'max-length'].includes(rule.type) && '📏'}
                                        {['min-value', 'max-value'].includes(rule.type) && '#'}
                                        {rule.type === 'regex' && '.*'}
                                      </span>
                                      <span className="indicator-text">
                                        {rule.type === 'required' && t('formEditor.validation.indicators.required')}
                                        {rule.type === 'email' && t('formEditor.validation.indicators.email')}
                                        {rule.type === 'phone' && t('formEditor.validation.indicators.phone')}
                                        {rule.type === 'url' && t('formEditor.validation.indicators.url')}
                                        {rule.type === 'min-length' && t('formEditor.validation.indicators.minLength', { value: rule.value })}
                                        {rule.type === 'max-length' && t('formEditor.validation.indicators.maxLength', { value: rule.value })}
                                        {rule.type === 'min-value' && t('formEditor.validation.indicators.minValue', { value: rule.value })}
                                        {rule.type === 'max-value' && t('formEditor.validation.indicators.maxValue', { value: rule.value })}
                                        {rule.type === 'regex' && t('formEditor.validation.indicators.regex')}
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </div>

                            {/* Error messages */}
                            {hasError && form.settings.validation.showErrorsInline && (
                              <div className="validation-errors" id={`${element.id}-error`} role="alert">
                                {errors.map((error, idx) => (
                                  <div key={idx} className="validation-error">
                                    {error}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="form-actions">
                    <button
                      type="submit"
                      className="submit-btn primary-btn"
                      disabled={isSubmitting}
                      style={{
                        backgroundColor: form.settings.styling.primaryColor,
                        borderColor: form.settings.styling.primaryColor,
                      }}
                    >
                      {isSubmitting ? t('common.loading') : form.settings.submitButtonText}
                    </button>
                  </div>
                </>
              )}
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}