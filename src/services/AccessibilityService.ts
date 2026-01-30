/**
 * AccessibilityService - Manages accessibility features and WCAG compliance
 * 
 * This service provides utilities for:
 * - Screen reader announcements
 * - Focus management
 * - Keyboard navigation
 * - Color contrast validation
 * - ARIA live regions
 */

export interface AccessibilityService {
  announceToScreenReader(message: string, priority?: 'polite' | 'assertive'): void;
  setFocusToElement(elementId: string): void;
  getKeyboardNavigationOrder(): string[];
  validateColorContrast(foreground: string, background: string): boolean;
  createLiveRegion(id: string, priority?: 'polite' | 'assertive'): HTMLElement;
  removeLiveRegion(id: string): void;
  trapFocus(container: HTMLElement): () => void;
  restoreFocus(previousElement?: HTMLElement): void;
}

class AccessibilityServiceImpl implements AccessibilityService {
  private liveRegions: Map<string, HTMLElement> = new Map();
  private focusHistory: HTMLElement[] = [];
  private trapFocusCleanup: (() => void) | null = null;

  /**
   * Announces a message to screen readers using ARIA live regions
   */
  announceToScreenReader(message: string, priority: 'polite' | 'assertive' = 'polite'): void {
    const liveRegionId = `sr-announcement-${priority}`;
    let liveRegion = this.liveRegions.get(liveRegionId);

    if (!liveRegion) {
      liveRegion = this.createLiveRegion(liveRegionId, priority);
    }

    // Clear previous message and set new one
    liveRegion.textContent = '';
    
    // Use setTimeout to ensure screen readers pick up the change
    setTimeout(() => {
      if (liveRegion) {
        liveRegion.textContent = message;
      }
    }, 100);

    // Clear the message after a delay to avoid repetition
    setTimeout(() => {
      if (liveRegion) {
        liveRegion.textContent = '';
      }
    }, 5000);
  }

  /**
   * Sets focus to an element by ID with error handling
   */
  setFocusToElement(elementId: string): void {
    const element = document.getElementById(elementId) as HTMLElement;
    if (element) {
      // Store current focus for potential restoration
      const currentFocus = document.activeElement as HTMLElement;
      if (currentFocus && currentFocus !== document.body) {
        this.focusHistory.push(currentFocus);
      }

      element.focus();
      
      // Ensure the element is visible
      element.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'nearest',
        inline: 'nearest'
      });
    } else {
      console.warn(`AccessibilityService: Element with ID "${elementId}" not found`);
    }
  }

  /**
   * Gets the keyboard navigation order for the current page
   */
  getKeyboardNavigationOrder(): string[] {
    const focusableElements = document.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"]), [contenteditable]'
    );

    return Array.from(focusableElements)
      .filter(el => {
        // Filter out hidden elements
        const style = window.getComputedStyle(el);
        return style.display !== 'none' && 
               style.visibility !== 'hidden' && 
               (el as HTMLElement).offsetParent !== null;
      })
      .map(el => el.id || `${el.tagName.toLowerCase()}-${Array.from(el.parentNode?.children || []).indexOf(el)}`)
      .filter(id => id);
  }

  /**
   * Validates color contrast ratio according to WCAG 2.1 AA standards
   */
  validateColorContrast(foreground: string, background: string): boolean {
    const fgLuminance = this.getLuminance(foreground);
    const bgLuminance = this.getLuminance(background);
    
    const contrastRatio = (Math.max(fgLuminance, bgLuminance) + 0.05) / 
                         (Math.min(fgLuminance, bgLuminance) + 0.05);
    
    // WCAG 2.1 AA requires 4.5:1 for normal text, 3:1 for large text
    return contrastRatio >= 4.5;
  }

  /**
   * Creates an ARIA live region for screen reader announcements
   */
  createLiveRegion(id: string, priority: 'polite' | 'assertive' = 'polite'): HTMLElement {
    let liveRegion = this.liveRegions.get(id);
    
    if (!liveRegion) {
      liveRegion = document.createElement('div');
      liveRegion.id = id;
      liveRegion.setAttribute('aria-live', priority);
      liveRegion.setAttribute('aria-atomic', 'true');
      liveRegion.setAttribute('aria-relevant', 'text');
      liveRegion.style.position = 'absolute';
      liveRegion.style.left = '-10000px';
      liveRegion.style.width = '1px';
      liveRegion.style.height = '1px';
      liveRegion.style.overflow = 'hidden';
      
      document.body.appendChild(liveRegion);
      this.liveRegions.set(id, liveRegion);
    }
    
    return liveRegion;
  }

  /**
   * Removes an ARIA live region
   */
  removeLiveRegion(id: string): void {
    const liveRegion = this.liveRegions.get(id);
    if (liveRegion && liveRegion.parentNode) {
      liveRegion.parentNode.removeChild(liveRegion);
      this.liveRegions.delete(id);
    }
  }

  /**
   * Traps focus within a container (useful for modals)
   */
  trapFocus(container: HTMLElement): () => void {
    const focusableElements = container.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    ) as NodeListOf<HTMLElement>;

    if (focusableElements.length === 0) {
      return () => {}; // No focusable elements, return empty cleanup
    }

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    // Store the currently focused element to restore later
    const previouslyFocused = document.activeElement as HTMLElement;

    // Focus the first element
    firstElement.focus();

    const handleTabKey = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return;

      if (e.shiftKey) {
        // Shift + Tab
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement.focus();
        }
      } else {
        // Tab
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement.focus();
        }
      }
    };

    const handleEscapeKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        this.restoreFocus(previouslyFocused);
      }
    };

    container.addEventListener('keydown', handleTabKey);
    container.addEventListener('keydown', handleEscapeKey);

    // Cleanup function
    const cleanup = () => {
      container.removeEventListener('keydown', handleTabKey);
      container.removeEventListener('keydown', handleEscapeKey);
      this.restoreFocus(previouslyFocused);
    };

    this.trapFocusCleanup = cleanup;
    return cleanup;
  }

  /**
   * Restores focus to a previously focused element
   */
  restoreFocus(previousElement?: HTMLElement): void {
    const elementToFocus = previousElement || this.focusHistory.pop();
    if (elementToFocus && document.contains(elementToFocus)) {
      elementToFocus.focus();
    }
  }

  /**
   * Calculates the relative luminance of a color
   */
  private getLuminance(color: string): number {
    const rgb = this.hexToRgb(color);
    if (!rgb) return 0;

    const [r, g, b] = [rgb.r, rgb.g, rgb.b].map(c => {
      c = c / 255;
      return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
    });

    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }

  /**
   * Converts hex color to RGB
   */
  private hexToRgb(hex: string): { r: number; g: number; b: number } | null {
    const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    return result ? {
      r: parseInt(result[1], 16),
      g: parseInt(result[2], 16),
      b: parseInt(result[3], 16)
    } : null;
  }

  /**
   * Cleanup method to remove all live regions and event listeners
   */
  cleanup(): void {
    // Remove all live regions
    this.liveRegions.forEach((region, id) => {
      this.removeLiveRegion(id);
    });

    // Clean up focus trap if active
    if (this.trapFocusCleanup) {
      this.trapFocusCleanup();
      this.trapFocusCleanup = null;
    }

    // Clear focus history
    this.focusHistory = [];
  }
}

