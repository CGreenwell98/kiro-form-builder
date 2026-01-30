import React, { Component, ReactNode, ErrorInfo } from 'react';
import { useTranslation } from 'react-i18next';
import { accessibilityService } from '../services/AccessibilityService';
import './ErrorBoundary.css';

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
  errorId: string;
  retryCount: number;
}

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
  level: 'application' | 'page' | 'component';
  componentName?: string;
  enableRetry?: boolean;
  maxRetries?: number;
}

interface ErrorFallbackProps {
  error: Error | null;
  errorInfo: ErrorInfo | null;
  errorId: string;
  level: 'application' | 'page' | 'component';
  componentName?: string;
  onRetry?: () => void;
  onReport?: () => void;
  onReload?: () => void;
  canRetry: boolean;
  retryCount: number;
  maxRetries: number;
}

// Error Fallback Component with internationalization
function ErrorFallback({
  error,
  errorInfo,
  errorId,
  level,
  componentName,
  onRetry,
  onReport,
  onReload,
  canRetry,
  retryCount,
  maxRetries
}: ErrorFallbackProps) {
  const { t } = useTranslation();

  const getErrorTitle = () => {
    switch (level) {
      case 'application':
        return t('errorBoundary.application.title');
      case 'page':
        return t('errorBoundary.page.title');
      case 'component':
        return t('errorBoundary.component.title', { component: componentName || t('errorBoundary.component.unknown') });
      default:
        return t('errorBoundary.generic.title');
    }
  };

  const getErrorMessage = () => {
    switch (level) {
      case 'application':
        return t('errorBoundary.application.message');
      case 'page':
        return t('errorBoundary.page.message');
      case 'component':
        return t('errorBoundary.component.message', { component: componentName || t('errorBoundary.component.unknown') });
      default:
        return t('errorBoundary.generic.message');
    }
  };

  const getRecoveryOptions = () => {
    const options = [];

    if (canRetry && onRetry) {
      options.push(
        <button
          key="retry"
          className="error-action-btn primary-btn"
          onClick={onRetry}
          aria-describedby={`${errorId}-retry-help`}
        >
          {t('errorBoundary.actions.retry')} {retryCount > 0 && `(${retryCount}/${maxRetries})`}
        </button>
      );
    }

    if (level === 'application' && onReload) {
      options.push(
        <button
          key="reload"
          className="error-action-btn secondary-btn"
          onClick={onReload}
          aria-describedby={`${errorId}-reload-help`}
        >
          {t('errorBoundary.actions.reloadPage')}
        </button>
      );
    }

    if (level === 'page') {
      options.push(
        <button
          key="home"
          className="error-action-btn secondary-btn"
          onClick={() => window.location.href = '/'}
          aria-describedby={`${errorId}-home-help`}
        >
          {t('errorBoundary.actions.goHome')}
        </button>
      );
    }

    if (onReport) {
      options.push(
        <button
          key="report"
          className="error-action-btn tertiary-btn"
          onClick={onReport}
          aria-describedby={`${errorId}-report-help`}
        >
          {t('errorBoundary.actions.reportError')}
        </button>
      );
    }

    return options;
  };

  return (
    <div 
      className={`error-boundary-fallback error-boundary-${level}`}
      role="alert"
      aria-live="assertive"
      aria-labelledby={`${errorId}-title`}
      aria-describedby={`${errorId}-message`}
    >
      <div className="error-boundary-content">
        <div className="error-boundary-icon" aria-hidden="true">
          {level === 'application' ? '💥' : level === 'page' ? '📄' : '🔧'}
        </div>
        
        <h2 id={`${errorId}-title`} className="error-boundary-title">
          {getErrorTitle()}
        </h2>
        
        <p id={`${errorId}-message`} className="error-boundary-message">
          {getErrorMessage()}
        </p>

        {error && (
          <details className="error-boundary-details">
            <summary>{t('errorBoundary.technicalDetails')}</summary>
            <div className="error-boundary-technical">
              <div className="error-info">
                <h4>{t('errorBoundary.errorMessage')}</h4>
                <pre className="error-message-text">{error.message}</pre>
              </div>
              
              {error.stack && (
                <div className="error-info">
                  <h4>{t('errorBoundary.stackTrace')}</h4>
                  <pre className="error-stack-text">{error.stack}</pre>
                </div>
              )}
              
              {errorInfo?.componentStack && (
                <div className="error-info">
                  <h4>{t('errorBoundary.componentStack')}</h4>
                  <pre className="error-component-stack">{errorInfo.componentStack}</pre>
                </div>
              )}
              
              <div className="error-info">
                <h4>{t('errorBoundary.errorId')}</h4>
                <code className="error-id-text">{errorId}</code>
              </div>
            </div>
          </details>
        )}

        <div className="error-boundary-actions">
          {getRecoveryOptions()}
        </div>

        {/* Hidden help text for screen readers */}
        <div className="visually-hidden">
          <div id={`${errorId}-retry-help`}>
            {t('errorBoundary.help.retry')}
          </div>
          <div id={`${errorId}-reload-help`}>
            {t('errorBoundary.help.reload')}
          </div>
          <div id={`${errorId}-home-help`}>
            {t('errorBoundary.help.home')}
          </div>
          <div id={`${errorId}-report-help`}>
            {t('errorBoundary.help.report')}
          </div>
        </div>
      </div>
    </div>
  );
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  private retryTimeoutId: NodeJS.Timeout | null = null;

  constructor(props: ErrorBoundaryProps) {
    super(props);
    
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorId: '',
      retryCount: 0
    };
  }

  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    // Generate unique error ID for tracking
    const errorId = `error-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    return {
      hasError: true,
      error,
      errorId
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Update state with error info
    this.setState({
      errorInfo
    });

    // Log error for debugging
    console.error('ErrorBoundary caught an error:', error, errorInfo);

    // Announce error to screen readers
    const { level, componentName } = this.props;
    let announcement = '';
    
    switch (level) {
      case 'application':
        announcement = 'Application error occurred. Please check the error message and try again.';
        break;
      case 'page':
        announcement = 'Page error occurred. The page content could not be loaded properly.';
        break;
      case 'component':
        announcement = `Component error occurred in ${componentName || 'unknown component'}. Some functionality may not work properly.`;
        break;
    }

    accessibilityService.announceToScreenReader(announcement, 'assertive');

    // Call custom error handler if provided
    if (this.props.onError) {
      this.props.onError(error, errorInfo);
    }

    // Report error to monitoring service (if available)
    this.reportError(error, errorInfo);
  }

  private reportError = (error: Error, errorInfo: ErrorInfo) => {
    const errorReport = {
      message: error.message,
      stack: error.stack,
      componentStack: errorInfo.componentStack,
      level: this.props.level,
      componentName: this.props.componentName,
      errorId: this.state.errorId,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href
    };

    // In a real application, this would send to an error monitoring service
    // For now, we'll store it in localStorage for debugging
    try {
      const existingErrors = JSON.parse(localStorage.getItem('errorBoundary_errors') || '[]');
      existingErrors.push(errorReport);
      
      // Keep only the last 10 errors to prevent storage bloat
      const recentErrors = existingErrors.slice(-10);
      localStorage.setItem('errorBoundary_errors', JSON.stringify(recentErrors));
    } catch (storageError) {
      console.warn('Failed to store error report:', storageError);
    }
  };

  private handleRetry = () => {
    const { maxRetries = 3 } = this.props;
    
    if (this.state.retryCount >= maxRetries) {
      return;
    }

    // Clear any existing retry timeout
    if (this.retryTimeoutId) {
      clearTimeout(this.retryTimeoutId);
    }

    // Increment retry count
    this.setState(prevState => ({
      retryCount: prevState.retryCount + 1
    }));

    // Announce retry attempt
    accessibilityService.announceToScreenReader(
      `Retrying... Attempt ${this.state.retryCount + 1} of ${maxRetries}`,
      'polite'
    );

    // Reset error state after a short delay to allow for visual feedback
    this.retryTimeoutId = setTimeout(() => {
      this.setState({
        hasError: false,
        error: null,
        errorInfo: null,
        errorId: ''
      });
    }, 1000);
  };

  private handleReload = () => {
    window.location.reload();
  };

  private handleReport = () => {
    const { error, errorInfo, errorId } = this.state;
    
    if (!error) return;

    // Create a detailed error report
    const report = {
      errorId,
      message: error.message,
      stack: error.stack,
      componentStack: errorInfo?.componentStack,
      level: this.props.level,
      componentName: this.props.componentName,
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href
    };

    // Copy error report to clipboard
    const reportText = `Error Report (${errorId})\n\n` +
      `Level: ${this.props.level}\n` +
      `Component: ${this.props.componentName || 'Unknown'}\n` +
      `Message: ${error.message}\n` +
      `Timestamp: ${report.timestamp}\n` +
      `URL: ${report.url}\n\n` +
      `Stack Trace:\n${error.stack}\n\n` +
      `Component Stack:\n${errorInfo?.componentStack || 'Not available'}`;

    navigator.clipboard.writeText(reportText).then(() => {
      accessibilityService.announceToScreenReader(
        'Error report copied to clipboard',
        'polite'
      );
    }).catch(() => {
      console.warn('Failed to copy error report to clipboard');
    });
  };

  componentWillUnmount() {
    if (this.retryTimeoutId) {
      clearTimeout(this.retryTimeoutId);
    }
  }

  render() {
    const { hasError, error, errorInfo, errorId, retryCount } = this.state;
    const { children, fallback, enableRetry = true, maxRetries = 3, level, componentName } = this.props;

    if (hasError) {
      // Use custom fallback if provided
      if (fallback) {
        return fallback;
      }

      // Use default error fallback
      return (
        <ErrorFallback
          error={error}
          errorInfo={errorInfo}
          errorId={errorId}
          level={level}
          componentName={componentName}
          onRetry={enableRetry ? this.handleRetry : undefined}
          onReport={this.handleReport}
          onReload={level === 'application' ? this.handleReload : undefined}
          canRetry={enableRetry && retryCount < maxRetries}
          retryCount={retryCount}
          maxRetries={maxRetries}
        />
      );
    }

    return children;
  }
}

// Higher-order component for wrapping components with error boundaries
export function withErrorBoundary<P extends object>(
  WrappedComponent: React.ComponentType<P>,
  errorBoundaryProps: Omit<ErrorBoundaryProps, 'children'>
) {
  const WithErrorBoundaryComponent = (props: P) => (
    <ErrorBoundary {...errorBoundaryProps}>
      <WrappedComponent {...props} />
    </ErrorBoundary>
  );

  WithErrorBoundaryComponent.displayName = `withErrorBoundary(${WrappedComponent.displayName || WrappedComponent.name})`;

  return WithErrorBoundaryComponent;
}

// Hook for error reporting from functional components
export function useErrorHandler() {
  const reportError = (error: Error, context?: string) => {
    const errorReport = {
      message: error.message,
      stack: error.stack,
      context: context || 'Unknown',
      timestamp: new Date().toISOString(),
      userAgent: navigator.userAgent,
      url: window.location.href
    };

    console.error('Error reported via useErrorHandler:', error, errorReport);

    // Store error report
    try {
      const existingErrors = JSON.parse(localStorage.getItem('errorBoundary_errors') || '[]');
      existingErrors.push(errorReport);
      const recentErrors = existingErrors.slice(-10);
      localStorage.setItem('errorBoundary_errors', JSON.stringify(recentErrors));
    } catch (storageError) {
      console.warn('Failed to store error report:', storageError);
    }

    // Announce to screen readers
    accessibilityService.announceToScreenReader(
      `An error occurred: ${error.message}`,
      'assertive'
    );
  };

  return { reportError };
}