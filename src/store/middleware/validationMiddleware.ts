import { Middleware } from '@reduxjs/toolkit';
import { RootState } from '../index';
import { FormSchema, FormElement } from '../../types';

// Middleware to validate form data before state updates
export const validationMiddleware: Middleware<{}, RootState> = (store) => (next) => (action) => {
  // Validate form schema before saving
  if (action.type === 'forms/saveForm/pending') {
    const form = action.meta.arg as FormSchema;
    if (!validateFormSchema(form)) {
      console.error('Invalid form schema:', form);
      // Could dispatch an error action here
      return next({
        ...action,
        type: 'forms/saveForm/rejected',
        error: { message: 'Invalid form schema' },
      });
    }
  }
  
  // Validate element properties before updates
  if (action.type === 'forms/updateFormElement') {
    const { elementId, updates } = action.payload;
    const state = store.getState();
    const currentForm = state.forms.currentForm;
    
    if (currentForm) {
      const element = currentForm.elements.find(el => el.id === elementId);
      if (element) {
        const updatedElement = { ...element, ...updates };
        if (!validateElementProperties(updatedElement)) {
          console.error('Invalid element properties:', updatedElement);
          // Could dispatch an error action or prevent the update
        }
      }
    }
  }
  
  // Validate new elements before adding
  if (action.type === 'forms/addFormElement') {
    const { element } = action.payload;
    if (!validateElementProperties(element)) {
      console.error('Invalid element properties:', element);
      // Could dispatch an error action or prevent the addition
    }
  }
  
  return next(action);
};

// Validate form schema structure
function validateFormSchema(form: FormSchema): boolean {
  if (!form || typeof form !== 'object') return false;
  
  // Check required fields
  if (!form.id || typeof form.id !== 'string') return false;
  if (!form.name || typeof form.name !== 'string') return false;
  if (!Array.isArray(form.elements)) return false;
  if (!form.settings || typeof form.settings !== 'object') return false;
  if (!form.createdAt || !(form.createdAt instanceof Date)) return false;
  if (!form.updatedAt || !(form.updatedAt instanceof Date)) return false;
  if (typeof form.version !== 'number') return false;
  
  // Validate elements
  return form.elements.every(validateElementProperties);
}

// Validate form element properties
function validateElementProperties(element: FormElement): boolean {
  if (!element || typeof element !== 'object') return false;
  
  // Check required fields
  if (!element.id || typeof element.id !== 'string') return false;
  if (!element.type || typeof element.type !== 'string') return false;
  if (!element.label || typeof element.label !== 'string') return false;
  if (typeof element.required !== 'boolean') return false;
  if (!Array.isArray(element.validation)) return false;
  if (!element.properties || typeof element.properties !== 'object') return false;
  if (!element.styling || typeof element.styling !== 'object') return false;
  
  // Validate element type
  const validTypes = [
    'text-field', 'text-area', 'single-choice', 'multiple-choice',
    'button', 'signature', 'switch', 'toggle', 'lead-capture',
    'company', 'job-title', 'mobile-number', 'select', 'date', 'file'
  ];
  if (!validTypes.includes(element.type)) return false;
  
  // Validate validation rules
  for (const rule of element.validation) {
    if (!rule.type || typeof rule.type !== 'string') return false;
    if (!rule.message || typeof rule.message !== 'string') return false;
    
    const validRuleTypes = [
      'required', 'email', 'phone', 'url', 'regex',
      'min-length', 'max-length', 'min-value', 'max-value'
    ];
    if (!validRuleTypes.includes(rule.type)) return false;
  }
  
  // Validate styling properties
  const styling = element.styling;
  if (styling.width && !['full', 'half', 'third'].includes(styling.width)) return false;
  if (styling.alignment && !['left', 'center', 'right'].includes(styling.alignment)) return false;
  if (styling.spacing && !['compact', 'normal', 'spacious'].includes(styling.spacing)) return false;
  
  return true;
}

// Validate theme variables
export function validateThemeVariables(variables: any): boolean {
  if (!variables || typeof variables !== 'object') return false;
  
  // Check if all values are strings (CSS property values)
  for (const category of Object.values(variables)) {
    if (typeof category !== 'object' || category === null) return false;
    
    for (const value of Object.values(category)) {
      if (typeof value !== 'string') return false;
    }
  }
  
  return true;
}