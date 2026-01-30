import React from 'react';
import { render, RenderOptions } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import formsSlice from '../store/slices/formsSlice';
import uiSlice from '../store/slices/uiSlice';
import themeSlice from '../store/slices/themeSlice';
import i18nSlice from '../store/slices/i18nSlice';
import { RootState } from '../store';

// Mock i18next for tests
jest.mock('react-i18next', () => ({
  I18nextProvider: ({ children }: { children: React.ReactNode }) => children,
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

// Create a test store factory
export const createTestStore = (preloadedState?: Partial<RootState>) => {
  return configureStore({
    reducer: {
      forms: formsSlice,
      ui: uiSlice,
      theme: themeSlice,
      i18n: i18nSlice,
    },
    preloadedState,
    middleware: (getDefaultMiddleware) =>
      getDefaultMiddleware({
        serializableCheck: {
          ignoredActions: ['persist/PERSIST', 'persist/REHYDRATE'],
          ignoredPaths: ['forms.forms', 'forms.currentForm'],
          ignoredActionsPaths: ['payload.createdAt', 'payload.updatedAt', 'meta.arg'],
        },
      }),
  });
};

// Test wrapper component
interface TestWrapperProps {
  children: React.ReactNode;
  store?: ReturnType<typeof createTestStore>;
}

const TestWrapper: React.FC<TestWrapperProps> = ({ children, store }) => {
  const testStore = store || createTestStore();
  
  return (
    <Provider store={testStore}>
      {children}
    </Provider>
  );
};

// Custom render function
interface CustomRenderOptions extends Omit<RenderOptions, 'wrapper'> {
  preloadedState?: Partial<RootState>;
  store?: ReturnType<typeof createTestStore>;
}

export const renderWithProviders = (
  ui: React.ReactElement,
  {
    preloadedState,
    store = createTestStore(preloadedState),
    ...renderOptions
  }: CustomRenderOptions = {}
) => {
  const Wrapper = ({ children }: { children: React.ReactNode }) => (
    <TestWrapper store={store}>{children}</TestWrapper>
  );

  return {
    store,
    ...render(ui, { wrapper: Wrapper, ...renderOptions }),
  };
};

// Re-export everything from testing-library
export * from '@testing-library/react';
export { renderWithProviders as render };