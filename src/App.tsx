import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from 'react-router-dom'
import { Provider } from 'react-redux'
import { DndProvider } from 'react-dnd'
import { HTML5Backend } from 'react-dnd-html5-backend'
import { FormListPage, FormEditorPage } from './components'
import { LanguageSwitcher } from './components/LanguageSwitcher'
import { ThemeSelector } from './components/ThemeSelector'
import { ThemeDemo } from './components/ThemeDemo'
import { DragLayer } from './components/DragLayer'
import { ToastContainer } from './components/Toast'
import { ApplicationErrorBoundary, PageErrorBoundary } from './components'
import { DragDropTest } from './components/DragDropTest'
import { SimpleDragTest } from './components/SimpleDragTest'
import { DragDropDebug } from './components/DragDropDebug'
import { 
  ThemeService, 
  InternationalizationService, 
  FormStorageService,
  toastService 
} from './services'
import { accessibilityService } from './services/AccessibilityService'
import { keyboardShortcutService } from './services/KeyboardShortcutService'
import { useToast } from './hooks/useToast'
import { useAppDispatch, useAppSelector } from './store'
import { loadForms, createForm } from './store/slices/formsSlice'
import { setTheme } from './store/slices/themeSlice'
import { loadTranslations } from './store/slices/i18nSlice'
import { showToast } from './store/slices/uiSlice'
import { loadPersistedState } from './store/middleware/persistenceMiddleware'
import store from './store'
import { useEffect, useCallback, useRef, useState } from 'react'
import './i18n'
import './styles/themes.css'
import './styles/rtl.css'
import './styles/accessibility.css'
import './styles/responsive-grid.css'
import './styles/mobile-drag-drop.css'
import './App.css'

