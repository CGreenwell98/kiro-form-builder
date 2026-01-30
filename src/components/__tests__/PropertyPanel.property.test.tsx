import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import * as fc from 'fast-check';
import { PropertyPanel } from '../PropertyPanel';
import { FormElement, ValidationRule, FormElementType } from '../../types';

// Mock react-i18next for consistent testing
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: any) => {
      const translations: Record<string, string> = {
        'formEditor.noElementSelected': 'No Element Selected',
        'formEditor.selectElementToEdit': 'Select an element to edit its properties',
        'formEditor.properties': 'Properties',
        'formEditor.sections.general': 'General',
        'formEditor.sections.styling': 'Styling',
        'formEditor.sections.validation': 'Validation',
        'formEditor.properties.label': 'Label',
        'formEditor.properties.placeholder': 'Placeholder',
        'formEditor.properties.required': 'Required',
        'formEditor.properties.width': 'Width',
        'formEditor.properties.alignment': 'Alignment',
        'formEditor.properties.spacing': 'Spacing',
        'formEditor.properties.color': 'Color',
        'formEditor.properties.options': 'Options',
        'formEditor.width.full': 'Full Width',
        'formEditor.width.half': 'Half Width',
        'formEditor.width.third': 'Third Width',
        'formEditor.alignment.left': 'Left',
        'formEditor.alignment.center': 'Center',
        'formEditor.alignment.right': 'Right',
        'formEditor.spacing.compact': 'Compact',
        'formEditor.spacing.normal': 'Normal',
        'formEditor.spacing.spacious': 'Spacious',
        'formEditor.addOption': 'Add Option',
        'formEditor.removeOption': 'Remove Option',
        'formEditor.addValidationRule': 'Add Validation Rule',
        'formEditor.removeValidationRule': 'Remove Validation Rule',
        'formEditor.validation.required': 'Required',
        'formEditor.validation.email': 'Email',
        'formEditor.validation.phone': 'Phone',
        'formEditor.validation.url': 'URL',
        'formEditor.validation.minLength': 'Min Length',
        'formEditor.validation.maxLength': 'Max Length',
        'formEditor.validation.minValue': 'Min Value',
        'formEditor.validation.maxValue': 'Max Value',
        'formEditor.validation.regex': 'Regex',
        'formEditor.validation.defaultMessage': 'This field is required',
        'formEditor.validation.messagePlaceholder': 'Error message',
        'formEditor.validation.messages.required': 'This field is required',
        'formEditor.validation.messages.email': 'Please enter a valid email address',
        'formEditor.validation.messages.phone': 'Please enter a valid phone number',
        'formEditor.validation.messages.url': 'Please enter a valid URL',
        'formEditor.validation.messages.minLength': `Must be at least ${params?.value || 1} characters long`,
        'formEditor.validation.messages.maxLength': `Must be no more than ${params?.value || 100} characters long`,
        'formEditor.validation.messages.minValue': `Must be at least ${params?.value || 0}`,
        'formEditor.validation.messages.maxValue': `Must be no more than ${params?.value || 100}`,
        'formEditor.validation.messages.regex': 'Please enter a value matching the required pattern',
        'formEditor.validation.quickPatterns': 'Quick Patterns',
        'formEditor.newOption': `Option ${params?.number || 1}`,
        'formEditor.elements.text-field.label': 'Text Field',
        'formEditor.elements.text-area.label': 'Text Area',
        'formEditor.elements.single-choice.label': 'Single Choice',
        'formEditor.elements.multiple-choice.label': 'Multiple Choice',
        'formEditor.elements.select.label': 'Select',
        'formEditor.elements.button.label': 'Button',
        'formEditor.elements.date.label': 'Date',
        'formEditor.elements.file.label': 'File',
        'formEditor.expandProperties': 'Expand Properties',
        'formEditor.collapseProperties': 'Collapse Properties',
        'formEditor.validation.errors.labelRequired': 'Label is required',
        'formEditor.validation.errors.labelTooLong': 'Label is too long',
        'formEditor.validation.errors.placeholderTooLong': 'Placeholder is too long',
        'formEditor.validation.errors.optionsRequired': 'At least one option is required',
        'formEditor.validation.errors.emptyOption': 'Options cannot be empty',
        'formEditor.validation.errors.duplicateOptions': 'Options must be unique',
        'formEditor.validation.errors.invalidRuleValue': 'Invalid rule value',
        'formEditor.validation.errors.invalidRegex': 'Invalid regular expression',
      };
      return translations[key] || key;
    },
  }),
}));

