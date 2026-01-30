import { useState, useEffect, useCallback, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { FormElement, ValidationRule } from '../types';
import { accessibilityService, a11yUtils } from '../services/AccessibilityService';
import './PropertyPanel.css';

interface PropertyPanelProps {
  element: FormElement | null;
  onPropertyChange: (property: string, value: any) => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

interface PropertyValidationError {
  field: string;
  message: string;
}

export function PropertyPanel({ element, onPropertyChange, isCollapsed = false, onToggleCollapse }: PropertyPanelProps) {
  const { t } = useTranslation();
  const [expandedSections, setExpandedSections] = useState<Set<string>>(
    new Set(['general', 'styling'])
  );
  const [validationErrors, setValidationErrors] = useState<PropertyValidationError[]>([]);
  const [pendingChanges, setPendingChanges] = useState<Record<string, any>>({});
  const panelRef = useRef<HTMLDivElement>(null);
  const panelId = useRef(a11yUtils.generateId('property-panel'));
  const errorAnnouncementRef = useRef<string>('');

  // Debounced property change handler for real-time updates
  const debouncedPropertyChange = useCallback(
    debounce((property: string, value: any) => {
      // Validate the property value before applying
      const validationError = validatePropertyValue(property, value);
      if (validationError) {
        setValidationErrors(prev => [
          ...prev.filter(err => err.field !== property),
          { field: property, message: validationError }
        ]);
        
        // Announce validation error
        const errorMessage = t('formEditor.accessibility.propertyValidationError', {
          property: t(`formEditor.properties.${property}`),
          error: validationError
        });
        
        if (errorAnnouncementRef.current !== errorMessage) {
          accessibilityService.announceToScreenReader(errorMessage, 'assertive');
          errorAnnouncementRef.current = errorMessage;
        }
        
        return;
      }

      // Clear any existing validation errors for this field
      setValidationErrors(prev => prev.filter(err => err.field !== property));
      
      // Apply the change immediately
      onPropertyChange(property, value);
      
      // Clear from pending changes
      setPendingChanges(prev => {
        const updated = { ...prev };
        delete updated[property];
        return updated;
      });
      
      // Announce successful property change
      accessibilityService.announceToScreenReader(
        t('formEditor.accessibility.propertyUpdated', {
          property: t(`formEditor.properties.${property}`)
        }),
        'polite'
      );
      
      errorAnnouncementRef.current = '';
    }, 300),
    [onPropertyChange, t]
  );

  // Immediate property change handler for instant feedback
  const handlePropertyChange = useCallback((property: string, value: any) => {
    // Store in pending changes for immediate UI feedback
    setPendingChanges(prev => ({ ...prev, [property]: value }));
    
    // Trigger debounced update
    debouncedPropertyChange(property, value);
  }, [debouncedPropertyChange]);

  // Property validation function
  const validatePropertyValue = useCallback((property: string, value: any): string | null => {
    switch (property) {
      case 'label':
        if (!value || value.trim().length === 0) {
          return t('formEditor.validation.errors.labelRequired');
        }
        if (value.length > 100) {
          return t('formEditor.validation.errors.labelTooLong');
        }
        break;
      
      case 'placeholder':
        if (value && value.length > 200) {
          return t('formEditor.validation.errors.placeholderTooLong');
        }
        break;
      
      case 'options':
        if (Array.isArray(value)) {
          if (value.length === 0) {
            return t('formEditor.validation.errors.optionsRequired');
          }
          if (value.some(option => !option || option.trim().length === 0)) {
            return t('formEditor.validation.errors.emptyOption');
          }
          if (new Set(value).size !== value.length) {
            return t('formEditor.validation.errors.duplicateOptions');
          }
        }
        break;
      
      case 'validation':
        if (Array.isArray(value)) {
          for (const rule of value) {
            if (['min-length', 'max-length', 'min-value', 'max-value'].includes(rule.type)) {
              if (rule.value === undefined || rule.value < 0) {
                return t('formEditor.validation.errors.invalidRuleValue');
              }
            }
            if (rule.type === 'regex' && rule.value) {
              try {
                new RegExp(rule.value);
              } catch {
                return t('formEditor.validation.errors.invalidRegex');
              }
            }
          }
        }
        break;
    }
    return null;
  }, [t]);

  // Get current property value (from pending changes or element)
  const getCurrentValue = useCallback((property: string) => {
    if (property in pendingChanges) {
      return pendingChanges[property];
    }
    if (!element) return undefined;
    
    // Handle nested properties
    if (property.includes('.')) {
      const [parent, child] = property.split('.');
      return (element as any)[parent]?.[child];
    }
    
    return (element as any)[property];
  }, [element, pendingChanges]);

  // Get validation error for a field
  const getValidationError = useCallback((field: string) => {
    return validationErrors.find(err => err.field === field)?.message;
  }, [validationErrors]);

  // Clear validation errors when element changes
  useEffect(() => {
    setValidationErrors([]);
    setPendingChanges({});
  }, [element?.id]);

  // Debounce utility function
  function debounce<T extends (...args: any[]) => any>(func: T, wait: number): T {
    let timeout: NodeJS.Timeout;
    return ((...args: any[]) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => func(...args), wait);
    }) as T;
  }

  if (isCollapsed) {
    return (
      <div className="property-panel collapsed" role="complementary" aria-label={t('formEditor.accessibility.propertiesPanel')}>
        <button 
          className="expand-btn"
          onClick={onToggleCollapse}
          aria-label={t('formEditor.accessibility.expandProperties')}
          title={t('formEditor.expandProperties')}
        >
          ←
        </button>
      </div>
    );
  }

  if (!element) {
    return (
      <div 
        className="property-panel" 
        role="complementary" 
        aria-label={t('formEditor.accessibility.propertiesPanel')}
        ref={panelRef}
      >
        <div className="no-selection" role="status">
          <div className="no-selection-icon" aria-hidden="true">🎯</div>
          <h3>{t('formEditor.noElementSelected')}</h3>
          <p>{t('formEditor.selectElementToEdit')}</p>
          <div className="selection-instructions">
            <p>{t('formEditor.accessibility.selectionInstructions')}</p>
          </div>
        </div>
      </div>
    );
  }

  const toggleSection = (sectionName: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(sectionName)) {
      newExpanded.delete(sectionName);
    } else {
      newExpanded.add(sectionName);
    }
    setExpandedSections(newExpanded);
    
    // Announce section state change
    const isExpanded = newExpanded.has(sectionName);
    accessibilityService.announceToScreenReader(
      t('formEditor.accessibility.sectionToggled', {
        section: t(`formEditor.sections.${sectionName}`),
        state: isExpanded ? t('common.expanded') : t('common.collapsed')
      }),
      'polite'
    );
  };

  const handleValidationChange = (index: number, field: keyof ValidationRule, value: any) => {
    const currentValidation = getCurrentValue('validation') || element?.validation || [];
    const newValidation = [...currentValidation];
    newValidation[index] = { ...newValidation[index], [field]: value };
    handlePropertyChange('validation', newValidation);
  };

  const addValidationRule = (ruleType?: ValidationRule['type']) => {
    const type = ruleType || 'required';
    const defaultMessages = {
      required: t('formEditor.validation.messages.required'),
      email: t('formEditor.validation.messages.email'),
      phone: t('formEditor.validation.messages.phone'),
      url: t('formEditor.validation.messages.url'),
      'min-length': t('formEditor.validation.messages.minLength'),
      'max-length': t('formEditor.validation.messages.maxLength'),
      'min-value': t('formEditor.validation.messages.minValue'),
      'max-value': t('formEditor.validation.messages.maxValue'),
      regex: t('formEditor.validation.messages.regex'),
    };

    const newRule: ValidationRule = {
      type,
      message: defaultMessages[type] || t('formEditor.validation.defaultMessage'),
      ...(type === 'min-length' && { value: 1 }),
      ...(type === 'max-length' && { value: 100 }),
      ...(type === 'min-value' && { value: 0 }),
      ...(type === 'max-value' && { value: 100 }),
      ...(type === 'regex' && { value: '' }),
    };
    
    const currentValidation = getCurrentValue('validation') || element?.validation || [];
    handlePropertyChange('validation', [...currentValidation, newRule]);
  };

  const removeValidationRule = (index: number) => {
    const currentValidation = getCurrentValue('validation') || element?.validation || [];
    const newValidation = currentValidation.filter((_: any, i: number) => i !== index);
    handlePropertyChange('validation', newValidation);
  };

  const handleOptionsChange = (options: string[]) => {
    handlePropertyChange('options', options);
  };

  const addOption = () => {
    const currentOptions = getCurrentValue('options') || element?.options || [];
    const newOption = t('formEditor.newOption', { number: currentOptions.length + 1 });
    handleOptionsChange([...currentOptions, newOption]);
  };

  const updateOption = (index: number, value: string) => {
    const currentOptions = getCurrentValue('options') || element?.options || [];
    const newOptions = [...currentOptions];
    newOptions[index] = value;
    handleOptionsChange(newOptions);
  };

  const removeOption = (index: number) => {
    const currentOptions = getCurrentValue('options') || element?.options || [];
    const newOptions = currentOptions.filter((_: any, i: number) => i !== index);
    handleOptionsChange(newOptions);
  };

  return (
    <div 
      className="property-panel" 
      role="complementary" 
      aria-label={t('formEditor.accessibility.propertiesPanel')}
      ref={panelRef}
    >
      <div className="property-header">
        <div className="header-content">
          <h3 id={`${panelId.current}-heading`}>{t('formEditor.properties')}</h3>
          <div 
            className="element-type-badge"
            role="status"
            aria-label={t('formEditor.accessibility.selectedElementType', {
              type: t(`formEditor.elements.${element.type}.label`)
            })}
          >
            {t(`formEditor.elements.${element.type}.label`)}
          </div>
        </div>
        {onToggleCollapse && (
          <button 
            className="collapse-btn"
            onClick={onToggleCollapse}
            aria-label={t('formEditor.accessibility.collapseProperties')}
            title={t('formEditor.collapseProperties')}
          >
            →
          </button>
        )}
      </div>

      <div 
        className="property-sections" 
        role="tablist" 
        aria-labelledby={`${panelId.current}-heading`}
      >
        {/* General Properties */}
        <div className="property-section" role="tabpanel">
          <button
            className="section-header"
            onClick={() => toggleSection('general')}
            aria-expanded={expandedSections.has('general')}
            aria-controls={`${panelId.current}-general-content`}
            id={`${panelId.current}-general-header`}
            role="tab"
          >
            <span>{t('formEditor.sections.general')}</span>
            <span className="section-toggle" aria-hidden="true">
              {expandedSections.has('general') ? '▼' : '▶'}
            </span>
          </button>

          {expandedSections.has('general') && (
            <div 
              className="section-content"
              id={`${panelId.current}-general-content`}
              role="tabpanel"
              aria-labelledby={`${panelId.current}-general-header`}
            >
              <div className="property-field">
                <label htmlFor={`${panelId.current}-label`}>
                  {t('formEditor.properties.label')}
                  <span className="required-indicator" aria-label={t('common.required')}>*</span>
                </label>
                <input
                  id={`${panelId.current}-label`}
                  type="text"
                  value={getCurrentValue('label') ?? ''}
                  onChange={(e) => handlePropertyChange('label', e.target.value)}
                  className={`property-input ${getValidationError('label') ? 'error' : ''}`}
                  aria-describedby={getValidationError('label') ? `${panelId.current}-label-error` : `${panelId.current}-label-help`}
                  aria-invalid={!!getValidationError('label')}
                  required
                />
                <div id={`${panelId.current}-label-help`} className="visually-hidden">
                  {t('formEditor.accessibility.labelHelp')}
                </div>
                {getValidationError('label') && (
                  <div 
                    id={`${panelId.current}-label-error`}
                    className="property-error" 
                    role="alert"
                    aria-live="polite"
                  >
                    {getValidationError('label')}
                  </div>
                )}
              </div>

              {element.type !== 'button' && (
                <div className="property-field">
                  <label htmlFor={`${panelId.current}-placeholder`}>
                    {t('formEditor.properties.placeholder')}
                  </label>
                  <input
                    id={`${panelId.current}-placeholder`}
                    type="text"
                    value={getCurrentValue('placeholder') ?? ''}
                    onChange={(e) => handlePropertyChange('placeholder', e.target.value)}
                    className={`property-input ${getValidationError('placeholder') ? 'error' : ''}`}
                    aria-describedby={getValidationError('placeholder') ? `${panelId.current}-placeholder-error` : `${panelId.current}-placeholder-help`}
                    aria-invalid={!!getValidationError('placeholder')}
                  />
                  <div id={`${panelId.current}-placeholder-help`} className="visually-hidden">
                    {t('formEditor.accessibility.placeholderHelp')}
                  </div>
                  {getValidationError('placeholder') && (
                    <div 
                      id={`${panelId.current}-placeholder-error`}
                      className="property-error" 
                      role="alert"
                      aria-live="polite"
                    >
                      {getValidationError('placeholder')}
                    </div>
                  )}
                </div>
              )}

              <div className="property-field">
                <label className="checkbox-label">
                  <input
                    id={`${panelId.current}-required`}
                    type="checkbox"
                    checked={getCurrentValue('required') ?? false}
                    onChange={(e) => handlePropertyChange('required', e.target.checked)}
                    aria-describedby={`${panelId.current}-required-help`}
                  />
                  <span>{t('formEditor.properties.required')}</span>
                </label>
                <div id={`${panelId.current}-required-help`} className="visually-hidden">
                  {t('formEditor.accessibility.requiredHelp')}
                </div>
              </div>

              {/* Options for choice elements */}
              {(['single-choice', 'multiple-choice', 'select'].includes(element.type)) && (
                <fieldset className="property-field">
                  <legend>{t('formEditor.properties.options')}</legend>
                  <div 
                    className="options-list"
                    role="list"
                    aria-label={t('formEditor.accessibility.optionsList')}
                  >
                    {(getCurrentValue('options') || []).map((option: string, index: number) => (
                      <div key={index} className="option-item" role="listitem">
                        <label htmlFor={`${panelId.current}-option-${index}`} className="visually-hidden">
                          {t('formEditor.accessibility.optionLabel', { number: index + 1 })}
                        </label>
                        <input
                          id={`${panelId.current}-option-${index}`}
                          type="text"
                          value={option}
                          onChange={(e) => updateOption(index, e.target.value)}
                          className="option-input"
                          aria-describedby={`${panelId.current}-option-${index}-help`}
                        />
                        <div id={`${panelId.current}-option-${index}-help`} className="visually-hidden">
                          {t('formEditor.accessibility.optionHelp', { number: index + 1 })}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeOption(index)}
                          className="remove-option-btn"
                          aria-label={t('formEditor.accessibility.removeOption', { number: index + 1 })}
                          title={t('formEditor.removeOption')}
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    <button
                      type="button"
                      onClick={addOption}
                      className="add-option-btn"
                      aria-describedby={`${panelId.current}-add-option-help`}
                    >
                      {t('formEditor.addOption')}
                    </button>
                    <div id={`${panelId.current}-add-option-help`} className="visually-hidden">
                      {t('formEditor.accessibility.addOptionHelp')}
                    </div>
                  </div>
                  {getValidationError('options') && (
                    <div className="property-error" role="alert" aria-live="polite">
                      {getValidationError('options')}
                    </div>
                  )}
                </fieldset>
              )}
            </div>
          )}
        </div>

        {/* Styling Properties */}
        <div className="property-section">
          <button
            className="section-header"
            onClick={() => toggleSection('styling')}
            aria-expanded={expandedSections.has('styling')}
          >
            <span>{t('formEditor.sections.styling')}</span>
            <span className="section-toggle">
              {expandedSections.has('styling') ? '▼' : '▶'}
            </span>
          </button>

          {expandedSections.has('styling') && (
            <div className="section-content">
              <div className="property-field">
                <label htmlFor="element-width">{t('formEditor.properties.width')}</label>
                <select
                  id="element-width"
                  value={getCurrentValue('styling')?.width ?? element.styling.width}
                  onChange={(e) => handlePropertyChange('styling', {
                    ...element.styling,
                    width: e.target.value
                  })}
                  className="property-select"
                >
                  <option value="full">{t('formEditor.width.full')}</option>
                  <option value="half">{t('formEditor.width.half')}</option>
                  <option value="third">{t('formEditor.width.third')}</option>
                </select>
              </div>

              <div className="property-field">
                <label htmlFor="element-alignment">{t('formEditor.properties.alignment')}</label>
                <select
                  id="element-alignment"
                  value={getCurrentValue('styling')?.alignment ?? element.styling.alignment}
                  onChange={(e) => handlePropertyChange('styling', {
                    ...element.styling,
                    alignment: e.target.value
                  })}
                  className="property-select"
                >
                  <option value="left">{t('formEditor.alignment.left')}</option>
                  <option value="center">{t('formEditor.alignment.center')}</option>
                  <option value="right">{t('formEditor.alignment.right')}</option>
                </select>
              </div>

              <div className="property-field">
                <label htmlFor="element-spacing">{t('formEditor.properties.spacing')}</label>
                <select
                  id="element-spacing"
                  value={getCurrentValue('styling')?.spacing ?? element.styling.spacing}
                  onChange={(e) => handlePropertyChange('styling', {
                    ...element.styling,
                    spacing: e.target.value
                  })}
                  className="property-select"
                >
                  <option value="compact">{t('formEditor.spacing.compact')}</option>
                  <option value="normal">{t('formEditor.spacing.normal')}</option>
                  <option value="spacious">{t('formEditor.spacing.spacious')}</option>
                </select>
              </div>

              {/* Color picker for primary color */}
              <div className="property-field">
                <label htmlFor="element-color">{t('formEditor.properties.color')}</label>
                <div className="color-input-group">
                  <input
                    id="element-color"
                    type="color"
                    value={getCurrentValue('properties')?.color ?? element.properties.color ?? '#007bff'}
                    onChange={(e) => handlePropertyChange('properties', {
                      ...element.properties,
                      color: e.target.value
                    })}
                    className="color-input"
                  />
                  <input
                    type="text"
                    value={getCurrentValue('properties')?.color ?? element.properties.color ?? '#007bff'}
                    onChange={(e) => handlePropertyChange('properties', {
                      ...element.properties,
                      color: e.target.value
                    })}
                    className="color-text-input"
                    placeholder="#007bff"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Validation Properties */}
        <div className="property-section">
          <button
            className="section-header"
            onClick={() => toggleSection('validation')}
            aria-expanded={expandedSections.has('validation')}
          >
            <span>{t('formEditor.sections.validation')}</span>
            <span className="section-toggle">
              {expandedSections.has('validation') ? '▼' : '▶'}
            </span>
          </button>

          {expandedSections.has('validation') && (
            <div className="section-content">
              {/* Quick validation patterns */}
              <div className="validation-patterns">
                <label className="patterns-label">{t('formEditor.validation.quickPatterns')}</label>
                <div className="pattern-buttons">
                  <button
                    type="button"
                    onClick={() => addValidationRule('required')}
                    className="pattern-btn"
                    disabled={(getCurrentValue('validation') || []).some((rule: ValidationRule) => rule.type === 'required')}
                  >
                    {t('formEditor.validation.required')}
                  </button>
                  <button
                    type="button"
                    onClick={() => addValidationRule('email')}
                    className="pattern-btn"
                    disabled={(getCurrentValue('validation') || []).some((rule: ValidationRule) => rule.type === 'email')}
                  >
                    {t('formEditor.validation.email')}
                  </button>
                  <button
                    type="button"
                    onClick={() => addValidationRule('phone')}
                    className="pattern-btn"
                    disabled={(getCurrentValue('validation') || []).some((rule: ValidationRule) => rule.type === 'phone')}
                  >
                    {t('formEditor.validation.phone')}
                  </button>
                  <button
                    type="button"
                    onClick={() => addValidationRule('url')}
                    className="pattern-btn"
                    disabled={(getCurrentValue('validation') || []).some((rule: ValidationRule) => rule.type === 'url')}
                  >
                    {t('formEditor.validation.url')}
                  </button>
                </div>
              </div>

              <div className="validation-rules">
                {(getCurrentValue('validation') || []).map((rule: ValidationRule, index: number) => (
                  <div key={index} className="validation-rule">
                    <div className="rule-header">
                      <select
                        value={rule.type}
                        onChange={(e) => handleValidationChange(index, 'type', e.target.value)}
                        className="rule-type-select"
                      >
                        <option value="required">{t('formEditor.validation.required')}</option>
                        <option value="email">{t('formEditor.validation.email')}</option>
                        <option value="phone">{t('formEditor.validation.phone')}</option>
                        <option value="url">{t('formEditor.validation.url')}</option>
                        <option value="min-length">{t('formEditor.validation.minLength')}</option>
                        <option value="max-length">{t('formEditor.validation.maxLength')}</option>
                        <option value="min-value">{t('formEditor.validation.minValue')}</option>
                        <option value="max-value">{t('formEditor.validation.maxValue')}</option>
                        <option value="regex">{t('formEditor.validation.regex')}</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => removeValidationRule(index)}
                        className="remove-rule-btn"
                        aria-label={t('formEditor.removeValidationRule')}
                      >
                        ×
                      </button>
                    </div>

                    {(['min-length', 'max-length', 'min-value', 'max-value'].includes(rule.type)) && (
                      <div className="rule-value-field">
                        <label className="rule-value-label">
                          {t(`formEditor.validation.${rule.type}Label`)}
                        </label>
                        <input
                          type="number"
                          value={rule.value || ''}
                          onChange={(e) => handleValidationChange(index, 'value', parseInt(e.target.value) || 0)}
                          placeholder={t(`formEditor.validation.${rule.type}Placeholder`)}
                          className="rule-value-input"
                          min="0"
                        />
                      </div>
                    )}

                    {rule.type === 'regex' && (
                      <div className="rule-value-field">
                        <label className="rule-value-label">
                          {t('formEditor.validation.regexLabel')}
                        </label>
                        <input
                          type="text"
                          value={rule.value || ''}
                          onChange={(e) => handleValidationChange(index, 'value', e.target.value)}
                          placeholder={t('formEditor.validation.regexPlaceholder')}
                          className="rule-value-input"
                        />
                        <div className="regex-examples">
                          <small>{t('formEditor.validation.regexExamples')}</small>
                        </div>
                      </div>
                    )}

                    <div className="rule-message-field">
                      <label className="rule-message-label">
                        {t('formEditor.validation.customMessage')}
                      </label>
                      <input
                        type="text"
                        value={rule.message}
                        onChange={(e) => handleValidationChange(index, 'message', e.target.value)}
                        placeholder={t('formEditor.validation.messagePlaceholder')}
                        className="rule-message-input"
                      />
                    </div>
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => addValidationRule()}
                  className="add-validation-btn"
                >
                  {t('formEditor.addValidationRule')}
                </button>
                
                {getValidationError('validation') && (
                  <div className="property-error">{getValidationError('validation')}</div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}