function AppContent() {
  const navigate = useNavigate();
  const dispatch = useAppDispatch();
  const { toasts, dismiss } = useToast();
  const servicesInitialized = useRef(false);
  const themeServiceRef = useRef<ThemeService | null>(null);

  // Initialize theme service only once
  if (!themeServiceRef.current) {
    themeServiceRef.current = new ThemeService();
  }
  const themeService = themeServiceRef.current;

  // Global keyboard event handler
  const handleGlobalKeyboardEvent = useCallback((event: KeyboardEvent) => {
    // Handle global shortcuts that should work across all pages
    keyboardShortcutService.handleKeyboardEvent(event, 'global');
  }, []);

  // Initialize global services and event listeners
  useEffect(() => {
    if (servicesInitialized.current) return;

    // Load persisted state and initialize Redux store
    const persistedState = loadPersistedState();
    
    // Apply persisted theme
    if (persistedState.theme?.currentTheme) {
      dispatch(setTheme(persistedState.theme.currentTheme));
    }
    
    // Load persisted language
    if (persistedState.i18n?.currentLanguage) {
      dispatch(loadTranslations(persistedState.i18n.currentLanguage));
    }
    
    // Load forms from storage
    dispatch(loadForms());

    // Initialize accessibility service
    accessibilityService.createLiveRegion('global-announcements', 'polite');
    accessibilityService.createLiveRegion('urgent-announcements', 'assertive');

    // Set up global keyboard shortcuts
    keyboardShortcutService.registerShortcut({
      key: 'h',
      ctrlKey: true,
      shiftKey: true,
      action: () => {
        navigate('/');
        accessibilityService.announceToScreenReader('Navigated to home page', 'polite');
      },
      description: 'Go to home page',
      context: 'global'
    });

    keyboardShortcutService.registerShortcut({
      key: 'n',
      ctrlKey: true,
      shiftKey: true,
      action: () => {
        navigate('/editor');
        accessibilityService.announceToScreenReader('Creating new form', 'polite');
      },
      description: 'Create new form',
      context: 'global'
    });

    // Add global keyboard event listener
    document.addEventListener('keydown', handleGlobalKeyboardEvent);

    // Announce application ready
    setTimeout(() => {
      accessibilityService.announceToScreenReader(
        'Form Builder application loaded and ready',
        'polite'
      );
    }, 1000);

    servicesInitialized.current = true;

    // Cleanup function
    return () => {
      document.removeEventListener('keydown', handleGlobalKeyboardEvent);
      accessibilityService.cleanup();
      keyboardShortcutService.cleanup();
    };
  }, [navigate, handleGlobalKeyboardEvent, dispatch]);

  const handleCreateForm = async () => {
    try {
      // Dispatch Redux action to create a new form
      const newForm = await dispatch(createForm('Untitled Form')).unwrap();
      
      // Navigate to editor with the new form
      navigate(`/editor/${newForm.id}`);
      
      // Show success toast
      dispatch(showToast({
        message: 'New form created successfully',
        type: 'success',
        duration: 3000,
      }));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create form';
      console.error('Failed to create form:', err);
      
      // Show error toast
      dispatch(showToast({
        message: `Failed to create form: ${errorMessage}`,
        type: 'error',
        duration: 5000,
      }));
      
      // Still navigate to editor for fallback
      navigate('/editor');
    }
  };

  const handleEditForm = (formId: string) => {
    navigate(`/editor/${formId}`);
  };

  return (
    <>
      {/* Skip link for accessibility */}
      <a 
        href="#main-content" 
        className="skip-link"
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            const mainContent = document.getElementById('main-content');
            if (mainContent) {
              mainContent.focus();
              mainContent.scrollIntoView({ behavior: 'smooth' });
            }
          }
        }}
      >
        Skip to main content
      </a>

      <Routes>
        <Route 
          path="/" 
          element={
            <PageErrorBoundary pageName="FormList">
              <div className="app-header">
                <div className="app-header__controls">
                  <LanguageSwitcher compact={true} />
                  <ThemeSelector themeService={themeService} />
                </div>
              </div>
              <main id="main-content" tabIndex={-1}>
                <FormListPage 
                  onCreateForm={handleCreateForm}
                  onEditForm={handleEditForm}
                />
              </main>
            </PageErrorBoundary>
          } 
        />
        <Route 
          path="/forms" 
          element={
            <PageErrorBoundary pageName="FormList">
              <div className="app-header">
                <div className="app-header__controls">
                  <LanguageSwitcher compact={true} />
                  <ThemeSelector themeService={themeService} />
                </div>
              </div>
              <main id="main-content" tabIndex={-1}>
                <FormListPage 
                  onCreateForm={handleCreateForm}
                  onEditForm={handleEditForm}
                />
              </main>
            </PageErrorBoundary>
          } 
        />
        <Route 
          path="/editor" 
          element={
            <PageErrorBoundary pageName="FormEditor">
              <div className="app-header">
                <div className="app-header__controls">
                  <LanguageSwitcher compact={true} />
                  <ThemeSelector themeService={themeService} />
                </div>
              </div>
              <main id="main-content" tabIndex={-1}>
                <FormEditorPage />
              </main>
            </PageErrorBoundary>
          } 
        />
        <Route 
          path="/editor/:formId" 
          element={
            <PageErrorBoundary pageName="FormEditor">
              <div className="app-header">
                <div className="app-header__controls">
                  <LanguageSwitcher compact={true} />
                  <ThemeSelector themeService={themeService} />
                </div>
              </div>
              <main id="main-content" tabIndex={-1}>
                <FormEditorPage />
              </main>
            </PageErrorBoundary>
          } 
        />
        <Route 
          path="/test-drag" 
          element={
            <PageErrorBoundary pageName="DragDropTest">
              <div className="app-header">
                <div className="app-header__controls">
                  <LanguageSwitcher compact={true} />
                  <ThemeSelector themeService={themeService} />
                </div>
              </div>
              <main id="main-content" tabIndex={-1}>
                <DragDropDebug />
                <hr style={{ margin: '40px 0' }} />
                <DragDropTest />
                <hr style={{ margin: '40px 0' }} />
                <SimpleDragTest />
              </main>
            </PageErrorBoundary>
          } 
        />
        <Route 
          path="/theme-demo" 
          element={
            <PageErrorBoundary pageName="ThemeDemo">
              <div className="app-header">
                <div className="app-header__controls">
                  <LanguageSwitcher compact={true} />
                  <ThemeSelector themeService={themeService} />
                </div>
              </div>
              <main id="main-content" tabIndex={-1}>
                <ThemeDemo themeService={themeService} />
              </main>
            </PageErrorBoundary>
          } 
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      
      <ToastContainer 
        toasts={toasts} 
        onDismiss={dismiss}
        position="top-right"
        maxToasts={5}
      />

      {/* ARIA live regions for global announcements */}
      <div 
        id="global-announcements" 
        aria-live="polite" 
        aria-atomic="true"
        className="sr-only"
      />
      <div 
        id="urgent-announcements" 
        aria-live="assertive" 
        aria-atomic="true"
        className="sr-only"
      />
    </>
  );
}

function App() {
  const servicesInitialized = useRef(false);

  useEffect(() => {
    if (servicesInitialized.current) return;

    // Initialize core services (but don't create duplicate ThemeService)
    new InternationalizationService();
    new FormStorageService();

    // Set up global error handling for unhandled promise rejections
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      console.error('Unhandled promise rejection:', event.reason);
      
      // Show user-friendly error message
      toastService.error(
        'Application Error',
        'An unexpected error occurred. Please try refreshing the page.',
        0 // Don't auto-dismiss
      );

      // Announce to screen readers
      accessibilityService.announceToScreenReader(
        'An application error occurred. Please check the notifications for details.',
        'assertive'
      );
    };

    const handleError = (event: ErrorEvent) => {
      console.error('Global error:', event.error);
      
      // Show user-friendly error message
      toastService.error(
        'Application Error',
        'An unexpected error occurred. Please try refreshing the page.',
        0 // Don't auto-dismiss
      );

      // Announce to screen readers
      accessibilityService.announceToScreenReader(
        'An application error occurred. Please check the notifications for details.',
        'assertive'
      );
    };

    // Add global error listeners
    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    window.addEventListener('error', handleError);

    servicesInitialized.current = true;

    // Cleanup function
    return () => {
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
      window.removeEventListener('error', handleError);
    };
  }, []);

  return (
    <ApplicationErrorBoundary>
      <Provider store={store}>
        <DndProvider backend={HTML5Backend}>
          <Router>
            <div className="app">
              <AppContent />
              <DragLayer />
            </div>
          </Router>
        </DndProvider>
      </Provider>
    </ApplicationErrorBoundary>
  )
}

export default App