import { render, screen, fireEvent } from '@testing-library/react';
import { PropertyPanel } from '../PropertyPanel';
import { FormElement } from '../../types';

// Mock react-i18next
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
        'formEditor.validation.messages.minLength': 'Must be at least {{value}} characters long',
        'formEditor.validation.messages.maxLength': 'Must be no more than {{value}} characters long',
        'formEditor.validation.messages.minValue': 'Must be at least {{value}}',
        'formEditor.validation.messages.maxValue': 'Must be no more than {{value}}',
        'formEditor.validation.messages.regex': 'Please enter a value matching the required pattern',
        'formEditor.validation.quickPatterns': 'Quick Patterns',
        'formEditor.newOption': `Option ${params?.number || 1}`,
        'formEditor.elements.text-field.label': 'Text Field',
        'formEditor.expandProperties': 'Expand Properties',
        'formEditor.collapseProperties': 'Collapse Properties',
      };
      return translations[key] || key;
    },
  }),
}));

const mockElement: FormElement = {
  id: 'test-element',
  type: 'text-field',
  label: 'Test Label',
  placeholder: 'Test Placeholder',
  required: false,
  validation: [],
  properties: {},
  styling: {
    width: 'full',
    alignment: 'left',
    spacing: 'normal',
  },
};

describe('PropertyPanel', () => {
  const mockOnPropertyChange = jest.fn();

  beforeEach(() => {
    mockOnPropertyChange.mockClear();
  });

  it('renders no selection state when no element is provided', () => {
    render(<PropertyPanel element={null} onPropertyChange={mockOnPropertyChange} />);
    
    expect(screen.getByText('No Element Selected')).toBeInTheDocument();
    expect(screen.getByText('Select an element to edit its properties')).toBeInTheDocument();
  });

  it('renders collapsed state when isCollapsed is true', () => {
    const mockOnToggleCollapse = jest.fn();
    render(
      <PropertyPanel 
        element={mockElement} 
        onPropertyChange={mockOnPropertyChange}
        isCollapsed={true}
        onToggleCollapse={mockOnToggleCollapse}
      />
    );
    
    const expandButton = screen.getByLabelText('Expand Properties');
    expect(expandButton).toBeInTheDocument();
    
    fireEvent.click(expandButton);
    expect(mockOnToggleCollapse).toHaveBeenCalledTimes(1);
  });

  it('renders element properties when element is provided', () => {
    render(<PropertyPanel element={mockElement} onPropertyChange={mockOnPropertyChange} />);
    
    expect(screen.getByText('Properties')).toBeInTheDocument();
    expect(screen.getByText('Text Field')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Test Label')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Test Placeholder')).toBeInTheDocument();
  });

  it('renders all property sections', () => {
    render(<PropertyPanel element={mockElement} onPropertyChange={mockOnPropertyChange} />);
    
    expect(screen.getByText('General')).toBeInTheDocument();
    expect(screen.getByText('Styling')).toBeInTheDocument();
    expect(screen.getByText('Validation')).toBeInTheDocument();
  });

  it('handles label change', async () => {
    const { act } = await import('@testing-library/react');
    
    render(<PropertyPanel element={mockElement} onPropertyChange={mockOnPropertyChange} />);
    
    const labelInput = screen.getByDisplayValue('Test Label');
    
    await act(async () => {
      fireEvent.change(labelInput, { target: { value: 'New Label' } });
      await new Promise(resolve => setTimeout(resolve, 350));
    });
    
    expect(mockOnPropertyChange).toHaveBeenCalledWith('label', 'New Label');
  });

  it('handles placeholder change', async () => {
    const { act } = await import('@testing-library/react');
    
    render(<PropertyPanel element={mockElement} onPropertyChange={mockOnPropertyChange} />);
    
    const placeholderInput = screen.getByDisplayValue('Test Placeholder');
    
    await act(async () => {
      fireEvent.change(placeholderInput, { target: { value: 'New Placeholder' } });
      await new Promise(resolve => setTimeout(resolve, 350));
    });
    
    expect(mockOnPropertyChange).toHaveBeenCalledWith('placeholder', 'New Placeholder');
  });

  it('handles required checkbox change', async () => {
    const { act } = await import('@testing-library/react');
    
    render(<PropertyPanel element={mockElement} onPropertyChange={mockOnPropertyChange} />);
    
    const requiredCheckbox = screen.getByRole('checkbox');
    
    await act(async () => {
      fireEvent.click(requiredCheckbox);
      await new Promise(resolve => setTimeout(resolve, 350));
    });
    
    expect(mockOnPropertyChange).toHaveBeenCalledWith('required', true);
  });

  it('handles styling width change', async () => {
    const { act } = await import('@testing-library/react');
    
    render(<PropertyPanel element={mockElement} onPropertyChange={mockOnPropertyChange} />);
    
    const widthSelect = screen.getByDisplayValue('Full Width');
    
    await act(async () => {
      fireEvent.change(widthSelect, { target: { value: 'half' } });
      await new Promise(resolve => setTimeout(resolve, 350));
    });
    
    expect(mockOnPropertyChange).toHaveBeenCalledWith('styling', {
      ...mockElement.styling,
      width: 'half',
    });
  });

  it('handles color property change', async () => {
    const { act } = await import('@testing-library/react');
    
    render(<PropertyPanel element={mockElement} onPropertyChange={mockOnPropertyChange} />);
    
    const colorInput = screen.getByLabelText('Color');
    
    await act(async () => {
      fireEvent.change(colorInput, { target: { value: '#ff0000' } });
      await new Promise(resolve => setTimeout(resolve, 350));
    });
    
    expect(mockOnPropertyChange).toHaveBeenCalledWith('properties', {
      color: '#ff0000',
    });
  });

  it('renders options for choice elements', () => {
    const choiceElement: FormElement = {
      ...mockElement,
      type: 'single-choice',
      options: ['Option 1', 'Option 2'],
    };

    render(<PropertyPanel element={choiceElement} onPropertyChange={mockOnPropertyChange} />);
    
    expect(screen.getByText('Options')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Option 1')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Option 2')).toBeInTheDocument();
    expect(screen.getByText('Add Option')).toBeInTheDocument();
  });

  it('handles adding new option', async () => {
    const { act } = await import('@testing-library/react');
    
    const choiceElement: FormElement = {
      ...mockElement,
      type: 'single-choice',
      options: ['Option 1'],
    };

    render(<PropertyPanel element={choiceElement} onPropertyChange={mockOnPropertyChange} />);
    
    const addButton = screen.getByText('Add Option');
    
    await act(async () => {
      fireEvent.click(addButton);
      await new Promise(resolve => setTimeout(resolve, 350));
    });
    
    expect(mockOnPropertyChange).toHaveBeenCalledWith('options', ['Option 1', 'Option 2']);
  });

  it('handles removing option', async () => {
    const { act } = await import('@testing-library/react');
    
    const choiceElement: FormElement = {
      ...mockElement,
      type: 'single-choice',
      options: ['Option 1', 'Option 2'],
    };

    render(<PropertyPanel element={choiceElement} onPropertyChange={mockOnPropertyChange} />);
    
    const removeButtons = screen.getAllByLabelText('Remove Option');
    
    await act(async () => {
      fireEvent.click(removeButtons[0]);
      await new Promise(resolve => setTimeout(resolve, 350));
    });
    
    expect(mockOnPropertyChange).toHaveBeenCalledWith('options', ['Option 2']);
  });

  it('handles adding validation rule', async () => {
    const { act } = await import('@testing-library/react');
    
    render(<PropertyPanel element={mockElement} onPropertyChange={mockOnPropertyChange} />);
    
    // First expand the validation section
    const validationSection = screen.getByText('Validation');
    fireEvent.click(validationSection);
    
    const addValidationButton = screen.getByText('Add Validation Rule');
    
    await act(async () => {
      fireEvent.click(addValidationButton);
      await new Promise(resolve => setTimeout(resolve, 350));
    });
    
    expect(mockOnPropertyChange).toHaveBeenCalledWith('validation', [
      {
        type: 'required',
        message: 'This field is required',
      },
    ]);
  });

  it('handles validation rule type change', async () => {
    const { act } = await import('@testing-library/react');
    
    const elementWithValidation: FormElement = {
      ...mockElement,
      validation: [
        {
          type: 'required',
          message: 'This field is required',
        },
      ],
    };

    render(<PropertyPanel element={elementWithValidation} onPropertyChange={mockOnPropertyChange} />);
    
    // First expand the validation section
    const validationSection = screen.getByText('Validation');
    fireEvent.click(validationSection);
    
    const validationSelect = screen.getByDisplayValue('Required');
    
    await act(async () => {
      fireEvent.change(validationSelect, { target: { value: 'email' } });
      await new Promise(resolve => setTimeout(resolve, 350));
    });
    
    expect(mockOnPropertyChange).toHaveBeenCalledWith('validation', [
      {
        type: 'email',
        message: 'This field is required',
      },
    ]);
  });

  it('handles validation rule removal', async () => {
    const { act } = await import('@testing-library/react');
    
    const elementWithValidation: FormElement = {
      ...mockElement,
      validation: [
        {
          type: 'required',
          message: 'This field is required',
        },
      ],
    };

    render(<PropertyPanel element={elementWithValidation} onPropertyChange={mockOnPropertyChange} />);
    
    // First expand the validation section
    const validationSection = screen.getByText('Validation');
    fireEvent.click(validationSection);
    
    const removeButton = screen.getByLabelText('Remove Validation Rule');
    
    await act(async () => {
      fireEvent.click(removeButton);
      await new Promise(resolve => setTimeout(resolve, 350));
    });
    
    expect(mockOnPropertyChange).toHaveBeenCalledWith('validation', []);
  });

  it('shows number input for numeric validation rules', () => {
    const elementWithValidation: FormElement = {
      ...mockElement,
      validation: [
        {
          type: 'min-length',
          value: 5,
          message: 'Minimum 5 characters',
        },
      ],
    };

    render(<PropertyPanel element={elementWithValidation} onPropertyChange={mockOnPropertyChange} />);
    
    // First expand the validation section
    const validationSection = screen.getByText('Validation');
    fireEvent.click(validationSection);
    
    const numberInput = screen.getByDisplayValue('5');
    expect(numberInput).toHaveAttribute('type', 'number');
    expect(numberInput).toHaveAttribute('min', '0');
  });

  it('handles real-time label changes with validation', async () => {
    const { act } = await import('@testing-library/react');
    
    render(<PropertyPanel element={mockElement} onPropertyChange={mockOnPropertyChange} />);
    
    const labelInput = screen.getByDisplayValue('Test Label');
    
    // Test valid label change
    await act(async () => {
      fireEvent.change(labelInput, { target: { value: 'New Label' } });
      
      // Wait for debounced update
      await new Promise(resolve => setTimeout(resolve, 350));
    });
    
    expect(mockOnPropertyChange).toHaveBeenCalledWith('label', 'New Label');
  });

  it('shows validation error for empty label', async () => {
    const { act } = await import('@testing-library/react');
    
    render(<PropertyPanel element={mockElement} onPropertyChange={mockOnPropertyChange} />);
    
    const labelInput = screen.getByDisplayValue('Test Label');
    
    // Clear the label
    await act(async () => {
      fireEvent.change(labelInput, { target: { value: '' } });
      
      // Wait for validation
      await new Promise(resolve => setTimeout(resolve, 350));
    });
    
    // Should show error (translation key since we're mocking)
    expect(screen.getByText('formEditor.validation.errors.labelRequired')).toBeInTheDocument();
    expect(labelInput).toHaveClass('error');
    
    // Should not call onPropertyChange for invalid value
    expect(mockOnPropertyChange).not.toHaveBeenCalledWith('label', '');
  });

  it('shows validation error for too long label', async () => {
    const { act } = await import('@testing-library/react');
    
    render(<PropertyPanel element={mockElement} onPropertyChange={mockOnPropertyChange} />);
    
    const labelInput = screen.getByDisplayValue('Test Label');
    const longLabel = 'a'.repeat(101);
    
    await act(async () => {
      fireEvent.change(labelInput, { target: { value: longLabel } });
      
      await new Promise(resolve => setTimeout(resolve, 350));
    });
    
    expect(screen.getByText('formEditor.validation.errors.labelTooLong')).toBeInTheDocument();
    expect(mockOnPropertyChange).not.toHaveBeenCalledWith('label', longLabel);
  });

  it('validates options for choice elements', async () => {
    const { act } = await import('@testing-library/react');
    
    const choiceElement: FormElement = {
      ...mockElement,
      type: 'single-choice',
      options: ['Option 1'],
    };

    render(<PropertyPanel element={choiceElement} onPropertyChange={mockOnPropertyChange} />);
    
    // Remove the only option
    const removeButton = screen.getByLabelText('Remove Option');
    
    await act(async () => {
      fireEvent.click(removeButton);
      await new Promise(resolve => setTimeout(resolve, 350));
    });
    
    expect(screen.getByText('formEditor.validation.errors.optionsRequired')).toBeInTheDocument();
  });

  it('prevents duplicate options', async () => {
    const { act } = await import('@testing-library/react');
    
    const choiceElement: FormElement = {
      ...mockElement,
      type: 'single-choice',
      options: ['Option 1', 'Option 2'],
    };

    render(<PropertyPanel element={choiceElement} onPropertyChange={mockOnPropertyChange} />);
    
    // Change second option to duplicate first
    const optionInputs = screen.getAllByDisplayValue(/Option/);
    
    await act(async () => {
      fireEvent.change(optionInputs[1], { target: { value: 'Option 1' } });
      
      await new Promise(resolve => setTimeout(resolve, 350));
    });
    
    expect(screen.getByText('formEditor.validation.errors.duplicateOptions')).toBeInTheDocument();
  });

  it('validates regex patterns', async () => {
    const { act } = await import('@testing-library/react');
    
    const elementWithRegex: FormElement = {
      ...mockElement,
      validation: [
        {
          type: 'regex',
          value: '[invalid',
          message: 'Invalid pattern',
        },
      ],
    };

    render(<PropertyPanel element={elementWithRegex} onPropertyChange={mockOnPropertyChange} />);
    
    // Expand validation section
    const validationSection = screen.getByText('Validation');
    fireEvent.click(validationSection);
    
    // Change regex value to invalid pattern
    const regexInput = screen.getByDisplayValue('[invalid');
    
    await act(async () => {
      fireEvent.change(regexInput, { target: { value: '[invalid(' } });
      
      await new Promise(resolve => setTimeout(resolve, 350));
    });
    
    expect(screen.getByText('formEditor.validation.errors.invalidRegex')).toBeInTheDocument();
  });

  it('shows real-time color updates', () => {
    render(<PropertyPanel element={mockElement} onPropertyChange={mockOnPropertyChange} />);
    
    const colorInput = screen.getByLabelText('Color');
    fireEvent.change(colorInput, { target: { value: '#ff0000' } });
    
    // Should show pending change immediately
    expect(colorInput).toHaveValue('#ff0000');
  });

  it('handles styling changes with real-time updates', () => {
    render(<PropertyPanel element={mockElement} onPropertyChange={mockOnPropertyChange} />);
    
    const widthSelect = screen.getByDisplayValue('Full Width');
    fireEvent.change(widthSelect, { target: { value: 'half' } });
    
    // Should show pending change immediately
    expect(widthSelect).toHaveValue('half');
  });

  it('clears validation errors when element changes', () => {
    const { rerender } = render(<PropertyPanel element={mockElement} onPropertyChange={mockOnPropertyChange} />);
    
    const labelInput = screen.getByDisplayValue('Test Label');
    fireEvent.change(labelInput, { target: { value: '' } });
    
    // Change to different element
    const newElement: FormElement = {
      ...mockElement,
      id: 'different-element',
      label: 'Different Label',
    };
    
    rerender(<PropertyPanel element={newElement} onPropertyChange={mockOnPropertyChange} />);
    
    // Error should be cleared
    expect(screen.queryByText('Label is required')).not.toBeInTheDocument();
  });

  it('toggles section expansion', () => {
    render(<PropertyPanel element={mockElement} onPropertyChange={mockOnPropertyChange} />);
    
    const generalSection = screen.getByText('General');
    
    // The section should start expanded
    expect(screen.getByDisplayValue('Test Label')).toBeInTheDocument();
    
    // Click to collapse
    fireEvent.click(generalSection);
    
    // The content should be hidden (not in document)
    expect(screen.queryByDisplayValue('Test Label')).not.toBeInTheDocument();
    
    // Click again to expand
    fireEvent.click(generalSection);
    
    // The content should be visible again
    expect(screen.getByDisplayValue('Test Label')).toBeInTheDocument();
  });

  it('renders collapse button when onToggleCollapse is provided', () => {
    const mockOnToggleCollapse = jest.fn();
    render(
      <PropertyPanel 
        element={mockElement} 
        onPropertyChange={mockOnPropertyChange}
        onToggleCollapse={mockOnToggleCollapse}
      />
    );
    
    const collapseButton = screen.getByLabelText('Collapse Properties');
    expect(collapseButton).toBeInTheDocument();
    
    fireEvent.click(collapseButton);
    expect(mockOnToggleCollapse).toHaveBeenCalledTimes(1);
  });
});