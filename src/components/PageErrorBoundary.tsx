import React from 'react';
import { ErrorBoundary } from './ErrorBoundary';
import { useNavigate } from 'react-router-dom';

interface PageErrorBoundaryProps {
  children: React.ReactNode;
  pageName?: string;
}

export function PageErrorBoundary({ children, pageName }: PageErrorBoundaryProps) {
  const navigate = useNavigate();

  const handlePageError = (error: Error, errorInfo: React.ErrorInfo) => {
    // Log page-level errors with context
    console.error(`Page error in ${pageName || 'unknown page'}:`, error, errorInfo);
    
    // Store page error with navigation context
    try {
      const pageError = {
        level: 'page',
        pageName: pageName || 'unknown',
        message: error.message,
        stack: error.stack,
        componentStack: errorInfo.componentStack,
        timestamp: new Date().toISOString(),
        url: window.location.href,
        pathname: window.location.pathname,
        search: window.location.search
      };

      const existingPageErrors = JSON.parse(
        localStorage.getItem('errorBoundary_page_errors') || '[]'
      );
      existingPageErrors.push(pageError);
      
      // Keep only the last 10 page errors
      const recentPageErrors = existingPageErrors.slice(-10);
      localStorage.setItem('errorBoundary_page_errors', JSON.stringify(recentPageErrors));
    } catch (storageError) {
      console.warn('Failed to store page error:', storageError);
    }
  };

  return (
    <ErrorBoundary
      level="page"
      componentName={pageName}
      onError={handlePageError}
      enableRetry={true}
      maxRetries={2}
    >
      {children}
    </ErrorBoundary>
  );
}