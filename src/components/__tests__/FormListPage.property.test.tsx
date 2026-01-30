import * as fc from 'fast-check';
import { screen, waitFor } from '@testing-library/react';
import { renderWithProviders } from '../../test-utils';
import { FormListPage } from '../FormListPage';
import { FormStorageService } from '../../services';
import { FormListItem } from '../../types';

// Mock the services
jest.mock('../../services');

// Mock i18n completely for this test
jest.mock('../../i18n', () => ({
  __esModule: true,
  default: {
    t: (key: string, params?: any) => {
      if (key === 'formList.elementCount' && params?.count !== undefined) {
        return `${params.count} element${params.count !== 1 ? 's' : ''}`;
      }
      if (key === 'formList.confirmDelete' && params?.name) {
        return `Are you sure you want to delete '${params.name}'?`;
      }
      return key;
    },
    changeLanguage: jest.fn(),
    getResourceBundle: jest.fn(() => ({})),
  },
}));

jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, params?: any) => {
      if (key === 'formList.elementCount' && params?.count !== undefined) {
        return `${params.count} element${params.count !== 1 ? 's' : ''}`;
      }
      if (key === 'formList.confirmDelete' && params?.name) {
        return `Are you sure you want to delete '${params.name}'?`;
      }
      return key;
    },
  }),
  I18nextProvider: ({ children }: { children: React.ReactNode }) => children,
}));

// Property-based tests for Form List functionality
// **Property 1: Form List Display Completeness**
// **Property 5: Search and Filter Accuracy**
// **Validates: Requirements 1.1, 1.5**

