import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Theme, ThemeVariables } from '../../types';

interface ThemeState {
  currentTheme: string;
  customVariables: ThemeVariables;
  availableThemes: Theme[];
}

const defaultThemes: Theme[] = [
  {
    id: 'light',
    name: 'Light',
    variables: {
      colors: {
        '--primary-color': '#007bff',
        '--secondary-color': '#6c757d',
        '--success-color': '#28a745',
        '--danger-color': '#dc3545',
        '--warning-color': '#ffc107',
        '--info-color': '#17a2b8',
        '--bg-primary': '#ffffff',
        '--bg-secondary': '#f8f9fa',
        '--bg-card': '#ffffff',
        '--text-primary': '#212529',
        '--text-secondary': '#6c757d',
        '--text-muted': '#868e96',
        '--border-color': '#dee2e6',
      },
      fonts: {
        '--font-primary': 'system-ui, -apple-system, sans-serif',
        '--font-secondary': 'Georgia, serif',
        '--font-mono': 'SFMono-Regular, Consolas, monospace',
      },
      spacing: {
        '--space-xs': '0.25rem',
        '--space-sm': '0.5rem',
        '--space-md': '1rem',
        '--space-lg': '1.5rem',
        '--space-xl': '3rem',
      },
      breakpoints: {
        '--breakpoint-sm': '576px',
        '--breakpoint-md': '768px',
        '--breakpoint-lg': '992px',
        '--breakpoint-xl': '1200px',
      },
    },
  },
  {
    id: 'dark',
    name: 'Dark',
    variables: {
      colors: {
        '--primary-color': '#0d6efd',
        '--secondary-color': '#6c757d',
        '--success-color': '#198754',
        '--danger-color': '#dc3545',
        '--warning-color': '#ffc107',
        '--info-color': '#0dcaf0',
        '--bg-primary': '#212529',
        '--bg-secondary': '#343a40',
        '--bg-card': '#2d3338',
        '--text-primary': '#ffffff',
        '--text-secondary': '#adb5bd',
        '--text-muted': '#6c757d',
        '--border-color': '#495057',
      },
      fonts: {
        '--font-primary': 'system-ui, -apple-system, sans-serif',
        '--font-secondary': 'Georgia, serif',
        '--font-mono': 'SFMono-Regular, Consolas, monospace',
      },
      spacing: {
        '--space-xs': '0.25rem',
        '--space-sm': '0.5rem',
        '--space-md': '1rem',
        '--space-lg': '1.5rem',
        '--space-xl': '3rem',
      },
      breakpoints: {
        '--breakpoint-sm': '576px',
        '--breakpoint-md': '768px',
        '--breakpoint-lg': '992px',
        '--breakpoint-xl': '1200px',
      },
    },
  },
  {
    id: 'high-contrast',
    name: 'High Contrast',
    variables: {
      colors: {
        '--primary-color': '#0000ff',
        '--secondary-color': '#808080',
        '--success-color': '#008000',
        '--danger-color': '#ff0000',
        '--warning-color': '#ffff00',
        '--info-color': '#00ffff',
        '--bg-primary': '#000000',
        '--bg-secondary': '#1a1a1a',
        '--bg-card': '#000000',
        '--text-primary': '#ffffff',
        '--text-secondary': '#ffffff',
        '--text-muted': '#cccccc',
        '--border-color': '#ffffff',
      },
      fonts: {
        '--font-primary': 'system-ui, -apple-system, sans-serif',
        '--font-secondary': 'Georgia, serif',
        '--font-mono': 'SFMono-Regular, Consolas, monospace',
      },
      spacing: {
        '--space-xs': '0.25rem',
        '--space-sm': '0.5rem',
        '--space-md': '1rem',
        '--space-lg': '1.5rem',
        '--space-xl': '3rem',
      },
      breakpoints: {
        '--breakpoint-sm': '576px',
        '--breakpoint-md': '768px',
        '--breakpoint-lg': '992px',
        '--breakpoint-xl': '1200px',
      },
    },
  },
];

const initialState: ThemeState = {
  currentTheme: 'light',
  customVariables: {},
  availableThemes: defaultThemes,
};

const themeSlice = createSlice({
  name: 'theme',
  initialState,
  reducers: {
    setTheme: (state, action: PayloadAction<string>) => {
      const theme = state.availableThemes.find(t => t.id === action.payload);
      if (theme) {
        state.currentTheme = action.payload;
        // Apply theme variables to CSS
        applyThemeVariables(theme.variables);
      }
    },
    
    updateCustomVariables: (state, action: PayloadAction<Partial<ThemeVariables>>) => {
      state.customVariables = {
        ...state.customVariables,
        ...action.payload,
      };
      // Apply custom variables to CSS
      applyThemeVariables(action.payload);
    },
    
    resetCustomVariables: (state) => {
      state.customVariables = {};
      // Reapply current theme
      const currentTheme = state.availableThemes.find(t => t.id === state.currentTheme);
      if (currentTheme) {
        applyThemeVariables(currentTheme.variables);
      }
    },
    
    addCustomTheme: (state, action: PayloadAction<Theme>) => {
      const existingIndex = state.availableThemes.findIndex(t => t.id === action.payload.id);
      if (existingIndex !== -1) {
        state.availableThemes[existingIndex] = action.payload;
      } else {
        state.availableThemes.push(action.payload);
      }
    },
    
    removeCustomTheme: (state, action: PayloadAction<string>) => {
      state.availableThemes = state.availableThemes.filter(t => t.id !== action.payload);
      if (state.currentTheme === action.payload) {
        state.currentTheme = 'light';
      }
    },
  },
});

// Helper function to apply theme variables to CSS
function applyThemeVariables(variables: Partial<ThemeVariables>) {
  const root = document.documentElement;
  
  Object.entries(variables).forEach(([category, categoryVars]) => {
    if (typeof categoryVars === 'object' && categoryVars !== null) {
      Object.entries(categoryVars).forEach(([property, value]) => {
        root.style.setProperty(property, value);
      });
    }
  });
}

export const {
  setTheme,
  updateCustomVariables,
  resetCustomVariables,
  addCustomTheme,
  removeCustomTheme,
} = themeSlice.actions;

export default themeSlice.reducer;