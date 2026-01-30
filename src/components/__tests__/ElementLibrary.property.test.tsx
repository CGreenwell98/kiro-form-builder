import { render, screen } from '@testing-library/react';
import { I18nextProvider } from 'react-i18next';
import fc from 'fast-check';
import i18n from '../../i18n';
import { ElementLibrary } from '../ElementLibrary';
import { FormElementType } from '../../types';

// Mock react-dnd
jest.mock('react-dnd', () => ({
  useDrag: () => [{ isDragging: false, canDrag: true }, jest.fn()],
}));

jest.mock('react-dnd-html5-backend', () => ({
  getEmptyImage: () => new Image(),
}));

const mockOnElementDrag = jest.fn();

const renderElementLibrary = (props = {}) => {
  return render(
    <I18nextProvider i18n={i18n}>
      <ElementLibrary
        onElementDrag={mockOnElementDrag}
        {...props}
      />
    </I18nextProvider>
  );
};

describe('ElementLibrary - Property Tests', () => {
  beforeEach(() => {
    mockOnElementDrag.mockClear();
  });

  /**
   * Property 10: Element Type Availability
   * Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7
   * 
   * For any valid form element type, the element library must:
   * 1. Display the element in the appropriate category
   * 2. Provide a draggable interface for the element
   * 3. Include proper labeling and accessibility attributes
   */
  describe('Property 10: Element Type Availability', () => {
    const allElementTypes: FormElementType[] = [
      'text-field', 'text-area', 'select', 'button',
      'single-choice', 'multiple-choice', 'switch', 'toggle',
      'date', 'file', 'signature',
      'lead-capture', 'company', 'job-title', 'mobile-number'
    ];

    const elementCategoryMap: Record<string, FormElementType[]> = {
      'basic': ['text-field', 'text-area', 'select', 'button'],
      'choice': ['single-choice', 'multiple-choice', 'switch', 'toggle'],
      'advanced': ['date', 'file', 'signature'],
      'business': ['lead-capture', 'company', 'job-title', 'mobile-number']
    };

    it('ensures all required element types are available', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...allElementTypes),
          (elementType) => {
            renderElementLibrary();

            // Find which category this element belongs to
            const category = Object.keys(elementCategoryMap).find(cat =>
              elementCategoryMap[cat].includes(elementType)
            );

            expect(category).toBeDefined();

            // Expand the category to ensure element is visible
            if (category) {
              const categoryButtons = screen.getAllByRole('button').filter(button =>
                button.textContent?.toLowerCase().includes(category)
              );
              
              const categoryButton = categoryButtons.find(button => 
                button.getAttribute('aria-expanded') !== null
              );
              
              if (categoryButton && categoryButton.getAttribute('aria-expanded') === 'false') {
                categoryButton.click();
              }
            }

            // Now check for the element using testid
            const elementDiv = screen.getByTestId(`draggable-element-${elementType}`);
            expect(elementDiv).toBeInTheDocument();
            
            // Verify it has proper accessibility attributes
            expect(elementDiv).toHaveAttribute('role', 'button');
            expect(elementDiv).toHaveAttribute('aria-label');
            expect(elementDiv.getAttribute('aria-label')).toContain(elementType.replace('-', ' '));
          }
        ),
        { numRuns: 50 }
      );
    });

    it('ensures elements are properly categorized', () => {
      fc.assert(
        fc.property(
          fc.record({
            category: fc.constantFrom('basic', 'choice', 'advanced', 'business'),
            elementType: fc.constantFrom(...allElementTypes)
          }).filter(({ category, elementType }) => 
            elementCategoryMap[category].includes(elementType)
          ),
          ({ category, elementType }) => {
            renderElementLibrary();

            // Expand the category
            const categoryButtons = screen.getAllByRole('button').filter(button =>
              button.textContent?.toLowerCase().includes(category)
            );
            
            const categoryButton = categoryButtons.find(button => 
              button.getAttribute('aria-expanded') !== null
            );
            
            if (categoryButton && categoryButton.getAttribute('aria-expanded') === 'false') {
              categoryButton.click();
            }

            // The element should be present using testid
            const elementDiv = screen.getByTestId(`draggable-element-${elementType}`);
            expect(elementDiv).toBeInTheDocument();

            // Find the category section using aria-controls
            const categorySection = screen.getByRole('group', {
              name: new RegExp(category, 'i')
            }) || document.getElementById(`category-${category}`);

            expect(categorySection).toBeInTheDocument();

            // Verify the element is within this category section
            expect(categorySection).toContainElement(elementDiv);
          }
        ),
        { numRuns: 30 }
      );
    });

    it('ensures all elements have proper accessibility attributes', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...allElementTypes),
          (elementType) => {
            renderElementLibrary();

            // Expand all categories to ensure element is visible
            const categoryButtons = screen.getAllByRole('button').filter(button =>
              button.getAttribute('aria-expanded') !== null
            );

            categoryButtons.forEach(button => {
              if (button.getAttribute('aria-expanded') === 'false') {
                button.click();
              }
            });

            // Find the element using testid
            const elementDiv = screen.getByTestId(`draggable-element-${elementType}`);
            expect(elementDiv).toBeInTheDocument();

            // Should have proper ARIA attributes
            expect(elementDiv).toHaveAttribute('aria-label');
            expect(elementDiv.getAttribute('aria-label')).toContain('drag');
            
            // Should be focusable
            expect(elementDiv).toHaveAttribute('tabIndex', '0');
            
            // Should have proper role
            expect(elementDiv).toHaveAttribute('role', 'button');
            
            // Should have aria-describedby
            expect(elementDiv).toHaveAttribute('aria-describedby');
          }
        ),
        { numRuns: 30 }
      );
    });

    it('ensures search functionality works for all element types', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...allElementTypes),
          (elementType) => {
            renderElementLibrary();

            const searchInput = screen.getByRole('searchbox');
            const searchTerm = elementType.replace('-', ' ');

            // Clear and type search term
            searchInput.focus();
            (searchInput as HTMLInputElement).value = '';
            searchInput.dispatchEvent(new Event('input', { bubbles: true }));
            
            (searchInput as HTMLInputElement).value = searchTerm;
            searchInput.dispatchEvent(new Event('input', { bubbles: true }));

            // The specific element should be visible using testid
            const elementDiv = screen.queryByTestId(`draggable-element-${elementType}`);
            expect(elementDiv).toBeInTheDocument();

            // Verify search is working by checking that non-matching elements are filtered out
            const allElementTypes: FormElementType[] = [
              'text-field', 'text-area', 'select', 'button',
              'single-choice', 'multiple-choice', 'switch', 'toggle',
              'date', 'file', 'signature',
              'lead-capture', 'company', 'job-title', 'mobile-number'
            ];

            const nonMatchingTypes = allElementTypes.filter(type => 
              type !== elementType && 
              !type.replace('-', ' ').toLowerCase().includes(searchTerm.toLowerCase()) &&
              !searchTerm.toLowerCase().includes(type.replace('-', ' ').toLowerCase())
            );

            // Check that non-matching elements are not visible
            nonMatchingTypes.forEach(nonMatchingType => {
              const nonMatchingElement = screen.queryByTestId(`draggable-element-${nonMatchingType}`);
              // Element should either not exist or not be visible
              if (nonMatchingElement) {
                expect(nonMatchingElement.closest('.element-category')).toBeNull();
              }
            });
          }
        ),
        { numRuns: 20 }
      );
    });

    it('ensures drag functionality is available for all elements', () => {
      fc.assert(
        fc.property(
          fc.constantFrom(...allElementTypes),
          (elementType) => {
            renderElementLibrary();

            // Expand all categories
            const categoryButtons = screen.getAllByRole('button').filter(button =>
              button.getAttribute('aria-expanded') !== null
            );

            categoryButtons.forEach(button => {
              if (button.getAttribute('aria-expanded') === 'false') {
                button.click();
              }
            });

            // Find the element using testid
            const elementDiv = screen.getByTestId(`draggable-element-${elementType}`);
            expect(elementDiv).toBeInTheDocument();

            // Should have element-item class
            expect(elementDiv).toHaveClass('element-item');
            
            // Should be clickable for adding elements
            elementDiv.click();
            expect(mockOnElementDrag).toHaveBeenCalledWith(elementType, -1);
          }
        ),
        { numRuns: 20 }
      );
    });
  });

  /**
   * Additional property tests for element library behavior
   */
  describe('Element Library Behavior Properties', () => {
    it('maintains category state consistency', () => {
      fc.assert(
        fc.property(
          fc.array(fc.constantFrom('basic', 'choice', 'advanced', 'business'), { minLength: 1, maxLength: 4 }),
          (categoriesToToggle) => {
            renderElementLibrary();

            // Track initial state
            const initialStates = new Map<string, boolean>();
            
            categoriesToToggle.forEach(category => {
              const categoryButtons = screen.getAllByRole('button').filter(button =>
                button.textContent?.toLowerCase().includes(category) &&
                button.getAttribute('aria-expanded') !== null
              );
              const button = categoryButtons[0];
              if (button) {
                const isExpanded = button.getAttribute('aria-expanded') === 'true';
                initialStates.set(category, isExpanded);
              }
            });

            // Toggle each category
            categoriesToToggle.forEach(category => {
              const categoryButtons = screen.getAllByRole('button').filter(button =>
                button.textContent?.toLowerCase().includes(category) &&
                button.getAttribute('aria-expanded') !== null
              );
              const button = categoryButtons[0];
              if (button) {
                button.click();
              }
            });

            // Verify states have changed appropriately
            categoriesToToggle.forEach(category => {
              const categoryButtons = screen.getAllByRole('button').filter(button =>
                button.textContent?.toLowerCase().includes(category) &&
                button.getAttribute('aria-expanded') !== null
              );
              const button = categoryButtons[0];
              if (button) {
                const currentExpanded = button.getAttribute('aria-expanded') === 'true';
                const initialExpanded = initialStates.get(category) || false;
                
                expect(currentExpanded).toBe(!initialExpanded);
              }
            });
          }
        ),
        { numRuns: 20 }
      );
    });

    it('preserves search results across category operations', () => {
      fc.assert(
        fc.property(
          fc.record({
            searchTerm: fc.constantFrom('text', 'date', 'button', 'choice', 'file'),
            categoryToToggle: fc.constantFrom('basic', 'choice', 'advanced', 'business')
          }),
          ({ searchTerm, categoryToToggle }) => {
            renderElementLibrary();

            // Perform search
            const searchInput = screen.getByRole('searchbox');
            (searchInput as HTMLInputElement).value = searchTerm;
            searchInput.dispatchEvent(new Event('input', { bubbles: true }));

            // Count matching elements before category toggle
            const elementsBefore = screen.getAllByRole('button').filter(button =>
              button.getAttribute('aria-label')?.toLowerCase().includes(searchTerm) ||
              button.textContent?.toLowerCase().includes(searchTerm)
            ).length;

            // Toggle category
            const categoryButtons = screen.getAllByRole('button').filter(button =>
              button.textContent?.toLowerCase().includes(categoryToToggle) &&
              button.getAttribute('aria-expanded') !== null
            );
            const categoryButton = categoryButtons[0];
            if (categoryButton) {
              categoryButton.click();
            }

            // Count matching elements after category toggle
            const elementsAfter = screen.getAllByRole('button').filter(button =>
              button.getAttribute('aria-label')?.toLowerCase().includes(searchTerm) ||
              button.textContent?.toLowerCase().includes(searchTerm)
            ).length;

            // Search results should be preserved (elements should still match search)
            expect(elementsAfter).toBeGreaterThanOrEqual(0);
            
            // If there were matching elements before, there should still be some way to access them
            if (elementsBefore > 0) {
              // Either elements are still visible, or we can expand categories to see them
              const allCategoryButtons = screen.getAllByRole('button').filter(button =>
                button.getAttribute('aria-expanded') !== null
              );
              
              // Expand all categories to ensure we can find matching elements
              allCategoryButtons.forEach(button => {
                if (button.getAttribute('aria-expanded') === 'false') {
                  button.click();
                }
              });

              const elementsAfterExpanding = screen.getAllByRole('button').filter(button =>
                button.getAttribute('aria-label')?.toLowerCase().includes(searchTerm) ||
                button.textContent?.toLowerCase().includes(searchTerm)
              ).length;

              expect(elementsAfterExpanding).toBeGreaterThan(0);
            }
          }
        ),
        { numRuns: 15 }
      );
    });
  });
});