import { configureStore } from '@reduxjs/toolkit';
import { TypedUseSelectorHook, useDispatch, useSelector } from 'react-redux';
import formsSlice from './slices/formsSlice';
import uiSlice from './slices/uiSlice';
import themeSlice from './slices/themeSlice';
import i18nSlice from './slices/i18nSlice';
import { persistenceMiddleware } from './middleware/persistenceMiddleware';
import { validationMiddleware } from './middleware/validationMiddleware';

export const store = configureStore({
  reducer: {
    forms: formsSlice,
    ui: uiSlice,
    theme: themeSlice,
    i18n: i18nSlice,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
        ignoredPaths: ['forms.forms', 'forms.currentForm'],
        ignoredActionsPaths: ['payload.createdAt', 'payload.updatedAt', 'meta.arg'],
      },
    })
      .concat(persistenceMiddleware)
      .concat(validationMiddleware),
  devTools: process.env.NODE_ENV !== 'production',
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;

// Typed hooks for use throughout the app
export const useAppDispatch = () => useDispatch<AppDispatch>();
export const useAppSelector: TypedUseSelectorHook<RootState> = useSelector;

export default store;