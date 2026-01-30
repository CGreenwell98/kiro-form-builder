// Mock i18n before any imports
jest.mock('../../i18n', () => ({
  __esModule: true,
  default: {
    t: (key: string) => key,
    changeLanguage: jest.fn().mockResolvedValue(undefined),
    getResourceBundle: jest.fn(() => ({})),
  },
}));

import { createTestStore } from '../../test-utils';
import { loadForms, createForm } from '../slices/formsSlice';

describe('Redux Store Integration', () => {
  it('should create store with initial state', () => {
    const store = createTestStore();
    const state = store.getState();
    
    expect(state.forms.forms).toEqual([]);
    expect(state.forms.currentForm).toBeNull();
    expect(state.forms.loading).toBe(false);
    expect(state.ui.previewMode).toBe(false);
    expect(state.theme.currentTheme).toBe('light');
    expect(state.i18n.currentLanguage).toBe('en');
  });

  it('should handle form creation action', async () => {
    const store = createTestStore();
    
    // Mock the FormStorageService
    const mockSaveForm = jest.fn().mockResolvedValue(undefined);
    jest.doMock('../../services/FormStorageService', () => ({
      FormStorageService: jest.fn().mockImplementation(() => ({
        saveForm: mockSaveForm,
      })),
    }));
    
    const action = createForm('Test Form');
    const result = await store.dispatch(action);
    
    expect(result.type).toBe('forms/createForm/fulfilled');
    expect(result.payload.name).toBe('Test Form');
    
    const state = store.getState();
    expect(state.forms.forms).toHaveLength(1);
    expect(state.forms.currentForm?.name).toBe('Test Form');
  });
});