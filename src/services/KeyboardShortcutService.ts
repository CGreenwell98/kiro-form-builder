/**
 * KeyboardShortcutService - Manages keyboard shortcuts and navigation
 * 
 * This service provides utilities for:
 * - Global keyboard shortcut registration and handling
 * - Undo/redo functionality
 * - Keyboard navigation between elements
 * - Context-aware shortcut handling
 */

import { accessibilityService } from './AccessibilityService';

export interface KeyboardShortcut {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
  action: () => void;
  description: string;
  context?: 'global' | 'editor' | 'preview' | 'modal';
  preventDefault?: boolean;
}

export interface UndoRedoState<T = any> {
  past: T[];
  present: T;
  future: T[];
}

export interface KeyboardShortcutService {
  registerShortcut(shortcut: KeyboardShortcut): () => void;
  unregisterShortcut(key: string, modifiers?: string[]): void;
  handleKeyboardEvent(event: KeyboardEvent, context?: string): boolean;
  getShortcutsForContext(context: string): KeyboardShortcut[];
  createUndoRedoState<T>(initialState: T): UndoRedoState<T>;
  undo<T>(state: UndoRedoState<T>): UndoRedoState<T>;
  redo<T>(state: UndoRedoState<T>): UndoRedoState<T>;
  pushToHistory<T>(state: UndoRedoState<T>, newState: T): UndoRedoState<T>;
  canUndo<T>(state: UndoRedoState<T>): boolean;
  canRedo<T>(state: UndoRedoState<T>): boolean;
}

class KeyboardShortcutServiceImpl implements KeyboardShortcutService {
  private shortcuts: Map<string, KeyboardShortcut> = new Map();
  private isEnabled = true;

  /**
   * Registers a keyboard shortcut
   */
  registerShortcut(shortcut: KeyboardShortcut): () => void {
    const key = this.getShortcutKey(shortcut);
    this.shortcuts.set(key, shortcut);

    // Return unregister function
    return () => {
      this.shortcuts.delete(key);
    };
  }

  /**
   * Unregisters a keyboard shortcut
   */
  unregisterShortcut(key: string, modifiers: string[] = []): void {
    const shortcutKey = this.buildShortcutKey(key, modifiers);
    this.shortcuts.delete(shortcutKey);
  }

  /**
   * Handles keyboard events and executes matching shortcuts
   */
  handleKeyboardEvent(event: KeyboardEvent, context: string = 'global'): boolean {
    if (!this.isEnabled) return false;

    // Skip if user is typing in an input field (unless it's a global shortcut)
    if (this.isTypingInInput(event.target as HTMLElement) && context !== 'global') {
      return false;
    }

    const shortcutKey = this.getEventKey(event);
    const shortcut = this.shortcuts.get(shortcutKey);

    if (shortcut && this.isShortcutValidForContext(shortcut, context)) {
      if (shortcut.preventDefault !== false) {
        event.preventDefault();
        event.stopPropagation();
      }

      try {
        shortcut.action();
        
        // Announce shortcut execution to screen readers
        accessibilityService.announceToScreenReader(
          `Keyboard shortcut executed: ${shortcut.description}`,
          'polite'
        );
        
        return true;
      } catch (error) {
        console.error('Error executing keyboard shortcut:', error);
        return false;
      }
    }

    return false;
  }

  /**
   * Gets all shortcuts for a specific context
   */
  getShortcutsForContext(context: string): KeyboardShortcut[] {
    return Array.from(this.shortcuts.values())
      .filter(shortcut => this.isShortcutValidForContext(shortcut, context));
  }

  /**
   * Creates initial undo/redo state
   */
  createUndoRedoState<T>(initialState: T): UndoRedoState<T> {
    return {
      past: [],
      present: initialState,
      future: []
    };
  }

  /**
   * Performs undo operation
   */
  undo<T>(state: UndoRedoState<T>): UndoRedoState<T> {
    if (state.past.length === 0) {
      return state;
    }

    const previous = state.past[state.past.length - 1];
    const newPast = state.past.slice(0, state.past.length - 1);

    return {
      past: newPast,
      present: previous,
      future: [state.present, ...state.future]
    };
  }

  /**
   * Performs redo operation
   */
  redo<T>(state: UndoRedoState<T>): UndoRedoState<T> {
    if (state.future.length === 0) {
      return state;
    }

    const next = state.future[0];
    const newFuture = state.future.slice(1);

    return {
      past: [...state.past, state.present],
      present: next,
      future: newFuture
    };
  }

  /**
   * Pushes new state to history
   */
  pushToHistory<T>(state: UndoRedoState<T>, newState: T): UndoRedoState<T> {
    // Don't add to history if state hasn't changed
    if (JSON.stringify(state.present) === JSON.stringify(newState)) {
      return state;
    }

    return {
      past: [...state.past, state.present].slice(-50), // Keep last 50 states
      present: newState,
      future: [] // Clear future when new action is performed
    };
  }

