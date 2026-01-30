import React from 'react';
import { screen, fireEvent } from '@testing-library/react';
import { renderWithProviders } from '../../test-utils';
import { FormListPage } from '../FormListPage';

// Mock the services
jest.mock('../../services', () => ({
  FormStorageService: jest.fn().mockImplementation(() => ({
    getAllForms: jest.fn().mockResolvedValue([]),
    deleteForm: jest.fn().mockResolvedValue(undefined),
    duplicateForm: jest.fn().mockResolvedValue({ id: 'new-id', name: 'Copy of Form' }),
  })),
}));

// Mock the hooks
jest.mock('../../hooks/useToast', () => ({
  useToast: () => ({
    showStorageOperation: jest.fn().mockReturnValue('toast-id'),
    updateProgress: jest.fn(),
    update: jest.fn(),
    error: jest.fn(),
  }),
}));

describe('FormListPage FAB Button', () => {
  const mockOnCreateForm = jest.fn();
  const mockOnEditForm = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders the permanent FAB button', async () => {
    renderWithProviders(
      <FormListPage 
        onCreateForm={mockOnCreateForm}
        onEditForm={mockOnEditForm}
      />
    );

    // Wait for component to load
    await screen.findByRole('main');

    // Check that the FAB button is present
    const fabButton = screen.getByRole('button', { name: /create new form - always available/i });
    expect(fabButton).toBeInTheDocument();
    expect(fabButton).toHaveClass('fab-create-btn');
  });

  it('calls onCreateForm when FAB button is clicked', async () => {
    renderWithProviders(
      <FormListPage 
        onCreateForm={mockOnCreateForm}
        onEditForm={mockOnEditForm}
      />
    );

    // Wait for component to load
    await screen.findByRole('main');

    // Click the FAB button
    const fabButton = screen.getByRole('button', { name: /create new form - always available/i });
    fireEvent.click(fabButton);

    expect(mockOnCreateForm).toHaveBeenCalledTimes(1);
  });

  it('FAB button has proper accessibility attributes', async () => {
    renderWithProviders(
      <FormListPage 
        onCreateForm={mockOnCreateForm}
        onEditForm={mockOnEditForm}
      />
    );

    // Wait for component to load
    await screen.findByRole('main');

    const fabButton = screen.getByRole('button', { name: /create new form - always available/i });
    
    // Check accessibility attributes
    expect(fabButton).toHaveAttribute('aria-label');
    expect(fabButton).toHaveAttribute('title');
    expect(fabButton.getAttribute('aria-label')).toContain('Create new form');
  });

  it('FAB button contains both icon and text elements', async () => {
    renderWithProviders(
      <FormListPage 
        onCreateForm={mockOnCreateForm}
        onEditForm={mockOnEditForm}
      />
    );

    // Wait for component to load
    await screen.findByRole('main');

    const fabButton = screen.getByRole('button', { name: /create new form - always available/i });
    
    // Check for icon and text elements
    const icon = fabButton.querySelector('.fab-icon');
    const text = fabButton.querySelector('.fab-text');
    
    expect(icon).toBeInTheDocument();
    expect(text).toBeInTheDocument();
    expect(icon?.textContent).toBe('+');
    expect(text?.textContent).toBe('New Form');
  });
});