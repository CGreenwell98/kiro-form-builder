/**
 * Theme Consistency Checker
 * 
 * Utility to validate that all components properly use CSS custom properties
 * and maintain theme consistency across the application.
 */

interface ThemeConsistencyReport {
  isConsistent: boolean;
  errors: string[];
  warnings: string[];
  missingVariables: string[];
  unusedVariables: string[];
  hardcodedValues: Array<{
    element: string;
    property: string;
    value: string;
    suggestion: string;
  }>;
}

interface CSSRule {
  selector: string;
  property: string;
  value: string;
  element?: Element;
}

export class ThemeConsistencyChecker {
  private requiredVariables = [
    // Colors
    '--primary-color',
    '--accent-color',
    '--bg-primary',
    '--bg-secondary',
    '--bg-card',
    '--text-primary',
    '--text-secondary',
    '--border-color',
    '--hover-bg',
    '--focus-ring',
    '--success-color',
    '--error-color',
    '--warning-color',
    
    // Typography
    '--font-primary',
    '--line-height-normal',
    
    // Spacing
    '--space-xs',
    '--space-sm',
    '--space-md',
    '--space-lg',
    '--space-xl',
    
    // Component sizing
    '--component-height-md',
    '--sidebar-width',
    '--header-height',
  ];

  private colorProperties = [
    'color',
    'background-color',
    'border-color',
    'box-shadow',
    'text-shadow',
    'outline-color',
  ];

  private spacingProperties = [
    'margin',
    'margin-top',
    'margin-right',
    'margin-bottom',
    'margin-left',
    'padding',
    'padding-top',
    'padding-right',
    'padding-bottom',
    'padding-left',
    'gap',
    'top',
    'right',
    'bottom',
    'left',
  ];

  private sizeProperties = [
    'width',
    'height',
    'min-width',
    'min-height',
    'max-width',
    'max-height',
  ];

  /**
   * Check theme consistency across the application
   */
  public checkConsistency(): ThemeConsistencyReport {
    const report: ThemeConsistencyReport = {
      isConsistent: true,
      errors: [],
      warnings: [],
      missingVariables: [],
      unusedVariables: [],
      hardcodedValues: [],
    };

    try {
      // Check if required CSS variables are defined
      this.checkRequiredVariables(report);
      
      // Check for hardcoded values that should use variables
      this.checkHardcodedValues(report);
      
      // Check for unused variables
      this.checkUnusedVariables(report);
      
      // Check theme switching functionality
      this.checkThemeSwitching(report);
      
      // Check accessibility compliance
      this.checkAccessibilityCompliance(report);

      report.isConsistent = report.errors.length === 0;
    } catch (error) {
      report.errors.push(`Theme consistency check failed: ${error}`);
      report.isConsistent = false;
    }

    return report;
  }

  /**
   * Check if all required CSS variables are defined
   */
  private checkRequiredVariables(report: ThemeConsistencyReport): void {
    const rootStyles = getComputedStyle(document.documentElement);
    
    for (const variable of this.requiredVariables) {
      const value = rootStyles.getPropertyValue(variable).trim();
      
      if (!value) {
        report.missingVariables.push(variable);
        report.errors.push(`Required CSS variable ${variable} is not defined`);
      }
    }
  }

  /**
   * Check for hardcoded values that should use CSS variables
   */
  private checkHardcodedValues(report: ThemeConsistencyReport): void {
    const stylesheets = Array.from(document.styleSheets);
    
    for (const stylesheet of stylesheets) {
      try {
        const rules = Array.from(stylesheet.cssRules || []);
        
        for (const rule of rules) {
          if (rule instanceof CSSStyleRule) {
            this.checkRuleForHardcodedValues(rule, report);
          }
        }
      } catch (error) {
        // Skip external stylesheets that can't be accessed due to CORS
        continue;
      }
    }
  }

  /**
   * Check a CSS rule for hardcoded values
   */
  private checkRuleForHardcodedValues(rule: CSSStyleRule, report: ThemeConsistencyReport): void {
    const style = rule.style;
    
    for (let i = 0; i < style.length; i++) {
      const property = style[i];
      const value = style.getPropertyValue(property);
      
      // Skip if already using CSS variables
      if (value.includes('var(--')) {
        continue;
      }
      
      // Check for hardcoded colors
      if (this.colorProperties.includes(property)) {
        if (this.isHardcodedColor(value)) {
          report.hardcodedValues.push({
            element: rule.selectorText,
            property,
            value,
            suggestion: this.suggestColorVariable(value),
          });
          
          report.warnings.push(
            `Hardcoded color value "${value}" in ${rule.selectorText}.${property}. Consider using a CSS variable.`
          );
        }
      }
      
      // Check for hardcoded spacing
      if (this.spacingProperties.includes(property)) {
        if (this.isHardcodedSpacing(value)) {
          report.hardcodedValues.push({
            element: rule.selectorText,
            property,
            value,
            suggestion: this.suggestSpacingVariable(value),
          });
          
          report.warnings.push(
            `Hardcoded spacing value "${value}" in ${rule.selectorText}.${property}. Consider using a CSS variable.`
          );
        }
      }
      
      // Check for hardcoded sizes
      if (this.sizeProperties.includes(property)) {
        if (this.isHardcodedSize(value)) {
          report.warnings.push(
            `Hardcoded size value "${value}" in ${rule.selectorText}.${property}. Consider using a CSS variable.`
          );
        }
      }
    }
  }

