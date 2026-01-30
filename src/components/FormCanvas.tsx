import { useDrop } from 'react-dnd';
import { useTranslation } from 'react-i18next';
import { useState, useRef, useEffect, useCallback } from 'react';
import { FormSchema, FormElement, ValidationResult } from '../types';
import { FormElementRenderer } from './FormElementRenderer';
import { accessibilityService, a11yUtils } from '../services/AccessibilityService';
import './FormCanvas.css';

interface FormCanvasProps {
  form: FormSchema;
  selectedElement: string | null;
  previewMode: boolean;
  deviceView?: 'desktop' | 'tablet' | 'mobile';
  onElementSelect: (elementId: string) => void;
  onElementMove: (elementId: string, newIndex: number) => void;
  onElementDelete: (elementId: string) => void;
  onElementAdd: (elementType: string, index: number) => void;
}

export function FormCanvas({
  form,
  selectedElement,
  previewMode,
  deviceView = 'desktop',
  onElementSelect,
  onElementMove,
  onElementDelete,
  onElementAdd,
}: FormCanvasProps) {
  const { t } = useTranslation();
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [validationErrors, setValidationErrors] = useState<Record<string, string[]>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccessMessage, setShowSuccessMessage] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);
  const canvasId = useRef(a11yUtils.generateId('form-canvas'));
  const liveRegionId = useRef(a11yUtils.generateId('canvas-live-region'));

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
    if (!previewMode) return;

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

  const handleFormSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!previewMode) return;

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
      
      // Focus on first error field for accessibility
      const firstErrorElement = Object.keys(newErrors)[0];
      if (firstErrorElement) {
        const errorField = document.querySelector(`[data-element-id="${firstErrorElement}"]`) as HTMLElement;
        errorField?.focus();
      }
      
      return;
    }

    // Simulate realistic form submission delay
    await new Promise(resolve => setTimeout(resolve, Math.random() * 1000 + 500));
    
    setIsSubmitting(false);
    setShowSuccessMessage(true);
    
    // Announce success to screen readers
    const announcement = `${t('formEditor.formSubmitted')}: ${form.settings.successMessage}`;
    const ariaLive = document.createElement('div');
    ariaLive.setAttribute('aria-live', 'polite');
    ariaLive.setAttribute('aria-atomic', 'true');
    ariaLive.style.position = 'absolute';
    ariaLive.style.left = '-10000px';
    ariaLive.textContent = announcement;
    document.body.appendChild(ariaLive);
    
    setTimeout(() => {
      document.body.removeChild(ariaLive);
    }, 1000);
    
    // Hide success message and reset form after delay
    setTimeout(() => {
      setShowSuccessMessage(false);
      setFormData({});
      setValidationErrors({});
    }, 3000);
  };

  const [{ isOver }, drop] = useDrop(() => ({
    accept: 'form-element',
    drop: (item: { elementType: string }, monitor) => {
      console.log('🎯 Drop received on canvas:', item, 'didDrop:', monitor.didDrop());
      console.log('📍 Drop monitor details:', {
        isOver: monitor.isOver(),
        canDrop: monitor.canDrop(),
        itemType: monitor.getItemType(),
        dropResult: monitor.getDropResult()
      });
      
      if (!monitor.didDrop()) {
        // Add to end if dropped on canvas
        console.log('✅ Adding element to canvas:', item.elementType, 'at index:', form.elements.length);
        onElementAdd(item.elementType, form.elements.length);
        
        // Announce successful drop
        accessibilityService.announceToScreenReader(
          t('formEditor.accessibility.elementDroppedOnCanvas', { 
            element: t(`formEditor.elements.${item.elementType}.label`)
          }),
          'polite'
        );
      } else {
        console.log('⚠️ Drop already handled by another target');
      }
      return { dropped: true };
    },
    collect: (monitor) => ({
      isOver: monitor.isOver({ shallow: true }),
    }),
  }), [onElementAdd, form.elements.length, t]);

  // Handle keyboard drag and drop
  useEffect(() => {
    const handleKeyboardDrop = (e: KeyboardEvent) => {
      const dragType = canvasRef.current?.getAttribute('data-keyboard-drag');
      if (dragType && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        onElementAdd(dragType, form.elements.length);
        canvasRef.current?.removeAttribute('data-keyboard-drag');
      }
    };

    if (canvasRef.current) {
      canvasRef.current.addEventListener('keydown', handleKeyboardDrop);
    }

    return () => {
      if (canvasRef.current) {
        canvasRef.current.removeEventListener('keydown', handleKeyboardDrop);
      }
    };
  }, [onElementAdd, form.elements.length]);

  const handleElementClick = (elementId: string, event: React.MouseEvent) => {
    if (!previewMode) {
      event.preventDefault();
      event.stopPropagation();
      onElementSelect(elementId);
    }
  };

  const handleCanvasClick = (event: React.MouseEvent) => {
    if (event.target === event.currentTarget && !previewMode) {
      onElementSelect('');
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
    if (!previewMode && selectedElement) {
      if (event.key === 'Delete') {
        event.preventDefault();
        onElementDelete(selectedElement);
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        event.preventDefault();
        const currentIndex = form.elements.findIndex(el => el.id === selectedElement);
        if (currentIndex !== -1) {
          let newIndex;
          if (event.key === 'ArrowUp') {
            newIndex = Math.max(0, currentIndex - 1);
          } else {
            newIndex = Math.min(form.elements.length - 1, currentIndex + 1);
          }
          
          if (newIndex !== currentIndex) {
            onElementSelect(form.elements[newIndex].id);
          }
        }
      } else if (event.key === 'Enter' || event.key === ' ') {
        // Focus the selected element for editing
        const elementNode = document.querySelector(`[data-element-id="${selectedElement}"]`) as HTMLElement;
        if (elementNode) {
          event.preventDefault();
          elementNode.focus();
        }
      }
    }
    
    // Handle keyboard drag drop
    const dragType = canvasRef.current?.getAttribute('data-keyboard-drag');
    if (dragType && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      onElementAdd(dragType, form.elements.length);
      canvasRef.current?.removeAttribute('data-keyboard-drag');
      
      accessibilityService.announceToScreenReader(
        t('formEditor.accessibility.keyboardDroppedOnCanvas', { 
          element: t(`formEditor.elements.${dragType}.label`)
        }),
        'polite'
      );
    } else if (dragType && event.key === 'Escape') {
      event.preventDefault();
      canvasRef.current?.removeAttribute('data-keyboard-drag');
      
      accessibilityService.announceToScreenReader(
        t('formEditor.accessibility.keyboardDragCancelled'),
        'polite'
      );
    }
  };

  // Ref callback to properly handle drop setup
  const setCanvasRef = useCallback((node: HTMLDivElement | null) => {
    if (canvasRef.current !== node) {
      (canvasRef as React.MutableRefObject<HTMLDivElement | null>).current = node;
    }
    if (node && drop) {
      drop(node);
    }
  }, [drop]);

  return (
    <div className="form-canvas-wrapper">
      <div className="canvas-toolbar" role="toolbar" aria-label={t('formEditor.accessibility.canvasToolbar')}>
        <div className="canvas-info">
          <span className="form-name" id={`${canvasId.current}-form-name`}>{form.name}</span>
          <span 
            className="element-count"
            aria-label={t('formEditor.accessibility.elementCount', { count: form.elements.length })}
          >
            {t('formEditor.elementCount', { count: form.elements.length })}
          </span>
        </div>
        {!previewMode && (
          <div className="canvas-actions">
            <button
              className="clear-form-btn"
              onClick={() => {
                if (window.confirm(t('formEditor.confirmClearForm'))) {
                  form.elements.forEach(el => onElementDelete(el.id));
                  accessibilityService.announceToScreenReader(
                    t('formEditor.accessibility.formCleared'),
                    'polite'
                  );
                }
              }}
              disabled={form.elements.length === 0}
              aria-describedby={form.elements.length === 0 ? `${canvasId.current}-clear-disabled` : undefined}
            >
              {t('formEditor.clearForm')}
            </button>
            {form.elements.length === 0 && (
              <div id={`${canvasId.current}-clear-disabled`} className="visually-hidden">
                {t('formEditor.accessibility.clearFormDisabled')}
              </div>
            )}
          </div>
        )}
      </div>

      <div
        ref={setCanvasRef}
        className={`form-canvas ${isOver ? 'drag-over' : ''} ${previewMode ? 'preview-mode' : 'edit-mode'} device-${deviceView}`}
        onClick={handleCanvasClick}
        onKeyDown={handleKeyDown}
        tabIndex={previewMode ? -1 : 0}
        role={previewMode ? 'form' : 'application'}
        aria-label={previewMode 
          ? t('formEditor.accessibility.formPreview') 
          : t('formEditor.accessibility.formEditor')
        }
        aria-describedby={`${canvasId.current}-description`}
        aria-live="polite"
        aria-atomic="false"
      >
        <div id={`${canvasId.current}-description`} className="visually-hidden">
          {previewMode 
            ? t('formEditor.accessibility.previewModeDescription')
            : t('formEditor.accessibility.editModeDescription')
          }
        </div>

        {/* Live region for announcements */}
        <div 
          id={liveRegionId.current}
          aria-live="polite" 
          aria-atomic="true" 
          className="visually-hidden"
        ></div>

        {previewMode ? (
          <form onSubmit={handleFormSubmit} className="preview-form" noValidate>
            <div className="form-container">
              {form.description && (
                <div className="form-description">
                  <p>{form.description}</p>
                </div>
              )}

              {showSuccessMessage && (
                <div className="success-message" role="alert" aria-live="assertive">
                  <div className="success-icon" aria-hidden="true">✓</div>
                  <p>{form.settings.successMessage}</p>
                </div>
              )}

              {form.elements.length === 0 ? (
                <div className="empty-canvas" role="status">
                  <div className="empty-canvas-content">
                    <div className="empty-icon" aria-hidden="true">📝</div>
                    <h3>{t('formEditor.emptyCanvas.title')}</h3>
                    <p>{t('formEditor.emptyCanvas.description')}</p>
                  </div>
                </div>
              ) : (
                <>
                  {!showSuccessMessage && (
                    <fieldset className="form-elements">
                      <legend className="visually-hidden">
                        {t('formEditor.accessibility.formFields')}
                      </legend>
                      {form.elements.map((element, index) => (
                        <FormElementRenderer
                          key={element.id}
                          element={element}
                          index={index}
                          isSelected={selectedElement === element.id}
                          previewMode={previewMode}
                          onSelect={handleElementClick}
                          onMove={onElementMove}
                          onDelete={onElementDelete}
                          onElementAdd={onElementAdd}
                          formData={formData}
                          validationErrors={validationErrors}
                          onInputChange={handleInputChange}
                          formSettings={form.settings}
                        />
                      ))}
                    </fieldset>
                  )}

                  {form.elements.length > 0 && !showSuccessMessage && (
                    <div className="form-actions">
                      <button
                        type="submit"
                        className="submit-btn primary-btn"
                        disabled={isSubmitting}
                        aria-describedby={`${canvasId.current}-submit-help`}
                        style={{
                          backgroundColor: form.settings.styling.primaryColor,
                          borderColor: form.settings.styling.primaryColor,
                        }}
                      >
                        {isSubmitting ? t('common.loading') : form.settings.submitButtonText}
                      </button>
                      <div id={`${canvasId.current}-submit-help`} className="visually-hidden">
                        {t('formEditor.accessibility.submitHelp')}
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </form>
        ) : (
          <div className="form-container">
            {form.description && (
              <div className="form-description">
                <p>{form.description}</p>
              </div>
            )}

            {form.elements.length === 0 ? (
              <div className="empty-canvas" role="status">
                <div className="empty-canvas-content">
                  <div className="empty-icon" aria-hidden="true">📝</div>
                  <h3>{t('formEditor.emptyCanvas.title')}</h3>
                  <p>{t('formEditor.emptyCanvas.description')}</p>
                  <p className="drag-instruction">
                    {t('formEditor.emptyCanvas.dragInstruction')}
                  </p>
                  <div className="keyboard-instruction">
                    {t('formEditor.accessibility.keyboardDropInstruction')}
                  </div>
                </div>
              </div>
            ) : (
              <div className="form-elements" role="list" aria-label={t('formEditor.accessibility.formElements')}>
                {form.elements.map((element, index) => (
                  <div key={element.id} role="listitem">
                    <FormElementRenderer
                      element={element}
                      index={index}
                      isSelected={selectedElement === element.id}
                      previewMode={previewMode}
                      onSelect={handleElementClick}
                      onMove={onElementMove}
                      onDelete={onElementDelete}
                      onElementAdd={onElementAdd}
                      formSettings={form.settings}
                    />
                  </div>
                ))}
              </div>
            )}

            {form.elements.length > 0 && (
              <div className="form-actions">
                <button
                  type="button"
                  className="submit-btn primary-btn"
                  disabled={true}
                  aria-label={t('formEditor.accessibility.previewSubmitButton')}
                >
                  {form.settings.submitButtonText}
                </button>
              </div>
            )}
          </div>
        )}

        {isOver && !previewMode && (
          <div className="drop-indicator" role="status" aria-live="polite">
            <div className="drop-zone">
              <span>{t('formEditor.dropHere')}</span>
            </div>
          </div>
        )}

        {/* Keyboard drag indicator */}
        {canvasRef.current?.getAttribute('data-keyboard-drag') && (
          <div className="keyboard-drag-indicator" role="status" aria-live="polite">
            <div className="keyboard-drop-zone">
              <span>{t('formEditor.accessibility.keyboardDropZone')}</span>
              <div className="keyboard-drop-instructions">
                <p>{t('formEditor.accessibility.pressEnterToDrop')}</p>
                <p>{t('formEditor.accessibility.pressEscapeToCancel')}</p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}