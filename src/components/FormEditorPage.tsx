import { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useSelector, useDispatch } from 'react-redux';
import { FormSchema, FormElement, ExportOptions } from '../types';
import { FormStorageService } from '../services';
import { ExportService } from '../services/ExportService';
import { ThemeService } from '../services/ThemeService';
import { accessibilityService, a11yUtils } from '../services/AccessibilityService';
import { keyboardShortcutService, keyboardUtils, UndoRedoState } from '../services/KeyboardShortcutService';
import { useToast } from '../hooks/useToast';
import { LoadingIndicator } from './LoadingIndicator';
import { ElementLibrary } from './ElementLibrary';
import { FormCanvas } from './FormCanvas';
import { PropertyPanel } from './PropertyPanel';
import { FormPreview } from './FormPreview';
import { ThemeCustomization } from './ThemeCustomization';
import { 
  ComponentErrorBoundary, 
  SidebarFallback, 
  CanvasFallback, 
  StorageErrorHandler, 
  useStorageErrorHandler 
} from './';
import { setDeviceView } from '../store/slices/uiSlice';
import { RootState } from '../store';
import './FormEditorPage.css';

interface FormEditorPageProps {
  formId?: string;
  onSave?: (form: FormSchema) => void;
  onExit?: () => void;
}

