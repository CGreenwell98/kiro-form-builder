import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { Language } from '../../types';
import i18n from '../../i18n';

interface I18nState {
  currentLanguage: string;
  availableLanguages: Language[];
  translations: Record<string, any>;
  loading: boolean;
  error: string | null;
}

const availableLanguages: Language[] = [
  { code: 'en', name: 'English', nativeName: 'English', rtl: false },
  { code: 'es', name: 'Spanish', nativeName: 'Español', rtl: false },
  { code: 'fr', name: 'French', nativeName: 'Français', rtl: false },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', rtl: true },
  { code: 'he', name: 'Hebrew', nativeName: 'עברית', rtl: true },
];

const initialState: I18nState = {
  currentLanguage: 'en',
  availableLanguages,
  translations: {},
  loading: false,
  error: null,
};

// Async thunk for loading translations
export const loadTranslations = createAsyncThunk(
  'i18n/loadTranslations',
  async (languageCode: string) => {
    await i18n.changeLanguage(languageCode);
    return {
      languageCode,
      translations: i18n.getResourceBundle(languageCode, 'translation') || {},
    };
  }
);

const i18nSlice = createSlice({
  name: 'i18n',
  initialState,
  reducers: {
    setLanguage: (state, action: PayloadAction<string>) => {
      const language = state.availableLanguages.find(lang => lang.code === action.payload);
      if (language) {
        state.currentLanguage = action.payload;
        
        // Update document direction for RTL languages
        document.documentElement.dir = language.rtl ? 'rtl' : 'ltr';
        document.documentElement.lang = action.payload;
        
        // Update CSS class for RTL styling
        if (language.rtl) {
          document.documentElement.classList.add('rtl');
        } else {
          document.documentElement.classList.remove('rtl');
        }
      }
    },
    
    updateTranslations: (state, action: PayloadAction<{ languageCode: string; translations: Record<string, any> }>) => {
      state.translations = {
        ...state.translations,
        [action.payload.languageCode]: action.payload.translations,
      };
    },
    
    clearError: (state) => {
      state.error = null;
    },
  },
  
  extraReducers: (builder) => {
    builder
      .addCase(loadTranslations.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loadTranslations.fulfilled, (state, action) => {
        state.loading = false;
        state.currentLanguage = action.payload.languageCode;
        state.translations = {
          ...state.translations,
          [action.payload.languageCode]: action.payload.translations,
        };
        
        // Update document properties
        const language = state.availableLanguages.find(lang => lang.code === action.payload.languageCode);
        if (language) {
          document.documentElement.dir = language.rtl ? 'rtl' : 'ltr';
          document.documentElement.lang = action.payload.languageCode;
          
          if (language.rtl) {
            document.documentElement.classList.add('rtl');
          } else {
            document.documentElement.classList.remove('rtl');
          }
        }
      })
      .addCase(loadTranslations.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to load translations';
      });
  },
});

export const {
  setLanguage,
  updateTranslations,
  clearError,
} = i18nSlice.actions;

export default i18nSlice.reducer;