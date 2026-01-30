import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ErrorBoundary, withErrorBoundary, useErrorHandler } from '../ErrorBoundary';
import { accessibilityService } from '../../services/AccessibilityService';

// Mock the accessibility service
jest.mock('../../services/AccessibilityService', () => ({
  accessibilityService: {
    announceToScreenReader: jest.fn(),
    trapFocus: jest.fn(() => jest.fn()), // Return cleanup function
  }
}));

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: any) => {
      const translations: Record<string, string> = {
        'errorBoundary.application.title': 'Application Error',
        'errorBoundary.application.message': 'The application has encountered an error',
        'errorBoundary.page.title': 'Page Error',
        'errorBoundary.page.message': 'This page has encountered an error',
        'errorBoundary.component.title': 'Component Error in {{component}}',
        'errorBoundary.component.message': 'The {{component}} component has encountered an error',
        'errorBoundary.component.unknown': 'unknown component',
        'errorBoundary.actions.retry': 'Try Again',
        'errorBoundary.actions.reloadPage': 'Reload Page',
        'errorBoundary.actions.goHome': 'Go to Home',
        'errorBoundary.actions.reportError': 'Report Error',
        'errorBoundary.technicalDetails': 'Technical Details',
        'errorBoundary.errorMessage': 'Error Message',
        'errorBoundary.stackTrace': 'Stack Trace',
        'errorBoundary.componentStack': 'Component Stack',
        'errorBoundary.errorId': 'Error ID',
        'common.close': 'Close'
      };
      
      let result = translations[key] || key;
      if (params) {
        Object.keys(params).forEach(param => {
          result = result.replace(`{{${param}}}`, params[param]);
        });
      }
      return result;
    }
  })
}));

// Mock localStorage
const mockLocalStorage = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  length: 0,
  key: jest.fn()
};
Object.defineProperty(window, 'localStorage', { value: mockLocalStorage });

// Mock clipboard API
Object.defineProperty(navigator, 'clipboard', {
  value: {
    writeText: jest.fn().mockResolvedValue(undefined)
  }
});

// Component that throws an error
const ThrowError: React.FC<{ shouldThrow?: boolean; errorMessage?: string }> = ({ 
  shouldThrow = true, 
  errorMessage = 'Test error' 
}) => {
  if (shouldThrow) {
    throw new Error(errorMessage);
  }
  return <div>No error</div>;
};

