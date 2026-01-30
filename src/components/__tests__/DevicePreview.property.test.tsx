import React from 'react';
import * as fc from 'fast-check';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import formsReducer from '../../store/slices/formsSlice';
import uiReducer from '../../store/slices/uiSlice';
import themeReducer from '../../store/slices/themeSlice';
import i18nReducer from '../../store/slices/i18nSlice';

// Mock all the services and dependencies
jest.mock('../../services/FormStorageService', () => ({
  FormStorageService: jest.fn().mockImplementation(() => ({
    getForm: jest.fn().mockResolvedValue({
      id: 'test-form-id',
      name: 'Test Form',
      description: '',
      elements: [],
      settings: {
        submitButtonText: 'Submit',
        successMessage: 'Success',
        styling: { theme: 'default', primaryColor: '#007bff', fontFamily: 'Arial', spacing: 'normal' },
        validation: { validateOnBlur: true, validateOnSubmit: true, showErrorsInline: true },
      },
      createdAt: new Date(),
      updatedAt: new Date(),
      version: 1,
    }),
    saveForm: jest.fn().mockResolvedValue(undefined),
  })),
}));

jest.mock('../../services/ExportService', () => ({
  ExportService: jest.fn().mockImplementation(() => ({})),
}));

jest.mock('../../services/ThemeService', () => ({
  ThemeService: jest.fn().mockImplementation(() => ({})),
}));

jest.mock('../../services/AccessibilityService', () => ({
  accessibilityService: {
    announceToScreenReader: jest.fn(),
    trapFocus: jest.fn(() => jest.fn()),
  },
  a11yUtils: {
    generateId: jest.fn(() => 'test-id'),
  },
}));

jest.mock('../../services/KeyboardShortcutService', () => ({
  keyboardShortcutService: {
    createUndoRedoState: jest.fn(() => ({ present: null, past: [], future: [] })),
    pushToHistory: jest.fn(),
    canUndo: jest.fn(() => false),
    canRedo: jest.fn(() => false),
    undo: jest.fn(),
    redo: jest.fn(),
    registerShortcut: jest.fn(),
    cleanup: jest.fn(),
    handleKeyboardEvent: jest.fn(),
  },
  keyboardUtils: {
    getModifierKeyName: jest.fn(() => 'Ctrl'),
    isMac: jest.fn(() => false),
  },
}));

jest.mock('../../hooks/useToast', () => ({
  useToast: () => ({
    showStorageOperation: jest.fn(() => 'toast-id'),
    updateProgress: jest.fn(),
    update: jest.fn(),
    success: jest.fn(),
    error: jest.fn(),
  }),
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
    i18n: { changeLanguage: () => new Promise(() => {}) },
  }),
  initReactI18next: { type: '3rdParty', init: jest.fn() },
}));

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useParams: () => ({ formId: 'test-form-id' }),
  useNavigate: () => jest.fn(),
}));

// Mock all the component dependencies
jest.mock('../LoadingIndicator', () => ({
  LoadingIndicator: () => <div data-testid="loading-indicator">Loading...</div>,
}));
jest.mock('../ElementLibrary', () => ({
  ElementLibrary: () => <div data-testid="element-library">Element Library</div>,
}));
jest.mock('../FormCanvas', () => ({
  FormCanvas: ({ deviceView }: { deviceView: string }) => (
    <div data-testid="form-canvas" data-device-view={deviceView}>
      Form Canvas - {deviceView}
    </div>
  ),
}));
jest.mock('../PropertyPanel', () => ({
  PropertyPanel: () => <div data-testid="property-panel">Property Panel</div>,
}));
jest.mock('../FormPreview', () => ({
  FormPreview: () => <div data-testid="form-preview">Form Preview</div>,
}));
jest.mock('../ThemeCustomization', () => ({
  ThemeCustomization: () => <div data-testid="theme-customization">Theme Customization</div>,
}));
jest.mock('../', () => ({
  ComponentErrorBoundary: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SidebarFallback: () => <div>Sidebar Fallback</div>,
  CanvasFallback: () => <div>Canvas Fallback</div>,
  StorageErrorHandler: () => <div>Storage Error Handler</div>,
  useStorageErrorHandler: () => ({
    storageError: null,
    handleStorageError: jest.fn(),
    clearStorageError: jest.fn(),
    exportData: jest.fn(),
    clearStorage: jest.fn(),
  }),
}));

// Now import FormEditorPage after all mocks are set up
import { FormEditorPage } from '../FormEditorPage';

// Property-based test for Device Preview Accuracy
// **Property 30: Device Preview Accuracy**
// **Validates: Requirements 5.7, 5.8**

