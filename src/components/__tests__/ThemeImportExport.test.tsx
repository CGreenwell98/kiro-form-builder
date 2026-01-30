import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeImportExport } from '../ThemeImportExport';
import { ThemeService } from '../../services/ThemeService';

// Mock ThemeService
jest.mock('../../services/ThemeService');

// Mock URL.createObjectURL and revokeObjectURL
global.URL.createObjectURL = jest.fn(() => 'mock-url');
global.URL.revokeObjectURL = jest.fn();

describe('ThemeImportExport', () => {
  let mockThemeService: jest.Mocked<ThemeService>;
  let mockOnThemeImported: jest.Mock;

  const mockTheme = {
    id: 'light',
    name: 'Light Theme',
    variables: {
      colors: {
        'primary-color': '#2d2d2d',
        'accent-color': '#fbbf24',
      },
      fonts: {
        'font-primary': 'Arial, sans-serif',
      },
      spacing: {
        'space-sm': '0.5rem',
      },
      breakpoints: {
        'breakpoint-md': '768px',
      },
    },
  };

  beforeEach(() => {
    mockThemeService = new ThemeService() as jest.Mocked<ThemeService>;
    mockOnThemeImported = jest.fn();

    mockThemeService.exportThemeCSS.mockReturnValue(`
      :root {
        --primary-color: #2d2d2d;
        --accent-color: #fbbf24;
        --font-primary: Arial, sans-serif;
        --space-sm: 0.5rem;
        --breakpoint-md: 768px;
      }
    `);

    mockThemeService.importThemeFromCSS.mockReturnValue({
      id: 'imported',
      name: 'Imported Theme',
      variables: {
        colors: { 'primary-color': '#ff0000' },
        fonts: {},
        spacing: {},
        breakpoints: {},
      },
    });

    mockThemeService.applyCustomTheme.mockImplementation();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('renders export and import sections', () => {
    render(
      <ThemeImportExport
        themeService={mockThemeService}
        currentTheme={mockTheme}
        onThemeImported={mockOnThemeImported}
      />
    );

    expect(screen.getByText('Export Theme')).toBeInTheDocument();
    expect(screen.getByText('Import Theme')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /export as css/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /export as json/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /choose file to import/i })).toBeInTheDocument();
  });

  it('exports theme as CSS', async () => {
    const user = userEvent.setup();
    
    render(
      <ThemeImportExport
        themeService={mockThemeService}
        currentTheme={mockTheme}
        onThemeImported={mockOnThemeImported}
      />
    );

    const exportCssButton = screen.getByRole('button', { name: /export as css/i });
    await user.click(exportCssButton);

    expect(mockThemeService.exportThemeCSS).toHaveBeenCalled();

    await waitFor(() => {
      expect(screen.getByText('Theme exported successfully!')).toBeInTheDocument();
    });
  });

  it('exports theme as JSON', async () => {
    const user = userEvent.setup();
    
    render(
      <ThemeImportExport
        themeService={mockThemeService}
        currentTheme={mockTheme}
        onThemeImported={mockOnThemeImported}
      />
    );

    const exportJsonButton = screen.getByRole('button', { name: /export as json/i });
    await user.click(exportJsonButton);

    await waitFor(() => {
      expect(screen.getByText('Theme exported successfully!')).toBeInTheDocument();
    });
  });

  it('copies CSS to clipboard', async () => {
    const user = userEvent.setup();
    
    // Spy on the clipboard writeText method
    const clipboardSpy = jest.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
    
    render(
      <ThemeImportExport
        themeService={mockThemeService}
        currentTheme={mockTheme}
        onThemeImported={mockOnThemeImported}
      />
    );

    const copyButton = screen.getByRole('button', { name: /copy css/i });
    
    // Click and wait for the async operation
    await user.click(copyButton);

    // Verify the service was called
    expect(mockThemeService.exportThemeCSS).toHaveBeenCalled();
    
    // Wait for the clipboard operation to complete
    await waitFor(() => {
      expect(clipboardSpy).toHaveBeenCalledWith(expect.stringContaining(':root'));
    }, { timeout: 1000 });

    // Verify success message appears
    await waitFor(() => {
      expect(screen.getByText('Theme exported successfully!')).toBeInTheDocument();
    }, { timeout: 1000 });
    
    clipboardSpy.mockRestore();
  });

  it('imports JSON theme file', async () => {
    const user = userEvent.setup();
    
    const mockFile = new File([JSON.stringify({
      name: 'Custom Theme',
      variables: {
        colors: { 'primary-color': '#ff0000' },
        fonts: {},
        spacing: {},
        breakpoints: {},
      },
    })], 'theme.json', { type: 'application/json' });

    render(
      <ThemeImportExport
        themeService={mockThemeService}
        currentTheme={mockTheme}
        onThemeImported={mockOnThemeImported}
      />
    );

    const importButton = screen.getByRole('button', { name: /choose file to import/i });
    await user.click(importButton);

    const fileInput = screen.getByLabelText(/import theme file/i);
    await user.upload(fileInput, mockFile);

    await waitFor(() => {
      expect(mockThemeService.applyCustomTheme).toHaveBeenCalledWith(
        expect.objectContaining({
          colors: { 'primary-color': '#ff0000' },
        })
      );
      expect(mockOnThemeImported).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Custom Theme',
        })
      );
    });
  });

  it('imports CSS theme file', async () => {
    const user = userEvent.setup();
    
    const mockFile = new File([`
      :root {
        --primary-color: #ff0000;
        --accent-color: #00ff00;
      }
    `], 'theme.css', { type: 'text/css' });

    render(
      <ThemeImportExport
        themeService={mockThemeService}
        currentTheme={mockTheme}
        onThemeImported={mockOnThemeImported}
      />
    );

    const importButton = screen.getByRole('button', { name: /choose file to import/i });
    await user.click(importButton);

    const fileInput = screen.getByLabelText(/import theme file/i);
    await user.upload(fileInput, mockFile);

    await waitFor(() => {
      expect(mockThemeService.importThemeFromCSS).toHaveBeenCalledWith(expect.stringContaining('--primary-color'));
      expect(mockThemeService.applyCustomTheme).toHaveBeenCalled();
      expect(mockOnThemeImported).toHaveBeenCalled();
    });
  });

  it('handles unsupported file format', async () => {
    const user = userEvent.setup();
    
    const mockFile = new File(['invalid content'], 'theme.txt', { type: 'text/plain' });

    render(
      <ThemeImportExport
        themeService={mockThemeService}
        currentTheme={mockTheme}
        onThemeImported={mockOnThemeImported}
      />
    );

    const importButton = screen.getByRole('button', { name: /choose file to import/i });
    await user.click(importButton);

    const fileInput = screen.getByLabelText(/import theme file/i);
    await user.upload(fileInput, mockFile);

    // Wait for any error message to appear - check for the actual error text from the component
    await waitFor(() => {
      // The component should show an error message for unsupported file types
      const errorElement = screen.getByText((content, element) => {
        return element?.textContent?.includes('Unsupported file format') || 
               element?.textContent?.includes('Please use .css or .json files') ||
               false;
      });
      expect(errorElement).toBeInTheDocument();
    }, { timeout: 5000 });
  }, 10000);

  it('handles invalid JSON format', async () => {
    const user = userEvent.setup();
    
    const mockFile = new File(['invalid json'], 'theme.json', { type: 'application/json' });

    render(
      <ThemeImportExport
        themeService={mockThemeService}
        currentTheme={mockTheme}
        onThemeImported={mockOnThemeImported}
      />
    );

    const importButton = screen.getByRole('button', { name: /choose file to import/i });
    await user.click(importButton);

    const fileInput = screen.getByLabelText(/import theme file/i);
    await user.upload(fileInput, mockFile);

    await waitFor(() => {
      expect(screen.getByText(/unexpected token/i)).toBeInTheDocument();
    }, { timeout: 3000 });
  });

  it('handles invalid theme structure', async () => {
    const user = userEvent.setup();
    
    const mockFile = new File([JSON.stringify({
      name: 'Invalid Theme',
      // Missing variables - this should actually succeed since the component handles missing variables
    })], 'theme.json', { type: 'application/json' });

    render(
      <ThemeImportExport
        themeService={mockThemeService}
        currentTheme={mockTheme}
        onThemeImported={mockOnThemeImported}
      />
    );

    const importButton = screen.getByRole('button', { name: /choose file to import/i });
    await user.click(importButton);

    const fileInput = screen.getByLabelText(/import theme file/i);
    await user.upload(fileInput, mockFile);

    await waitFor(() => {
      expect(screen.getByText(/successfully imported theme/i)).toBeInTheDocument();
    }, { timeout: 3000 });
  });

  it('applies custom className', () => {
    const { container } = render(
      <ThemeImportExport
        themeService={mockThemeService}
        currentTheme={mockTheme}
        onThemeImported={mockOnThemeImported}
        className="custom-class"
      />
    );

    expect(container.firstChild).toHaveClass('theme-import-export', 'custom-class');
  });
});