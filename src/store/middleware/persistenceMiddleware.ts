import { Middleware } from '@reduxjs/toolkit';
import { RootState } from '../index';

// Middleware to automatically persist certain state changes to localStorage
export const persistenceMiddleware: Middleware<{}, RootState> = (store) => (next) => (action) => {
  const result = next(action);
  const state = store.getState();
  
  // Persist theme settings
  if (action.type.startsWith('theme/')) {
    try {
      localStorage.setItem('form-builder-theme', JSON.stringify({
        currentTheme: state.theme.currentTheme,
        customVariables: state.theme.customVariables,
      }));
    } catch (error) {
      console.warn('Failed to persist theme settings:', error);
    }
  }
  
  // Persist language settings
  if (action.type.startsWith('i18n/')) {
    try {
      localStorage.setItem('form-builder-language', state.i18n.currentLanguage);
    } catch (error) {
      console.warn('Failed to persist language settings:', error);
    }
  }
  
  // Persist UI preferences
  if (action.type.startsWith('ui/')) {
    try {
      localStorage.setItem('form-builder-ui-preferences', JSON.stringify({
        leftSidebarCollapsed: state.ui.leftSidebarCollapsed,
        rightSidebarCollapsed: state.ui.rightSidebarCollapsed,
        deviceView: state.ui.deviceView,
      }));
    } catch (error) {
      console.warn('Failed to persist UI preferences:', error);
    }
  }
  
  // Auto-save current form when it's modified
  if (action.type.startsWith('forms/') && 
      (action.type.includes('updateFormElement') || 
       action.type.includes('addFormElement') || 
       action.type.includes('removeFormElement') || 
       action.type.includes('reorderFormElements'))) {
    
    const currentForm = state.forms.currentForm;
    if (currentForm && state.forms.isDirty) {
      // Debounce auto-save to avoid excessive saves
      clearTimeout((window as any).autoSaveTimeout);
      (window as any).autoSaveTimeout = setTimeout(() => {
        store.dispatch({ type: 'forms/saveForm', payload: currentForm });
      }, 1000);
    }
  }
  
  return result;
};

// Function to load persisted state on app initialization
export const loadPersistedState = (): Partial<RootState> => {
  try {
    const persistedState: Partial<RootState> = {};
    
    // Load theme settings
    const themeData = localStorage.getItem('form-builder-theme');
    if (themeData) {
      const { currentTheme, customVariables } = JSON.parse(themeData);
      persistedState.theme = {
        currentTheme,
        customVariables,
        availableThemes: [], // Will be populated by initial state
      };
    }
    
    // Load language settings
    const language = localStorage.getItem('form-builder-language');
    if (language) {
      persistedState.i18n = {
        currentLanguage: language,
        availableLanguages: [], // Will be populated by initial state
        translations: {},
        loading: false,
        error: null,
      };
    }
    
    // Load UI preferences
    const uiPreferences = localStorage.getItem('form-builder-ui-preferences');
    if (uiPreferences) {
      const { leftSidebarCollapsed, rightSidebarCollapsed, deviceView } = JSON.parse(uiPreferences);
      persistedState.ui = {
        previewMode: false,
        leftSidebarCollapsed,
        rightSidebarCollapsed,
        confirmationDialog: null,
        toast: null,
        deviceView,
      };
    }
    
    return persistedState;
  } catch (error) {
    console.warn('Failed to load persisted state:', error);
    return {};
  }
};