describe('Device Preview Property Tests', () => {
  const createTestStore = (initialState = {}) => {
    return configureStore({
      reducer: {
        forms: formsReducer,
        ui: uiReducer,
        theme: themeReducer,
        i18n: i18nReducer,
      },
      preloadedState: {
        forms: {
          forms: [],
          currentForm: null,
          selectedElementId: null,
          isDirty: false,
          loading: false,
          error: null,
        },
        ui: {
          previewMode: false,
          leftSidebarCollapsed: false,
          rightSidebarCollapsed: false,
          confirmationDialog: null,
          toast: null,
          deviceView: 'desktop',
        },
        theme: { currentTheme: 'default', customVariables: {}, availableThemes: [] },
        i18n: { currentLanguage: 'en', availableLanguages: [], translations: {} },
        ...initialState,
      },
    });
  };

  const renderWithProviders = (component: React.ReactElement, initialState = {}) => {
    const store = createTestStore(initialState);
    return render(
      <Provider store={store}>
        <BrowserRouter>
          {component}
        </BrowserRouter>
      </Provider>
    );
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  // Generators for property-based testing
  const deviceViewArb = fc.constantFrom('desktop', 'tablet', 'mobile');

  test('Property 30: Device Preview Accuracy - Device view switching should work correctly', async () => {
    await fc.assert(
      fc.asyncProperty(deviceViewArb, deviceViewArb, async (initialDevice, targetDevice) => {
        // Render component with initial device view
        renderWithProviders(<FormEditorPage />, {
          ui: {
            previewMode: false,
            leftSidebarCollapsed: false,
            rightSidebarCollapsed: false,
            confirmationDialog: null,
            toast: null,
            deviceView: initialDevice,
          },
        });

        // Wait for component to load
        const formEditor = await screen.findByRole('application');
        expect(formEditor).toBeInTheDocument();

        // Find and click the target device button
        const targetButton = screen.getByTitle(`formEditor.${targetDevice}View`);
        fireEvent.click(targetButton);

        // Wait for state update
        await waitFor(() => {
          // Check that FormCanvas receives the correct deviceView prop
          const formCanvas = screen.getByTestId('form-canvas');
          expect(formCanvas).toHaveAttribute('data-device-view', targetDevice);
        });

        // Check that form canvas container has the correct CSS class
        const canvasContainer = document.querySelector('.form-canvas-container');
        expect(canvasContainer).toHaveClass(`device-${targetDevice}`);
      }),
      { 
        numRuns: 20,
        timeout: 15000,
        verbose: true 
      }
    );
  });

  test('Property: Device View CSS Classes - Device-specific styling should be applied consistently', async () => {
    await fc.assert(
      fc.asyncProperty(deviceViewArb, async (deviceView) => {
        // Render component and switch to the device view
        renderWithProviders(<FormEditorPage />);

        // Wait for component to load
        const formEditor = await screen.findByRole('application');
        expect(formEditor).toBeInTheDocument();

        // Click the device button
        const deviceButton = screen.getByTitle(`formEditor.${deviceView}View`);
        fireEvent.click(deviceButton);

        // Wait for state update
        await waitFor(() => {
          const canvasContainer = document.querySelector('.form-canvas-container');
          expect(canvasContainer).toHaveClass(`device-${deviceView}`);
        });

        // Verify that FormCanvas receives the correct deviceView prop
        const formCanvas = screen.getByTestId('form-canvas');
        expect(formCanvas).toHaveAttribute('data-device-view', deviceView);
        expect(formCanvas.textContent).toContain(`Form Canvas - ${deviceView}`);
      }),
      { 
        numRuns: 15,
        timeout: 10000 
      }
    );
  });

  test('Property: Device View Persistence - Device view should persist across preview mode switches', async () => {
    await fc.assert(
      fc.asyncProperty(deviceViewArb, async (deviceView) => {
        // Render component
        renderWithProviders(<FormEditorPage />);

        // Wait for component to load
        const formEditor = await screen.findByRole('application');
        expect(formEditor).toBeInTheDocument();

        // Set device view
        const deviceButton = screen.getByTitle(`formEditor.${deviceView}View`);
        fireEvent.click(deviceButton);

        // Wait for device view to be set
        await waitFor(() => {
          const formCanvas = screen.getByTestId('form-canvas');
          expect(formCanvas).toHaveAttribute('data-device-view', deviceView);
        });

        // Switch to preview mode
        const previewButton = screen.getByText('formEditor.preview');
        fireEvent.click(previewButton);

        // Wait for preview mode transition
        await waitFor(() => {
          // Device view should still be preserved
          const formCanvas = screen.getByTestId('form-canvas');
          expect(formCanvas).toHaveAttribute('data-device-view', deviceView);
        });

        // Switch back to edit mode
        const editButton = screen.getByText('formEditor.edit');
        fireEvent.click(editButton);

        // Wait for edit mode transition
        await waitFor(() => {
          // Device view should still be preserved
          const formCanvas = screen.getByTestId('form-canvas');
          expect(formCanvas).toHaveAttribute('data-device-view', deviceView);
        });
      }),
      { 
        numRuns: 10,
        timeout: 20000 
      }
    );
  });

  test('Property: Device View Accessibility - Device buttons should have proper ARIA attributes', async () => {
    await fc.assert(
      fc.asyncProperty(deviceViewArb, async (deviceView) => {
        // Render component
        renderWithProviders(<FormEditorPage />);

        // Wait for component to load
        const formEditor = await screen.findByRole('application');
        expect(formEditor).toBeInTheDocument();

        // Click the device button to activate it
        const deviceButton = screen.getByTitle(`formEditor.${deviceView}View`);
        fireEvent.click(deviceButton);

        // Wait for state update
        await waitFor(() => {
          // Check that the button has proper ARIA attributes
          expect(deviceButton).toHaveAttribute('aria-label', `formEditor.accessibility.${deviceView}View`);
          expect(deviceButton).toHaveAttribute('aria-pressed');
          expect(deviceButton).toHaveAttribute('title', `formEditor.${deviceView}View`);
        });

        // Device preview toggle should have proper fieldset and legend
        const deviceToggle = document.querySelector('.device-preview-toggle');
        expect(deviceToggle).toBeInTheDocument();
        expect(deviceToggle?.tagName).toBe('FIELDSET');
        
        const legend = deviceToggle?.querySelector('legend');
        expect(legend).toBeInTheDocument();
        expect(legend).toHaveClass('visually-hidden');
      }),
      { 
        numRuns: 10,
        timeout: 10000 
      }
    );
  });
});