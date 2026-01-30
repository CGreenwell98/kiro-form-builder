import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { accessibilityService } from '../services/AccessibilityService';
import './ConfirmationDialog.css';

export interface ConfirmationDialogProps {
  isOpen: boolean;
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'info' | 'warning' | 'error';
  destructive?: boolean;
  itemName?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmationDialog({
  isOpen,
  title,
  message,
  confirmText,
  cancelText,
  type = 'warning',
  destructive = false,
  itemName,
  onConfirm,
  onCancel,
}: ConfirmationDialogProps) {
  const { t } = useTranslation();
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const confirmButtonRef = useRef<HTMLButtonElement>(null);

  // Focus management and keyboard handling
  useEffect(() => {
    if (isOpen) {
      // Focus the cancel button by default for safety
      setTimeout(() => {
        cancelButtonRef.current?.focus();
      }, 100);

      // Trap focus within the dialog
      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          onCancel();
        } else if (e.key === 'Tab') {
          // Simple focus trap between cancel and confirm buttons
          const focusableElements = [cancelButtonRef.current, confirmButtonRef.current].filter(Boolean);
          const currentIndex = focusableElements.indexOf(document.activeElement as HTMLButtonElement);
          
          if (e.shiftKey) {
            // Shift+Tab - go backwards
            e.preventDefault();
            const prevIndex = currentIndex <= 0 ? focusableElements.length - 1 : currentIndex - 1;
            focusableElements[prevIndex]?.focus();
          } else {
            // Tab - go forwards
            e.preventDefault();
            const nextIndex = currentIndex >= focusableElements.length - 1 ? 0 : currentIndex + 1;
            focusableElements[nextIndex]?.focus();
          }
        }
      };

      document.addEventListener('keydown', handleKeyDown);
      
      // Announce dialog opening to screen readers
      accessibilityService.announceToScreenReader(
        `${title}. ${message}`,
        'assertive'
      );

      return () => {
        document.removeEventListener('keydown', handleKeyDown);
      };
    }
  }, [isOpen, title, message, onCancel]);

  // Handle backdrop click
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) {
      onCancel();
    }
  };

  if (!isOpen) {
    return null;
  }

  const defaultConfirmText = destructive ? t('common.delete') : t('common.confirm');
  const defaultCancelText = t('common.cancel');

  return (
    <div 
      className="confirmation-dialog-overlay"
      onClick={handleBackdropClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirmation-dialog-title"
      aria-describedby="confirmation-dialog-message"
    >
      <div 
        ref={dialogRef}
        className={`confirmation-dialog ${type} ${destructive ? 'destructive' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dialog-header">
          <div className={`dialog-icon ${type}`} aria-hidden="true">
            {type === 'error' && '⚠️'}
            {type === 'warning' && '⚠️'}
            {type === 'info' && 'ℹ️'}
          </div>
          <h2 id="confirmation-dialog-title" className="dialog-title">
            {title}
          </h2>
        </div>

        <div className="dialog-content">
          <p id="confirmation-dialog-message" className="dialog-message">
            {message}
          </p>
          {destructive && itemName && (
            <div className="destructive-warning">
              <p className="warning-text">
                {t('confirmationDialog.destructiveWarning')}
              </p>
              <div className="item-name">
                <strong>"{itemName}"</strong>
              </div>
            </div>
          )}
        </div>

        <div className="dialog-actions">
          <button
            ref={cancelButtonRef}
            className="dialog-button secondary"
            onClick={onCancel}
            type="button"
          >
            {cancelText || defaultCancelText}
          </button>
          <button
            ref={confirmButtonRef}
            className={`dialog-button ${destructive ? 'destructive' : 'primary'}`}
            onClick={onConfirm}
            type="button"
          >
            {confirmText || defaultConfirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

// Hook for easier usage
export function useConfirmationDialog() {
  const { t } = useTranslation();

  const confirm = (options: Omit<ConfirmationDialogProps, 'isOpen' | 'onConfirm' | 'onCancel'>): Promise<boolean> => {
    return new Promise((resolve) => {
      // This would typically be handled by a context provider or state management
      // For now, we'll return the component props and let the parent handle the state
      console.log('Confirmation options:', options); // Use options to avoid warning
      resolve(false); // Placeholder - actual implementation would show dialog
    });
  };

  const confirmDelete = (itemName: string, customMessage?: string): Promise<boolean> => {
    const message = customMessage || t('confirmationDialog.deleteMessage', { name: itemName });
    
    return confirm({
      title: t('confirmationDialog.deleteTitle'),
      message,
      type: 'error',
      destructive: true,
      itemName,
      confirmText: t('common.delete'),
      cancelText: t('common.cancel'),
    });
  };

  return {
    confirm,
    confirmDelete,
  };
}