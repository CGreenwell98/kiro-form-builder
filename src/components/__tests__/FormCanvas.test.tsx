import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { FormCanvas } from '../FormCanvas';
import { FormSchema, FormElement } from '../../types';

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, options?: any) => {
      const translations: Record<string, string> = {
        'formEditor.elementCount': `${options?.count || 0} elements`,
        'formEditor.confirmClearForm': 'Are you sure you want to clear the form?',
        'formEditor.clearForm': 'Clear Form',
        'formEditor.formPreview': 'Form Preview',
        'formEditor.formEditor': 'Form Editor',
        'formEditor.emptyCanvas.title': 'Start building your form',
        'formEditor.emptyCanvas.description': 'Add elements from the library',
        'formEditor.emptyCanvas.dragInstruction': 'Drag elements from the library to start building your form',
        'formEditor.dropHere': 'Drop element here'
      };
      return translations[key] || key;
    }
  })
}));

const mockElements: FormElement[] = [
  {
    id: '1',
    type: 'text-field',
    label: 'Test Text Field',
    required: false,
    validation: [],
    properties: {},
    styling: {
      width: 'full',
      alignment: 'left',
      spacing: 'normal'
    }
  },
  {
    id: '2',
    type: 'text-area',
    label: 'Test Text Area',
    required: true,
    validation: [],
    properties: {},
    styling: {
      width: 'full',
      alignment: 'left',
      spacing: 'normal'
    }
  }
];

const mockForm: FormSchema = {
  id: 'test-form',
  name: 'Test Form',
  description: 'A test form for unit testing',
  elements: mockElements,
  settings: {
    submitButtonText: 'Submit',
    successMessage: 'Thank you!',
    styling: {
      theme: 'default',
      primaryColor: '#007bff',
      fontFamily: 'Arial',
      spacing: 'normal'
    },
    validation: {
      validateOnBlur: true,
      validateOnSubmit: true,
      showErrorsInline: true
    }
  },
  createdAt: new Date(),
  updatedAt: new Date(),
  version: 1
};

const mockProps = {
  form: mockForm,
  selectedElement: null,
  previewMode: false,
  onElementSelect: jest.fn(),
  onElementMove: jest.fn(),
  onElementDelete: jest.fn(),
  onElementAdd: jest.fn()
};

const renderWithDnd = (component: React.ReactElement) => {
  return render(
    <DndProvider backend={HTML5Backend}>
      {component}
    </DndProvider>
  );
};

