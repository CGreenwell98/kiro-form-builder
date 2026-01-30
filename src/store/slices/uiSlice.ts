import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface ConfirmationDialog {
  id: string;
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'info' | 'warning' | 'error';
  destructiveAction?: string;
  itemName?: string;
  requiresTyping?: boolean;
  confirmationPhrase?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'error' | 'warning' | 'info';
  duration?: number;
}

interface UIState {
  previewMode: boolean;
  leftSidebarCollapsed: boolean;
  rightSidebarCollapsed: boolean;
  confirmationDialog: ConfirmationDialog | null;
  toast: ToastMessage | null;
  deviceView: 'desktop' | 'tablet' | 'mobile';
}

const initialState: UIState = {
  previewMode: false,
  leftSidebarCollapsed: false,
  rightSidebarCollapsed: false,
  confirmationDialog: null,
  toast: null,
  deviceView: 'desktop',
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setPreviewMode: (state, action: PayloadAction<boolean>) => {
      state.previewMode = action.payload;
    },
    
    toggleLeftSidebar: (state) => {
      state.leftSidebarCollapsed = !state.leftSidebarCollapsed;
    },
    
    setLeftSidebarCollapsed: (state, action: PayloadAction<boolean>) => {
      state.leftSidebarCollapsed = action.payload;
    },
    
    toggleRightSidebar: (state) => {
      state.rightSidebarCollapsed = !state.rightSidebarCollapsed;
    },
    
    setRightSidebarCollapsed: (state, action: PayloadAction<boolean>) => {
      state.rightSidebarCollapsed = action.payload;
    },
    
    showConfirmationDialog: (state, action: PayloadAction<Omit<ConfirmationDialog, 'id' | 'isOpen'>>) => {
      state.confirmationDialog = {
        ...action.payload,
        id: `dialog-${Date.now()}`,
        isOpen: true,
      };
    },
    
    hideConfirmationDialog: (state) => {
      state.confirmationDialog = null;
    },
    
    showToast: (state, action: PayloadAction<Omit<ToastMessage, 'id'>>) => {
      state.toast = {
        ...action.payload,
        id: `toast-${Date.now()}`,
      };
    },
    
    hideToast: (state) => {
      state.toast = null;
    },
    
    setDeviceView: (state, action: PayloadAction<'desktop' | 'tablet' | 'mobile'>) => {
      state.deviceView = action.payload;
    },
  },
});

export const {
  setPreviewMode,
  toggleLeftSidebar,
  setLeftSidebarCollapsed,
  toggleRightSidebar,
  setRightSidebarCollapsed,
  showConfirmationDialog,
  hideConfirmationDialog,
  showToast,
  hideToast,
  setDeviceView,
} = uiSlice.actions;

export default uiSlice.reducer;