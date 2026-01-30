import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormPreview } from '../FormPreview';
import { FormSchema } from '../../types';
import '../../i18n';

// Mock form data for testing
const mockForm: FormSchema = {
  id: 'test-form',
  name: 'Test Form',
  description: 'A test form for preview',
  elements: [
    {
      id: 'text-1',
      type: 'text-field',
      label: 'Name',
      placeholder: 'Enter your name',
      required: true,
      validation: [
        {
          type: 'required',
          message: 'Name is required',
        },
        {
          type: 'min-length',
          value: 2,
          message: 'Name must be at least 2 characters',
        },
      ],
      properties: {},
      styling: {
        width: 'full',
        alignment: 'left',
        spacing: 'normal',
      },
    },
    {
      id: 'email-1',
      type: 'text-field',
      label: 'Email',
      placeholder: 'Enter your email',
      required: true,
      validation: [
        {
          type: 'required',
          message: 'Email is required',
        },
        {
          type: 'email',
          message: 'Please enter a valid email',
        },
      ],
      properties: {},
      styling: {
        width: 'full',
        alignment: 'left',
        spacing: 'normal',
      },
    },
    {
      id: 'choice-1',
      type: 'single-choice',
      label: 'Favorite Color',
      required: false,
      validation: [],
      options: ['Red', 'Blue', 'Green'],
      properties: {},
      styling: {
        width: 'full',
        alignment: 'left',
        spacing: 'normal',
      },
    },
  ],
  settings: {
    submitButtonText: 'Submit Form',
    successMessage: 'Thank you for your submission!',
    styling: {
      theme: 'default',
      primaryColor: '#007bff',
      fontFamily: 'Arial, sans-serif',
      spacing: 'normal',
    },
    validation: {
      validateOnBlur: true,
      validateOnSubmit: true,
      showErrorsInline: true,
    },
  },
  createdAt: new Date(),
  updatedAt: new Date(),
  version: 1,
};