export function FormEditorPage({ onSave, onExit }: FormEditorPageProps) {
  const { formId } = useParams<{ formId: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const toast = useToast();
  const dispatch = useDispatch();
  
  // Redux state
  const deviceView = useSelector((state: RootState) => state.ui.deviceView);
  
  // Refs for accessibility
  const mainContentRef = useRef<HTMLDivElement>(null);
  const skipLinkRef = useRef<HTMLAnchorElement>(null);
  const modalCleanupRef = useRef<(() => void) | null>(null);
  
  const [currentForm, setCurrentForm] = useState<FormSchema | null>(null);
  const [selectedElement, setSelectedElement] = useState<string | null>(null);
  const [previewMode, setPreviewMode] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [leftSidebarCollapsed, setLeftSidebarCollapsed] = useState(false);
  const [rightSidebarCollapsed, setRightSidebarCollapsed] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  
  // Undo/Redo state
  const [undoRedoState, setUndoRedoState] = useState<UndoRedoState<FormSchema> | null>(null);
  
  // Export-related state
  const [showExportModal, setShowExportModal] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [exportSuccess, setExportSuccess] = useState<string | null>(null);
  
  // Keyboard shortcuts help modal
  const [showShortcutsModal, setShowShortcutsModal] = useState(false);
  
  // Theme customization
  const [showThemeCustomization, setShowThemeCustomization] = useState(false);

  // Storage error handling
  const { 
    storageError, 
    handleStorageError, 
    clearStorageError, 
    exportData, 
    clearStorage 
  } = useStorageErrorHandler();

  const storageService = new FormStorageService();
  const exportService = new ExportService(storageService);
  const themeService = new ThemeService();

  useEffect(() => {
    loadForm();
  }, [formId]);

  // Auto-save functionality
  useEffect(() => {
    if (currentForm && isDirty) {
      const autoSaveTimer = setTimeout(() => {
        handleSave();
      }, 2000); // Auto-save after 2 seconds of inactivity

      return () => clearTimeout(autoSaveTimer);
    }
  }, [currentForm, isDirty]);

  // Accessibility: Announce mode changes
  useEffect(() => {
    if (previewMode) {
      accessibilityService.announceToScreenReader(
        t('formEditor.accessibility.previewModeEnabled'),
        'polite'
      );
    } else {
      accessibilityService.announceToScreenReader(
        t('formEditor.accessibility.editModeEnabled'),
        'polite'
      );
    }
  }, [previewMode, t]);

  // Accessibility: Announce element selection
  useEffect(() => {
    if (selectedElement && currentForm) {
      const element = currentForm.elements.find(el => el.id === selectedElement);
      if (element) {
        accessibilityService.announceToScreenReader(
          t('formEditor.accessibility.elementSelected', { 
            type: t(`formEditor.elements.${element.type}.label`),
            label: element.label 
          }),
          'polite'
        );
      }
    }
  }, [selectedElement, currentForm, t]);

  // Accessibility: Focus management for modals
  useEffect(() => {
    if (showExportModal || showPreviewModal) {
      const modalElement = document.querySelector('.modal-overlay') as HTMLElement;
      if (modalElement) {
        modalCleanupRef.current = accessibilityService.trapFocus(modalElement);
      }
    } else if (modalCleanupRef.current) {
      modalCleanupRef.current();
      modalCleanupRef.current = null;
    }

    return () => {
      if (modalCleanupRef.current) {
        modalCleanupRef.current();
        modalCleanupRef.current = null;
      }
    };
  }, [showExportModal, showPreviewModal]);

  // Accessibility: Skip link functionality
  const handleSkipToMain = useCallback((e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      if (mainContentRef.current) {
        mainContentRef.current.focus();
        mainContentRef.current.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, []);

  const loadForm = async () => {
    try {
      setLoading(true);
      setError(null);

      if (formId) {
        // Load existing form
        const loadingToastId = toast.showStorageOperation('load', 'loading', 'Loading form...');
        
        const form = await storageService.getForm(formId, (progress, message) => {
          toast.updateProgress(loadingToastId, progress, message);
        });
        
        if (form) {
          setCurrentForm(form);
          setUndoRedoState(keyboardShortcutService.createUndoRedoState(form));
          
          // Update to success
          toast.update(loadingToastId, {
            type: 'success',
            title: 'Form loaded',
            message: `"${form.name}" loaded successfully`,
            duration: 3000,
          });
        } else {
          setError(t('formEditor.formNotFound'));
          toast.update(loadingToastId, {
            type: 'error',
            title: 'Form not found',
            message: 'The requested form could not be found',
            duration: 0,
          });
        }
      } else {
        // Create new form
        const newForm: FormSchema = {
          id: '',
          name: t('formEditor.untitledForm'),
          description: '',
          elements: [],
          settings: {
            submitButtonText: t('common.submit'),
            successMessage: t('formEditor.defaultSuccessMessage'),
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
        setCurrentForm(newForm);
        setUndoRedoState(keyboardShortcutService.createUndoRedoState(newForm));
        
        toast.success(
          'New form created',
          'Ready to start building your form',
          3000
        );
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : t('common.error');
      setError(errorMessage);
      console.error('Failed to load form:', err);
      
      toast.showStorageOperation('load', 'error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!currentForm) return;

    try {
      const saveToastId = toast.showStorageOperation('save', 'loading', `Saving "${currentForm.name}"...`);
      
      await storageService.saveForm(currentForm, (progress, message) => {
        toast.updateProgress(saveToastId, progress, message);
      });
      
      setIsDirty(false);
      onSave?.(currentForm);
      
      // Clear any existing storage errors on successful save
      if (storageError) {
        clearStorageError();
      }
      
      // Update to success
      toast.update(saveToastId, {
        type: 'success',
        title: 'Form saved',
        message: `"${currentForm.name}" saved successfully`,
        duration: 3000,
      });
      
      // Accessibility: Announce save success
      accessibilityService.announceToScreenReader(
        t('formEditor.accessibility.formSaved'),
        'polite'
      );
    } catch (err) {
      console.error('Failed to save form:', err);
      
      const errorMessage = err instanceof Error ? err.message : 'Unknown storage error';
      
      // Handle different types of storage errors
      if (err instanceof Error) {
        if (err.message.includes('quota') || err.message.includes('QuotaExceededError')) {
          handleStorageError('quota_exceeded', err.message, 'form_save');
        } else if (err.message.includes('not available') || err.message.includes('SecurityError')) {
          handleStorageError('unavailable', err.message, 'form_save');
        } else {
          handleStorageError('unavailable', err.message, 'form_save');
        }
      } else {
        handleStorageError('unavailable', 'Unknown storage error', 'form_save');
      }
      
      setError(t('formEditor.saveError'));
      
      toast.showStorageOperation('save', 'error', errorMessage);
      
      // Accessibility: Announce save error
      accessibilityService.announceToScreenReader(
        t('formEditor.accessibility.saveError'),
        'assertive'
      );
    }
  };

  const handleFormChange = (updatedForm: FormSchema) => {
    if (!currentForm) return;
    
    // Update undo/redo state
    if (undoRedoState) {
      const newUndoRedoState = keyboardShortcutService.pushToHistory(undoRedoState, updatedForm);
      setUndoRedoState(newUndoRedoState);
    }
    
    setCurrentForm(updatedForm);
    setIsDirty(true);
  };

  // Undo functionality
  const handleUndo = useCallback(() => {
    if (!undoRedoState || !keyboardShortcutService.canUndo(undoRedoState)) {
      accessibilityService.announceToScreenReader(
        t('formEditor.accessibility.noUndoAvailable'),
        'polite'
      );
      return;
    }

    const newUndoRedoState = keyboardShortcutService.undo(undoRedoState);
    setUndoRedoState(newUndoRedoState);
    setCurrentForm(newUndoRedoState.present);
    setIsDirty(true);
    
    accessibilityService.announceToScreenReader(
      t('formEditor.accessibility.undoPerformed'),
      'polite'
    );
  }, [undoRedoState, t]);

  // Redo functionality
  const handleRedo = useCallback(() => {
    if (!undoRedoState || !keyboardShortcutService.canRedo(undoRedoState)) {
      accessibilityService.announceToScreenReader(
        t('formEditor.accessibility.noRedoAvailable'),
        'polite'
      );
      return;
    }

    const newUndoRedoState = keyboardShortcutService.redo(undoRedoState);
    setUndoRedoState(newUndoRedoState);
    setCurrentForm(newUndoRedoState.present);
    setIsDirty(true);
    
    accessibilityService.announceToScreenReader(
      t('formEditor.accessibility.redoPerformed'),
      'polite'
    );
  }, [undoRedoState, t]);

  const handleElementAdd = (elementType: string, index: number) => {
    if (!currentForm) {
      console.error('❌ Cannot add element: currentForm is null');
      return;
    }

    console.log('🔧 handleElementAdd called:', { elementType, index, currentFormElements: currentForm.elements.length });

    const newElement: FormElement = {
      id: a11yUtils.generateId('element'),
      type: elementType as any,
      label: t(`formEditor.elements.${elementType}.defaultLabel`),
      placeholder: t(`formEditor.elements.${elementType}.defaultPlaceholder`),
      required: false,
      validation: [],
      properties: {},
      styling: {
        width: 'full',
        alignment: 'left',
        spacing: 'normal',
      },
    };

    console.log('🆕 New element created:', newElement);

    const updatedElements = [...currentForm.elements];
    
    // Handle -1 index as "add to end"
    if (index === -1) {
      console.log('📌 Adding element to end of form');
      updatedElements.push(newElement);
    } else {
      console.log('📌 Inserting element at index:', index);
      updatedElements.splice(index, 0, newElement);
    }

    console.log('📋 Updated elements array:', updatedElements.map(el => ({ id: el.id, type: el.type })));

    const updatedForm = {
      ...currentForm,
      elements: updatedElements,
    };

    console.log('💾 Calling handleFormChange with updated form');
    handleFormChange(updatedForm);

    setSelectedElement(newElement.id);
    console.log('🎯 Selected new element:', newElement.id);
    
    // Accessibility: Announce element addition
    accessibilityService.announceToScreenReader(
      t('formEditor.accessibility.elementAdded', { 
        type: t(`formEditor.elements.${elementType}.label`)
      }),
      'polite'
    );
  };

  const handleElementSelect = (elementId: string) => {
    setSelectedElement(elementId);
  };

  const handleElementMove = (elementId: string, newIndex: number) => {
    if (!currentForm) return;

    const elements = [...currentForm.elements];
    const elementIndex = elements.findIndex(el => el.id === elementId);
    
    if (elementIndex === -1) return;

    const [movedElement] = elements.splice(elementIndex, 1);
    elements.splice(newIndex, 0, movedElement);

    handleFormChange({
      ...currentForm,
      elements,
    });
  };

  const handleElementDelete = (elementId: string) => {
    if (!currentForm) return;

    const elementToDelete = currentForm.elements.find(el => el.id === elementId);
    const updatedElements = currentForm.elements.filter(el => el.id !== elementId);
    
    handleFormChange({
      ...currentForm,
      elements: updatedElements,
    });

    if (selectedElement === elementId) {
      setSelectedElement(null);
    }
    
    // Accessibility: Announce element deletion
    if (elementToDelete) {
      accessibilityService.announceToScreenReader(
        t('formEditor.accessibility.elementDeleted', { 
          type: t(`formEditor.elements.${elementToDelete.type}.label`),
          label: elementToDelete.label
        }),
        'polite'
      );
    }
  };

  const handleElementUpdate = (elementId: string, updates: Partial<FormElement>) => {
    if (!currentForm) return;

    const updatedElements = currentForm.elements.map(el =>
      el.id === elementId ? { ...el, ...updates } : el
    );

    handleFormChange({
      ...currentForm,
      elements: updatedElements,
    });
  };

  const handleExit = () => {
    if (isDirty) {
      if (window.confirm(t('formEditor.unsavedChanges'))) {
        onExit?.() || navigate('/');
      }
    } else {
      onExit?.() || navigate('/');
    }
  };

  const handlePreviewModeToggle = (newMode: boolean) => {
    if (isTransitioning) return;
    
    setIsTransitioning(true);
    
    // Clear selection when entering preview mode
    if (newMode && selectedElement) {
      setSelectedElement(null);
    }
    
    // Smooth transition
    setTimeout(() => {
      setPreviewMode(newMode);
      setIsTransitioning(false);
    }, 150);
  };

  // Enhanced keyboard shortcuts with comprehensive navigation
  const setupKeyboardShortcuts = useCallback(() => {
    // Clear existing shortcuts
    keyboardShortcutService.cleanup();

    // Save shortcut
    keyboardShortcutService.registerShortcut({
      key: 's',
      ctrlKey: true,
      metaKey: true,
      action: handleSave,
      description: t('formEditor.shortcuts.save'),
      context: 'editor'
    });

    // Preview toggle shortcut
    keyboardShortcutService.registerShortcut({
      key: 'p',
      ctrlKey: true,
      metaKey: true,
      action: () => handlePreviewModeToggle(!previewMode),
      description: t('formEditor.shortcuts.togglePreview'),
      context: 'editor'
    });

    // Undo shortcut
    keyboardShortcutService.registerShortcut({
      key: 'z',
      ctrlKey: true,
      metaKey: true,
      action: handleUndo,
      description: t('formEditor.shortcuts.undo'),
      context: 'editor'
    });

    // Redo shortcut
    keyboardShortcutService.registerShortcut({
      key: 'z',
      ctrlKey: true,
      metaKey: true,
      shiftKey: true,
      action: handleRedo,
      description: t('formEditor.shortcuts.redo'),
      context: 'editor'
    });

    // Alternative redo shortcut (Ctrl+Y)
    keyboardShortcutService.registerShortcut({
      key: 'y',
      ctrlKey: true,
      metaKey: true,
      action: handleRedo,
      description: t('formEditor.shortcuts.redo'),
      context: 'editor'
    });

    // Export shortcut
    keyboardShortcutService.registerShortcut({
      key: 'e',
      ctrlKey: true,
      metaKey: true,
      action: () => setShowExportModal(true),
      description: t('formEditor.shortcuts.export'),
      context: 'editor'
    });

    // Escape key for modal dismissal and mode switching
    keyboardShortcutService.registerShortcut({
      key: 'Escape',
      action: () => {
        if (showShortcutsModal) {
          setShowShortcutsModal(false);
        } else if (showExportModal) {
          setShowExportModal(false);
        } else if (showPreviewModal) {
          setShowPreviewModal(false);
        } else if (previewMode) {
          handlePreviewModeToggle(false);
        }
      },
      description: t('formEditor.shortcuts.escape'),
      context: 'global'
    });

    // Element navigation shortcuts (only in edit mode)
    if (!previewMode && selectedElement && currentForm) {
      keyboardShortcutService.registerShortcut({
        key: 'ArrowUp',
        action: () => navigateToElement('up'),
        description: t('formEditor.shortcuts.navigateUp'),
        context: 'editor'
      });

      keyboardShortcutService.registerShortcut({
        key: 'ArrowDown',
        action: () => navigateToElement('down'),
        description: t('formEditor.shortcuts.navigateDown'),
        context: 'editor'
      });

      // Delete selected element (only use Delete key, not Backspace to avoid conflicts with typing)
      keyboardShortcutService.registerShortcut({
        key: 'Delete',
        action: () => handleElementDelete(selectedElement),
        description: t('formEditor.shortcuts.deleteElement'),
        context: 'editor'
      });
    }

    // Sidebar toggle shortcuts
    keyboardShortcutService.registerShortcut({
      key: 'Tab',
      ctrlKey: true,
      metaKey: true,
      shiftKey: true,
      action: () => setLeftSidebarCollapsed(!leftSidebarCollapsed),
      description: t('formEditor.shortcuts.toggleLeftSidebar'),
      context: 'editor'
    });

    keyboardShortcutService.registerShortcut({
      key: 'Tab',
      ctrlKey: true,
      metaKey: true,
      action: () => setRightSidebarCollapsed(!rightSidebarCollapsed),
      description: t('formEditor.shortcuts.toggleRightSidebar'),
      context: 'editor'
    });

    // Focus shortcuts
    keyboardShortcutService.registerShortcut({
      key: '1',
      ctrlKey: true,
      metaKey: true,
      action: () => focusElementLibrary(),
      description: t('formEditor.shortcuts.focusElementLibrary'),
      context: 'editor'
    });

    keyboardShortcutService.registerShortcut({
      key: '2',
      ctrlKey: true,
      metaKey: true,
      action: () => focusCanvas(),
      description: t('formEditor.shortcuts.focusCanvas'),
      context: 'editor'
    });

    keyboardShortcutService.registerShortcut({
      key: '3',
      ctrlKey: true,
      metaKey: true,
      action: () => focusPropertyPanel(),
      description: t('formEditor.shortcuts.focusPropertyPanel'),
      context: 'editor'
    });

    // Help shortcut
    keyboardShortcutService.registerShortcut({
      key: '?',
      shiftKey: true,
      action: () => setShowShortcutsModal(true),
      description: t('formEditor.shortcuts.showHelp'),
      context: 'global'
    });

  }, [
    handleSave, 
    previewMode, 
    handlePreviewModeToggle, 
    handleUndo, 
    handleRedo, 
    showExportModal, 
    showPreviewModal, 
    selectedElement, 
    currentForm, 
    leftSidebarCollapsed, 
    rightSidebarCollapsed,
    t
  ]);

  // Element navigation helper
  const navigateToElement = useCallback((direction: 'up' | 'down') => {
    if (!currentForm || !selectedElement) return;

    const currentIndex = currentForm.elements.findIndex(el => el.id === selectedElement);
    if (currentIndex === -1) return;

    let newIndex;
    if (direction === 'up') {
      newIndex = Math.max(0, currentIndex - 1);
    } else {
      newIndex = Math.min(currentForm.elements.length - 1, currentIndex + 1);
    }

    if (newIndex !== currentIndex) {
      const newElement = currentForm.elements[newIndex];
      setSelectedElement(newElement.id);
      
      // Focus the element in the canvas
      const elementNode = document.querySelector(`[data-element-id="${newElement.id}"]`) as HTMLElement;
      if (elementNode) {
        elementNode.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }
  }, [currentForm, selectedElement]);

  // Focus management helpers
  const focusElementLibrary = useCallback(() => {
    const library = document.querySelector('.element-library .search-input') as HTMLElement;
    if (library) {
      library.focus();
      accessibilityService.announceToScreenReader(
        t('formEditor.accessibility.focusedElementLibrary'),
        'polite'
      );
    }
  }, [t]);

  const focusCanvas = useCallback(() => {
    const canvas = document.querySelector('.form-canvas') as HTMLElement;
    if (canvas) {
      canvas.focus();
      accessibilityService.announceToScreenReader(
        t('formEditor.accessibility.focusedCanvas'),
        'polite'
      );
    }
  }, [t]);

  const focusPropertyPanel = useCallback(() => {
    const panel = document.querySelector('.property-panel input, .property-panel select, .property-panel textarea') as HTMLElement;
    if (panel) {
      panel.focus();
      accessibilityService.announceToScreenReader(
        t('formEditor.accessibility.focusedPropertyPanel'),
        'polite'
      );
    }
  }, [t]);



  // Global keyboard event handler
  const handleGlobalKeyboardEvent = useCallback((event: KeyboardEvent) => {
    const context = previewMode ? 'preview' : 'editor';
    keyboardShortcutService.handleKeyboardEvent(event, context);
  }, [previewMode]);

  // Export functionality
  const handleExport = async (format: 'json' | 'html', options: Partial<ExportOptions> = {}) => {
    if (!currentForm || !currentForm.id) {
      toast.error(
        'Export failed',
        t('formEditor.export.noFormToExport')
      );
      setExportError(t('formEditor.export.noFormToExport'));
      return;
    }

    setExportLoading(true);
    setExportError(null);
    setExportSuccess(null);

    const exportToastId = toast.showStorageOperation('export', 'loading', `Exporting as ${format.toUpperCase()}...`);

    try {
      const exportOptions: Partial<ExportOptions> = {
        format,
        includeStyles: options.includeStyles !== false,
        includeValidation: options.includeValidation !== false,
        ...options
      };

      let result;
      if (format === 'json') {
        result = await exportService.exportAsJson(currentForm.id, exportOptions);
      } else {
        result = await exportService.exportAsHtml(currentForm.id, exportOptions);
      }

      if (result.success && result.data) {
        // Copy to clipboard
        await copyToClipboard(result.data);
        
        const successMessage = t('formEditor.export.successWithClipboard', { format: format.toUpperCase() });
        setExportSuccess(successMessage);
        
        // Update toast to success
        toast.update(exportToastId, {
          type: 'success',
          title: 'Export completed',
          message: successMessage,
          duration: 4000,
          action: {
            label: 'Download',
            onClick: () => downloadFile(result.data!, `${currentForm.name}.${format}`, format === 'json' ? 'application/json' : 'text/html'),
          },
        });
        
        // Also trigger download
        downloadFile(result.data, `${currentForm.name}.${format}`, format === 'json' ? 'application/json' : 'text/html');
      } else {
        const errorMessage = result.error || t('formEditor.export.unknownError');
        setExportError(errorMessage);
        
        toast.update(exportToastId, {
          type: 'error',
          title: 'Export failed',
          message: errorMessage,
          duration: 0,
        });
      }
    } catch (error) {
      console.error('Export error:', error);
      const errorMessage = error instanceof Error ? error.message : t('formEditor.export.unknownError');
      setExportError(errorMessage);
      
      toast.update(exportToastId, {
        type: 'error',
        title: 'Export failed',
        message: errorMessage,
        duration: 0,
      });
    } finally {
      setExportLoading(false);
    }
  };

  const handleGenerateShareableUrl = async (accessType: 'view-only' | 'editable' = 'view-only', expiresInDays?: number) => {
    if (!currentForm || !currentForm.id) {
      setExportError(t('formEditor.export.noFormToExport'));
      return;
    }

    setExportLoading(true);
    setExportError(null);
    setExportSuccess(null);

    try {
      const shareableLink = await exportService.generateShareableUrl(currentForm.id, accessType, expiresInDays);
      
      // Copy URL to clipboard
      await copyToClipboard(shareableLink.url);
      setExportSuccess(t('formEditor.export.shareUrlCopied'));
    } catch (error) {
      console.error('Share URL generation error:', error);
      setExportError(error instanceof Error ? error.message : t('formEditor.export.shareUrlError'));
    } finally {
      setExportLoading(false);
    }
  };

  const copyToClipboard = async (text: string): Promise<void> => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
      } else {
        // Fallback for older browsers or non-secure contexts
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        textArea.remove();
      }
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
      throw new Error(t('formEditor.export.clipboardError'));
    }
  };

  const downloadFile = (content: string, filename: string, mimeType: string) => {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const clearExportMessages = () => {
    setExportError(null);
    setExportSuccess(null);
  };

  // Setup keyboard shortcuts
  useEffect(() => {
    setupKeyboardShortcuts();
    document.addEventListener('keydown', handleGlobalKeyboardEvent);
    
    return () => {
      document.removeEventListener('keydown', handleGlobalKeyboardEvent);
      keyboardShortcutService.cleanup();
    };
  }, [setupKeyboardShortcuts, handleGlobalKeyboardEvent]);

  const selectedElementData = currentForm?.elements.find(el => el.id === selectedElement) || null;

  if (loading) {
    return (
      <div className="form-editor-page">
        <div className="loading-state">
          <div className="loading-spinner" aria-label={t('common.loading')}></div>
          <p>{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="form-editor-page">
        <div className="error-state">
          <h2>{t('common.error')}</h2>
          <p>{error}</p>
          <button onClick={() => navigate('/')} className="primary-btn">
            {t('formEditor.backToForms')}
          </button>
        </div>
      </div>
    );
  }

  if (!currentForm) {
    return null;
  }

  return (
    <div className="form-editor-page" role="application" aria-label={t('formEditor.accessibility.applicationLabel')}>
      {/* Skip Link for Keyboard Navigation */}
      <a 
        ref={skipLinkRef}
        href="#main-content" 
        className="skip-link"
        onKeyDown={handleSkipToMain}
        onClick={(e) => {
          e.preventDefault();
          if (mainContentRef.current) {
            mainContentRef.current.focus();
            mainContentRef.current.scrollIntoView({ behavior: 'smooth' });
          }
        }}
      >
        {t('formEditor.accessibility.skipToMain')}
      </a>

      {/* Header */}
      <header className="form-editor-header" role="banner">
        <div className="header-left">
          <button 
            className="back-btn"
            onClick={handleExit}
            aria-label={t('formEditor.accessibility.backToForms')}
            title={t('formEditor.backToForms')}
          >
            ←
          </button>
          <div className="form-title-section">
            <label htmlFor="form-title-input" className="visually-hidden">
              {t('formEditor.formName')}
            </label>
            <input
              id="form-title-input"
              type="text"
              className="form-title-input"
              value={currentForm.name}
              onChange={(e) => handleFormChange({ ...currentForm, name: e.target.value })}
              placeholder={t('formEditor.formNamePlaceholder')}
              aria-describedby={isDirty ? 'unsaved-indicator' : undefined}
            />
            {isDirty && (
              <span 
                id="unsaved-indicator"
                className="unsaved-indicator"
                aria-label={t('formEditor.accessibility.unsavedChanges')}
                title={t('formEditor.accessibility.unsavedChanges')}
              >
                •
              </span>
            )}
          </div>
          
          {/* Undo/Redo buttons */}
          <div className="undo-redo-controls">
            <button
              className="undo-btn"
              onClick={handleUndo}
              disabled={!undoRedoState || !keyboardShortcutService.canUndo(undoRedoState)}
              aria-label={t('formEditor.accessibility.undo')}
              title={`${t('formEditor.undo')} (${keyboardUtils.getModifierKeyName()}+Z)`}
            >
              ↶
            </button>
            <button
              className="redo-btn"
              onClick={handleRedo}
              disabled={!undoRedoState || !keyboardShortcutService.canRedo(undoRedoState)}
              aria-label={t('formEditor.accessibility.redo')}
              title={`${t('formEditor.redo')} (${keyboardUtils.getModifierKeyName()}+${keyboardUtils.isMac() ? 'Shift+Z' : 'Y'})`}
            >
              ↷
            </button>
          </div>
        </div>

        <div className="header-center">
          <fieldset className="device-preview-toggle">
            <legend className="visually-hidden">{t('formEditor.accessibility.devicePreview')}</legend>
            <button 
              className={`device-btn ${deviceView === 'desktop' ? 'active' : ''}`}
              onClick={() => dispatch(setDeviceView('desktop'))}
              aria-label={t('formEditor.accessibility.desktopView')}
              aria-pressed={deviceView === 'desktop'}
              title={t('formEditor.desktopView')}
            >
              🖥️
            </button>
            <button 
              className={`device-btn ${deviceView === 'tablet' ? 'active' : ''}`}
              onClick={() => dispatch(setDeviceView('tablet'))}
              aria-label={t('formEditor.accessibility.tabletView')}
              aria-pressed={deviceView === 'tablet'}
              title={t('formEditor.tabletView')}
            >
              📱
            </button>
            <button 
              className={`device-btn ${deviceView === 'mobile' ? 'active' : ''}`}
              onClick={() => dispatch(setDeviceView('mobile'))}
              aria-label={t('formEditor.accessibility.mobileView')}
              aria-pressed={deviceView === 'mobile'}
              title={t('formEditor.mobileView')}
            >
              📱
            </button>
          </fieldset>
        </div>

        <div className="header-right">
          <fieldset className="preview-mode-toggle">
            <legend className="visually-hidden">{t('formEditor.accessibility.viewMode')}</legend>
            <button 
              className={`mode-btn ${!previewMode ? 'active' : ''}`}
              onClick={() => handlePreviewModeToggle(false)}
              disabled={isTransitioning}
              aria-label={t('formEditor.accessibility.editMode')}
              aria-pressed={!previewMode}
              title={t('formEditor.editMode')}
            >
              {t('formEditor.edit')}
            </button>
            <button 
              className={`mode-btn ${previewMode ? 'active' : ''}`}
              onClick={() => handlePreviewModeToggle(true)}
              disabled={isTransitioning}
              aria-label={t('formEditor.accessibility.previewMode')}
              aria-pressed={previewMode}
              title={`${t('formEditor.previewMode')} (${keyboardUtils.getModifierKeyName()}+P)`}
            >
              {t('formEditor.preview')}
            </button>
          </fieldset>
          
          <button 
            className="preview-modal-btn"
            onClick={() => setShowPreviewModal(true)}
            aria-label={t('formEditor.accessibility.previewInModal')}
            title={t('formEditor.previewInModal')}
          >
            🔍
          </button>
          
          <button 
            className="export-btn"
            onClick={() => setShowExportModal(true)}
            aria-label={t('formEditor.accessibility.exportForm')}
            title={`${t('formEditor.export.exportForm')} (${keyboardUtils.getModifierKeyName()}+E)`}
          >
            📤 {t('formEditor.export.export')}
          </button>
          
          <button 
            className="shortcuts-btn"
            onClick={() => setShowShortcutsModal(true)}
            aria-label={t('formEditor.accessibility.showKeyboardShortcuts')}
            title={`${t('formEditor.keyboardShortcuts')} (Shift+?)`}
          >
            ⌨️
          </button>
          
          <button 
            className="theme-btn"
            onClick={() => setShowThemeCustomization(true)}
            aria-label={t('formEditor.accessibility.themeCustomization')}
            title={t('formEditor.themeCustomization')}
          >
            🎨
          </button>
          
          <button 
            className="settings-btn"
            aria-label={t('formEditor.accessibility.formSettings')}
            title={t('formEditor.settings')}
          >
            {t('formEditor.settings')}
          </button>
          
          <button 
            className="publish-btn primary-btn"
            aria-label={t('formEditor.accessibility.publishForm')}
            title={t('formEditor.publish')}
          >
            {t('formEditor.publish')}
          </button>
        </div>
      </header>

      {/* Main Content */}
      <div 
        className={`form-editor-content ${isTransitioning ? 'transitioning' : ''} ${previewMode ? 'preview-mode' : ''}`}
        role="main"
        aria-live="polite"
        aria-busy={isTransitioning}
      >
        {/* Left Sidebar - Element Library */}
        <aside 
          className={`left-sidebar ${
            previewMode 
              ? 'collapsed' 
              : leftSidebarCollapsed 
                ? 'manually-collapsed' 
                : ''
          }`}
          role="complementary"
          aria-label={t('formEditor.accessibility.elementLibrary')}
          aria-hidden={leftSidebarCollapsed || previewMode}
        >
          <div className="sidebar-header">
            <h3 id="element-library-heading">{t('formEditor.widgets')}</h3>
            <button 
              className="collapse-btn"
              onClick={() => setLeftSidebarCollapsed(!leftSidebarCollapsed)}
              disabled={previewMode}
              aria-label={leftSidebarCollapsed 
                ? t('formEditor.accessibility.expandElementLibrary')
                : t('formEditor.accessibility.collapseElementLibrary')
              }
              aria-expanded={!leftSidebarCollapsed}
              aria-controls="element-library-content"
            >
              {leftSidebarCollapsed ? '→' : '←'}
            </button>
          </div>
          {!leftSidebarCollapsed && !previewMode && (
            <div id="element-library-content" aria-labelledby="element-library-heading">
              <ComponentErrorBoundary 
                componentName="ElementLibrary" 
                fallbackComponent={SidebarFallback}
                enableRetry={true}
                maxRetries={2}
              >
                <ElementLibrary onElementDrag={handleElementAdd} />
              </ComponentErrorBoundary>
            </div>
          )}
        </aside>

        {/* Center - Form Canvas */}
        <main 
          ref={mainContentRef}
          id="main-content"
          className={`form-canvas-container device-${deviceView}`}
          tabIndex={-1}
          aria-label={t('formEditor.accessibility.formCanvas')}
        >
          {previewMode && (
            <div className="preview-mode-header" role="status" aria-live="polite">
              <div className="preview-mode-indicator">
                <span className="preview-icon" aria-hidden="true">👁️</span>
                <span>{t('formEditor.previewMode')}</span>
                <button 
                  className="exit-preview-btn"
                  onClick={() => handlePreviewModeToggle(false)}
                  aria-label={t('formEditor.accessibility.exitPreview')}
                  title={`${t('formEditor.exitPreview')} (Esc)`}
                >
                  {t('formEditor.exitPreview')}
                </button>
              </div>
            </div>
          )}
          <ComponentErrorBoundary 
            componentName="FormCanvas" 
            fallbackComponent={CanvasFallback}
            enableRetry={true}
            maxRetries={3}
          >
            <FormCanvas
              form={currentForm}
              selectedElement={selectedElement}
              previewMode={previewMode}
              deviceView={deviceView}
              onElementSelect={handleElementSelect}
              onElementMove={handleElementMove}
              onElementDelete={handleElementDelete}
              onElementAdd={handleElementAdd}
            />
          </ComponentErrorBoundary>
        </main>

        {/* Right Sidebar - Properties Panel */}
        <aside 
          className={`right-sidebar ${
            previewMode 
              ? 'collapsed' 
              : rightSidebarCollapsed 
                ? 'manually-collapsed' 
                : ''
          }`}
          role="complementary"
          aria-label={t('formEditor.accessibility.propertiesPanel')}
          aria-hidden={previewMode || rightSidebarCollapsed}
        >
          {!previewMode && (
            <ComponentErrorBoundary 
              componentName="PropertyPanel" 
              fallbackComponent={SidebarFallback}
              enableRetry={true}
              maxRetries={2}
            >
              <PropertyPanel
                element={selectedElementData}
                isCollapsed={rightSidebarCollapsed}
                onToggleCollapse={() => setRightSidebarCollapsed(!rightSidebarCollapsed)}
                onPropertyChange={(property, value) => {
                  if (selectedElement) {
                    handleElementUpdate(selectedElement, { [property]: value });
                  }
                }}
              />
            </ComponentErrorBoundary>
          )}
        </aside>
      </div>

      {/* Form Preview Modal */}
      {currentForm && (
        <FormPreview
          form={currentForm}
          isOpen={showPreviewModal}
          onClose={() => setShowPreviewModal(false)}
          deviceView={deviceView}
        />
      )}

      {/* Export Modal */}
      {showExportModal && (
        <div 
          className="modal-overlay" 
          onClick={() => setShowExportModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="export-modal-title"
          aria-describedby="export-modal-description"
        >
          <div className="export-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 id="export-modal-title">{t('formEditor.export.exportForm')}</h2>
              <button 
                className="modal-close-btn"
                onClick={() => setShowExportModal(false)}
                aria-label={t('formEditor.accessibility.closeModal')}
                title={t('common.close')}
              >
                ×
              </button>
            </div>

            <div className="modal-content">
              <div id="export-modal-description" className="visually-hidden">
                {t('formEditor.accessibility.exportModalDescription')}
              </div>

              {exportError && (
                <div className="export-message error-message" role="alert" aria-live="assertive">
                  <span className="message-icon" aria-hidden="true">⚠️</span>
                  <span>{exportError}</span>
                  <button 
                    className="message-close-btn"
                    onClick={clearExportMessages}
                    aria-label={t('formEditor.accessibility.dismissError')}
                    title={t('common.close')}
                  >
                    ×
                  </button>
                </div>
              )}

              {exportSuccess && (
                <div className="export-message success-message" role="status" aria-live="polite">
                  <span className="message-icon" aria-hidden="true">✅</span>
                  <span>{exportSuccess}</span>
                  <button 
                    className="message-close-btn"
                    onClick={clearExportMessages}
                    aria-label={t('formEditor.accessibility.dismissSuccess')}
                    title={t('common.close')}
                  >
                    ×
                  </button>
                </div>
              )}

              <div className="export-options">
                <div className="export-section">
                  <h3>{t('formEditor.export.downloadOptions')}</h3>
                  <p className="section-description">{t('formEditor.export.downloadDescription')}</p>
                  
                  <div className="export-buttons" role="group" aria-labelledby="download-options-heading">
                    <button 
                      className="export-option-btn"
                      onClick={() => handleExport('json', { includeStyles: true, includeValidation: true })}
                      disabled={exportLoading}
                      aria-describedby="json-export-description"
                    >
                      <div className="btn-icon" aria-hidden="true">📄</div>
                      <div className="btn-content">
                        <div className="btn-title">{t('formEditor.export.exportJson')}</div>
                        <div id="json-export-description" className="btn-description">
                          {t('formEditor.export.jsonDescription')}
                        </div>
                      </div>
                    </button>

                    <button 
                      className="export-option-btn"
                      onClick={() => handleExport('html', { includeStyles: true, includeValidation: true })}
                      disabled={exportLoading}
                      aria-describedby="html-export-description"
                    >
                      <div className="btn-icon" aria-hidden="true">🌐</div>
                      <div className="btn-content">
                        <div className="btn-title">{t('formEditor.export.exportHtml')}</div>
                        <div id="html-export-description" className="btn-description">
                          {t('formEditor.export.htmlDescription')}
                        </div>
                      </div>
                    </button>
                  </div>
                </div>

                <div className="export-section">
                  <h3>{t('formEditor.export.shareOptions')}</h3>
                  <p className="section-description">{t('formEditor.export.shareDescription')}</p>
                  
                  <div className="export-buttons" role="group" aria-labelledby="share-options-heading">
                    <button 
                      className="export-option-btn"
                      onClick={() => handleGenerateShareableUrl('view-only')}
                      disabled={exportLoading}
                      aria-describedby="view-only-description"
                    >
                      <div className="btn-icon" aria-hidden="true">🔗</div>
                      <div className="btn-content">
                        <div className="btn-title">{t('formEditor.export.shareViewOnly')}</div>
                        <div id="view-only-description" className="btn-description">
                          {t('formEditor.export.viewOnlyDescription')}
                        </div>
                      </div>
                    </button>

                    <button 
                      className="export-option-btn"
                      onClick={() => handleGenerateShareableUrl('editable')}
                      disabled={exportLoading}
                      aria-describedby="editable-description"
                    >
                      <div className="btn-icon" aria-hidden="true">✏️</div>
                      <div className="btn-content">
                        <div className="btn-title">{t('formEditor.export.shareEditable')}</div>
                        <div id="editable-description" className="btn-description">
                          {t('formEditor.export.editableDescription')}
                        </div>
                      </div>
                    </button>
                  </div>
                </div>

                <div className="export-section">
                  <h3>{t('formEditor.export.advancedOptions')}</h3>
                  <p className="section-description">{t('formEditor.export.advancedDescription')}</p>
                  
                  <div className="export-buttons" role="group" aria-labelledby="advanced-options-heading">
                    <button 
                      className="export-option-btn"
                      onClick={() => handleExport('json', { includeStyles: false, includeValidation: false })}
                      disabled={exportLoading}
                      aria-describedby="structure-only-description"
                    >
                      <div className="btn-icon" aria-hidden="true">📋</div>
                      <div className="btn-content">
                        <div className="btn-title">{t('formEditor.export.exportStructureOnly')}</div>
                        <div id="structure-only-description" className="btn-description">
                          {t('formEditor.export.structureOnlyDescription')}
                        </div>
                      </div>
                    </button>

                    <button 
                      className="export-option-btn"
                      onClick={() => handleExport('html', { includeStyles: false, includeValidation: true })}
                      disabled={exportLoading}
                      aria-describedby="html-minimal-description"
                    >
                      <div className="btn-icon" aria-hidden="true">🔧</div>
                      <div className="btn-content">
                        <div className="btn-title">{t('formEditor.export.exportHtmlMinimal')}</div>
                        <div id="html-minimal-description" className="btn-description">
                          {t('formEditor.export.htmlMinimalDescription')}
                        </div>
                      </div>
                    </button>
                  </div>
                </div>
              </div>

              {exportLoading && (
                <div className="export-loading" role="status" aria-live="polite">
                  <div className="loading-spinner" aria-hidden="true"></div>
                  <span>{t('formEditor.export.processing')}</span>
                </div>
              )}
            </div>

            <div className="modal-footer">
              <button 
                className="secondary-btn"
                onClick={() => setShowExportModal(false)}
              >
                {t('common.close')}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Keyboard Shortcuts Help Modal */}
      {showShortcutsModal && (
        <div 
          className="modal-overlay" 
          onClick={() => setShowShortcutsModal(false)}
          role="dialog"
          aria-modal="true"
          aria-labelledby="shortcuts-modal-title"
          aria-describedby="shortcuts-modal-description"
        >
          <div className="shortcuts-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 id="shortcuts-modal-title">{t('formEditor.keyboardShortcuts')}</h2>
              <button 
                className="modal-close-btn"
                onClick={() => setShowShortcutsModal(false)}
                aria-label={t('formEditor.accessibility.closeModal')}
                title={t('common.close')}
              >
                ×
              </button>
            </div>

            <div className="modal-content">
              <div id="shortcuts-modal-description" className="visually-hidden">
                {t('formEditor.accessibility.keyboardShortcutsModalDescription')}
              </div>

              <div className="shortcuts-sections">
                <div className="shortcuts-section">
                  <h3>{t('formEditor.shortcuts.sections.general')}</h3>
                  <div className="shortcuts-list">
                    <div className="shortcut-item">
                      <kbd>{keyboardUtils.getModifierKeyName()}+S</kbd>
                      <span>{t('formEditor.shortcuts.save')}</span>
                    </div>
                    <div className="shortcut-item">
                      <kbd>{keyboardUtils.getModifierKeyName()}+P</kbd>
                      <span>{t('formEditor.shortcuts.togglePreview')}</span>
                    </div>
                    <div className="shortcut-item">
                      <kbd>{keyboardUtils.getModifierKeyName()}+E</kbd>
                      <span>{t('formEditor.shortcuts.export')}</span>
                    </div>
                    <div className="shortcut-item">
                      <kbd>Esc</kbd>
                      <span>{t('formEditor.shortcuts.escape')}</span>
                    </div>
                  </div>
                </div>

                <div className="shortcuts-section">
                  <h3>{t('formEditor.shortcuts.sections.editing')}</h3>
                  <div className="shortcuts-list">
                    <div className="shortcut-item">
                      <kbd>{keyboardUtils.getModifierKeyName()}+Z</kbd>
                      <span>{t('formEditor.shortcuts.undo')}</span>
                    </div>
                    <div className="shortcut-item">
                      <kbd>{keyboardUtils.isMac() ? `${keyboardUtils.getModifierKeyName()}+Shift+Z` : `${keyboardUtils.getModifierKeyName()}+Y`}</kbd>
                      <span>{t('formEditor.shortcuts.redo')}</span>
                    </div>
                    <div className="shortcut-item">
                      <kbd>↑/↓</kbd>
                      <span>{t('formEditor.shortcuts.navigateElements')}</span>
                    </div>
                    <div className="shortcut-item">
                      <kbd>Del</kbd>
                      <span>{t('formEditor.shortcuts.deleteElement')}</span>
                    </div>
                  </div>
                </div>

                <div className="shortcuts-section">
                  <h3>{t('formEditor.shortcuts.sections.navigation')}</h3>
                  <div className="shortcuts-list">
                    <div className="shortcut-item">
                      <kbd>{keyboardUtils.getModifierKeyName()}+1</kbd>
                      <span>{t('formEditor.shortcuts.focusElementLibrary')}</span>
                    </div>
                    <div className="shortcut-item">
                      <kbd>{keyboardUtils.getModifierKeyName()}+2</kbd>
                      <span>{t('formEditor.shortcuts.focusCanvas')}</span>
                    </div>
                    <div className="shortcut-item">
                      <kbd>{keyboardUtils.getModifierKeyName()}+3</kbd>
                      <span>{t('formEditor.shortcuts.focusPropertyPanel')}</span>
                    </div>
                    <div className="shortcut-item">
                      <kbd>{keyboardUtils.getModifierKeyName()}+Shift+Tab</kbd>
                      <span>{t('formEditor.shortcuts.toggleLeftSidebar')}</span>
                    </div>
                    <div className="shortcut-item">
                      <kbd>{keyboardUtils.getModifierKeyName()}+Tab</kbd>
                      <span>{t('formEditor.shortcuts.toggleRightSidebar')}</span>
                    </div>
                  </div>
                </div>

                <div className="shortcuts-section">
                  <h3>{t('formEditor.shortcuts.sections.accessibility')}</h3>
                  <div className="shortcuts-list">
                    <div className="shortcut-item">
                      <kbd>Shift+?</kbd>
                      <span>{t('formEditor.shortcuts.showHelp')}</span>
                    </div>
                    <div className="shortcut-item">
                      <kbd>Tab</kbd>
                      <span>{t('formEditor.shortcuts.navigateInterface')}</span>
                    </div>
                    <div className="shortcut-item">
                      <kbd>Enter/Space</kbd>
                      <span>{t('formEditor.shortcuts.activateElement')}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="shortcuts-footer">
                <p className="shortcuts-note">
                  {t('formEditor.shortcuts.note')}
                </p>
              </div>
            </div>

            <div className="modal-footer">
              <button 
                className="secondary-btn"
                onClick={() => setShowShortcutsModal(false)}
              >
                {t('common.close')}
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Theme Customization Modal */}
      <ThemeCustomization
        themeService={themeService}
        isOpen={showThemeCustomization}
        onClose={() => setShowThemeCustomization(false)}
      />
      
      {/* Storage Error Handler */}
      <StorageErrorHandler
        error={storageError}
        onRetry={handleSave}
        onClearStorage={() => {
          if (clearStorage()) {
            clearStorageError();
            window.location.reload();
          }
        }}
        onExportData={() => {
          if (exportData()) {
            clearStorageError();
          }
        }}
        onDismiss={clearStorageError}
      />
    </div>
  );
}