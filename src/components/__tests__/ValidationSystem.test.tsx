import { render, screen, fireEvent } from '@testing-library/react';
import { PropertyPanel } from '../PropertyPanel';
import { FormElementRenderer } from '../FormElementRenderer';
import { FormElement } from '../../types';

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: any) => {
      const translations: Record<string, string> = {
        'formEditor.validation.required': 'Required',
        'formEditor.validation.email': 'Email',
        'formEditor.validation.phone': 'Phone',
        'formEditor.validation.url': 'URL',
        'formEditor.validation.regex': 'Custom Pattern',
        'formEditor.validation.minLength': 'Min Length',
        'formEditor.validation.maxLength': 'Max Length',
        'formEditor.validation.minValue': 'Min Value',
        'formEditor.validation.maxValue': 'Max Value',
        'formEditor.validation.quickPatterns': 'Quick Patterns',
        'formEditor.validation.customMessage': 'Custom Error Message',
        'formEditor.validation.messagePlaceholder': 'Enter validation message',
        'formEditor.validation.regexLabel': 'Regular Expression',
        'formEditor.validation.regexPlaceholder': 'Regular expression pattern',
        'formEditor.validation.regexExamples': 'Examples: ^[A-Z]{2,3}$ (2-3 uppercase letters), \\d{4} (4 digits)',
        'formEditor.validation.minLengthLabel': 'Minimum Length',
        'formEditor.validation.maxLengthLabel': 'Maximum Length',
        'formEditor.validation.minValueLabel': 'Minimum Value',
        'formEditor.validation.maxValueLabel': 'Maximum Value',
        'formEditor.validation.messages.required': 'This field is required',
        'formEditor.validation.messages.email': 'Please enter a valid email address',
        'formEditor.validation.messages.phone': 'Please enter a valid phone number',
        'formEditor.validation.messages.url': 'Please enter a valid URL',
        'formEditor.validation.messages.minLength': 'Must be at least {{value}} characters long',
        'formEditor.validation.messages.maxLength': 'Must be no more than {{value}} characters long',
        'formEditor.validation.messages.minValue': 'Must be at least {{value}}',
        'formEditor.validation.messages.maxValue': 'Must be no more than {{value}}',
        'formEditor.validation.messages.regex': 'Please enter a value matching the required pattern',
        'formEditor.validation.indicators.required': 'Required field',
        'formEditor.validation.indicators.email': 'Email format required',
        'formEditor.validation.indicators.phone': 'Phone number format',
        'formEditor.validation.indicators.url': 'URL format required',
        'formEditor.validation.indicators.minLength': 'Min {{value}} characters',
        'formEditor.validation.indicators.maxLength': 'Max {{value}} characters',
        'formEditor.validation.indicators.minValue': 'Min value {{value}}',
        'formEditor.validation.indicators.maxValue': 'Max value {{value}}',
        'formEditor.validation.indicators.regex': 'Custom pattern required',
        'formEditor.sections.validation': 'Validation',
        'formEditor.addValidationRule': 'Add Validation Rule',
        'formEditor.removeValidationRule': 'Remove Validation Rule',
        'accessibility.deleteElement': 'Delete element',
        'accessibility.dragToReorder': 'Drag to reorder',
      };
      
      if (params && key.includes('{{value}}')) {
        return translations[key]?.replace('{{value}}', String(params.value)) || key;
      }
      
      return translations[key] || key;
    },
  }),
}));

// Mock react-dnd
jest.mock('react-dnd', () => ({
  useDrag: () => [{ isDragging: false }, jest.fn()],
  useDrop: () => [{ isOver: false }, jest.fn()],
}));

const createTestElement = (overrides: Partial<FormElement> = {}): FormElement => ({
  id: 'test-element',
  type: 'text-field',
  label: 'Test Field',
  placeholder: 'Enter text',
  required: false,
  validation: [],
  properties: {},
  styling: {
    width: 'full',
    alignment: 'left',
    spacing: 'normal',
  },
  ...overrides,
});

