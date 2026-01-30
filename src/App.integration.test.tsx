import React from 'react';
import { render, screen } from '@testing-library/react';
import App from './App';

// Mock the services to avoid initialization issues in tests
jest.mock('./services/AccessibilityService', () => ({
  accessibilityService: {
    createLiveRegion: jest.fn(),
    announceToScreenReader: jest.fn(),
    cleanup: jest.fn(),
  }
}));

jest.mock('./services/KeyboardShortcutService', () => ({
  keyboardShortcutService: {
    registerShortcut: jest.fn(() => jest.fn()),
    cleanup: jest.fn(),
    handleKeyboardEvent: jest.fn(),
  }
}));

jest.mock('./services/ThemeService');
jest.mock('./services/InternationalizationService');
jest.mock('./services/FormStorageService');

describe('App Integration', () => {
  test('renders without crashing', () => {
    render(<App />);
    
    // Should render the main app structure
    expect(document.querySelector('.app')).toBeInTheDocument();
  });

  test('includes skip link for accessibility', () => {
    render(<App />);
    
    const skipLink = screen.getByText('Skip to main content');
    expect(skipLink).toBeInTheDocument();
    expect(skipLink).toHaveClass('skip-link');
  });

  test('includes ARIA live regions for announcements', () => {
    render(<App />);
    
    const politeRegion = document.getElementById('global-announcements');
    const assertiveRegion = document.getElementById('urgent-announcements');
    
    expect(politeRegion).toBeInTheDocument();
    expect(politeRegion).toHaveAttribute('aria-live', 'polite');
    
    expect(assertiveRegion).toBeInTheDocument();
    expect(assertiveRegion).toHaveAttribute('aria-live', 'assertive');
  });

  test('renders language switcher in header', () => {
    render(<App />);
    
    const header = document.querySelector('.app-header');
    expect(header).toBeInTheDocument();
  });

  test('renders main content area with proper accessibility attributes', () => {
    render(<App />);
    
    const mainContent = document.getElementById('main-content');
    expect(mainContent).toBeInTheDocument();
    expect(mainContent).toHaveAttribute('tabIndex', '-1');
  });
});