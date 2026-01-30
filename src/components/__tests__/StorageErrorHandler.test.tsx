import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { StorageErrorHandler, useStorageErrorHandler } from '../StorageErrorHandler';
import { accessibilityService } from '../../services/AccessibilityService';

// Mock the accessibility service
jest.mock('../../services/AccessibilityService', () => ({
  accessibilityService: {
    announceToScreenReader: jest.fn(),
  }
}));

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: any) => {
      const translations: Record<string, string> = {
        'storageError.titles.quotaExceeded': 'Storage Full',
        'storageError.titles.unavailable': 'Storage Unavailable',
        'storageError.titles.corruption': 'Data Corruption',
        'storageError.titles.permissionDenied': 'Storage Access Denied',
        'storageError.messages.quotaExceeded': 'Your browser storage is full',
        'storageError.messages.unavailable': 'Browser storage is currently unavailable',
        'storageError.messages.corruption': 'Some stored data appears to be corrupted',
        'storageError.messages.permissionDenied': 'The browser is blocking access to storage',
        'storageError.actions.exportData': 'Export Data',
        'storageError.actions.clearStorage': 'Clear Storage',
        'storageError.actions.retry': 'Retry',
        'storageError.actions.useSessionStorage': 'Use Temporary Storage',
        'storageError.actions.exportRecoverableData': 'Export Recoverable Data',
        'storageError.actions.resetStorage': 'Reset Storage',
        'storageError.actions.showInstructions': 'Show Instructions',
        'storageError.actions.dismiss': 'Dismiss',
        'storageError.confirmClearStorage': 'This will delete all your saved forms and settings. Are you sure?',
        'storageError.confirmResetStorage': 'This will reset all storage and may recover from corruption. Continue?',
        'storageError.storageUsage': 'Storage Usage',
        'storageError.usageLabel': 'Using {{used}} of {{total}} storage',
        'storageError.used': 'Used',
        'storageError.available': 'Available',
        'storageError.total': 'Total',
        'storageError.instructions.title': 'How to Enable Storage',
        'storageError.instructions.step1': 'Open your browser settings',
        'storageError.instructions.step2': 'Go to Privacy & Security settings',
        'storageError.instructions.step3': 'Find Site Settings or Content Settings',
        'storageError.instructions.step4': 'Enable Local Storage for this site',
        'storageError.technicalDetails': 'Technical Details',
        'storageError.errorType': 'Error Type',
        'storageError.context': 'Context',
        'storageError.timestamp': 'Timestamp',
        'storageError.message': 'Message',
        'storageError.announcements.quotaExceeded': 'Storage quota exceeded',
        'storageError.announcements.unavailable': 'Storage is currently unavailable',
        'storageError.announcements.corruption': 'Storage data corruption detected',
        'storageError.announcements.permissionDenied': 'Storage access denied',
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

// Mock localStorage and sessionStorage
const mockLocalStorage = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  length: 0,
  key: jest.fn()
};

const mockSessionStorage = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn(),
  length: 0,
  key: jest.fn()
};

Object.defineProperty(window, 'localStorage', { value: mockLocalStorage });
Object.defineProperty(window, 'sessionStorage', { value: mockSessionStorage });

// Mock navigator.storage API
Object.defineProperty(navigator, 'storage', {
  value: {
    estimate: jest.fn().mockResolvedValue({
      quota: 5000000, // 5MB
      usage: 2500000  // 2.5MB
    })
  }
});

// Mock window.confirm
Object.defineProperty(window, 'confirm', {
  value: jest.fn()
});

// Mock window.location.reload
const mockReload = jest.fn();
delete (window as any).location;
window.location = { reload: mockReload } as any;

// Mock URL and Blob for file download
global.URL.createObjectURL = jest.fn(() => 'mock-url');
global.URL.revokeObjectURL = jest.fn();
global.Blob = jest.fn().mockImplementation((content, options) => ({
  content,
  options
})) as any;