// Export singleton instance
export const accessibilityService = new AccessibilityServiceImpl();

// Export utility functions for common accessibility patterns
export const a11yUtils = {
  /**
   * Generates a unique ID for accessibility purposes
   */
  generateId: (prefix: string = 'a11y'): string => {
    return `${prefix}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  },

  /**
   * Creates ARIA describedby relationship
   */
  linkWithDescription: (elementId: string, descriptionId: string): void => {
    const element = document.getElementById(elementId);
    if (element) {
      const existingDescribedBy = element.getAttribute('aria-describedby');
      const newDescribedBy = existingDescribedBy 
        ? `${existingDescribedBy} ${descriptionId}`
        : descriptionId;
      element.setAttribute('aria-describedby', newDescribedBy);
    }
  },

  /**
   * Creates ARIA labelledby relationship
   */
  linkWithLabel: (elementId: string, labelId: string): void => {
    const element = document.getElementById(elementId);
    if (element) {
      element.setAttribute('aria-labelledby', labelId);
    }
  },

  /**
   * Announces form validation errors
   */
  announceValidationError: (fieldName: string, errors: string[]): void => {
    const message = errors.length === 1 
      ? `${fieldName}: ${errors[0]}`
      : `${fieldName} has ${errors.length} errors: ${errors.join(', ')}`;
    
    accessibilityService.announceToScreenReader(message, 'assertive');
  },

  /**
   * Announces successful actions
   */
  announceSuccess: (message: string): void => {
    accessibilityService.announceToScreenReader(message, 'polite');
  },

  /**
   * Checks if an element is visible to screen readers
   */
  isVisibleToScreenReader: (element: HTMLElement): boolean => {
    const style = window.getComputedStyle(element);
    return style.display !== 'none' && 
           style.visibility !== 'hidden' && 
           element.getAttribute('aria-hidden') !== 'true' &&
           element.offsetParent !== null;
  },

  /**
   * Gets the accessible name of an element
   */
  getAccessibleName: (element: HTMLElement): string => {
    // Check aria-label first
    const ariaLabel = element.getAttribute('aria-label');
    if (ariaLabel) return ariaLabel;

    // Check aria-labelledby
    const labelledBy = element.getAttribute('aria-labelledby');
    if (labelledBy) {
      const labelElement = document.getElementById(labelledBy);
      if (labelElement) return labelElement.textContent || '';
    }

    // Check associated label
    if (element.id) {
      const label = document.querySelector(`label[for="${element.id}"]`);
      if (label) return label.textContent || '';
    }

    // Check placeholder for inputs
    if (element instanceof HTMLInputElement && element.placeholder) {
      return element.placeholder;
    }

    // Fall back to text content
    return element.textContent || '';
  }
};