describe('ErrorBoundary', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Suppress console.error for these tests
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('Application Level Error Boundary', () => {
    it('should render application error fallback when error occurs', () => {
      render(
        <ErrorBoundary level="application">
          <ThrowError />
        </ErrorBoundary>
      );

      expect(screen.getByText('Application Error')).toBeInTheDocument();
      expect(screen.getByText('The application has encountered an error')).toBeInTheDocument();
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });

    it('should announce error to screen readers', () => {
      render(
        <ErrorBoundary level="application">
          <ThrowError />
        </ErrorBoundary>
      );

      expect(accessibilityService.announceToScreenReader).toHaveBeenCalledWith(
        expect.stringContaining('Application error occurred'),
        'assertive'
      );
    });

    it('should provide reload page action for application errors', () => {
      // Mock window.location.reload
      const mockReload = jest.fn();
      delete (window as any).location;
      window.location = { reload: mockReload } as any;

      render(
        <ErrorBoundary level="application">
          <ThrowError />
        </ErrorBoundary>
      );

      const reloadButton = screen.getByText('Reload Page');
      fireEvent.click(reloadButton);

      expect(mockReload).toHaveBeenCalled();
    });

    it('should store error report in localStorage', () => {
      mockLocalStorage.getItem.mockReturnValue('[]');

      render(
        <ErrorBoundary level="application">
          <ThrowError errorMessage="Application crash" />
        </ErrorBoundary>
      );

      expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
        'errorBoundary_errors',
        expect.stringContaining('Application crash')
      );
    });
  });

  describe('Page Level Error Boundary', () => {
    it('should render page error fallback when error occurs', () => {
      render(
        <ErrorBoundary level="page" componentName="TestPage">
          <ThrowError />
        </ErrorBoundary>
      );

      expect(screen.getByText('Page Error')).toBeInTheDocument();
      expect(screen.getByText('This page has encountered an error')).toBeInTheDocument();
    });

    it('should provide go home action for page errors', () => {
      // Mock window.location
      delete (window as any).location;
      window.location = { href: '' } as any;

      render(
        <ErrorBoundary level="page">
          <ThrowError />
        </ErrorBoundary>
      );

      const homeButton = screen.getByText('Go to Home');
      fireEvent.click(homeButton);

      expect(window.location.href).toBe('/');
    });
  });

  describe('Component Level Error Boundary', () => {
    it('should render component error fallback when error occurs', () => {
      render(
        <ErrorBoundary level="component" componentName="TestComponent">
          <ThrowError />
        </ErrorBoundary>
      );

      expect(screen.getByText('Component Error in TestComponent')).toBeInTheDocument();
      expect(screen.getByText('The TestComponent component has encountered an error')).toBeInTheDocument();
    });

    it('should handle unknown component name', () => {
      render(
        <ErrorBoundary level="component">
          <ThrowError />
        </ErrorBoundary>
      );

      expect(screen.getByText('Component Error in unknown component')).toBeInTheDocument();
    });

    it('should provide retry functionality', async () => {
      const TestComponent: React.FC<{ shouldThrow: boolean }> = ({ shouldThrow }) => {
        if (shouldThrow) {
          throw new Error('Component error');
        }
        return <div>Component working</div>;
      };

      const ParentComponent: React.FC = () => {
        const [shouldThrow, setShouldThrow] = React.useState(true);
        
        return (
          <div>
            <button onClick={() => setShouldThrow(false)}>Fix Component</button>
            <ErrorBoundary level="component" componentName="TestComponent" enableRetry={true}>
              <TestComponent shouldThrow={shouldThrow} />
            </ErrorBoundary>
          </div>
        );
      };

      render(<ParentComponent />);

      // Initially shows error
      expect(screen.getByText('Component Error in TestComponent')).toBeInTheDocument();

      // Fix the component
      fireEvent.click(screen.getByText('Fix Component'));

      // Retry the component
      const retryButton = screen.getByText('Try Again');
      fireEvent.click(retryButton);

      // Wait for retry to complete
      await waitFor(() => {
        expect(screen.getByText('Component working')).toBeInTheDocument();
      }, { timeout: 2000 });
    });

    it('should limit retry attempts', () => {
      render(
        <ErrorBoundary level="component" componentName="TestComponent" maxRetries={2}>
          <ThrowError />
        </ErrorBoundary>
      );

      const retryButton = screen.getByText('Try Again');
      
      // First retry
      fireEvent.click(retryButton);
      
      // Should still show retry button after first attempt
      expect(screen.getByText('Try Again')).toBeInTheDocument();
      
      // Second retry
      fireEvent.click(screen.getByText('Try Again'));
      
      // After max retries, button should be disabled or hidden
      expect(screen.queryByText(/Try Again/)).toBeNull();
    });
  });

  describe('Error Reporting', () => {
    it('should copy error report to clipboard when report button is clicked', async () => {
      render(
        <ErrorBoundary level="component" componentName="TestComponent">
          <ThrowError errorMessage="Test error for reporting" />
        </ErrorBoundary>
      );

      const reportButton = screen.getByText('Report Error');
      fireEvent.click(reportButton);

      await waitFor(() => {
        expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
          expect.stringContaining('Test error for reporting')
        );
      });

      expect(accessibilityService.announceToScreenReader).toHaveBeenCalledWith(
        'Error report copied to clipboard',
        'polite'
      );
    });

    it('should show technical details when expanded', () => {
      render(
        <ErrorBoundary level="component" componentName="TestComponent">
          <ThrowError errorMessage="Detailed error message" />
        </ErrorBoundary>
      );

      const detailsToggle = screen.getByText('Technical Details');
      fireEvent.click(detailsToggle);

      expect(screen.getByText('Error Message')).toBeInTheDocument();
      expect(screen.getByText('Detailed error message')).toBeInTheDocument();
      expect(screen.getByText('Stack Trace')).toBeInTheDocument();
      expect(screen.getByText('Component Stack')).toBeInTheDocument();
    });
  });

  describe('Custom Fallback', () => {
    it('should render custom fallback when provided', () => {
      const CustomFallback = () => <div>Custom Error UI</div>;

      render(
        <ErrorBoundary level="component" fallback={<CustomFallback />}>
          <ThrowError />
        </ErrorBoundary>
      );

      expect(screen.getByText('Custom Error UI')).toBeInTheDocument();
      expect(screen.queryByText('Component Error')).not.toBeInTheDocument();
    });
  });

  describe('withErrorBoundary HOC', () => {
    it('should wrap component with error boundary', () => {
      const TestComponent: React.FC = () => <div>Test Component</div>;
      const WrappedComponent = withErrorBoundary(TestComponent, {
        level: 'component',
        componentName: 'TestComponent'
      });

      render(<WrappedComponent />);

      expect(screen.getByText('Test Component')).toBeInTheDocument();
    });

    it('should catch errors in wrapped component', () => {
      const WrappedComponent = withErrorBoundary(ThrowError, {
        level: 'component',
        componentName: 'ThrowError'
      });

      render(<WrappedComponent />);

      expect(screen.getByText('Component Error in ThrowError')).toBeInTheDocument();
    });
  });

  describe('useErrorHandler Hook', () => {
    it('should provide error reporting functionality', () => {
      const TestComponent: React.FC = () => {
        const { reportError } = useErrorHandler();
        
        const handleClick = () => {
          reportError(new Error('Hook error'), 'test context');
        };

        return <button onClick={handleClick}>Report Error</button>;
      };

      render(<TestComponent />);

      fireEvent.click(screen.getByText('Report Error'));

      expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
        'errorBoundary_errors',
        expect.stringContaining('Hook error')
      );

      expect(accessibilityService.announceToScreenReader).toHaveBeenCalledWith(
        'An error occurred: Hook error',
        'assertive'
      );
    });
  });

  describe('Accessibility', () => {
    it('should have proper ARIA attributes', () => {
      render(
        <ErrorBoundary level="component" componentName="TestComponent">
          <ThrowError />
        </ErrorBoundary>
      );

      const errorContainer = screen.getByRole('alert');
      expect(errorContainer).toHaveAttribute('aria-live', 'assertive');
      expect(errorContainer).toHaveAttribute('aria-labelledby');
      expect(errorContainer).toHaveAttribute('aria-describedby');
    });

    it('should provide screen reader help text', () => {
      render(
        <ErrorBoundary level="component" componentName="TestComponent">
          <ThrowError />
        </ErrorBoundary>
      );

      // Help text should be present but visually hidden
      const helpTexts = screen.getAllByText(/help|retry|reload|home|report/i);
      expect(helpTexts.length).toBeGreaterThan(0);
    });
  });

  describe('Error Storage', () => {
    it('should handle localStorage errors gracefully', () => {
      mockLocalStorage.setItem.mockImplementation(() => {
        throw new Error('Storage error');
      });

      // Should not crash when localStorage fails
      render(
        <ErrorBoundary level="component">
          <ThrowError />
        </ErrorBoundary>
      );

      expect(screen.getByText('Component Error in unknown component')).toBeInTheDocument();
    });

    it('should limit stored errors to prevent storage bloat', () => {
      const existingErrors = Array(15).fill(null).map((_, i) => ({ id: i }));
      mockLocalStorage.getItem.mockReturnValue(JSON.stringify(existingErrors));

      render(
        <ErrorBoundary level="component">
          <ThrowError />
        </ErrorBoundary>
      );

      expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
        'errorBoundary_errors',
        expect.stringMatching(/^\[.*\]$/) // Should be a JSON array
      );

      // Verify that only the last 10 errors are kept
      const storedData = JSON.parse(mockLocalStorage.setItem.mock.calls[0][1]);
      expect(storedData.length).toBeLessThanOrEqual(10);
    });
  });
});