describe('StorageErrorHandler', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('Quota Exceeded Error', () => {
    const quotaError = {
      type: 'quota_exceeded' as const,
      message: 'Storage quota exceeded',
      timestamp: new Date(),
      context: 'form_save'
    };

    it('should render quota exceeded error with storage info', async () => {
      render(
        <StorageErrorHandler
          error={quotaError}
          onExportData={jest.fn()}
          onClearStorage={jest.fn()}
          onDismiss={jest.fn()}
        />
      );

      expect(screen.getByText('Storage Full')).toBeInTheDocument();
      expect(screen.getByText('Your browser storage is full')).toBeInTheDocument();
      expect(screen.getByText('Export Data')).toBeInTheDocument();
      expect(screen.getByText('Clear Storage')).toBeInTheDocument();

      // Wait for storage info to load
      await waitFor(() => {
        expect(screen.getByText('Storage Usage')).toBeInTheDocument();
      });
    });

    it('should call onExportData when export button is clicked', () => {
      const mockExportData = jest.fn();
      
      render(
        <StorageErrorHandler
          error={quotaError}
          onExportData={mockExportData}
          onClearStorage={jest.fn()}
          onDismiss={jest.fn()}
        />
      );

      fireEvent.click(screen.getByText('Export Data'));
      expect(mockExportData).toHaveBeenCalled();
    });

    it('should show confirmation before clearing storage', () => {
      const mockClearStorage = jest.fn();
      (window.confirm as jest.Mock).mockReturnValue(true);
      
      render(
        <StorageErrorHandler
          error={quotaError}
          onExportData={jest.fn()}
          onClearStorage={mockClearStorage}
          onDismiss={jest.fn()}
        />
      );

      fireEvent.click(screen.getByText('Clear Storage'));
      
      expect(window.confirm).toHaveBeenCalledWith(
        'This will delete all your saved forms and settings. Are you sure?'
      );
      expect(mockClearStorage).toHaveBeenCalled();
    });

    it('should not clear storage if user cancels confirmation', () => {
      const mockClearStorage = jest.fn();
      (window.confirm as jest.Mock).mockReturnValue(false);
      
      render(
        <StorageErrorHandler
          error={quotaError}
          onExportData={jest.fn()}
          onClearStorage={mockClearStorage}
          onDismiss={jest.fn()}
        />
      );

      fireEvent.click(screen.getByText('Clear Storage'));
      
      expect(window.confirm).toHaveBeenCalled();
      expect(mockClearStorage).not.toHaveBeenCalled();
    });
  });

  describe('Storage Unavailable Error', () => {
    const unavailableError = {
      type: 'unavailable' as const,
      message: 'Storage not available',
      timestamp: new Date(),
      context: 'form_load'
    };

    it('should render unavailable error with retry and session storage options', () => {
      render(
        <StorageErrorHandler
          error={unavailableError}
          onRetry={jest.fn()}
          onDismiss={jest.fn()}
        />
      );

      expect(screen.getByText('Storage Unavailable')).toBeInTheDocument();
      expect(screen.getByText('Browser storage is currently unavailable')).toBeInTheDocument();
      expect(screen.getByText('Retry')).toBeInTheDocument();
      expect(screen.getByText('Use Temporary Storage')).toBeInTheDocument();
    });

    it('should call onRetry when retry button is clicked', () => {
      const mockRetry = jest.fn();
      
      render(
        <StorageErrorHandler
          error={unavailableError}
          onRetry={mockRetry}
          onDismiss={jest.fn()}
        />
      );

      fireEvent.click(screen.getByText('Retry'));
      expect(mockRetry).toHaveBeenCalled();
    });

    it('should switch to session storage when button is clicked', () => {
      render(
        <StorageErrorHandler
          error={unavailableError}
          onRetry={jest.fn()}
          onDismiss={jest.fn()}
        />
      );

      fireEvent.click(screen.getByText('Use Temporary Storage'));
      
      expect(mockSessionStorage.setItem).toHaveBeenCalledWith('storage_mode', 'session');
      expect(window.location.reload).toHaveBeenCalled();
    });
  });

  describe('Data Corruption Error', () => {
    const corruptionError = {
      type: 'corruption' as const,
      message: 'Data corruption detected',
      timestamp: new Date(),
      context: 'form_load'
    };

    it('should render corruption error with recovery options', () => {
      render(
        <StorageErrorHandler
          error={corruptionError}
          onExportData={jest.fn()}
          onClearStorage={jest.fn()}
          onDismiss={jest.fn()}
        />
      );

      expect(screen.getByText('Data Corruption')).toBeInTheDocument();
      expect(screen.getByText('Some stored data appears to be corrupted')).toBeInTheDocument();
      expect(screen.getByText('Export Recoverable Data')).toBeInTheDocument();
      expect(screen.getByText('Reset Storage')).toBeInTheDocument();
    });

    it('should show confirmation before resetting storage', () => {
      const mockClearStorage = jest.fn();
      (window.confirm as jest.Mock).mockReturnValue(true);
      
      render(
        <StorageErrorHandler
          error={corruptionError}
          onExportData={jest.fn()}
          onClearStorage={mockClearStorage}
          onDismiss={jest.fn()}
        />
      );

      fireEvent.click(screen.getByText('Reset Storage'));
      
      expect(window.confirm).toHaveBeenCalledWith(
        'This will reset all storage and may recover from corruption. Continue?'
      );
      expect(mockClearStorage).toHaveBeenCalled();
    });
  });

  describe('Permission Denied Error', () => {
    const permissionError = {
      type: 'permission_denied' as const,
      message: 'Permission denied',
      timestamp: new Date(),
      context: 'form_save'
    };

    it('should render permission denied error with instructions', () => {
      render(
        <StorageErrorHandler
          error={permissionError}
          onDismiss={jest.fn()}
        />
      );

      expect(screen.getByText('Storage Access Denied')).toBeInTheDocument();
      expect(screen.getByText('The browser is blocking access to storage')).toBeInTheDocument();
      expect(screen.getByText('Show Instructions')).toBeInTheDocument();
    });

    it('should expand instructions when button is clicked', () => {
      render(
        <StorageErrorHandler
          error={permissionError}
          onDismiss={jest.fn()}
        />
      );

      fireEvent.click(screen.getByText('Show Instructions'));
      
      expect(screen.getByText('How to Enable Storage')).toBeInTheDocument();
      expect(screen.getByText('Open your browser settings')).toBeInTheDocument();
      expect(screen.getByText('Go to Privacy & Security settings')).toBeInTheDocument();
    });
  });

  describe('Technical Details', () => {
    const testError = {
      type: 'quota_exceeded' as const,
      message: 'Test error message',
      timestamp: new Date('2023-01-01T12:00:00Z'),
      context: 'test_context'
    };

    it('should show technical details when expanded', () => {
      render(
        <StorageErrorHandler
          error={testError}
          onDismiss={jest.fn()}
        />
      );

      const detailsToggle = screen.getByText('Technical Details');
      fireEvent.click(detailsToggle);

      expect(screen.getByText('Error Type')).toBeInTheDocument();
      expect(screen.getByText('quota_exceeded')).toBeInTheDocument();
      expect(screen.getByText('Context')).toBeInTheDocument();
      expect(screen.getByText('test_context')).toBeInTheDocument();
      expect(screen.getByText('Message')).toBeInTheDocument();
      expect(screen.getByText('Test error message')).toBeInTheDocument();
    });
  });

  describe('Accessibility', () => {
    const testError = {
      type: 'quota_exceeded' as const,
      message: 'Test error',
      timestamp: new Date(),
      context: 'test'
    };

    it('should have proper ARIA attributes', () => {
      render(
        <StorageErrorHandler
          error={testError}
          onDismiss={jest.fn()}
        />
      );

      const errorContainer = screen.getByRole('alert');
      expect(errorContainer).toHaveAttribute('aria-live', 'assertive');
      expect(errorContainer).toHaveAttribute('aria-labelledby', 'storage-error-title');
      expect(errorContainer).toHaveAttribute('aria-describedby', 'storage-error-message');
    });

    it('should announce error to screen readers', () => {
      render(
        <StorageErrorHandler
          error={testError}
          onDismiss={jest.fn()}
        />
      );

      expect(accessibilityService.announceToScreenReader).toHaveBeenCalledWith(
        'Storage quota exceeded',
        'assertive'
      );
    });

    it('should dismiss error when close button is clicked', () => {
      const mockDismiss = jest.fn();
      
      render(
        <StorageErrorHandler
          error={testError}
          onDismiss={mockDismiss}
        />
      );

      fireEvent.click(screen.getByLabelText('Close'));
      expect(mockDismiss).toHaveBeenCalled();
    });
  });

  describe('No Error State', () => {
    it('should render nothing when no error is provided', () => {
      const { container } = render(
        <StorageErrorHandler
          error={null}
          onDismiss={jest.fn()}
        />
      );

      expect(container.firstChild).toBeNull();
    });
  });
});

