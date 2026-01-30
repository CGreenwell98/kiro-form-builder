import { useRef, useMemo } from 'react';
import { useDrag, useDrop } from 'react-dnd';
import { useTranslation } from 'react-i18next';
import { FormElement, FormSettings } from '../types';
import './FormElementRenderer.css';

interface FormElementRendererProps {
  element: FormElement;
  index: number;
  isSelected: boolean;
  previewMode: boolean;
  onSelect: (elementId: string, event: React.MouseEvent) => void;
  onMove: (elementId: string, newIndex: number) => void;
  onDelete: (elementId: string) => void;
  onElementAdd: (elementType: string, index: number) => void;
  formData?: Record<string, any>;
  validationErrors?: Record<string, string[]>;
  onInputChange?: (elementId: string, value: any) => void;
  formSettings?: FormSettings;
}

export function FormElementRenderer({
  element,
  index,
  isSelected,
  previewMode,
  onSelect,
  onMove,
  onDelete,
  onElementAdd,
  formData,
  validationErrors,
  onInputChange,
  formSettings,
}: FormElementRendererProps) {
  const { t } = useTranslation();
  const ref = useRef<HTMLDivElement>(null);

  const [{ isDragging }, drag] = useDrag(() => ({
    type: 'form-element-move',
    item: { elementId: element.id, index },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
  }));

  const [{ isOver }, drop] = useDrop(() => ({
    accept: ['form-element', 'form-element-move'],
    drop: (item: any, monitor) => {
      if (!monitor.didDrop()) {
        if (item.elementType) {
          // New element from library
          onElementAdd(item.elementType, index);
        } else if (item.elementId && item.elementId !== element.id) {
          // Moving existing element
          onMove(item.elementId, index);
        }
      }
    },
    collect: (monitor) => ({
      isOver: monitor.isOver({ shallow: true }),
    }),
  }));

  // Combine drag and drop refs
  drag(drop(ref));

  // Memoize element styles for performance
  const elementStyles = useMemo(() => ({
    textAlign: element.styling.alignment as 'left' | 'center' | 'right',
    marginBottom: element.styling.spacing === 'compact' ? '0.5rem' : 
                 element.styling.spacing === 'spacious' ? '2rem' : '1rem',
    '--element-color': element.properties.color || '#007bff',
  } as React.CSSProperties), [element.styling, element.properties.color]);

  // Memoize common input props for performance
  const commonProps = useMemo(() => ({
    id: element.id,
    name: element.id,
    required: element.required,
    placeholder: element.placeholder,
    'aria-label': element.label,
    className: `form-element-input ${element.styling.width}`,
    style: {
      borderColor: element.properties.color ? `${element.properties.color}33` : undefined,
      '--focus-color': element.properties.color || '#007bff',
    } as React.CSSProperties,
  }), [element.id, element.required, element.placeholder, element.label, element.styling.width, element.properties.color]);

  const renderFormElement = () => {
    const value = formData?.[element.id] || '';
    const errors = validationErrors?.[element.id] || [];
    const hasError = errors.length > 0;

    const inputProps = {
      ...commonProps,
      'aria-invalid': hasError,
      'aria-describedby': hasError ? `${element.id}-error` : undefined,
      className: `${commonProps.className} ${hasError ? 'error' : ''}`,
      style: {
        ...commonProps.style,
        borderColor: hasError ? 'var(--error-color)' : (element.properties.color ? `${element.properties.color}33` : undefined),
      },
    };

    switch (element.type) {
      case 'text-field':
        return (
          <input
            type="text"
            {...inputProps}
            value={previewMode ? value : undefined}
            defaultValue={!previewMode ? (element.properties.defaultValue || '') : undefined}
            onChange={previewMode ? (e) => onInputChange?.(element.id, e.target.value) : undefined}
          />
        );

      case 'text-area':
        return (
          <textarea
            {...inputProps}
            rows={element.properties.rows || 3}
            value={previewMode ? value : undefined}
            defaultValue={!previewMode ? (element.properties.defaultValue || '') : undefined}
            onChange={previewMode ? (e) => onInputChange?.(element.id, e.target.value) : undefined}
          />
        );

      case 'select':
        return (
          <select 
            {...inputProps}
            value={previewMode ? value : undefined}
            onChange={previewMode ? (e) => onInputChange?.(element.id, e.target.value) : undefined}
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
                  checked={previewMode ? value === option : false}
                  required={element.required}
                  style={{ accentColor: element.properties.color || '#007bff' }}
                  onChange={previewMode ? (e) => onInputChange?.(element.id, e.target.value) : undefined}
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
                  checked={previewMode ? (Array.isArray(value) ? value.includes(option) : false) : false}
                  style={{ accentColor: element.properties.color || '#007bff' }}
                  onChange={previewMode ? (e) => {
                    const currentValues = Array.isArray(value) ? value : [];
                    const newValues = e.target.checked
                      ? [...currentValues, option]
                      : currentValues.filter(v => v !== option);
                    onInputChange?.(element.id, newValues);
                  } : undefined}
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
            {...inputProps}
            value={previewMode ? value : undefined}
            defaultValue={!previewMode ? (element.properties.defaultValue || '') : undefined}
            onChange={previewMode ? (e) => onInputChange?.(element.id, e.target.value) : undefined}
          />
        );

      case 'file':
        return (
          <input
            type="file"
            {...inputProps}
            accept={element.properties.acceptedTypes || '*'}
            multiple={element.properties.multiple || false}
            onChange={previewMode ? (e) => onInputChange?.(element.id, e.target.files) : undefined}
          />
        );

      case 'button':
        return (
          <button
            type={element.properties.buttonType || 'button'}
            className="form-button"
            disabled={!previewMode}
            style={{
              backgroundColor: element.properties.color || '#007bff',
              borderColor: element.properties.color || '#007bff',
            }}
          >
            {element.label}
          </button>
        );

      case 'signature':
        return (
          <div className="signature-field">
            <canvas
              width="300"
              height="150"
              className="signature-canvas"
              style={{ 
                border: `1px solid ${element.properties.color || 'var(--border-color)'}`,
                borderRadius: '4px',
              }}
            />
            <div className="signature-actions">
              <button 
                type="button" 
                className="clear-signature"
                style={{ 
                  borderColor: element.properties.color || 'var(--border-color)',
                  color: element.properties.color || 'var(--text-secondary)',
                }}
              >
                {t('formEditor.clearSignature')}
              </button>
            </div>
          </div>
        );

      default:
        return (
          <input
            type="text"
            {...inputProps}
            value={previewMode ? value : undefined}
            defaultValue={!previewMode ? (element.properties.defaultValue || '') : undefined}
            onChange={previewMode ? (e) => onInputChange?.(element.id, e.target.value) : undefined}
          />
        );
    }
  };

  return (
    <div
      ref={ref}
      className={`form-element-wrapper ${isSelected ? 'selected' : ''} ${isDragging ? 'dragging' : ''} ${element.styling.width}`}
      onClick={(e) => onSelect(element.id, e)}
      data-element-type={element.type}
      style={elementStyles}
    >
      {isOver && !previewMode && (
        <div className="drop-indicator-line" />
      )}

      <div className="form-element">
        {element.label && (
          <label htmlFor={element.id} className="form-element-label">
            {element.label}
            {element.required && <span className="required-indicator">*</span>}
          </label>
        )}

        <div className="form-element-input-wrapper">
          {renderFormElement()}
          
          {/* Validation indicators for preview mode */}
          {previewMode && element.validation.length > 0 && (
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
        {previewMode && validationErrors?.[element.id] && formSettings?.validation.showErrorsInline && (
          <div className="validation-errors" id={`${element.id}-error`} role="alert">
            {validationErrors[element.id].map((error, idx) => (
              <div key={idx} className="validation-error">
                {error}
              </div>
            ))}
          </div>
        )}
      </div>

      {!previewMode && isSelected && (
        <div className="element-controls">
          <button
            className="control-btn move-btn"
            aria-label={t('accessibility.dragToReorder')}
            title={t('accessibility.dragToReorder')}
          >
            ⋮⋮
          </button>
          <button
            className="control-btn delete-btn"
            onClick={(e) => {
              e.stopPropagation();
              onDelete(element.id);
            }}
            aria-label={t('accessibility.deleteElement')}
            title={t('accessibility.deleteElement')}
          >
            🗑️
          </button>
        </div>
      )}
    </div>
  );
}