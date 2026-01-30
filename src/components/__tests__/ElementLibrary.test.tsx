import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { I18nextProvider } from 'react-i18next';
import i18n from '../../i18n';
import { ElementLibrary } from '../ElementLibrary';

// Mock drag and drop functionality
const mockOnElementDrag = jest.fn();

const renderElementLibrary = (props = {}) => {
  return render(
    <I18nextProvider i18n={i18n}>
      <DndProvider backend={HTML5Backend}>
        <ElementLibrary
          onElementDrag={mockOnElementDrag}
          {...props}
        />
      </DndProvider>
    </I18nextProvider>
  );
};

describe('ElementLibrary', () => {
  beforeEach(() => {
    mockOnElementDrag.mockClear();
  });

  describe('Basic Structure and Layout', () => {
    it('renders the element library with search input', () => {
      renderElementLibrary();
      
      expect(screen.getByRole('searchbox')).toBeInTheDocument();
      expect(screen.getByPlaceholderText('Search elements...')).toBeInTheDocument();
    });

    it('displays all element categories', () => {
      renderElementLibrary();
      
      // Check that all categories are present
      expect(screen.getByText('Basic Elements')).toBeInTheDocument();
      expect(screen.getByText('Choice Elements')).toBeInTheDocument();
      expect(screen.getByText('Advanced Elements')).toBeInTheDocument();
      expect(screen.getByText('Business Elements')).toBeInTheDocument();
    });

    it('shows category icons', () => {
      renderElementLibrary();
      
      // Categories should have icons
      const categoryHeaders = screen.getAllByRole('button', { expanded: false });
      expect(categoryHeaders.length).toBeGreaterThan(0);
    });

    it('displays drag hint at the bottom', () => {
      renderElementLibrary();
      
      expect(screen.getByText('Drag elements to the form canvas or click to add')).toBeInTheDocument();
    });
  });

  describe('Element Categories and Grouping', () => {
    it('groups basic elements correctly', async () => {
      renderElementLibrary();
      
      // Basic category should be expanded by default
      expect(screen.getByText('Text Field')).toBeInTheDocument();
      expect(screen.getByText('Text Area')).toBeInTheDocument();
      expect(screen.getByText('Dropdown')).toBeInTheDocument();
      expect(screen.getByText('Button')).toBeInTheDocument();
    });

    it('groups choice elements correctly', async () => {
      renderElementLibrary();
      
      // Expand choice category
      const choiceHeader = screen.getByRole('button', { name: /choice elements/i });
      await userEvent.click(choiceHeader);
      
      await waitFor(() => {
        expect(screen.getByText('Radio Buttons')).toBeInTheDocument();
        expect(screen.getByText('Checkboxes')).toBeInTheDocument();
      });
    });

    it('groups advanced elements correctly', async () => {
      renderElementLibrary();
      
      // Expand advanced category
      const advancedHeader = screen.getByRole('button', { name: /advanced elements/i });
      await userEvent.click(advancedHeader);
      
      await waitFor(() => {
        expect(screen.getByText('Date Picker')).toBeInTheDocument();
        expect(screen.getByText('File Upload')).toBeInTheDocument();
        expect(screen.getByText('Signature')).toBeInTheDocument();
      });
    });

    it('groups business elements correctly', async () => {
      renderElementLibrary();
      
      // Expand business category
      const businessHeader = screen.getByRole('button', { name: /business elements/i });
      await userEvent.click(businessHeader);
      
      await waitFor(() => {
        expect(screen.getByText(/lead-capture/i)).toBeInTheDocument();
        expect(screen.getByText(/company/i)).toBeInTheDocument();
        expect(screen.getByText(/job-title/i)).toBeInTheDocument();
        expect(screen.getByText(/mobile-number/i)).toBeInTheDocument();
      });
    });
  });

  describe('Collapsible Categories', () => {
    it('allows categories to be collapsed and expanded', async () => {
      renderElementLibrary();
      
      // Basic category should be expanded by default
      expect(screen.getByText('Text Field')).toBeInTheDocument();
      
      // Click to collapse
      const basicHeader = screen.getByRole('button', { name: /basic elements/i });
      await userEvent.click(basicHeader);
      
      await waitFor(() => {
        expect(screen.queryByText('Text Field')).not.toBeInTheDocument();
      });
      
      // Click to expand again
      await userEvent.click(basicHeader);
      
      await waitFor(() => {
        expect(screen.getByText('Text Field')).toBeInTheDocument();
      });
    });

    it('shows correct expand/collapse indicators', async () => {
      renderElementLibrary();
      
      const basicHeader = screen.getByRole('button', { name: /basic elements/i });
      
      // Should show collapse indicator (▼) when expanded
      expect(basicHeader).toHaveTextContent('▼');
      
      // Click to collapse
      await userEvent.click(basicHeader);
      
      await waitFor(() => {
        expect(basicHeader).toHaveTextContent('▶');
      });
    });
  });

  describe('Search Functionality', () => {
    it('filters elements based on search query', async () => {
      renderElementLibrary();
      
      const searchInput = screen.getByRole('searchbox');
      
      // Search for "text"
      await userEvent.type(searchInput, 'text');
      
      await waitFor(() => {
        expect(screen.getByText('Text Field')).toBeInTheDocument();
        expect(screen.getByText('Text Area')).toBeInTheDocument();
        expect(screen.queryByText('Dropdown')).not.toBeInTheDocument();
      });
    });

    it('shows no results message when search yields no matches', async () => {
      renderElementLibrary();
      
      const searchInput = screen.getByRole('searchbox');
      
      // Search for something that doesn't exist
      await userEvent.type(searchInput, 'nonexistent');
      
      await waitFor(() => {
        expect(screen.getByText('No elements found')).toBeInTheDocument();
      });
    });

    it('clears search results when search is cleared', async () => {
      renderElementLibrary();
      
      const searchInput = screen.getByRole('searchbox');
      
      // Search for "text"
      await userEvent.type(searchInput, 'text');
      
      await waitFor(() => {
        expect(screen.queryByText('Dropdown')).not.toBeInTheDocument();
      });
      
      // Clear search
      await userEvent.clear(searchInput);
      
      await waitFor(() => {
        expect(screen.getByText('Dropdown')).toBeInTheDocument();
      });
    });

    it('searches case-insensitively', async () => {
      renderElementLibrary();
      
      const searchInput = screen.getByRole('searchbox');
      
      // Search with different cases
      await userEvent.type(searchInput, 'TEXT');
      
      await waitFor(() => {
        expect(screen.getByText('Text Field')).toBeInTheDocument();
        expect(screen.getByText('Text Area')).toBeInTheDocument();
      });
    });
  });

  describe('Element Icons and Names', () => {
    it('displays icons for all elements', () => {
      renderElementLibrary();
      
      // Check that elements have icons (emojis in this case)
      const elementItems = screen.getAllByRole('button', { name: /add .* element/i });
      
      elementItems.forEach(item => {
        const icon = item.querySelector('.element-icon');
        expect(icon).toBeInTheDocument();
        expect(icon?.textContent).toBeTruthy();
      });
    });

    it('displays readable names for all elements', () => {
      renderElementLibrary();
      
      // Check for readable element names
      expect(screen.getByText('Text Field')).toBeInTheDocument();
      expect(screen.getByText('Text Area')).toBeInTheDocument();
      expect(screen.getByText('Dropdown')).toBeInTheDocument();
      expect(screen.getByText('Button')).toBeInTheDocument();
    });
  });

  describe('Element Interaction', () => {
    it('calls onElementDrag when element is clicked', async () => {
      renderElementLibrary();
      
      const textFieldElement = screen.getByTestId('draggable-element-text-field');
      await userEvent.click(textFieldElement);
      
      expect(mockOnElementDrag).toHaveBeenCalledWith('text-field', -1);
    });

    it('supports keyboard interaction for element selection', async () => {
      renderElementLibrary();
      
      const textFieldElement = screen.getByRole('button', { name: /drag text field to form/i });
      
      // Focus and press Enter
      textFieldElement.focus();
      fireEvent.keyDown(textFieldElement, { key: 'Enter' });
      
      expect(mockOnElementDrag).toHaveBeenCalledWith('text-field', -1);
    });

    it('supports space key for element selection', async () => {
      renderElementLibrary();
      
      const textFieldElement = screen.getByRole('button', { name: /drag text field to form/i });
      
      // Focus and press Space
      textFieldElement.focus();
      fireEvent.keyDown(textFieldElement, { key: ' ' });
      
      expect(mockOnElementDrag).toHaveBeenCalledWith('text-field', -1);
    });
  });

  describe('Accessibility', () => {
    it('provides proper ARIA labels for elements', () => {
      renderElementLibrary();
      
      expect(screen.getByLabelText(/drag text field to form/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/drag text area to form/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/drag dropdown to form/i)).toBeInTheDocument();
    });

    it('provides proper ARIA attributes for collapsible categories', () => {
      renderElementLibrary();
      
      const basicHeader = screen.getByRole('button', { name: /basic elements/i });
      
      expect(basicHeader).toHaveAttribute('aria-expanded', 'true');
      expect(basicHeader).toHaveAttribute('aria-controls', 'category-basic');
    });

    it('supports keyboard navigation for category headers', async () => {
      renderElementLibrary();
      
      const basicHeader = screen.getByRole('button', { name: /basic elements/i });
      
      // Should be focusable
      basicHeader.focus();
      expect(document.activeElement).toBe(basicHeader);
      
      // Should respond to Enter key
      fireEvent.keyDown(basicHeader, { key: 'Enter' });
      
      await waitFor(() => {
        expect(basicHeader).toHaveAttribute('aria-expanded', 'false');
      });
    });

    it('provides search input accessibility', () => {
      renderElementLibrary();
      
      const searchInput = screen.getByRole('searchbox');
      expect(searchInput).toHaveAttribute('aria-label', 'Search elements...');
    });
  });

  describe('All Required Element Types', () => {
    it('includes all basic form elements', async () => {
      renderElementLibrary();
      
      // Basic elements should be visible by default
      expect(screen.getByText('Text Field')).toBeInTheDocument(); // text-field
      expect(screen.getByText('Text Area')).toBeInTheDocument(); // text-area
      expect(screen.getByText('Dropdown')).toBeInTheDocument(); // select
    });

    it('includes all advanced form elements', async () => {
      renderElementLibrary();
      
      // Expand advanced category
      const advancedHeader = screen.getByRole('button', { name: /advanced elements/i });
      await userEvent.click(advancedHeader);
      
      await waitFor(() => {
        expect(screen.getByText('Date Picker')).toBeInTheDocument(); // date
        expect(screen.getByText('File Upload')).toBeInTheDocument(); // file
      });
    });

    it('includes all interactive form elements', async () => {
      renderElementLibrary();
      
      // Expand choice category
      const choiceHeader = screen.getByRole('button', { name: /choice elements/i });
      await userEvent.click(choiceHeader);
      
      await waitFor(() => {
        expect(screen.getByText('Checkboxes')).toBeInTheDocument(); // multiple-choice
        expect(screen.getByText('Radio Buttons')).toBeInTheDocument(); // single-choice
      });
    });
  });

  describe('Responsive Design', () => {
    it('maintains functionality on smaller screens', () => {
      // Mock smaller screen size
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 768,
      });
      
      renderElementLibrary();
      
      // Should still render all core functionality
      expect(screen.getByRole('searchbox')).toBeInTheDocument();
      expect(screen.getByText('Basic Elements')).toBeInTheDocument();
      expect(screen.getByText('Text Field')).toBeInTheDocument();
    });
  });
});