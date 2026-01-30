import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { accessibilityService } from '../services/AccessibilityService';
import './Toast.css';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}

interface ToastProps {
  toast: ToastMessage;
  onDismiss: (id: string) => void;
}

export function Toast({ toast, onDismiss }: ToastProps) {
  const { t } = useTranslation();
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout>();
  const toastRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Animate in
    const timer = setTimeout(() => setIsVisible(true), 10);
    
    // Auto-dismiss after duration
    if (toast.duration && toast.duration > 0) {
      timeoutRef.current = setTimeout(() => {
        handleDismiss();
      }, toast.duration);
    }

    // Announce to screen readers
    const announcement = toast.message 
      ? `${toast.title}. ${toast.message}`
      : toast.title;
    
    accessibilityService.announceToScreenReader(
      announcement,
      toast.type === 'error' ? 'assertive' : 'polite'
    );

    return () => {
      if (timer) clearTimeout(timer);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [toast]);

  const handleDismiss = () => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
    }
    
    setIsExiting(true);
    setTimeout(() => {
      onDismiss(toast.id);
    }, 300); // Match CSS animation duration
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      handleDismiss();
    }
  };

  const getIcon = () => {
    switch (toast.type) {
      case 'success':
        return (
          <svg className="toast-icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
          </svg>
        );
      case 'error':
        return (
          <svg className="toast-icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
        );
      case 'warning':
        return (
          <svg className="toast-icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
          </svg>
        );
      case 'info':
      default:
        return (
          <svg className="toast-icon" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
        );
    }
  };

  return (
    <div
      ref={toastRef}
      className={`toast toast-${toast.type} ${isVisible ? 'toast-visible' : ''} ${isExiting ? 'toast-exiting' : ''}`}
      role="alert"
      aria-live={toast.type === 'error' ? 'assertive' : 'polite'}
      aria-labelledby={`toast-${toast.id}-title`}
      aria-describedby={toast.message ? `toast-${toast.id}-message` : undefined}
      onKeyDown={handleKeyDown}
      tabIndex={-1}
    >
      <div className="toast-content">
        <div className="toast-icon-container">
          {getIcon()}
        </div>
        
        <div className="toast-text">
          <div id={`toast-${toast.id}-title`} className="toast-title">
            {toast.title}
          </div>
          {toast.message && (
            <div id={`toast-${toast.id}-message`} className="toast-message">
              {toast.message}
            </div>
          )}
        </div>

        <div className="toast-actions">
          {toast.action && (
            <button
              className="toast-action-btn"
              onClick={toast.action.onClick}
              aria-label={toast.action.label}
            >
              {toast.action.label}
            </button>
          )}
          
          <button
            className="toast-dismiss-btn"
            onClick={handleDismiss}
            aria-label={t('common.dismiss')}
            title={t('common.dismiss')}
          >
            <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
              <path d="M6.28 5.22a.75.75 0 00-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 101.06 1.06L10 11.06l3.72 3.72a.75.75 0 101.06-1.06L11.06 10l3.72-3.72a.75.75 0 00-1.06-1.06L10 8.94 6.28 5.22z" />
            </svg>
          </button>
        </div>
      </div>
      
      {toast.duration && toast.duration > 0 && (
        <div 
          className="toast-progress"
          style={{ 
            animationDuration: `${toast.duration}ms`,
            animationPlayState: isExiting ? 'paused' : 'running'
          }}
        />
      )}
    </div>
  );
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
  position?: 'top-right' | 'top-left' | 'bottom-right' | 'bottom-left' | 'top-center' | 'bottom-center';
  maxToasts?: number;
}

export function ToastContainer({ 
  toasts, 
  onDismiss, 
  position = 'top-right',
  maxToasts = 5 
}: ToastContainerProps) {
  const { t } = useTranslation();
  const containerRef = useRef<HTMLDivElement>(null);

  // Limit the number of visible toasts
  const visibleToasts = toasts.slice(0, maxToasts);
  const hiddenCount = toasts.length - visibleToasts.length;

  useEffect(() => {
    // Focus management for accessibility
    if (visibleToasts.length > 0 && containerRef.current) {
      const latestToast = containerRef.current.querySelector('.toast:last-child') as HTMLElement;
      if (latestToast && visibleToasts[visibleToasts.length - 1].type === 'error') {
        // Focus error toasts for immediate attention
        latestToast.focus();
      }
    }
  }, [visibleToasts.length]);

  if (visibleToasts.length === 0) {
    return null;
  }

  return (
    <div 
      ref={containerRef}
      className={`toast-container toast-container-${position}`}
      aria-label={t('toast.container')}
      role="region"
      aria-live="polite"
    >
      {visibleToasts.map(toast => (
        <Toast
          key={toast.id}
          toast={toast}
          onDismiss={onDismiss}
        />
      ))}
      
      {hiddenCount > 0 && (
        <div className="toast-overflow-indicator" role="status">
          {t('toast.moreToasts', { count: hiddenCount })}
        </div>
      )}
    </div>
  );
}