describe('useStorageErrorHandler Hook', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSessionStorage.getItem.mockReturnValue('[]');
  });

  const TestComponent: React.FC = () => {
    const {
      storageError,
      handleStorageError,
      clearStorageError,
      exportData,
      clearStorage
    } = useStorageErrorHandler();

    return (
      <div>
        <button onClick={() => handleStorageError('quota_exceeded', 'Test quota error', 'test')}>
          Trigger Quota Error
        </button>
        <button onClick={() => handleStorageError('unavailable', 'Test unavailable error')}>
          Trigger Unavailable Error
        </button>
        <button onClick={clearStorageError}>Clear Error</button>
        <button onClick={() => exportData()}>Export Data</button>
        <button onClick={() => clearStorage()}>Clear Storage</button>
        
        {storageError && (
          <div data-testid="error-display">
            {storageError.type}: {storageError.message}
          </div>
        )}
      </div>
    );
  };

  it('should handle storage errors', () => {
    render(<TestComponent />);

    fireEvent.click(screen.getByText('Trigger Quota Error'));

    expect(screen.getByTestId('error-display')).toHaveTextContent(
      'quota_exceeded: Test quota error'
    );

    expect(accessibilityService.announceToScreenReader).toHaveBeenCalledWith(
      'Storage quota exceeded',
      'assertive'
    );
  });

  it('should clear storage errors', () => {
    render(<TestComponent />);

    // Trigger error
    fireEvent.click(screen.getByText('Trigger Quota Error'));
    expect(screen.getByTestId('error-display')).toBeInTheDocument();

    // Clear error
    fireEvent.click(screen.getByText('Clear Error'));
    expect(screen.queryByTestId('error-display')).not.toBeInTheDocument();
  });

  it('should export data to file', () => {
    mockLocalStorage.getItem.mockReturnValue('test-value');
    mockLocalStorage.key.mockImplementation((index) => index === 0 ? 'test-key' : null);
    mockLocalStorage.length = 1;

    // Mock document.createElement and related methods
    const mockLink = {
      href: '',
      download: '',
      click: jest.fn()
    };
    const mockCreateElement = jest.spyOn(document, 'createElement').mockReturnValue(mockLink as any);
    const mockAppendChild = jest.spyOn(document.body, 'appendChild').mockImplementation();
    const mockRemoveChild = jest.spyOn(document.body, 'removeChild').mockImplementation();

    render(<TestComponent />);

    fireEvent.click(screen.getByText('Export Data'));

    expect(mockCreateElement).toHaveBeenCalledWith('a');
    expect(mockLink.click).toHaveBeenCalled();
    expect(mockAppendChild).toHaveBeenCalledWith(mockLink);
    expect(mockRemoveChild).toHaveBeenCalledWith(mockLink);

    mockCreateElement.mockRestore();
    mockAppendChild.mockRestore();
    mockRemoveChild.mockRestore();
  });

  it('should clear storage', () => {
    render(<TestComponent />);

    fireEvent.click(screen.getByText('Clear Storage'));

    expect(mockLocalStorage.clear).toHaveBeenCalled();
    expect(mockSessionStorage.clear).toHaveBeenCalled();
  });

  it('should handle export data errors gracefully', () => {
    mockLocalStorage.getItem.mockImplementation(() => {
      throw new Error('Storage error');
    });

    render(<TestComponent />);

    // Should not crash when export fails
    fireEvent.click(screen.getByText('Export Data'));

    // Component should still be functional
    expect(screen.getByText('Trigger Quota Error')).toBeInTheDocument();
  });

  it('should handle clear storage errors gracefully', () => {
    mockLocalStorage.clear.mockImplementation(() => {
      throw new Error('Clear error');
    });

    render(<TestComponent />);

    // Should not crash when clear fails
    fireEvent.click(screen.getByText('Clear Storage'));

    // Component should still be functional
    expect(screen.getByText('Trigger Quota Error')).toBeInTheDocument();
  });

  it('should store error reports in sessionStorage', () => {
    render(<TestComponent />);

    fireEvent.click(screen.getByText('Trigger Quota Error'));

    expect(mockSessionStorage.setItem).toHaveBeenCalledWith(
      'storage_errors',
      expect.stringContaining('quota_exceeded')
    );
  });

  it('should limit stored errors to prevent storage bloat', () => {
    const existingErrors = Array(10).fill(null).map((_, i) => ({ id: i }));
    mockSessionStorage.getItem.mockReturnValue(JSON.stringify(existingErrors));

    render(<TestComponent />);

    fireEvent.click(screen.getByText('Trigger Quota Error'));

    // Should keep only the last 5 errors
    const storedData = JSON.parse(mockSessionStorage.setItem.mock.calls[0][1]);
    expect(storedData.length).toBeLessThanOrEqual(5);
  });
});