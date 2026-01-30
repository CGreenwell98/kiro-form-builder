import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { DndProvider } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { FormEditorPage } from '../FormEditorPage';

// Mock the services
jest.mock('../../services/FormStorageService');
jest.mock('../../services/ExportService');
jest.mock('../../services/AccessibilityService');
jest.mock('../../services/KeyboardShortcutService');

const renderFormEditor = () => {
  return render(
    <BrowserRouter>
      <DndProvider backend={HTML5Backend}>
        <FormEditorPage />
      </DndProvider>
    </BrowserRouter>
  );
};

describe('Keyboard Shortcuts', () => {
  beforeEach(() => {
    // Mock localStorage
    Object.defineProperty(window, 'localStorage', {
      value: {
        getItem: jest.fn(),
        setItem: jest.fn(),
        removeItem: jest.fn(),
        clear: jest.fn(),
      },
      writable: true,
    });
  });

  it('should show keyboard shortcuts modal when Shift+? is pressed', async () => {
    renderFormEditor();
    
    // Wait for component to load
    await screen.findByRole('application');
    
    // Press Shift+?
    fireEvent.keyDown(document, { key: '?', shiftKey: true });
    
    // Check if shortcuts modal appears
    expect(screen.getByText('Keyboard Shortcuts')).toBeInTheDocument();
  });

  it('should show undo/redo buttons in the header', async () => {
    renderFormEditor();
    
    // Wait for component to load
    await screen.findByRole('application');
    
    // Check for undo/redo buttons
    const undoButton = screen.getByLabelText(/undo/i);
    const redoButton = screen.getByLabelText(/redo/i);
    
    expect(undoButton).toBeInTheDocument();
    expect(redoButton).toBeInTheDocument();
  });

  it('should show keyboard shortcuts help button', async () => {
    renderFormEditor();
    
    // Wait for component to load
    await screen.findByRole('application');
    
    // Check for shortcuts help button
    const shortcutsButton = screen.getByLabelText(/keyboard shortcuts/i);
    expect(shortcutsButton).toBeInTheDocument();
  });

  it('should close shortcuts modal when escape is pressed', async () => {
    renderFormEditor();
    
    // Wait for component to load
    await screen.findByRole('application');
    
    // Open shortcuts modal
    fireEvent.keyDown(document, { key: '?', shiftKey: true });
    expect(screen.getByText('Keyboard Shortcuts')).toBeInTheDocument();
    
    // Press Escape
    fireEvent.keyDown(document, { key: 'Escape' });
    
    // Modal should be closed
    expect(screen.queryByText('Keyboard Shortcuts')).not.toBeInTheDocument();
  });

  it('should display keyboard shortcut hints in tooltips', async () => {
    renderFormEditor();
    
    // Wait for component to load
    await screen.findByRole('application');
    
    // Check for keyboard shortcut hints in button titles
    const previewButton = screen.getByTitle(/preview.*ctrl\+p|preview.*⌘\+p/i);
    const exportButton = screen.getByTitle(/export.*ctrl\+e|export.*⌘\+e/i);
    
    expect(previewButton).toBeInTheDocument();
    expect(exportButton).toBeInTheDocument();
  });
});