  /**
   * Check for unused CSS variables
   */
  private checkUnusedVariables(report: ThemeConsistencyReport): void {
    const rootStyles = getComputedStyle(document.documentElement);
    const definedVariables = new Set<string>();
    const usedVariables = new Set<string>();
    
    // Get all defined variables
    for (let i = 0; i < rootStyles.length; i++) {
      const property = rootStyles[i];
      if (property.startsWith('--')) {
        definedVariables.add(property);
      }
    }
    
    // Find used variables in stylesheets
    const stylesheets = Array.from(document.styleSheets);
    
    for (const stylesheet of stylesheets) {
      try {
        const rules = Array.from(stylesheet.cssRules || []);
        
        for (const rule of rules) {
          if (rule instanceof CSSStyleRule) {
            const cssText = rule.cssText;
            const varMatches = cssText.match(/var\(--[^)]+\)/g);
            
            if (varMatches) {
              for (const match of varMatches) {
                const variable = match.match(/--[^,)]+/)?.[0];
                if (variable) {
                  usedVariables.add(variable);
                }
              }
            }
          }
        }
      } catch (error) {
        continue;
      }
    }
    
    // Find unused variables
    for (const variable of definedVariables) {
      if (!usedVariables.has(variable) && !this.requiredVariables.includes(variable)) {
        report.unusedVariables.push(variable);
        report.warnings.push(`CSS variable ${variable} is defined but not used`);
      }
    }
  }

  /**
   * Check theme switching functionality
   */
  private checkThemeSwitching(report: ThemeConsistencyReport): void {
    const themes = ['light', 'dark', 'high-contrast'];
    const originalTheme = document.documentElement.getAttribute('data-theme');
    
    for (const theme of themes) {
      document.documentElement.setAttribute('data-theme', theme);
      
      // Check if theme-specific variables are applied
      const rootStyles = getComputedStyle(document.documentElement);
      const primaryColor = rootStyles.getPropertyValue('--primary-color').trim();
      
      if (!primaryColor) {
        report.errors.push(`Theme "${theme}" does not define --primary-color`);
      }
    }
    
    // Restore original theme
    if (originalTheme) {
      document.documentElement.setAttribute('data-theme', originalTheme);
    } else {
      document.documentElement.removeAttribute('data-theme');
    }
  }

  /**
   * Check accessibility compliance
   */
  private checkAccessibilityCompliance(report: ThemeConsistencyReport): void {
    // Check if high contrast theme is available
    const rootStyles = getComputedStyle(document.documentElement);
    document.documentElement.setAttribute('data-theme', 'high-contrast');
    
    const highContrastStyles = getComputedStyle(document.documentElement);
    const focusRing = highContrastStyles.getPropertyValue('--focus-ring').trim();
    
    if (!focusRing) {
      report.errors.push('High contrast theme does not define --focus-ring');
    }
    
    // Check for sufficient color contrast (simplified check)
    const bgColor = highContrastStyles.getPropertyValue('--bg-primary').trim();
    const textColor = highContrastStyles.getPropertyValue('--text-primary').trim();
    
    if (bgColor === textColor) {
      report.errors.push('Background and text colors are the same in high contrast theme');
    }
    
    // Restore original theme
    document.documentElement.removeAttribute('data-theme');
  }

  /**
   * Check if a value is a hardcoded color
   */
  private isHardcodedColor(value: string): boolean {
    // Check for hex colors
    if (/^#[0-9a-fA-F]{3,8}$/.test(value)) {
      return true;
    }
    
    // Check for rgb/rgba colors
    if (/^rgba?\(/.test(value)) {
      return true;
    }
    
    // Check for hsl/hsla colors
    if (/^hsla?\(/.test(value)) {
      return true;
    }
    
    // Check for named colors (basic list)
    const namedColors = [
      'black', 'white', 'red', 'green', 'blue', 'yellow', 'orange', 'purple',
      'pink', 'brown', 'gray', 'grey', 'transparent'
    ];
    
    return namedColors.includes(value.toLowerCase());
  }

  /**
   * Check if a value is hardcoded spacing
   */
  private isHardcodedSpacing(value: string): boolean {
    // Check for pixel values
    if (/^\d+px$/.test(value)) {
      return true;
    }
    
    // Check for rem values that could use variables
    if (/^[\d.]+rem$/.test(value)) {
      return true;
    }
    
    return false;
  }

  /**
   * Check if a value is hardcoded size
   */
  private isHardcodedSize(value: string): boolean {
    return this.isHardcodedSpacing(value);
  }

  /**
   * Suggest a color variable for a hardcoded color
   */
  private suggestColorVariable(value: string): string {
    const colorMap: Record<string, string> = {
      '#ffffff': '--bg-primary or --text-inverse',
      '#000000': '--text-primary or --border-color',
      'white': '--bg-primary or --text-inverse',
      'black': '--text-primary or --border-color',
      'transparent': 'Keep as is',
    };
    
    return colorMap[value.toLowerCase()] || '--primary-color or --accent-color';
  }

  /**
   * Suggest a spacing variable for a hardcoded spacing value
   */
  private suggestSpacingVariable(value: string): string {
    const spacingMap: Record<string, string> = {
      '4px': '--space-1',
      '8px': '--space-2',
      '12px': '--space-3',
      '16px': '--space-4',
      '20px': '--space-5',
      '24px': '--space-6',
      '32px': '--space-8',
      '48px': '--space-12',
      '0.25rem': '--space-1',
      '0.5rem': '--space-2',
      '0.75rem': '--space-3',
      '1rem': '--space-4',
      '1.25rem': '--space-5',
      '1.5rem': '--space-6',
      '2rem': '--space-8',
      '3rem': '--space-12',
    };
    
    return spacingMap[value] || '--space-md or appropriate spacing variable';
  }

  /**
   * Generate a detailed report as HTML
   */
  public generateHTMLReport(report: ThemeConsistencyReport): string {
    const { isConsistent, errors, warnings, missingVariables, unusedVariables, hardcodedValues } = report;
    
    return `
      <div class="theme-consistency-report">
        <h2>Theme Consistency Report</h2>
        <div class="report-summary ${isConsistent ? 'success' : 'error'}">
          <strong>Status:</strong> ${isConsistent ? '✅ Consistent' : '❌ Issues Found'}
        </div>
        
        ${errors.length > 0 ? `
          <div class="report-section errors">
            <h3>❌ Errors (${errors.length})</h3>
            <ul>
              ${errors.map(error => `<li>${error}</li>`).join('')}
            </ul>
          </div>
        ` : ''}
        
        ${warnings.length > 0 ? `
          <div class="report-section warnings">
            <h3>⚠️ Warnings (${warnings.length})</h3>
            <ul>
              ${warnings.map(warning => `<li>${warning}</li>`).join('')}
            </ul>
          </div>
        ` : ''}
        
        ${missingVariables.length > 0 ? `
          <div class="report-section missing">
            <h3>🔍 Missing Variables (${missingVariables.length})</h3>
            <ul>
              ${missingVariables.map(variable => `<li><code>${variable}</code></li>`).join('')}
            </ul>
          </div>
        ` : ''}
        
        ${unusedVariables.length > 0 ? `
          <div class="report-section unused">
            <h3>🗑️ Unused Variables (${unusedVariables.length})</h3>
            <ul>
              ${unusedVariables.map(variable => `<li><code>${variable}</code></li>`).join('')}
            </ul>
          </div>
        ` : ''}
        
        ${hardcodedValues.length > 0 ? `
          <div class="report-section hardcoded">
            <h3>🔧 Hardcoded Values (${hardcodedValues.length})</h3>
            <table>
              <thead>
                <tr>
                  <th>Element</th>
                  <th>Property</th>
                  <th>Value</th>
                  <th>Suggestion</th>
                </tr>
              </thead>
              <tbody>
                ${hardcodedValues.map(item => `
                  <tr>
                    <td><code>${item.element}</code></td>
                    <td><code>${item.property}</code></td>
                    <td><code>${item.value}</code></td>
                    <td><code>${item.suggestion}</code></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : ''}
        
        ${isConsistent ? `
          <div class="report-section success">
            <h3>✅ All Checks Passed</h3>
            <p>Your theme system is consistent and follows best practices!</p>
          </div>
        ` : ''}
      </div>
    `;
  }
}

// Export singleton instance
export const themeConsistencyChecker = new ThemeConsistencyChecker();