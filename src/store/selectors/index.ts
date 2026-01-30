import { createSelector } from '@reduxjs/toolkit';
import { RootState } from '../index';

// Forms selectors
export const selectAllForms = (state: RootState) => state.forms.forms;
export const selectCurrentForm = (state: RootState) => state.forms.currentForm;
export const selectSelectedElement = (state: RootState) => {
  const currentForm = state.forms.currentForm;
  const selectedElementId = state.forms.selectedElementId;
  
  if (!currentForm || !selectedElementId) return null;
  
  return currentForm.elements.find(element => element.id === selectedElementId) || null;
};
export const selectFormById = (formId: string) => (state: RootState) => 
  state.forms.forms.find(form => form.id === formId) || null;
export const selectIsDirty = (state: RootState) => state.forms.isDirty;
export const selectFormsLoading = (state: RootState) => state.forms.loading;
export const selectFormsError = (state: RootState) => state.forms.error;

// UI selectors
export const selectPreviewMode = (state: RootState) => state.ui.previewMode;
export const selectLeftSidebarCollapsed = (state: RootState) => state.ui.leftSidebarCollapsed;
export const selectRightSidebarCollapsed = (state: RootState) => state.ui.rightSidebarCollapsed;
export const selectConfirmationDialog = (state: RootState) => state.ui.confirmationDialog;
export const selectToast = (state: RootState) => state.ui.toast;
export const selectDeviceView = (state: RootState) => state.ui.deviceView;

// Theme selectors
export const selectCurrentTheme = createSelector(
  [(state: RootState) => state.theme.currentTheme, (state: RootState) => state.theme.availableThemes],
  (currentThemeId, availableThemes) => 
    availableThemes.find(theme => theme.id === currentThemeId) || availableThemes[0]
);
export const selectCustomVariables = (state: RootState) => state.theme.customVariables;
export const selectAvailableThemes = (state: RootState) => state.theme.availableThemes;

// I18n selectors
export const selectCurrentLanguage = (state: RootState) => state.i18n.currentLanguage;
export const selectAvailableLanguages = (state: RootState) => state.i18n.availableLanguages;
export const selectTranslations = (state: RootState) => state.i18n.translations;
export const selectCurrentLanguageInfo = createSelector(
  [(state: RootState) => state.i18n.currentLanguage, (state: RootState) => state.i18n.availableLanguages],
  (currentLanguage, availableLanguages) =>
    availableLanguages.find(lang => lang.code === currentLanguage) || availableLanguages[0]
);

// Complex selectors
export const selectFormElementsCount = createSelector(
  [selectCurrentForm],
  (currentForm) => currentForm?.elements.length || 0
);

export const selectFormValidationErrors = createSelector(
  [selectCurrentForm],
  (currentForm) => {
    if (!currentForm) return [];
    
    const errors: string[] = [];
    
    // Check for forms without elements
    if (currentForm.elements.length === 0) {
      errors.push('Form must have at least one element');
    }
    
    // Check for elements without labels
    currentForm.elements.forEach((element, index) => {
      if (!element.label.trim()) {
        errors.push(`Element ${index + 1} is missing a label`);
      }
    });
    
    return errors;
  }
);

export const selectFilteredForms = createSelector(
  [selectAllForms, (state: RootState, searchQuery: string) => searchQuery],
  (forms, searchQuery) => {
    if (!searchQuery.trim()) return forms;
    
    const query = searchQuery.toLowerCase();
    return forms.filter(form => 
      form.name.toLowerCase().includes(query) ||
      (form.description && form.description.toLowerCase().includes(query))
    );
  }
);

export const selectSortedForms = createSelector(
  [selectAllForms, (state: RootState, sortBy: 'name' | 'date' | 'modified') => sortBy],
  (forms, sortBy) => {
    const sortedForms = [...forms];
    
    switch (sortBy) {
      case 'name':
        return sortedForms.sort((a, b) => a.name.localeCompare(b.name));
      case 'date':
        return sortedForms.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      case 'modified':
        return sortedForms.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      default:
        return sortedForms;
    }
  }
);