import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeSelector } from '../ThemeSelector';
import { ThemeService } from '../../services/ThemeService';

// Mock ThemeService
jest.mock('../../services/ThemeService');

describe('ThemeSelector', () => {
  let mockThemeService: jest.Mocked<ThemeService>;
  let mockOnThemeChange: jest.Mock;

  beforeEach(() => {
    mockThemeService = new ThemeService() as jest.Mocked<ThemeService>;
    mockOnThemeChange = jest.fn();

    // Mock theme service methods
    mockThemeService.getCurrentTheme.mockReturnValue({
      id: 'light',
      name: 'Light Theme',
      variables: {
        colors: {
          'bg-primary': '#ffffff',
          'primary-color': '#2d2d2d',
          'accent-color': '#fbbf24',
        },
        fonts: {},
        spacing: {},
        breakpoints: {},
      },
    });

    mockThemeService.getAvailableThemes.mockReturnValue([
      {
        id: 'light',
        name: 'Light Theme',
        variables: {
          colors: {
            'bg-primary': '#ffffff',
            'primary-color': '#2d2d2d',
            'accent-color': '#fbbf24',
          },
          fonts: {},
          spacing: {},
          breakpoints: {},
        },
      },
      {
        id: 'dark',
        name: 'Dark Theme',
        variables: {
          colors: {
            'bg-primary': '#111827',
            'primary-color': '#1f2937',
            'accent-color': '#fbbf24',
          },
          fonts: {},
          spacing: {},
          breakpoints: {},
        },
      },
    ]);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders with current theme selected', () => {
    render(
      <ThemeSelector
        themeService={mockThemeService}
        onThemeChange={mockOnThemeChange}
      />
    );

    expect(screen.getByRole('button', { name: /select theme/i })).toBeInTheDocument();
    expect(screen.getByText('Light Theme')).toBeInTheDocument();
  });

  it('opens dropdown when trigger is clicked', async () => {
    const user = userEvent.setup();
    
    render(
      <ThemeSelector
        themeService={mockThemeService}
        onThemeChange={mockOnThemeChange}
      />
    );

    const trigger = screen.getByRole('button', { name: /select theme/i });
    await user.click(trigger);

    expect(screen.getByRole('listbox')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /light theme/i })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: /dark theme/i })).toBeInTheDocument();
  });

  it('selects theme when option is clicked', async () => {
    const user = userEvent.setup();
    
    render(
      <ThemeSelector
        themeService={mockThemeService}
        onThemeChange={mockOnThemeChange}
      />
    );

    // Open dropdown
    const trigger = screen.getByRole('button', { name: /select theme/i });
    await user.click(trigger);

    // Select dark theme
    const darkOption = screen.getByRole('option', { name: /dark theme/i });
    await user.click(darkOption);

    expect(mockThemeService.setTheme).toHaveBeenCalledWith('dark');
  });

  it('supports keyboard navigation', async () => {
    const user = userEvent.setup();
    
    render(
      <ThemeSelector
        themeService={mockThemeService}
        onThemeChange={mockOnThemeChange}
      />
    );

    const trigger = screen.getByRole('button', { name: /select theme/i });
    
    // Open with Enter key
    trigger.focus();
    await user.keyboard('{Enter}');
    
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    // Navigate to dark theme option and select with Enter
    const darkOption = screen.getByRole('option', { name: /dark theme/i });
    darkOption.focus();
    await user.keyboard('{Enter}');

    expect(mockThemeService.setTheme).toHaveBeenCalledWith('dark');
  });

  it('closes dropdown with Escape key', async () => {
    const user = userEvent.setup();
    
    render(
      <ThemeSelector
        themeService={mockThemeService}
        onThemeChange={mockOnThemeChange}
      />
    );

    // Open dropdown
    const trigger = screen.getByRole('button', { name: /select theme/i });
    await user.click(trigger);
    expect(screen.getByRole('listbox')).toBeInTheDocument();

    // Close with Escape
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('shows theme preview colors', () => {
    render(
      <ThemeSelector
        themeService={mockThemeService}
        onThemeChange={mockOnThemeChange}
      />
    );

    const previewColors = screen.getAllByTestId(/theme-preview-color/);
    expect(previewColors).toHaveLength(3); // bg-primary, primary-color, accent-color
  });

  it('handles theme change events', async () => {
    render(
      <ThemeSelector
        themeService={mockThemeService}
        onThemeChange={mockOnThemeChange}
      />
    );

    // Simulate theme change event
    const newTheme = {
      id: 'dark',
      name: 'Dark Theme',
      variables: {
        colors: { 'bg-primary': '#111827' },
        fonts: {},
        spacing: {},
        breakpoints: {},
      },
    };

    fireEvent(window, new CustomEvent('themeChanged', { detail: { theme: newTheme } }));

    await waitFor(() => {
      expect(mockOnThemeChange).toHaveBeenCalledWith(newTheme);
    });
  });

  it('handles theme service errors gracefully', async () => {
    const user = userEvent.setup();
    mockThemeService.setTheme.mockImplementation(() => {
      throw new Error('Theme not found');
    });

    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

    render(
      <ThemeSelector
        themeService={mockThemeService}
        onThemeChange={mockOnThemeChange}
      />
    );

    // Open dropdown and try to select theme
    const trigger = screen.getByRole('button', { name: /select theme/i });
    await user.click(trigger);

    const darkOption = screen.getByRole('option', { name: /dark theme/i });
    await user.click(darkOption);

    expect(consoleSpy).toHaveBeenCalledWith('Failed to set theme:', expect.any(Error));
    
    consoleSpy.mockRestore();
  });

  it('applies custom className', () => {
    const { container } = render(
      <ThemeSelector
        themeService={mockThemeService}
        onThemeChange={mockOnThemeChange}
        className="custom-class"
      />
    );

    expect(container.firstChild).toHaveClass('theme-selector', 'custom-class');
  });
});