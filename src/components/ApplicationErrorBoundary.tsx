import React from 'react';
import { ErrorBoundary } from './ErrorBoundary';
import { useTranslation } from 'react-i18next';

interface ApplicationErrorBoundaryProps {
  children: React.ReactNode;
}

export function ApplicationErrorBoundary({ children }: ApplicationErrorBoundaryProps) {
  const { t } = useTranslation();

  const handleApplicationError = (error: Error, errorInfo: React.ErrorInfo) => {
    // Log critical application errors
    console.error('Critical application error:', error, errorInfo);
    
    // In a real application, this would send to error monitoring service
    // For now, we'll store it with high priority
    try {
      const criticalError = {
        level: 'critical',
        message: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
        url: window.location.href,
        localStorage: {
          hasData: localStorage.length > 0,
          keys: Object.keys(localStorage)
        }
      };

      // Store critical errors separately
      const existingCriticalErrors = JSON.parse(
        localStorage.getItem('errorBoundary_critical_errors') || '[]'
      );
      existingCriticalErrors.push(criticalError);
      
      // Keep only the last 5 critical errors
      const recentCriticalErrors = existingCriticalErrors.slice(-5);
      localStorage.setItem('errorBoundary_critical_errors', JSON.stringify(recentCriticalErrors));
    } catch (storageError) {
      console.warn('Failed to store critical error:', storageError);
    }
  };

  const customFallback = (
    <div className="application-error-fallback">
      <div className="error-content">
        <div className="error-icon" aria-hidden="true">💥</div>
        <h1>{t('errorBoundary.application.title')}</h1>
        <p>{t('errorBoundary.application.message')}</p>
        
        <div className="error-actions">
          <button 
            className="primary-btn"
            onClick={() => window.location.reload()}
          >
            {t('errorBoundary.actions.reloadPage')}
          </button>
          
          <button 
            className="secondary-btn"
            onClick={() => {
              // Clear all application data and reload
              if (window.confirm(t('errorBoundary.clearDataConfirm'))) {
                localStorage.clear();
                sessionStorage.clear();
                window.location.reload();
              }
            }}
          >
            {t('errorBoundary.actions.clearDataAndReload')}
          </button>
        </div>

        <details className="error-recovery-options">
          <summary>{t('errorBoundary.recoveryOptions')}</summary>
          <div className="recovery-content">
            <h3>{t('errorBoundary.whatCanYouDo')}</h3>
            <ul>
              <li>{t('errorBoundary.recovery.refreshPage')}</li>
              <li>{t('errorBoundary.recovery.clearBrowserData')}</li>
              <li>{t('errorBoundary.recovery.tryDifferentBrowser')}</li>
              <li>{t('errorBoundary.recovery.contactSupport')}</li>
            </ul>
            
            <h3>{t('errorBoundary.troubleshooting')}</h3>
            <ul>
              <li>{t('errorBoundary.troubleshoot.checkConsole')}</li>
              <li>{t('errorBoundary.troubleshoot.disableExtensions')}</li>
              <li>{t('errorBoundary.troubleshoot.updateBrowser')}</li>
            </ul>
          </div>
        </details>
      </div>
    </div>
  );

  return (
    <ErrorBoundary
      level="application"
      onError={handleApplicationError}
      enableRetry={false}
      fallback={customFallback}
    >
      {children}
    </ErrorBoundary>
  );
}