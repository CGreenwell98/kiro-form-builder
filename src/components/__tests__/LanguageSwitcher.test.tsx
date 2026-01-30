import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { LanguageSwitcher } from '../LanguageSwitcher';
import '../../i18n';

// Mock the InternationalizationService
jest.mock('../../services', () => ({
  InternationalizationService: jest.fn().mockImplementation(() => ({
    getAvailableLanguages: jest.fn().mockReturnValue([
      { code: 'en', name: 'English', nativeName: 'English', rtl: false },
      { code: 'es', name: 'Spanish', nativeName: 'Español', rtl: false },
      { code: 'fr', name: 'French', nativeName: 'Français', rtl: false },
      { code: 'ar', name: 'Arabic', nativeName: 'العربية', rtl: true },
      { code: 'he', name: 'Hebrew', nativeName: 'עברית', rtl: true },
    ]),
    getCurrentLanguageInfo: jest.fn().mockReturnValue({
      code: 'en',
      name: 'English', 
      nativeName: 'English',
      rtl: false
    }),
    setLanguage: jest.fn().mockResolvedValue(undefined),
  }))
}));

describe('LanguageSwitcher', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders with current language', () => {
    render(<LanguageSwitcher />);
    
    expect(screen.getByRole('button')).toBeInTheDocument();
    expect(screen.getByText('English')).toBeInTheDocument();
  });

  it('shows dropdown when clicked', async () => {
    render(<LanguageSwitcher />);
    
    const button = screen.getByRole('button');
    fireEvent.click(button);
    
    await waitFor(() => {
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });
    
    expect(screen.getByText('Español')).toBeInTheDocument();
    expect(screen.getByText('Français')).toBeInTheDocument();
    expect(screen.getByText('العربية')).toBeInTheDocument();
    expect(screen.getByText('עברית')).toBeInTheDocument();
  });

  it('renders in compact mode', () => {
    render(<LanguageSwitcher compact={true} />);
    
    const switcher = screen.getByRole('button').closest('.language-switcher');
    expect(switcher).toHaveClass('language-switcher--compact');
  });

  it('handles keyboard navigation', async () => {
    render(<LanguageSwitcher />);
    
    const button = screen.getByRole('button');
    
    // Open dropdown with Enter key
    fireEvent.keyDown(button, { key: 'Enter' });
    
    await waitFor(() => {
      expect(screen.getByRole('listbox')).toBeInTheDocument();
    });
    
    // Close dropdown with Escape key
    fireEvent.keyDown(button, { key: 'Escape' });
    
    await waitFor(() => {
      expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    });
  });

  it('shows label when showLabel is true', () => {
    render(<LanguageSwitcher showLabel={true} />);
    
    expect(screen.getByText('Language')).toBeInTheDocument();
  });

  it('hides label when showLabel is false', () => {
    render(<LanguageSwitcher showLabel={false} />);
    
    expect(screen.queryByText('Language')).not.toBeInTheDocument();
  });
});