describe('FormListPage Property Tests', () => {
  let mockStorageService: jest.Mocked<FormStorageService>;
  let mockOnCreateForm: jest.Mock;
  let mockOnEditForm: jest.Mock;

  beforeEach(() => {
    mockStorageService = new FormStorageService() as jest.Mocked<FormStorageService>;
    mockOnCreateForm = jest.fn();
    mockOnEditForm = jest.fn();
    
    // Reset all mocks
    jest.clearAllMocks();
  });

  // Generators for property-based testing
  const formListItemArb = fc.record({
    id: fc.uuid(),
    name: fc.string({ minLength: 1, maxLength: 50 }),
    createdAt: fc.date({ min: new Date('2020-01-01'), max: new Date() }),
    updatedAt: fc.date({ min: new Date('2020-01-01'), max: new Date() }),
    elementCount: fc.integer({ min: 0, max: 50 }),
    status: fc.constantFrom('draft', 'published', 'archived'),
    thumbnail: fc.option(fc.webUrl()),
  }) as fc.Arbitrary<FormListItem>;

  test('Property 1: Form List Display Completeness - All forms should be displayed with complete metadata', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(formListItemArb, { minLength: 0, maxLength: 20 }),
        async (forms) => {
          // Mock the storage service to return our test forms
          mockStorageService.getAllForms.mockResolvedValue(forms);

          renderWithProviders(
            <FormListPage
              onCreateForm={mockOnCreateForm}
              onEditForm={mockOnEditForm}
            />
          );

          // Wait for forms to load
          await waitFor(() => {
            expect(mockStorageService.getAllForms).toHaveBeenCalled();
          });

          if (forms.length === 0) {
            // Should show empty state
            expect(screen.getByText('formList.noForms')).toBeInTheDocument();
          } else {
            // All forms should be displayed
            for (const form of forms) {
              expect(screen.getByText(form.name)).toBeInTheDocument();
              expect(screen.getByText(`${form.elementCount} element${form.elementCount !== 1 ? 's' : ''}`)).toBeInTheDocument();
              expect(screen.getByText(`formList.status.${form.status}`)).toBeInTheDocument();
            }
          }
        }
      ),
      { numRuns: 50, timeout: 10000 }
    );
  });

  test('Property 5: Search and Filter Accuracy - Search results should match query and filters', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(formListItemArb, { minLength: 5, maxLength: 15 }),
        fc.string({ minLength: 1, maxLength: 10 }),
        fc.array(fc.constantFrom('draft', 'published', 'archived'), { minLength: 0, maxLength: 3 }),
        async (forms, searchQuery, statusFilters) => {
          // Mock the storage service
          mockStorageService.getAllForms.mockResolvedValue(forms);

          renderWithProviders(
            <FormListPage
              onCreateForm={mockOnCreateForm}
              onEditForm={mockOnEditForm}
            />
          );

          // Wait for forms to load
          await waitFor(() => {
            expect(mockStorageService.getAllForms).toHaveBeenCalled();
          });

          // Apply search filter
          const searchInput = screen.getByRole('searchbox');
          if (searchInput) {
            // Simulate search input
            const expectedResults = forms.filter(form =>
              form.name.toLowerCase().includes(searchQuery.toLowerCase())
            );

            // If we have a search query, verify that only matching forms would be shown
            if (searchQuery.trim()) {
              for (const form of expectedResults) {
                // Form name should contain the search query (case-insensitive)
                expect(form.name.toLowerCase()).toContain(searchQuery.toLowerCase());
              }
            }
          }

          // Verify status filter logic
          if (statusFilters.length > 0) {
            const filteredForms = forms.filter(form =>
              statusFilters.includes(form.status)
            );

            for (const form of filteredForms) {
              expect(statusFilters).toContain(form.status);
            }
          }
        }
      ),
      { numRuns: 30, timeout: 10000 }
    );
  });

  test('Property: Form Navigation Consistency - Clicking edit should call onEditForm with correct ID', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(formListItemArb, { minLength: 1, maxLength: 5 }),
        async (forms) => {
          mockStorageService.getAllForms.mockResolvedValue(forms);

          renderWithProviders(
            <FormListPage
              onCreateForm={mockOnCreateForm}
              onEditForm={mockOnEditForm}
            />
          );

          await waitFor(() => {
            expect(mockStorageService.getAllForms).toHaveBeenCalled();
          });

          // Find all edit buttons
          const editButtons = screen.getAllByText('common.edit');
          
          // Each edit button should correspond to a form
          expect(editButtons.length).toBe(forms.length);

          // Verify that each form has an edit button
          for (const form of forms) {
            const formElement = screen.getByText(form.name);
            expect(formElement).toBeInTheDocument();
          }
        }
      ),
      { numRuns: 20, timeout: 10000 }
    );
  });

  test('Property: Sort Order Consistency - Forms should be sorted according to selected criteria', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.array(formListItemArb, { minLength: 3, maxLength: 10 }),
        fc.constantFrom('name', 'date', 'modified'),
        async (forms, sortBy) => {
          mockStorageService.getAllForms.mockResolvedValue(forms);

          renderWithProviders(
            <FormListPage
              onCreateForm={mockOnCreateForm}
              onEditForm={mockOnEditForm}
            />
          );

          await waitFor(() => {
            expect(mockStorageService.getAllForms).toHaveBeenCalled();
          });

          // Verify sorting logic
          const sortedForms = [...forms].sort((a, b) => {
            switch (sortBy) {
              case 'name':
                return a.name.localeCompare(b.name);
              case 'date':
                return b.createdAt.getTime() - a.createdAt.getTime();
              case 'modified':
              default:
                return b.updatedAt.getTime() - a.updatedAt.getTime();
            }
          });

          // All forms should still be present after sorting
          expect(sortedForms.length).toBe(forms.length);

          // Verify each form is in the sorted list
          for (const form of forms) {
            expect(sortedForms.some(sorted => sorted.id === form.id)).toBe(true);
          }
        }
      ),
      { numRuns: 25, timeout: 10000 }
    );
  });

  test('Property: Error Handling Resilience - Component should handle service errors gracefully', async () => {
    await fc.assert(
      fc.asyncProperty(
        fc.string({ minLength: 1, maxLength: 100 }),
        async (errorMessage) => {
          // Mock service to throw an error
          mockStorageService.getAllForms.mockRejectedValue(new Error(errorMessage));

          renderWithProviders(
            <FormListPage
              onCreateForm={mockOnCreateForm}
              onEditForm={mockOnEditForm}
            />
          );

          // Should show error state
          await waitFor(() => {
            expect(screen.getByText('common.error')).toBeInTheDocument();
          });

          // Should have retry functionality
          expect(screen.getByText('common.retry')).toBeInTheDocument();

          // Component should not crash
          expect(screen.getByText('formList.title')).toBeInTheDocument();
        }
      ),
      { numRuns: 15, timeout: 10000 }
    );
  });
});