describe('FormPreview', () => {
  const mockOnClose = jest.fn();

  beforeEach(() => {
    mockOnClose.mockClear();
  });

  it('renders nothing when not open', () => {
    render(
      <FormPreview
        form={mockForm}
        isOpen={false}
        onClose={mockOnClose}
      />
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders modal when open', () => {
    render(
      <FormPreview
        form={mockForm}
        isOpen={true}
        onClose={mockOnClose}
      />
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText('Preview: Test Form')).toBeInTheDocument();
    expect(screen.getByText('A test form for preview')).toBeInTheDocument();
  });

  it('displays all form elements', () => {
    render(
      <FormPreview
        form={mockForm}
        isOpen={true}
        onClose={mockOnClose}
      />
    );

    expect(screen.getByLabelText('Name')).toBeInTheDocument();
    expect(screen.getByLabelText('Email')).toBeInTheDocument();
    expect(screen.getByText('Favorite Color')).toBeInTheDocument();
    expect(screen.getByText('Red')).toBeInTheDocument();
    expect(screen.getByText('Blue')).toBeInTheDocument();
    expect(screen.getByText('Green')).toBeInTheDocument();
  });

  it('shows validation indicators for elements with validation rules', () => {
    render(
      <FormPreview
        form={mockForm}
        isOpen={true}
        onClose={mockOnClose}
      />
    );

    // Check for required field indicators
    expect(screen.getAllByText('Required field')).toHaveLength(2);
    expect(screen.getByText('Min 2 characters')).toBeInTheDocument();
    expect(screen.getByText('Email format required')).toBeInTheDocument();
  });

  it('handles device view switching', async () => {
    const user = userEvent.setup();
    
    render(
      <FormPreview
        form={mockForm}
        isOpen={true}
        onClose={mockOnClose}
        deviceView="desktop"
      />
    );

    const tabletBtn = screen.getByLabelText('Tablet view');
    const mobileBtn = screen.getByLabelText('Mobile view');

    await user.click(tabletBtn);
    expect(tabletBtn).toHaveClass('active');

    await user.click(mobileBtn);
    expect(mobileBtn).toHaveClass('active');
  });

  it('validates form inputs on blur when enabled', async () => {
    const user = userEvent.setup();
    
    render(
      <FormPreview
        form={mockForm}
        isOpen={true}
        onClose={mockOnClose}
      />
    );

    const nameInput = screen.getByLabelText('Name');
    
    // Focus and blur without entering text
    await user.click(nameInput);
    await user.tab();

    await waitFor(() => {
      expect(screen.getByText('Name is required')).toBeInTheDocument();
    });
  });

  it('validates email format', async () => {
    const user = userEvent.setup();
    
    render(
      <FormPreview
        form={mockForm}
        isOpen={true}
        onClose={mockOnClose}
      />
    );

    const emailInput = screen.getByLabelText('Email');
    
    await user.type(emailInput, 'invalid-email');
    await user.tab();

    await waitFor(() => {
      expect(screen.getByText('Please enter a valid email')).toBeInTheDocument();
    });
  });

  it('validates minimum length', async () => {
    const user = userEvent.setup();
    
    render(
      <FormPreview
        form={mockForm}
        isOpen={true}
        onClose={mockOnClose}
      />
    );

    const nameInput = screen.getByLabelText('Name');
    
    await user.type(nameInput, 'A');
    await user.tab();

    await waitFor(() => {
      expect(screen.getByText('Name must be at least 2 characters')).toBeInTheDocument();
    });
  });

  it('handles form submission with validation', async () => {
    const user = userEvent.setup();
    
    render(
      <FormPreview
        form={mockForm}
        isOpen={true}
        onClose={mockOnClose}
      />
    );

    const submitBtn = screen.getByText('Submit Form');
    
    // Try to submit without filling required fields
    await user.click(submitBtn);

    await waitFor(() => {
      expect(screen.getByText('Name is required')).toBeInTheDocument();
      expect(screen.getByText('Email is required')).toBeInTheDocument();
    });
  });

  it('shows success message after valid submission', async () => {
    const user = userEvent.setup();
    
    render(
      <FormPreview
        form={mockForm}
        isOpen={true}
        onClose={mockOnClose}
      />
    );

    const nameInput = screen.getByLabelText('Name');
    const emailInput = screen.getByLabelText('Email');
    const submitBtn = screen.getByText('Submit Form');

    // Fill in valid data
    await user.type(nameInput, 'John Doe');
    await user.type(emailInput, 'john@example.com');
    
    await user.click(submitBtn);

    // Wait for submission to complete
    await waitFor(() => {
      expect(screen.getByText('Thank you for your submission!')).toBeInTheDocument();
    }, { timeout: 2000 });
  });

  it('handles radio button selection', async () => {
    const user = userEvent.setup();
    
    render(
      <FormPreview
        form={mockForm}
        isOpen={true}
        onClose={mockOnClose}
      />
    );

    const redOption = screen.getByLabelText('Red');
    const blueOption = screen.getByLabelText('Blue');

    await user.click(redOption);
    expect(redOption).toBeChecked();
    expect(blueOption).not.toBeChecked();

    await user.click(blueOption);
    expect(blueOption).toBeChecked();
    expect(redOption).not.toBeChecked();
  });

  it('closes modal when close button is clicked', async () => {
    const user = userEvent.setup();
    
    render(
      <FormPreview
        form={mockForm}
        isOpen={true}
        onClose={mockOnClose}
      />
    );

    const closeBtn = screen.getByLabelText('Cancel');
    await user.click(closeBtn);

    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('closes modal when overlay is clicked', async () => {
    const user = userEvent.setup();
    
    render(
      <FormPreview
        form={mockForm}
        isOpen={true}
        onClose={mockOnClose}
      />
    );

    const overlay = screen.getByRole('dialog').parentElement;
    if (overlay) {
      await user.click(overlay);
      expect(mockOnClose).toHaveBeenCalledTimes(1);
    }
  });

  it('closes modal when Escape key is pressed', () => {
    render(
      <FormPreview
        form={mockForm}
        isOpen={true}
        onClose={mockOnClose}
      />
    );

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(mockOnClose).toHaveBeenCalledTimes(1);
  });

  it('handles checkbox multiple selection', async () => {
    const user = userEvent.setup();
    
    const formWithCheckboxes: FormSchema = {
      ...mockForm,
      elements: [
        {
          id: 'multi-1',
          type: 'multiple-choice',
          label: 'Select Options',
          required: false,
          validation: [],
          options: ['Option A', 'Option B', 'Option C'],
          properties: {},
          styling: {
            width: 'full',
            alignment: 'left',
            spacing: 'normal',
          },
        },
      ],
    };

    render(
      <FormPreview
        form={formWithCheckboxes}
        isOpen={true}
        onClose={mockOnClose}
      />
    );

    const optionA = screen.getByLabelText('Option A');
    const optionB = screen.getByLabelText('Option B');

    await user.click(optionA);
    await user.click(optionB);

    expect(optionA).toBeChecked();
    expect(optionB).toBeChecked();

    await user.click(optionA);
    expect(optionA).not.toBeChecked();
    expect(optionB).toBeChecked();
  });

  it('applies custom styling from form settings', () => {
    const customForm: FormSchema = {
      ...mockForm,
      settings: {
        ...mockForm.settings,
        styling: {
          theme: 'default',
          primaryColor: '#ff0000',
          fontFamily: 'Helvetica, sans-serif',
          spacing: 'compact',
        },
      },
    };

    render(
      <FormPreview
        form={customForm}
        isOpen={true}
        onClose={mockOnClose}
      />
    );

    const submitBtn = screen.getByText('Submit Form');
    expect(submitBtn).toHaveStyle({
      backgroundColor: '#ff0000',
      borderColor: '#ff0000',
    });
  });

  it('handles different element widths in desktop view', () => {
    const formWithWidths: FormSchema = {
      ...mockForm,
      elements: [
        {
          ...mockForm.elements[0],
          styling: { ...mockForm.elements[0].styling, width: 'half' },
        },
        {
          ...mockForm.elements[1],
          styling: { ...mockForm.elements[1].styling, width: 'third' },
        },
      ],
    };

    render(
      <FormPreview
        form={formWithWidths}
        isOpen={true}
        onClose={mockOnClose}
        deviceView="desktop"
      />
    );

    const nameWrapper = screen.getByLabelText('Name').closest('.form-element-wrapper');
    const emailWrapper = screen.getByLabelText('Email').closest('.form-element-wrapper');

    expect(nameWrapper).toHaveClass('half');
    expect(emailWrapper).toHaveClass('third');
  });
});