  /**
   * Checks if undo is possible
   */
  canUndo<T>(state: UndoRedoState<T>): boolean {
    return state.past.length > 0;
  }

  /**
   * Checks if redo is possible
   */
  canRedo<T>(state: UndoRedoState<T>): boolean {
    return state.future.length > 0;
  }

  /**
   * Enables or disables keyboard shortcuts
   */
  setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
  }

  /**
   * Gets the shortcut key from a KeyboardShortcut object
   */
  private getShortcutKey(shortcut: KeyboardShortcut): string {
    const modifiers: string[] = [];
    if (shortcut.ctrlKey) modifiers.push('ctrl');
    if (shortcut.metaKey) modifiers.push('meta');
    if (shortcut.shiftKey) modifiers.push('shift');
    if (shortcut.altKey) modifiers.push('alt');
    
    return this.buildShortcutKey(shortcut.key.toLowerCase(), modifiers);
  }

  /**
   * Gets the shortcut key from a keyboard event
   */
  private getEventKey(event: KeyboardEvent): string {
    const modifiers: string[] = [];
    if (event.ctrlKey) modifiers.push('ctrl');
    if (event.metaKey) modifiers.push('meta');
    if (event.shiftKey) modifiers.push('shift');
    if (event.altKey) modifiers.push('alt');
    
    return this.buildShortcutKey(event.key.toLowerCase(), modifiers);
  }

  /**
   * Builds a shortcut key string
   */
  private buildShortcutKey(key: string, modifiers: string[]): string {
    return [...modifiers.sort(), key].join('+');
  }

  /**
   * Checks if the user is typing in an input field
   */
  private isTypingInInput(target: HTMLElement): boolean {
    if (!target) return false;
    
    const tagName = target.tagName.toLowerCase();
    const isInput = tagName === 'input' || tagName === 'textarea';
    const isContentEditable = target.contentEditable === 'true';
    const isSelectElement = tagName === 'select';
    
    return isInput || isContentEditable || isSelectElement;
  }

  /**
   * Checks if a shortcut is valid for the current context
   */
  private isShortcutValidForContext(shortcut: KeyboardShortcut, context: string): boolean {
    if (!shortcut.context || shortcut.context === 'global') {
      return true;
    }
    
    return shortcut.context === context;
  }

  /**
   * Cleanup method
   */
  cleanup(): void {
    this.shortcuts.clear();
    this.isEnabled = false;
  }
}

// Export singleton instance
export const keyboardShortcutService = new KeyboardShortcutServiceImpl();

// Export utility functions for common keyboard patterns
export const keyboardUtils = {
  /**
   * Creates a keyboard shortcut descriptor string for display
   */
  getShortcutDisplayString: (shortcut: KeyboardShortcut): string => {
    const parts: string[] = [];
    
    // Use Cmd on Mac, Ctrl on other platforms
    const isMac = navigator.platform.toUpperCase().indexOf('MAC') >= 0;
    
    if (shortcut.ctrlKey || shortcut.metaKey) {
      parts.push(isMac ? '⌘' : 'Ctrl');
    }
    if (shortcut.shiftKey) {
      parts.push(isMac ? '⇧' : 'Shift');
    }
    if (shortcut.altKey) {
      parts.push(isMac ? '⌥' : 'Alt');
    }
    
    // Format key name
    let keyName = shortcut.key.toUpperCase();
    if (keyName === ' ') keyName = 'Space';
    if (keyName === 'ESCAPE') keyName = 'Esc';
    if (keyName === 'ARROWUP') keyName = '↑';
    if (keyName === 'ARROWDOWN') keyName = '↓';
    if (keyName === 'ARROWLEFT') keyName = '←';
    if (keyName === 'ARROWRIGHT') keyName = '→';
    
    parts.push(keyName);
    
    return parts.join(isMac ? '' : '+');
  },

  /**
   * Creates a help text for keyboard shortcuts
   */
  createShortcutHelpText: (shortcuts: KeyboardShortcut[]): string => {
    return shortcuts
      .map(shortcut => `${keyboardUtils.getShortcutDisplayString(shortcut)}: ${shortcut.description}`)
      .join('\n');
  },

  /**
   * Checks if the current platform is Mac
   */
  isMac: (): boolean => {
    return navigator.platform.toUpperCase().indexOf('MAC') >= 0;
  },

  /**
   * Gets the appropriate modifier key name for the platform
   */
  getModifierKeyName: (): string => {
    return keyboardUtils.isMac() ? 'Cmd' : 'Ctrl';
  }
};