describe('Validation System Integration', () => {
  const mockOnPropertyChange = jest.fn();
  const mockOnSelect = jest.fn();
  const mockOnMove = jest.fn();
  const mockOnDelete = jest.fn();
  const mockOnElementAdd = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Validation Rule Builder', () => {
    it('provides quick pattern buttons for common validation types', () => {
      const element = createTestElement();
      render(<PropertyPanel element={element} onPropertyChange={mockOnPropertyChange} />);
      
      // Expand validation section
      fireEvent.click(screen.getByText('Validation'));
      
      // Check for quick pattern buttons
      expect(screen.getByText('Required')).toBeInTheDocument();
      expect(screen.getByText('Email')).toBeInTheDocument();
      expect(screen.getByText('Phone')).toBeInTheDocument();
      expect(screen.getByText('URL')).toBeInTheDocument();
    });

    it('adds validation rules using quick pattern buttons', () => {
      const element = createTestElement();
      render(<PropertyPanel element={element} onPropertyChange={mockOnPropertyChange} />);
      
      // Expand validation section
      fireEvent.click(screen.getByText('Validation'));
      
      // Click email pattern button
      fireEvent.click(screen.getByText('Email'));
      
      expect(mockOnPropertyChange).toHaveBeenCalledWith('validation', [
        {
          type: 'email',
          message: 'Please enter a valid email address',
        },
      ]);
    });

    it('disables pattern buttons when rule already exists', () => {
      const element = createTestElement({
        validation: [
          { type: 'required', message: 'This field is required' },
        ],
      });
      render(<PropertyPanel element={element} onPropertyChange={mockOnPropertyChange} />);
      
      // Expand validation section
      fireEvent.click(screen.getByText('Validation'));
      
      const requiredButtons = screen.getAllByText('Required');
      const patternButton = requiredButtons.find(button => 
        button.classList.contains('pattern-btn')
      );
      expect(patternButton).toBeDisabled();
    });

    it('allows adding custom regex validation rules', () => {
      // Test with an element that already has a validation rule
      const elementWithRule = createTestElement({
        validation: [
          { type: 'required', message: 'This field is required' },
        ],
      });
      
      const { container } = render(<PropertyPanel element={elementWithRule} onPropertyChange={mockOnPropertyChange} />);
      
      // Expand validation section
      const validationButtons = screen.getAllByText('Validation');
      fireEvent.click(validationButtons[0]);
      
      // Find the select element by its class
      const typeSelect = container.querySelector('.rule-type-select') as HTMLSelectElement;
      expect(typeSelect).toBeInTheDocument();
      
      // Change type to regex
      fireEvent.change(typeSelect, { target: { value: 'regex' } });
      
      expect(mockOnPropertyChange).toHaveBeenCalledWith('validation', [
        {
          type: 'regex',
          message: 'This field is required',
        },
      ]);
    });

    it('shows appropriate input fields for different validation types', () => {
      const element = createTestElement({
        validation: [
          { type: 'min-length', value: 5, message: 'Too short' },
          { type: 'regex', value: '^[A-Z]+$', message: 'Uppercase only' },
        ],
      });
      render(<PropertyPanel element={element} onPropertyChange={mockOnPropertyChange} />);
      
      // Expand validation section
      fireEvent.click(screen.getByText('Validation'));
      
      // Should show number input for min-length
      const numberInput = screen.getByDisplayValue('5');
      expect(numberInput).toHaveAttribute('type', 'number');
      
      // Should show text input for regex
      const textInput = screen.getByDisplayValue('^[A-Z]+$');
      expect(textInput).toHaveAttribute('type', 'text');
      
      // Should show regex examples
      expect(screen.getByText(/Examples:/)).toBeInTheDocument();
    });
  });

  describe('Custom Error Messages', () => {
    it('allows customizing error messages for validation rules', () => {
      const element = createTestElement({
        validation: [
          { type: 'required', message: 'This field is required' },
        ],
      });
      render(<PropertyPanel element={element} onPropertyChange={mockOnPropertyChange} />);
      
      // Expand validation section
      fireEvent.click(screen.getByText('Validation'));
      
      // Find and update the custom message input
      const messageInput = screen.getByDisplayValue('This field is required');
      fireEvent.change(messageInput, { target: { value: 'Please fill this out' } });
      
      expect(mockOnPropertyChange).toHaveBeenCalledWith('validation', [
        {
          type: 'required',
          message: 'Please fill this out',
        },
      ]);
    });

    it('provides default messages for different validation types', () => {
      const element = createTestElement();
      render(<PropertyPanel element={element} onPropertyChange={mockOnPropertyChange} />);
      
      // Expand validation section
      fireEvent.click(screen.getByText('Validation'));
      
      // Add email validation
      fireEvent.click(screen.getByText('Email'));
      
      expect(mockOnPropertyChange).toHaveBeenCalledWith('validation', [
        {
          type: 'email',
          message: 'Please enter a valid email address',
        },
      ]);
    });
  });

  describe('Validation Indicators in Preview', () => {
    it('shows validation indicators in preview mode', () => {
      const element = createTestElement({
        validation: [
          { type: 'required', message: 'This field is required' },
          { type: 'email', message: 'Please enter a valid email' },
          { type: 'min-length', value: 5, message: 'At least 5 characters' },
        ],
      });

      render(
        <FormElementRenderer
          element={element}
          index={0}
          isSelected={false}
          previewMode={true}
          onSelect={mockOnSelect}
          onMove={mockOnMove}
          onDelete={mockOnDelete}
          onElementAdd={mockOnElementAdd}
        />
      );

      // Should show validation indicators
      expect(screen.getByText('Required field')).toBeInTheDocument();
      expect(screen.getByText('Email format required')).toBeInTheDocument();
      // Check for the min-length indicator text (even if not interpolated in test)
      expect(screen.getByText(/Min.*characters/)).toBeInTheDocument();
    });

    it('shows validation messages in preview mode', () => {
      const element = createTestElement({
        validation: [
          { type: 'required', message: 'This field is required' },
          { type: 'email', message: 'Please enter a valid email address' },
        ],
      });

      render(
        <FormElementRenderer
          element={element}
          index={0}
          isSelected={false}
          previewMode={true}
          onSelect={mockOnSelect}
          onMove={mockOnMove}
          onDelete={mockOnDelete}
          onElementAdd={mockOnElementAdd}
        />
      );

      // Should show validation messages
      expect(screen.getByText('This field is required')).toBeInTheDocument();
      expect(screen.getByText('Please enter a valid email address')).toBeInTheDocument();
    });

    it('does not show validation indicators in edit mode', () => {
      const element = createTestElement({
        validation: [
          { type: 'required', message: 'This field is required' },
        ],
      });

      render(
        <FormElementRenderer
          element={element}
          index={0}
          isSelected={false}
          previewMode={false}
          onSelect={mockOnSelect}
          onMove={mockOnMove}
          onDelete={mockOnDelete}
          onElementAdd={mockOnElementAdd}
        />
      );

      // Should not show validation indicators in edit mode
      expect(screen.queryByText('Required field')).not.toBeInTheDocument();
      expect(screen.queryByText('This field is required')).not.toBeInTheDocument();
    });

    it('shows appropriate icons for different validation types', () => {
      const element = createTestElement({
        validation: [
          { type: 'required', message: 'Required' },
          { type: 'email', message: 'Email' },
          { type: 'phone', message: 'Phone' },
          { type: 'url', message: 'URL' },
          { type: 'regex', message: 'Pattern' },
        ],
      });

      const { container } = render(
        <FormElementRenderer
          element={element}
          index={0}
          isSelected={false}
          previewMode={true}
          onSelect={mockOnSelect}
          onMove={mockOnMove}
          onDelete={mockOnDelete}
          onElementAdd={mockOnElementAdd}
        />
      );

      // Check for validation indicator icons (these are rendered as text content)
      const indicators = container.querySelectorAll('.validation-indicator');
      expect(indicators).toHaveLength(5);
      
      // Check for specific indicator content
      expect(screen.getByText('●')).toBeInTheDocument(); // required
      expect(screen.getByText('@')).toBeInTheDocument(); // email
      expect(screen.getByText('📞')).toBeInTheDocument(); // phone
      expect(screen.getByText('🔗')).toBeInTheDocument(); // url
      expect(screen.getByText('.*')).toBeInTheDocument(); // regex
    });
  });

  describe('Validation Rule Management', () => {
    it('allows removing validation rules', () => {
      const element = createTestElement({
        validation: [
          { type: 'required', message: 'This field is required' },
          { type: 'email', message: 'Please enter a valid email' },
        ],
      });
      render(<PropertyPanel element={element} onPropertyChange={mockOnPropertyChange} />);
      
      // Expand validation section
      fireEvent.click(screen.getByText('Validation'));
      
      // Remove first validation rule
      const removeButtons = screen.getAllByLabelText('Remove Validation Rule');
      fireEvent.click(removeButtons[0]);
      
      expect(mockOnPropertyChange).toHaveBeenCalledWith('validation', [
        { type: 'email', message: 'Please enter a valid email' },
      ]);
    });

    it('allows changing validation rule types', () => {
      const element = createTestElement({
        validation: [
          { type: 'required', message: 'This field is required' },
        ],
      });
      render(<PropertyPanel element={element} onPropertyChange={mockOnPropertyChange} />);
      
      // Expand validation section
      fireEvent.click(screen.getByText('Validation'));
      
      // Change validation type
      const typeSelect = screen.getByDisplayValue('Required');
      fireEvent.change(typeSelect, { target: { value: 'email' } });
      
      expect(mockOnPropertyChange).toHaveBeenCalledWith('validation', [
        { type: 'email', message: 'This field is required' },
      ]);
    });

    it('updates validation rule values for numeric types', () => {
      const element = createTestElement({
        validation: [
          { type: 'min-length', value: 5, message: 'Too short' },
        ],
      });
      render(<PropertyPanel element={element} onPropertyChange={mockOnPropertyChange} />);
      
      // Expand validation section
      fireEvent.click(screen.getByText('Validation'));
      
      // Update the value
      const valueInput = screen.getByDisplayValue('5');
      fireEvent.change(valueInput, { target: { value: '10' } });
      
      expect(mockOnPropertyChange).toHaveBeenCalledWith('validation', [
        { type: 'min-length', value: 10, message: 'Too short' },
      ]);
    });
  });
});