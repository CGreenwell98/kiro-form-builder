import React from 'react';
import { ErrorBoundary } from './ErrorBoundary';

interface ComponentErrorBoundaryProps {
  children: React.ReactNode;
  componentName: string;
  fallbackComponent?: React.ComponentType<{ error?: Error; retry?: () => void }>;
  enableRetry?: boolean;
  maxRetries?: number;
}

export function ComponentErrorBoundary({ 
  children, 
  componentName, 
  fallbackComponent: FallbackComponent,
  enableRetry = true,
  maxRetries = 3
}: ComponentErrorBoundaryProps) {
  const handleComponentError = (error: Error, errorInfo: React.ErrorInfo) => {
    // Log component-level errors with detailed context
    console.error(`Component error in ${componentName}:`, error, errorInfo);
    
    // Store component error with component context
    try {
      const componentError = {
        level: 'component',
        componentName,
        message: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
        timestamp: new Date().toISOString(),
        url: window.location.href
      };

      const existingComponentErrors = JSON.parse(
        localStorage.getItem('errorBoundary_component_errors') || '[]'
      );
      existingComponentErrors.push(componentError);
      
      // Keep only the last 20 component errors
      const recentComponentErrors = existingComponentErrors.slice(-20);
      localStorage.setItem('errorBoundary_component_errors', JSON.stringify(recentComponentErrors));
    } catch (storageError) {
      console.warn('Failed to store component error:', storageError);
    }
  };

  // Custom fallback if provided
  const customFallback = FallbackComponent ? (
    <FallbackComponent />
  ) : undefined;

  return (
    <ErrorBoundary
      level="component"
      componentName={componentName}
      onError={handleComponentError}
      enableRetry={enableRetry}
      maxRetries={maxRetries}
      fallback={customFallback}
    >
      {children}
    </ErrorBoundary>
  );
}

// Predefined fallback components for common scenarios
export const FormElementFallback: React.FC<{ error?: Error; retry?: () => void }> = ({ error, retry }) => (
  <div className="form-element-error-fallback">
    <div className="error-icon" aria-hidden="true">⚠️</div>
    <p>This form element could not be loaded.</p>
    {retry && (
      <button className="retry-btn" onClick={retry}>
        Try Again
      </button>
    )}
  </div>
);

export const SidebarFallback: React.FC<{ error?: Error; retry?: () => void }> = ({ error, retry }) => (
  <div className="sidebar-error-fallback">
    <div className="error-icon" aria-hidden="true">📋</div>
    <p>Sidebar content unavailable</p>
    {retry && (
      <button className="retry-btn" onClick={retry}>
        Reload Sidebar
      </button>
    )}
  </div>
);

export const CanvasFallback: React.FC<{ error?: Error; retry?: () => void }> = ({ error, retry }) => (
  <div className="canvas-error-fallback">
    <div className="error-icon" aria-hidden="true">🎨</div>
    <h3>Canvas Error</h3>
    <p>The form canvas could not be loaded. Your form data is safe.</p>
    {retry && (
      <button className="retry-btn primary-btn" onClick={retry}>
        Reload Canvas
      </button>
    )}
  </div>
);

export const PreviewFallback: React.FC<{ error?: Error; retry?: () => void }> = ({ error, retry }) => (
  <div className="preview-error-fallback">
    <div className="error-icon" aria-hidden="true">👁️</div>
    <h3>Preview Unavailable</h3>
    <p>The form preview could not be generated. You can continue editing your form.</p>
    {retry && (
      <button className="retry-btn" onClick={retry}>
        Retry Preview
      </button>
    )}
  </div>
);