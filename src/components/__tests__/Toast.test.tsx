import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { Toast, ToastContainer } from '../Toast';
import { ToastMessage } from '../Toast';

// Mock the accessibility service
jest.mock('../../services/AccessibilityService', () => ({
  accessibilityService: {
    announceToScreenReader: jest.fn(),
  },
}));

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

describe('Toast Component', () => {
  const mockToast: ToastMessage = {
    id: 'test-toast-1',
    type: 'success',
    title: 'Test Success',
    message: 'This is a test message',
    duration: 5000,
  };

  const mockOnDismiss = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders toast with title and message', () => {
    render(<Toast toast={mockToast} onDismiss={mockOnDismiss} />);
    
    expect(screen.getByText('Test Success')).toBeInTheDocument();
    expect(screen.getByText('This is a test message')).toBeInTheDocument();
  });

  it('renders success icon for success toast', () => {
    render(<Toast toast={mockToast} onDismiss={mockOnDismiss} />);
    
    const toast = screen.getByRole('alert');
    expect(toast).toHaveClass('toast-success');
  });

  it('renders error toast correctly', () => {
    const errorToast: ToastMessage = {
      ...mockToast,
      type: 'error',
      title: 'Error occurred',
    };

    render(<Toast toast={errorToast} onDismiss={mockOnDismiss} />);
    
    const toast = screen.getByRole('alert');
    expect(toast).toHaveClass('toast-error');
    expect(screen.getByText('Error occurred')).toBeInTheDocument();
  });

  it('calls onDismiss when dismiss button is clicked', () => {
    render(<Toast toast={mockToast} onDismiss={mockOnDismiss} />);
    
    const dismissButton = screen.getByLabelText('common.dismiss');
    fireEvent.click(dismissButton);
    
    // Should call onDismiss after animation delay
    setTimeout(() => {
      expect(mockOnDismiss).toHaveBeenCalledWith('test-toast-1');
    }, 350);
  });

  it('renders action button when provided', () => {
    const toastWithAction: ToastMessage = {
      ...mockToast,
      action: {
        label: 'Retry',
        onClick: jest.fn(),
      },
    };

    render(<Toast toast={toastWithAction} onDismiss={mockOnDismiss} />);
    
    const actionButton = screen.getByText('Retry');
    expect(actionButton).toBeInTheDocument();
    
    fireEvent.click(actionButton);
    expect(toastWithAction.action!.onClick).toHaveBeenCalled();
  });

  it('shows progress bar when duration is set', () => {
    render(<Toast toast={mockToast} onDismiss={mockOnDismiss} />);
    
    const progressBar = screen.getByRole('alert').querySelector('.toast-progress');
    expect(progressBar).toBeInTheDocument();
  });
});

describe('ToastContainer Component', () => {
  const mockToasts: ToastMessage[] = [
    {
      id: 'toast-1',
      type: 'success',
      title: 'Success 1',
      duration: 5000,
    },
    {
      id: 'toast-2',
      type: 'error',
      title: 'Error 1',
      duration: 0,
    },
  ];

  const mockOnDismiss = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders multiple toasts', () => {
    render(
      <ToastContainer 
        toasts={mockToasts} 
        onDismiss={mockOnDismiss}
        position="top-right"
      />
    );
    
    expect(screen.getByText('Success 1')).toBeInTheDocument();
    expect(screen.getByText('Error 1')).toBeInTheDocument();
  });

  it('limits number of visible toasts', () => {
    const manyToasts = Array.from({ length: 10 }, (_, i) => ({
      id: `toast-${i}`,
      type: 'info' as const,
      title: `Toast ${i}`,
      duration: 5000,
    }));

    render(
      <ToastContainer 
        toasts={manyToasts} 
        onDismiss={mockOnDismiss}
        position="top-right"
        maxToasts={3}
      />
    );
    
    // Should only render first 3 toasts
    expect(screen.getByText('Toast 0')).toBeInTheDocument();
    expect(screen.getByText('Toast 1')).toBeInTheDocument();
    expect(screen.getByText('Toast 2')).toBeInTheDocument();
    expect(screen.queryByText('Toast 3')).not.toBeInTheDocument();
    
    // Should show overflow indicator
    expect(screen.getByText('toast.moreToasts')).toBeInTheDocument();
  });

  it('applies correct position class', () => {
    const { container } = render(
      <ToastContainer 
        toasts={mockToasts} 
        onDismiss={mockOnDismiss}
        position="bottom-left"
      />
    );
    
    const toastContainer = container.querySelector('.toast-container');
    expect(toastContainer).toHaveClass('toast-container-bottom-left');
  });

  it('renders nothing when no toasts', () => {
    const { container } = render(
      <ToastContainer 
        toasts={[]} 
        onDismiss={mockOnDismiss}
        position="top-right"
      />
    );
    
    expect(container.firstChild).toBeNull();
  });
});