// Property-based test generators
const elementTypeArb = fc.constantFrom(
  'text-field', 'text-area', 'single-choice', 'multiple-choice', 
  'button', 'signature', 'switch', 'toggle', 'lead-capture', 
  'company', 'job-title', 'mobile-number', 'select', 'date', 'file'
);

const validationRuleArb = fc.record({
  type: fc.constantFrom('required', 'email', 'phone', 'url', 'regex', 'min-length', 'max-length', 'min-value', 'max-value'),
  value: fc.option(fc.oneof(
    fc.string({ minLength: 1, maxLength: 50 }),
    fc.integer({ min: 0, max: 1000 })
  )),
  message: fc.string({ minLength: 1, maxLength: 100 })
});

const formElementArb = fc.record({
  id: fc.integer({ min: 1, max: 10000 }).map(n => `element-${n}`),
  type: elementTypeArb,
  label: fc.string({ minLength: 3, maxLength: 50 }).filter(s => s.trim().length >= 3),
  placeholder: fc.option(fc.string({ maxLength: 100 })),
  required: fc.boolean(),
  validation: fc.array(validationRuleArb, { maxLength: 3 }),
  options: fc.option(fc.array(
    fc.string({ minLength: 1, maxLength: 30 }).filter(s => s.trim().length >= 1), 
    { minLength: 1, maxLength: 5 }
  ).map(options => {
    // Ensure unique options
    return Array.from(new Set(options));
  })),
  properties: fc.record({
    color: fc.option(fc.constantFrom('#007bff', '#ff0000', '#00ff00', '#0000ff'))
  }),
  styling: fc.record({
    width: fc.constantFrom('full', 'half', 'third'),
    alignment: fc.constantFrom('left', 'center', 'right'),
    spacing: fc.constantFrom('compact', 'normal', 'spacious')
  })
});

const renderPropertyPanel = (element: FormElement | null, onPropertyChange = jest.fn()) => {
  return render(
    <PropertyPanel 
      element={element} 
      onPropertyChange={onPropertyChange}
    />
  );
};

