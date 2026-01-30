import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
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

describe('Device Preview Functionality', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should default to desktop view', async () => {
    renderWithProviders(<FormEditorPage />);

    // Wait for loading to complete
    await screen.findByRole('application');

    // Check that desktop button is active by default
    const desktopButton = screen.getByTitle('formEditor.desktopView');
    expect(desktopButton).toHaveClass('active');

    // Check that FormCanvas receives desktop deviceView
    const formCanvas = screen.getByTestId('form-canvas');
    expect(formCanvas).toHaveAttribute('data-device-view', 'desktop');
  });

  it('should switch to tablet view when tablet button is clicked', async () => {
    renderWithProviders(<FormEditorPage />);

    // Wait for loading to complete
    await screen.findByRole('application');

    // Click tablet button
    const tabletButton = screen.getByTitle('formEditor.tabletView');
    fireEvent.click(tabletButton);

    // Check that tablet button is now active
    expect(tabletButton).toHaveClass('active');

    // Check that desktop button is no longer active
    const desktopButton = screen.getByTitle('formEditor.desktopView');
    expect(desktopButton).not.toHaveClass('active');

    // Check that FormCanvas receives tablet deviceView
    const formCanvas = screen.getByTestId('form-canvas');
    expect(formCanvas).toHaveAttribute('data-device-view', 'tablet');
  });

  it('should switch to mobile view when mobile button is clicked', async () => {
    renderWithProviders(<FormEditorPage />);

    // Wait for loading to complete
    await screen.findByRole('application');

    // Click mobile button
    const mobileButton = screen.getByTitle('formEditor.mobileView');
    fireEvent.click(mobileButton);

    // Check that mobile button is now active
    expect(mobileButton).toHaveClass('active');

    // Check that desktop button is no longer active
    const desktopButton = screen.getByTitle('formEditor.desktopView');
    expect(desktopButton).not.toHaveClass('active');

    // Check that FormCanvas receives mobile deviceView
    const formCanvas = screen.getByTestId('form-canvas');
    expect(formCanvas).toHaveAttribute('data-device-view', 'mobile');
  });

  it('should apply device-specific CSS classes to form canvas container', async () => {
    renderWithProviders(<FormEditorPage />);

    // Wait for loading to complete
    await screen.findByRole('application');

    // Initially should have desktop class
    const canvasContainer = document.querySelector('.form-canvas-container');
    expect(canvasContainer).toHaveClass('device-desktop');

    // Switch to tablet
    const tabletButton = screen.getByTitle('formEditor.tabletView');
    fireEvent.click(tabletButton);

    expect(canvasContainer).toHaveClass('device-tablet');
    expect(canvasContainer).not.toHaveClass('device-desktop');

    // Switch to mobile
    const mobileButton = screen.getByTitle('formEditor.mobileView');
    fireEvent.click(mobileButton);

    expect(canvasContainer).toHaveClass('device-mobile');
    expect(canvasContainer).not.toHaveClass('device-tablet');
  });

  it('should maintain device view when switching between edit and preview modes', async () => {
    renderWithProviders(<FormEditorPage />);

    // Wait for loading to complete
    await screen.findByRole('application');

    // Switch to tablet view
    const tabletButton = screen.getByTitle('formEditor.tabletView');
    fireEvent.click(tabletButton);

    // Enter preview mode
    const previewButton = screen.getByText('formEditor.preview');
    fireEvent.click(previewButton);

    // Wait for transition
    await new Promise(resolve => setTimeout(resolve, 200));

    // Device view should still be tablet
    expect(tabletButton).toHaveClass('active');
    const formCanvas = screen.getByTestId('form-canvas');
    expect(formCanvas).toHaveAttribute('data-device-view', 'tablet');

    // Exit preview mode
    const editButton = screen.getByText('formEditor.edit');
    fireEvent.click(editButton);

    // Wait for transition
    await new Promise(resolve => setTimeout(resolve, 200));

    // Device view should still be tablet
    expect(tabletButton).toHaveClass('active');
    expect(formCanvas).toHaveAttribute('data-device-view', 'tablet');
  });
});