import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { FormSchema, FormElement, FormListItem } from '../../types';
import { FormStorageService } from '../../services/FormStorageService';
import { v4 as uuidv4 } from 'uuid';

interface FormsState {
  forms: FormListItem[];
  currentForm: FormSchema | null;
  selectedElementId: string | null;
  isDirty: boolean;
  loading: boolean;
  error: string | null;
}

const initialState: FormsState = {
  forms: [],
  currentForm: null,
  selectedElementId: null,
  isDirty: false,
  loading: false,
  error: null,
};

const formStorageService = new FormStorageService();

// Async thunks for form operations
export const loadForms = createAsyncThunk(
  'forms/loadForms',
  async () => {
    return await formStorageService.getAllForms();
  }
);

export const loadForm = createAsyncThunk(
  'forms/loadForm',
  async (formId: string) => {
    return await formStorageService.getForm(formId);
  }
);

export const saveForm = createAsyncThunk(
  'forms/saveForm',
  async (form: FormSchema) => {
    await formStorageService.saveForm(form);
    return form;
  }
);

export const deleteForm = createAsyncThunk(
  'forms/deleteForm',
  async (formId: string) => {
    await formStorageService.deleteForm(formId);
    return formId;
  }
);

export const createForm = createAsyncThunk(
  'forms/createForm',
  async (name: string) => {
    const newForm: FormSchema = {
      id: uuidv4(),
      name,
      description: '',
      elements: [],
      settings: {
        submitButtonText: 'Submit',
        successMessage: 'Form submitted successfully!',
        styling: {
          theme: 'default',
          primaryColor: '#007bff',
          fontFamily: 'system-ui',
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
    
    await formStorageService.saveForm(newForm);
    return newForm;
  }
);

export const duplicateForm = createAsyncThunk(
  'forms/duplicateForm',
  async (formId: string) => {
    const originalForm = await formStorageService.getForm(formId);
    if (!originalForm) {
      throw new Error('Form not found');
    }
    
    const duplicatedForm: FormSchema = {
      ...originalForm,
      id: uuidv4(),
      name: `${originalForm.name} (Copy)`,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    
    await formStorageService.saveForm(duplicatedForm);
    return duplicatedForm;
  }
);

const formsSlice = createSlice({
  name: 'forms',
  initialState,
  reducers: {
    selectElement: (state, action: PayloadAction<string | null>) => {
      state.selectedElementId = action.payload;
    },
    
    setDirty: (state, action: PayloadAction<boolean>) => {
      state.isDirty = action.payload;
    },
    
    updateFormElement: (state, action: PayloadAction<{ elementId: string; updates: Partial<FormElement> }>) => {
      if (!state.currentForm) return;
      
      const elementIndex = state.currentForm.elements.findIndex(el => el.id === action.payload.elementId);
      if (elementIndex !== -1) {
        state.currentForm.elements[elementIndex] = {
          ...state.currentForm.elements[elementIndex],
          ...action.payload.updates,
        };
        state.currentForm.updatedAt = new Date();
        state.isDirty = true;
      }
    },
    
    addFormElement: (state, action: PayloadAction<{ element: FormElement; index: number }>) => {
      if (!state.currentForm) return;
      
      state.currentForm.elements.splice(action.payload.index, 0, action.payload.element);
      state.currentForm.updatedAt = new Date();
      state.isDirty = true;
    },
    
    removeFormElement: (state, action: PayloadAction<string>) => {
      if (!state.currentForm) return;
      
      state.currentForm.elements = state.currentForm.elements.filter(el => el.id !== action.payload);
      if (state.selectedElementId === action.payload) {
        state.selectedElementId = null;
      }
      state.currentForm.updatedAt = new Date();
      state.isDirty = true;
    },
    
    reorderFormElements: (state, action: PayloadAction<{ fromIndex: number; toIndex: number }>) => {
      if (!state.currentForm) return;
      
      const { fromIndex, toIndex } = action.payload;
      const [movedElement] = state.currentForm.elements.splice(fromIndex, 1);
      state.currentForm.elements.splice(toIndex, 0, movedElement);
      state.currentForm.updatedAt = new Date();
      state.isDirty = true;
    },
    
    clearError: (state) => {
      state.error = null;
    },
  },
  
  extraReducers: (builder) => {
    builder
      // Load forms
      .addCase(loadForms.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loadForms.fulfilled, (state, action) => {
        state.loading = false;
        state.forms = action.payload;
      })
      .addCase(loadForms.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to load forms';
      })
      
      // Load form
      .addCase(loadForm.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loadForm.fulfilled, (state, action) => {
        state.loading = false;
        state.currentForm = action.payload;
        state.selectedElementId = null;
        state.isDirty = false;
      })
      .addCase(loadForm.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to load form';
      })
      
      // Save form
      .addCase(saveForm.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(saveForm.fulfilled, (state, action) => {
        state.loading = false;
        state.currentForm = action.payload;
        state.isDirty = false;
        
        // Update forms list
        const formIndex = state.forms.findIndex(f => f.id === action.payload.id);
        const formListItem: FormListItem = {
          id: action.payload.id,
          name: action.payload.name,
          createdAt: action.payload.createdAt,
          updatedAt: action.payload.updatedAt,
          elementCount: action.payload.elements.length,
          status: 'draft',
        };
        
        if (formIndex !== -1) {
          state.forms[formIndex] = formListItem;
        } else {
          state.forms.push(formListItem);
        }
      })
      .addCase(saveForm.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to save form';
      })
      
      // Delete form
      .addCase(deleteForm.fulfilled, (state, action) => {
        state.forms = state.forms.filter(f => f.id !== action.payload);
        if (state.currentForm?.id === action.payload) {
          state.currentForm = null;
          state.selectedElementId = null;
          state.isDirty = false;
        }
      })
      .addCase(deleteForm.rejected, (state, action) => {
        state.error = action.error.message || 'Failed to delete form';
      })
      
      // Create form
      .addCase(createForm.fulfilled, (state, action) => {
        const formListItem: FormListItem = {
          id: action.payload.id,
          name: action.payload.name,
          createdAt: action.payload.createdAt,
          updatedAt: action.payload.updatedAt,
          elementCount: 0,
          status: 'draft',
        };
        state.forms.push(formListItem);
        state.currentForm = action.payload;
        state.selectedElementId = null;
        state.isDirty = false;
      })
      .addCase(createForm.rejected, (state, action) => {
        state.error = action.error.message || 'Failed to create form';
      })
      
      // Duplicate form
      .addCase(duplicateForm.fulfilled, (state, action) => {
        const formListItem: FormListItem = {
          id: action.payload.id,
          name: action.payload.name,
          createdAt: action.payload.createdAt,
          updatedAt: action.payload.updatedAt,
          elementCount: action.payload.elements.length,
          status: 'draft',
        };
        state.forms.push(formListItem);
      })
      .addCase(duplicateForm.rejected, (state, action) => {
        state.error = action.error.message || 'Failed to duplicate form';
      });
  },
});

export const {
  selectElement,
  setDirty,
  updateFormElement,
  addFormElement,
  removeFormElement,
  reorderFormElements,
  clearError,
} = formsSlice.actions;

export default formsSlice.reducer;