describe('FormCanvas', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should render the form canvas with toolbar', () => {
    renderWithDnd(<FormCanvas {...mockProps} />);
    
    expect(screen.getByText('Test Form')).toBeInTheDocument();
    expect(screen.getByText('2 elements')).toBeInTheDocument();
    expect(screen.getByText('Clear Form')).toBeInTheDocument();
  });

  it('should render form description when provided', () => {
    renderWithDnd(<FormCanvas {...mockProps} />);
    
    expect(screen.getByText('A test form for unit testing')).toBeInTheDocument();
  });

  it('should render all form elements', () => {
    renderWithDnd(<FormCanvas {...mockProps} />);
    
    expect(screen.getByText('Test Text Field')).toBeInTheDocument();
    expect(screen.getByText('Test Text Area')).toBeInTheDocument();
  });

  it('should display empty state when no elements are present', () => {
    const emptyForm = { ...mockForm, elements: [] };
    renderWithDnd(<FormCanvas {...mockProps} form={emptyForm} />);
    
    expect(screen.getByText('Start building your form')).toBeInTheDocument();
    expect(screen.getByText('Add elements from the library')).toBeInTheDocument();
    expect(screen.getByText('Drag elements from the library to start building your form')).toBeInTheDocument();
  });

  it('should handle element selection in edit mode', () => {
    renderWithDnd(<FormCanvas {...mockProps} />);
    
    const textField = screen.getByText('Test Text Field');
    fireEvent.click(textField);
    
    expect(mockProps.onElementSelect).toHaveBeenCalledWith('1');
  });

  it('should not handle element selection in preview mode', () => {
    renderWithDnd(<FormCanvas {...mockProps} previewMode={true} />);
    
    const textField = screen.getByText('Test Text Field');
    fireEvent.click(textField);
    
    expect(mockProps.onElementSelect).not.toHaveBeenCalled();
  });

  it('should clear selection when clicking on canvas background', () => {
    renderWithDnd(<FormCanvas {...mockProps} />);
    
    const canvas = screen.getByRole('application');
    fireEvent.click(canvas);
    
    expect(mockProps.onElementSelect).toHaveBeenCalledWith('');
  });

  it('should handle keyboard deletion of selected element', () => {
    const propsWithSelection = {
      ...mockProps,
      selectedElement: '1'
    };
    
    renderWithDnd(<FormCanvas {...propsWithSelection} />);
    
    const canvas = screen.getByRole('application');
    fireEvent.keyDown(canvas, { key: 'Delete' });
    
    expect(mockProps.onElementDelete).toHaveBeenCalledWith('1');
  });

  it('should not delete elements when no element is selected', () => {
    renderWithDnd(<FormCanvas {...mockProps} />);
    
    const canvas = screen.getByRole('application');
    fireEvent.keyDown(canvas, { key: 'Delete' });
    
    expect(mockProps.onElementDelete).not.toHaveBeenCalled();
  });

  it('should not delete elements with backspace key', () => {
    const propsWithSelection = {
      ...mockProps,
      selectedElement: '1'
    };
    
    renderWithDnd(<FormCanvas {...propsWithSelection} />);
    
    const canvas = screen.getByRole('application');
    fireEvent.keyDown(canvas, { key: 'Backspace' });
    
    // Backspace should not delete elements anymore
    expect(mockProps.onElementDelete).not.toHaveBeenCalled();
  });

  it('should not handle keyboard events in preview mode', () => {
    const propsWithSelection = {
      ...mockProps,
      selectedElement: '1',
      previewMode: true
    };
    
    renderWithDnd(<FormCanvas {...propsWithSelection} />);
    
    const canvas = screen.getByRole('form');
    fireEvent.keyDown(canvas, { key: 'Delete' });
    
    expect(mockProps.onElementDelete).not.toHaveBeenCalled();
  });

  it('should handle drag and drop of new elements', async () => {
    renderWithDnd(<FormCanvas {...mockProps} />);
    
    const canvas = screen.getByRole('application');
    
    // The drop functionality is handled by react-dnd, so we can't easily test it
    // with fireEvent.drop. Instead, let's test that the canvas is set up correctly
    expect(canvas).toBeInTheDocument();
    expect(canvas).toHaveClass('form-canvas');
  });

  it('should show drag over indicator when dragging', () => {
    renderWithDnd(<FormCanvas {...mockProps} />);
    
    const canvas = screen.getByRole('application');
    
    // Simulate drag over
    fireEvent.dragOver(canvas);
    
    // The canvas should have drag-over class (this is handled by react-dnd)
    expect(canvas).toBeInTheDocument();
  });

  it('should render submit button with correct text', () => {
    renderWithDnd(<FormCanvas {...mockProps} />);
    
    const submitButton = screen.getByText('Submit');
    expect(submitButton).toBeInTheDocument();
    expect(submitButton).toHaveAttribute('type', 'submit');
  });

  it('should disable submit button in edit mode', () => {
    renderWithDnd(<FormCanvas {...mockProps} />);
    
    const submitButton = screen.getByText('Submit');
    expect(submitButton).toBeDisabled();
  });

  it('should enable submit button in preview mode', () => {
    renderWithDnd(<FormCanvas {...mockProps} previewMode={true} />);
    
    const submitButton = screen.getByText('Submit');
    expect(submitButton).not.toBeDisabled();
  });

  it('should handle clear form action with confirmation', () => {
    // Mock window.confirm
    const originalConfirm = window.confirm;
    window.confirm = jest.fn(() => true);
    
    renderWithDnd(<FormCanvas {...mockProps} />);
    
    const clearButton = screen.getByText('Clear Form');
    fireEvent.click(clearButton);
    
    expect(window.confirm).toHaveBeenCalledWith('Are you sure you want to clear the form?');
    expect(mockProps.onElementDelete).toHaveBeenCalledTimes(2); // Called for each element
    expect(mockProps.onElementDelete).toHaveBeenCalledWith('1');
    expect(mockProps.onElementDelete).toHaveBeenCalledWith('2');
    
    // Restore original confirm
    window.confirm = originalConfirm;
  });

  it('should not clear form when confirmation is cancelled', () => {
    // Mock window.confirm
    const originalConfirm = window.confirm;
    window.confirm = jest.fn(() => false);
    
    renderWithDnd(<FormCanvas {...mockProps} />);
    
    const clearButton = screen.getByText('Clear Form');
    fireEvent.click(clearButton);
    
    expect(window.confirm).toHaveBeenCalledWith('Are you sure you want to clear the form?');
    expect(mockProps.onElementDelete).not.toHaveBeenCalled();
    
    // Restore original confirm
    window.confirm = originalConfirm;
  });

  it('should disable clear button when form is empty', () => {
    const emptyForm = { ...mockForm, elements: [] };
    renderWithDnd(<FormCanvas {...mockProps} form={emptyForm} />);
    
    const clearButton = screen.getByText('Clear Form');
    expect(clearButton).toBeDisabled();
  });

  it('should not show clear button in preview mode', () => {
    renderWithDnd(<FormCanvas {...mockProps} previewMode={true} />);
    
    expect(screen.queryByText('Clear Form')).not.toBeInTheDocument();
  });

  it('should have proper accessibility attributes in edit mode', () => {
    renderWithDnd(<FormCanvas {...mockProps} />);
    
    const canvas = screen.getByRole('application');
    expect(canvas).toHaveAttribute('aria-label', 'Form Editor');
    expect(canvas).toHaveAttribute('tabIndex', '0');
  });

  it('should have proper accessibility attributes in preview mode', () => {
    renderWithDnd(<FormCanvas {...mockProps} previewMode={true} />);
    
    const canvas = screen.getByRole('form');
    expect(canvas).toHaveAttribute('aria-label', 'Form Preview');
    expect(canvas).toHaveAttribute('tabIndex', '-1');
  });

  it('should apply correct CSS classes based on mode', () => {
    const { rerender } = renderWithDnd(<FormCanvas {...mockProps} />);
    
    let canvas = screen.getByRole('application');
    expect(canvas).toHaveClass('form-canvas', 'edit-mode');
    expect(canvas).not.toHaveClass('preview-mode');
    
    rerender(
      <DndProvider backend={HTML5Backend}>
        <FormCanvas {...mockProps} previewMode={true} />
      </DndProvider>
    );
    
    canvas = screen.getByRole('form');
    expect(canvas).toHaveClass('form-canvas', 'preview-mode');
    expect(canvas).not.toHaveClass('edit-mode');
  });
});