describe('PropertyPanel Property-Based Tests', () => {
  let mockOnPropertyChange: jest.Mock;

  beforeEach(() => {
    mockOnPropertyChange = jest.fn();
    jest.clearAllMocks();
  });

  /**
   * **Validates: Requirements 2.3, 2.4**
   * Property 7: Property Panel Synchronization
   * For any selected form element, the property panel should display all configurable 
   * properties and immediately reflect any changes made to those properties.
   */
  describe('Property 7: Property Panel Synchronization', () => {
    it('displays all configurable properties for any valid form element', () => {
      fc.assert(fc.property(
        formElementArb,
        (element) => {
          const { unmount } = renderPropertyPanel(element, mockOnPropertyChange);

          try {
            // Property panel should be visible
            expect(screen.getByText('Properties')).toBeInTheDocument();
            
            // General section should be present and expanded by default
            expect(screen.getByText('General')).toBeInTheDocument();
            
            // Label field should always be present and show current value
            const labelInput = screen.getByLabelText('Label');
            expect(labelInput).toBeInTheDocument();
            expect(labelInput).toHaveValue(element.label);

            // Required checkbox should be present and reflect current state
            const requiredCheckbox = screen.getByLabelText('Required');
            expect(requiredCheckbox).toBeInTheDocument();
            expect(requiredCheckbox.checked).toBe(element.required);

            // Placeholder should be present for non-button elements
            if (element.type !== 'button') {
              const placeholderInput = screen.getByLabelText('Placeholder');
              expect(placeholderInput).toBeInTheDocument();
              expect(placeholderInput).toHaveValue(element.placeholder || '');
            }

            // Options should be present for choice elements
            if (['single-choice', 'multiple-choice', 'select'].includes(element.type)) {
              expect(screen.getByText('Options')).toBeInTheDocument();
              if (element.options && element.options.length > 0) {
                // Check that option inputs exist
                const optionInputs = document.querySelectorAll('.option-input');
                expect(optionInputs.length).toBe(element.options.length);
                
                // Verify each option value is present in some input
                element.options.forEach((option, index) => {
                  expect(optionInputs[index]).toHaveValue(option);
                });
              }
            }

            // Styling section should be present
            expect(screen.getByText('Styling')).toBeInTheDocument();
            
            // Width, alignment, and spacing controls should be present
            const widthSelect = screen.getByLabelText('Width');
            expect(widthSelect).toBeInTheDocument();
            expect(widthSelect).toHaveValue(element.styling.width);

            const alignmentSelect = screen.getByLabelText('Alignment');
            expect(alignmentSelect).toBeInTheDocument();
            expect(alignmentSelect).toHaveValue(element.styling.alignment);

            const spacingSelect = screen.getByLabelText('Spacing');
            expect(spacingSelect).toBeInTheDocument();
            expect(spacingSelect).toHaveValue(element.styling.spacing);

            // Color picker should be present
            const colorInput = screen.getByLabelText('Color');
            expect(colorInput).toBeInTheDocument();
            
            // Validation section should be present
            expect(screen.getByText('Validation')).toBeInTheDocument();

          } finally {
            unmount();
          }
        }
      ), { numRuns: 20 });
    });

    it('reflects property changes in the UI immediately', () => {
      fc.assert(fc.property(
        formElementArb,
        fc.string({ minLength: 3, maxLength: 50 }).filter(s => s.trim().length >= 3),
        (element, newLabel) => {
          const { unmount } = renderPropertyPanel(element, mockOnPropertyChange);

          try {
            const labelInput = screen.getByLabelText('Label');
            
            // Change the label value
            fireEvent.change(labelInput, { target: { value: newLabel } });
            
            // The input should immediately show the new value (pending change)
            expect(labelInput).toHaveValue(newLabel);

          } finally {
            unmount();
          }
        }
      ), { numRuns: 15 });
    });

    it('synchronizes styling property changes correctly', () => {
      fc.assert(fc.property(
        formElementArb,
        fc.constantFrom('full', 'half', 'third'),
        (element, newWidth) => {
          const { unmount } = renderPropertyPanel(element, mockOnPropertyChange);

          try {
            // Change width
            const widthSelect = screen.getByLabelText('Width');
            fireEvent.change(widthSelect, { target: { value: newWidth } });
            expect(widthSelect).toHaveValue(newWidth);

          } finally {
            unmount();
          }
        }
      ), { numRuns: 15 });
    });

    it('handles options for choice elements', () => {
      fc.assert(fc.property(
        formElementArb.filter(el => ['single-choice', 'multiple-choice', 'select'].includes(el.type)),
        (element) => {
          const { unmount } = renderPropertyPanel(element, mockOnPropertyChange);

          try {
            // Options section should be present
            expect(screen.getByText('Options')).toBeInTheDocument();
            
            // Add button should be present
            expect(screen.getByText('Add Option')).toBeInTheDocument();

            // If element has options, they should be displayed
            if (element.options && element.options.length > 0) {
              const optionInputs = document.querySelectorAll('.option-input');
              expect(optionInputs.length).toBe(element.options.length);
              
              // Verify each option value is present
              element.options.forEach((option, index) => {
                expect(optionInputs[index]).toHaveValue(option);
              });
            }

          } finally {
            unmount();
          }
        }
      ), { numRuns: 10 });
    });
  });

  /**
   * **Validates: Requirements 4.1, 4.2**
   * Property 11: Validation Rule Persistence
   * For any validation rule configured on a form element, the rule should be 
   * stored with the element and enforced during form validation.
   */
  describe('Property 11: Validation Rule Persistence', () => {
    it('displays existing validation rules correctly', () => {
      fc.assert(fc.property(
        formElementArb.filter(el => el.validation.length > 0),
        (element) => {
          const { unmount } = renderPropertyPanel(element, mockOnPropertyChange);

          try {
            // Expand validation section
            const validationSection = screen.getByText('Validation');
            fireEvent.click(validationSection);

            // Should show validation rules
            element.validation.forEach(rule => {
              // Look for rule type in select options
              const ruleSelects = screen.getAllByRole('combobox');
              const hasRuleType = ruleSelects.some(select => 
                select.value === rule.type || 
                Array.from(select.options).some(option => option.value === rule.type)
              );
              expect(hasRuleType).toBe(true);
            });

          } finally {
            unmount();
          }
        }
      ), { numRuns: 10 });
    });

    it('allows adding new validation rules', () => {
      fc.assert(fc.property(
        formElementArb,
        (element) => {
          const { unmount } = renderPropertyPanel(element, mockOnPropertyChange);

          try {
            // Expand validation section
            const validationSection = screen.getByText('Validation');
            fireEvent.click(validationSection);

            // Should have add validation rule button
            expect(screen.getByText('Add Validation Rule')).toBeInTheDocument();

            // Should have quick pattern buttons
            expect(screen.getByText('Quick Patterns')).toBeInTheDocument();

          } finally {
            unmount();
          }
        }
      ), { numRuns: 10 });
    });

    it('handles validation rule removal', () => {
      fc.assert(fc.property(
        formElementArb.map(el => ({
          ...el,
          validation: [
            {
              type: 'required' as const,
              message: 'This field is required'
            }
          ]
        })),
        (element) => {
          const { unmount } = renderPropertyPanel(element, mockOnPropertyChange);

          try {
            // Expand validation section
            const validationSection = screen.getByText('Validation');
            fireEvent.click(validationSection);

            // Should show the validation rule
            expect(screen.getByDisplayValue('Required')).toBeInTheDocument();
            
            // Should have remove button
            expect(screen.getByLabelText('Remove Validation Rule')).toBeInTheDocument();

          } finally {
            unmount();
          }
        }
      ), { numRuns: 10 });
    });
  });

  /**
   * Additional property tests for edge cases and error handling
   */
  describe('Property Panel Error Handling and Edge Cases', () => {
    it('handles null element gracefully', () => {
      fc.assert(fc.property(
        fc.constant(null),
        (element) => {
          const { unmount } = renderPropertyPanel(element, mockOnPropertyChange);

          try {
            // Should show no selection state
            expect(screen.getByText('No Element Selected')).toBeInTheDocument();
            expect(screen.getByText('Select an element to edit its properties')).toBeInTheDocument();
            
            // Should not show property sections
            expect(screen.queryByText('General')).not.toBeInTheDocument();
            expect(screen.queryByText('Styling')).not.toBeInTheDocument();
            expect(screen.queryByText('Validation')).not.toBeInTheDocument();

          } finally {
            unmount();
          }
        }
      ), { numRuns: 5 });
    });

    it('handles collapsed state correctly', () => {
      fc.assert(fc.property(
        formElementArb,
        (element) => {
          const mockOnToggleCollapse = jest.fn();
          const { unmount } = render(
            <PropertyPanel 
              element={element} 
              onPropertyChange={mockOnPropertyChange}
              isCollapsed={true}
              onToggleCollapse={mockOnToggleCollapse}
            />
          );

          try {
            // Should show collapsed state
            const expandButton = screen.getByLabelText('Expand Properties');
            expect(expandButton).toBeInTheDocument();
            
            // Should not show property content
            expect(screen.queryByText('Properties')).not.toBeInTheDocument();
            expect(screen.queryByText('General')).not.toBeInTheDocument();
            
            // Clicking expand button should call toggle function
            fireEvent.click(expandButton);
            expect(mockOnToggleCollapse).toHaveBeenCalledTimes(1);

          } finally {
            unmount();
          }
        }
      ), { numRuns: 5 });
    });

    it('maintains consistent UI structure across different element types', () => {
      fc.assert(fc.property(
        elementTypeArb,
        (elementType) => {
          const element: FormElement = {
            id: 'test-element',
            type: elementType,
            label: 'Test Label',
            placeholder: 'Test Placeholder',
            required: false,
            validation: [],
            options: elementType === 'select' ? ['Option 1', 'Option 2'] : undefined,
            properties: { color: '#007bff' },
            styling: {
              width: 'full',
              alignment: 'left',
              spacing: 'normal'
            }
          };

          const { unmount } = renderPropertyPanel(element, mockOnPropertyChange);

          try {
            // All element types should have these basic sections
            expect(screen.getByText('Properties')).toBeInTheDocument();
            expect(screen.getByText('General')).toBeInTheDocument();
            expect(screen.getByText('Styling')).toBeInTheDocument();
            expect(screen.getByText('Validation')).toBeInTheDocument();

            // All should have label field
            expect(screen.getByLabelText('Label')).toBeInTheDocument();

            // All should have styling controls
            expect(screen.getByLabelText('Width')).toBeInTheDocument();
            expect(screen.getByLabelText('Alignment')).toBeInTheDocument();
            expect(screen.getByLabelText('Spacing')).toBeInTheDocument();

          } finally {
            unmount();
          }
        }
      ), { numRuns: 15 });
    });
  });
});