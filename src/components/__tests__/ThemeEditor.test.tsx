import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeEditor } from '../ThemeEditor';
import { ThemeService } from '../../services/ThemeService';

// Mock ThemeService
jest.mock('../../services/ThemeService');

describe('ThemeEditor', () => {
  let mockThemeService: jest.Mocked<ThemeService>;
  let mockOnClose: jest.Mock;
  let mockOnThemeChange: jest.Mock;

  const mockTheme = {
    id: 'light',
    name: 'Light Theme',
    variables: {
      colors: {
        'primary-color': '#2d2d2d',
        'accent-color': '#fbbf24',
        'bg-primary': '#ffffff',
        'text-primary': '#1f2937',
      },
      fonts: {
        'font-primary': 'Arial, sans-serif',
        'line-height-base': '1.5',
      },
      spacing: {
        'space-sm': '0.5rem',
        'component-height': '2.5rem',
      },
      breakpoints: {
        'breakpoint-md': '768px',
      },
    },
  };

  beforeEach(() => {
    mockThemeService = new ThemeService() as jest.Mocked<ThemeService>;
    mockOnClose = jest.fn();
    mockOnThemeChange = jest.fn();

    mockThemeService.getCurrentTheme.mockReturnValue(mockTheme);
    mockThemeService.applyCustomTheme.mockImplementation();
    mockThemeService.setTheme.mockImplementation();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('does not render when closed', () => {
    render(
      <ThemeEditor
        themeService={mockThemeService}
        isOpen={false}
        onClose={mockOnClose}
        onThemeChange={mockOnThemeChange}
      />
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('renders when open', () => {
    render(
      <ThemeEditor
        themeService={mockThemeService}
        isOpen={true}
        onClose={mockOnClose}
        onThemeChange={mockOnThemeChange}
      />
    );

    expect(screen.getByRole('dialog', { name: /theme editor/i })).toBeInTheDocument();
    expect(screen.getByText('Theme Editor')).toBeInTheDocument();
  });

  it('displays color variables by default', () => {
    render(
      <ThemeEditor
        themeService={mockThemeService}
        isOpen={true}
        onClose={mockOnClose}
        onThemeChange={mockOnThemeChange}
      />
    );

    expect(screen.getByText('Primary Colors')).toBeInTheDocument();
    expect(screen.getByLabelText('Primary Color')).toBeInTheDocument();
    expect(screen.getByLabelText('Accent Color')).toBeInTheDocument();
  });

  it('switches between tabs', async () => {
    const user = userEvent.setup();
    
    render(
      <ThemeEditor
        themeService={mockThemeService}
        isOpen={true}
        onClose={mockOnClose}
        onThemeChange={mockOnThemeChange}
      />
    );

    // Switch to typography tab
    const typographyTab = screen.getByRole('button', { name: /typography/i });
    await user.click(typographyTab);

    expect(screen.getByText('Typography')).toBeInTheDocument();
    expect(screen.getByLabelText('Primary Font Family')).toBeInTheDocument();

    // Switch to spacing tab
    const spacingTab = screen.getByRole('button', { name: /spacing/i });
    await user.click(spacingTab);

    expect(screen.getByText('Space Values')).toBeInTheDocument();
    expect(screen.getByLabelText('Small Space')).toBeInTheDocument();
  });

  it('updates color variables', async () => {
    const user = userEvent.setup();
    
    render(
      <ThemeEditor
        themeService={mockThemeService}
        isOpen={true}
        onClose={mockOnClose}
        onThemeChange={mockOnThemeChange}
      />
    );

    const primaryColorInput = screen.getByDisplayValue('#2d2d2d');
    await user.clear(primaryColorInput);
    await user.type(primaryColorInput, '#ff0000');

    // Check that the change is tracked
    expect(screen.getByRole('button', { name: /preview/i })).not.toBeDisabled();
    expect(screen.getByRole('button', { name: /apply changes/i })).not.toBeDisabled();
  });

  it('previews theme changes', async () => {
    const user = userEvent.setup();
    
    render(
      <ThemeEditor
        themeService={mockThemeService}
        isOpen={true}
        onClose={mockOnClose}
        onThemeChange={mockOnThemeChange}
      />
    );

    // Make a change
    const primaryColorInput = screen.getByDisplayValue('#2d2d2d');
    await user.clear(primaryColorInput);
    await user.type(primaryColorInput, '#ff0000');

    // Click preview
    const previewButton = screen.getByRole('button', { name: /preview/i });
    await user.click(previewButton);

    expect(mockThemeService.applyCustomTheme).toHaveBeenCalledWith(
      expect.objectContaining({
        colors: expect.objectContaining({
          'primary-color': '#ff0000',
        }),
      })
    );

    expect(screen.getByRole('button', { name: /stop preview/i })).toBeInTheDocument();
  });

  it('applies theme changes', async () => {
    const user = userEvent.setup();
    
    render(
      <ThemeEditor
        themeService={mockThemeService}
        isOpen={true}
        onClose={mockOnClose}
        onThemeChange={mockOnThemeChange}
      />
    );

    // Make a change
    const primaryColorInput = screen.getByDisplayValue('#2d2d2d');
    await user.clear(primaryColorInput);
    await user.type(primaryColorInput, '#ff0000');

    // Apply changes
    const applyButton = screen.getByRole('button', { name: /apply changes/i });
    await user.click(applyButton);

    expect(mockThemeService.applyCustomTheme).toHaveBeenCalledWith(
      expect.objectContaining({
        colors: expect.objectContaining({
          'primary-color': '#ff0000',
        }),
      })
    );
  });

  it('resets changes', async () => {
    const user = userEvent.setup();
    
    render(
      <ThemeEditor
        themeService={mockThemeService}
        isOpen={true}
        onClose={mockOnClose}
        onThemeChange={mockOnThemeChange}
      />
    );

    // Make a change
    const primaryColorInput = screen.getByDisplayValue('#2d2d2d');
    await user.clear(primaryColorInput);
    await user.type(primaryColorInput, '#ff0000');

    // Reset
    const resetButton = screen.getByRole('button', { name: /reset/i });
    await user.click(resetButton);

    expect(mockThemeService.setTheme).toHaveBeenCalledWith('light');
    expect(screen.getByRole('button', { name: /preview/i })).toBeDisabled();
  });

  it('closes with close button', async () => {
    const user = userEvent.setup();
    
    render(
      <ThemeEditor
        themeService={mockThemeService}
        isOpen={true}
        onClose={mockOnClose}
        onThemeChange={mockOnThemeChange}
      />
    );

    const closeButton = screen.getByRole('button', { name: /close theme editor/i });
    await user.click(closeButton);

    expect(mockOnClose).toHaveBeenCalled();
  });

  it('closes with Escape key', async () => {
    const user = userEvent.setup();
    
    render(
      <ThemeEditor
        themeService={mockThemeService}
        isOpen={true}
        onClose={mockOnClose}
        onThemeChange={mockOnThemeChange}
      />
    );

    const dialog = screen.getByRole('dialog');
    dialog.focus();
    await user.keyboard('{Escape}');

    expect(mockOnClose).toHaveBeenCalled();
  });

  it('resets preview when closing', async () => {
    const user = userEvent.setup();
    
    render(
      <ThemeEditor
        themeService={mockThemeService}
        isOpen={true}
        onClose={mockOnClose}
        onThemeChange={mockOnThemeChange}
      />
    );

    // Make a change and preview
    const primaryColorInput = screen.getByDisplayValue('#2d2d2d');
    await user.clear(primaryColorInput);
    await user.type(primaryColorInput, '#ff0000');

    const previewButton = screen.getByRole('button', { name: /preview/i });
    await user.click(previewButton);

    // Close editor
    const closeButton = screen.getByRole('button', { name: /close theme editor/i });
    await user.click(closeButton);

    expect(mockThemeService.setTheme).toHaveBeenCalledWith('light');
    expect(mockOnClose).toHaveBeenCalled();
  });

  it('handles font variable changes', async () => {
    const user = userEvent.setup();
    
    render(
      <ThemeEditor
        themeService={mockThemeService}
        isOpen={true}
        onClose={mockOnClose}
        onThemeChange={mockOnThemeChange}
      />
    );

    // Switch to typography tab
    const typographyTab = screen.getByRole('button', { name: /typography/i });
    await user.click(typographyTab);

    // Change font family
    const fontInput = screen.getByDisplayValue('Arial, sans-serif');
    await user.clear(fontInput);
    await user.type(fontInput, 'Georgia, serif');

    // Apply changes
    const applyButton = screen.getByRole('button', { name: /apply changes/i });
    await user.click(applyButton);

    expect(mockThemeService.applyCustomTheme).toHaveBeenCalledWith(
      expect.objectContaining({
        fonts: expect.objectContaining({
          'font-primary': 'Georgia, serif',
        }),
      })
    );
  });

  it('handles spacing variable changes', async () => {
    const user = userEvent.setup();
    
    render(
      <ThemeEditor
        themeService={mockThemeService}
        isOpen={true}
        onClose={mockOnClose}
        onThemeChange={mockOnThemeChange}
      />
    );

    // Switch to spacing tab
    const spacingTab = screen.getByRole('button', { name: /spacing/i });
    await user.click(spacingTab);

    // Change spacing value
    const spacingInput = screen.getByDisplayValue('0.5rem');
    await user.clear(spacingInput);
    await user.type(spacingInput, '1rem');

    // Apply changes
    const applyButton = screen.getByRole('button', { name: /apply changes/i });
    await user.click(applyButton);

    expect(mockThemeService.applyCustomTheme).toHaveBeenCalledWith(
      expect.objectContaining({
        spacing: expect.objectContaining({
          'space-sm': '1rem',
        }),
      })
    );
  });
});