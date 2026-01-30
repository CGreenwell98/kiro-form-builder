import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { accessibilityService } from '../services/AccessibilityService';
import './StorageErrorHandler.css';

interface StorageError {
  type: 'quota_exceeded' | 'unavailable' | 'corruption' | 'permission_denied';
  message: string;
  timestamp: Date;
  context?: string;
}

interface StorageErrorHandlerProps {
  error: StorageError | null;
  onRetry?: () => void;
  onClearStorage?: () => void;
  onExportData?: () => void;
  onDismiss?: () => void;
}

export function StorageErrorHandler({
  error,
  onRetry,
  onClearStorage,
  onExportData,
  onDismiss
}: StorageErrorHandlerProps) {
  const { t } = useTranslation();
  const [isExpanded, setIsExpanded] = useState(false);
  const [storageInfo, setStorageInfo] = useState<{
    used: number;
    available: number;
    total: number;
  } | null>(null);

  useEffect(() => {
    if (error) {
      // Announce storage error to screen readers
      const announcement = getErrorAnnouncement(error.type);
      accessibilityService.announceToScreenReader(announcement, 'assertive');
      
      // Get storage information
      getStorageInfo();
    }
  }, [error]);

  const getStorageInfo = async () => {
    try {
      if ('storage' in navigator && 'estimate' in navigator.storage) {
        const estimate = await navigator.storage.estimate();
        setStorageInfo({
          used: estimate.usage || 0,
          available: (estimate.quota || 0) - (estimate.usage || 0),
          total: estimate.quota || 0
        });
      }
    } catch (err) {
      console.warn('Failed to get storage information:', err);
    }
  };

  const getErrorAnnouncement = (type: StorageError['type']): string => {
    switch (type) {
      case 'quota_exceeded':
        return t('storageError.announcements.quotaExceeded');
      case 'unavailable':
        return t('storageError.announcements.unavailable');
      case 'corruption':
        return t('storageError.announcements.corruption');
      case 'permission_denied':
        return t('storageError.announcements.permissionDenied');
      default:
        return t('storageError.announcements.generic');
    }
  };

  const getErrorTitle = (type: StorageError['type']): string => {
    switch (type) {
      case 'quota_exceeded':
        return t('storageError.titles.quotaExceeded');
      case 'unavailable':
        return t('storageError.titles.unavailable');
      case 'corruption':
        return t('storageError.titles.corruption');
      case 'permission_denied':
        return t('storageError.titles.permissionDenied');
      default:
        return t('storageError.titles.generic');
    }
  };

  const getErrorMessage = (type: StorageError['type']): string => {
    switch (type) {
      case 'quota_exceeded':
        return t('storageError.messages.quotaExceeded');
      case 'unavailable':
        return t('storageError.messages.unavailable');
      case 'corruption':
        return t('storageError.messages.corruption');
      case 'permission_denied':
        return t('storageError.messages.permissionDenied');
      default:
        return t('storageError.messages.generic');
    }
  };

  const getRecoveryOptions = (type: StorageError['type']) => {
    const options = [];

    switch (type) {
      case 'quota_exceeded':
        if (onExportData) {
          options.push(
            <button
              key="export"
              className="storage-action-btn primary-btn"
              onClick={onExportData}
            >
              {t('storageError.actions.exportData')}
            </button>
          );
        }
        if (onClearStorage) {
          options.push(
            <button
              key="clear"
              className="storage-action-btn secondary-btn"
              onClick={() => {
                if (window.confirm(t('storageError.confirmClearStorage'))) {
                  onClearStorage();
                }
              }}
            >
              {t('storageError.actions.clearStorage')}
            </button>
          );
        }
        break;

      case 'unavailable':
        if (onRetry) {
          options.push(
            <button
              key="retry"
              className="storage-action-btn primary-btn"
              onClick={onRetry}
            >
              {t('storageError.actions.retry')}
            </button>
          );
        }
        options.push(
          <button
            key="session"
            className="storage-action-btn secondary-btn"
            onClick={() => {
              // Switch to session storage mode
              sessionStorage.setItem('storage_mode', 'session');
              window.location.reload();
            }}
          >
            {t('storageError.actions.useSessionStorage')}
          </button>
        );
        break;

      case 'corruption':
        if (onExportData) {
          options.push(
            <button
              key="export"
              className="storage-action-btn primary-btn"
              onClick={onExportData}
            >
              {t('storageError.actions.exportRecoverableData')}
            </button>
          );
        }
        if (onClearStorage) {
          options.push(
            <button
              key="reset"
              className="storage-action-btn secondary-btn"
              onClick={() => {
                if (window.confirm(t('storageError.confirmResetStorage'))) {
                  onClearStorage();
                }
              }}
            >
              {t('storageError.actions.resetStorage')}
            </button>
          );
        }
        break;

      case 'permission_denied':
        options.push(
          <button
            key="instructions"
            className="storage-action-btn primary-btn"
            onClick={() => setIsExpanded(true)}
          >
            {t('storageError.actions.showInstructions')}
          </button>
        );
        break;
    }

    if (onDismiss) {
      options.push(
        <button
          key="dismiss"
          className="storage-action-btn tertiary-btn"
          onClick={onDismiss}
        >
          {t('storageError.actions.dismiss')}
        </button>
      );
    }

    return options;
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (!error) return null;

  return (
    <div 
      className="storage-error-handler"
      role="alert"
      aria-live="assertive"
      aria-labelledby="storage-error-title"
      aria-describedby="storage-error-message"
    >
      <div className="storage-error-content">
        <div className="storage-error-header">
          <div className="storage-error-icon" aria-hidden="true">
            {error.type === 'quota_exceeded' ? '💾' : 
             error.type === 'unavailable' ? '🚫' : 
             error.type === 'corruption' ? '⚠️' : '🔒'}
          </div>
          <div className="storage-error-text">
            <h3 id="storage-error-title">{getErrorTitle(error.type)}</h3>
            <p id="storage-error-message">{getErrorMessage(error.type)}</p>
          </div>
          <button
            className="storage-error-close"
            onClick={onDismiss}
            aria-label={t('common.close')}
            title={t('common.close')}
          >
            ×
          </button>
        </div>

        {storageInfo && error.type === 'quota_exceeded' && (
          <div className="storage-info">
            <h4>{t('storageError.storageUsage')}</h4>
            <div className="storage-bar">
              <div 
                className="storage-used"
                style={{ width: `${(storageInfo.used / storageInfo.total) * 100}%` }}
                aria-label={t('storageError.usageLabel', {
                  used: formatBytes(storageInfo.used),
                  total: formatBytes(storageInfo.total)
                })}
              />
            </div>
            <div className="storage-details">
              <span>{t('storageError.used')}: {formatBytes(storageInfo.used)}</span>
              <span>{t('storageError.available')}: {formatBytes(storageInfo.available)}</span>
              <span>{t('storageError.total')}: {formatBytes(storageInfo.total)}</span>
            </div>
          </div>
        )}

        <div className="storage-error-actions">
          {getRecoveryOptions(error.type)}
        </div>

        {isExpanded && error.type === 'permission_denied' && (
          <div className="storage-instructions">
            <h4>{t('storageError.instructions.title')}</h4>
            <ol>
              <li>{t('storageError.instructions.step1')}</li>
              <li>{t('storageError.instructions.step2')}</li>
              <li>{t('storageError.instructions.step3')}</li>
              <li>{t('storageError.instructions.step4')}</li>
            </ol>
          </div>
        )}

        {error.context && (
          <details className="storage-error-details">
            <summary>{t('storageError.technicalDetails')}</summary>
            <div className="storage-error-technical">
              <p><strong>{t('storageError.errorType')}:</strong> {error.type}</p>
              <p><strong>{t('storageError.context')}:</strong> {error.context}</p>
              <p><strong>{t('storageError.timestamp')}:</strong> {error.timestamp.toLocaleString()}</p>
              <p><strong>{t('storageError.message')}:</strong> {error.message}</p>
            </div>
          </details>
        )}
      </div>
    </div>
  );
}

// Hook for handling storage errors
export function useStorageErrorHandler() {
  const [storageError, setStorageError] = useState<StorageError | null>(null);

  const handleStorageError = (
    type: StorageError['type'],
    message: string,
    context?: string
  ) => {
    const error: StorageError = {
      type,
      message,
      timestamp: new Date(),
      context
    };

    setStorageError(error);

    // Log storage error
    console.error('Storage error:', error);

    // Store storage error for debugging
    try {
      const existingStorageErrors = JSON.parse(
        sessionStorage.getItem('storage_errors') || '[]'
      );
      existingStorageErrors.push(error);
      const recentErrors = existingStorageErrors.slice(-5);
      sessionStorage.setItem('storage_errors', JSON.stringify(recentErrors));
    } catch (err) {
      console.warn('Failed to log storage error:', err);
    }
  };

  const clearStorageError = () => {
    setStorageError(null);
  };

  const exportData = () => {
    try {
      const allData = {};
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key) {
          allData[key] = localStorage.getItem(key);
        }
      }

      const dataStr = JSON.stringify(allData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `form-builder-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      return true;
    } catch (error) {
      console.error('Failed to export data:', error);
      return false;
    }
  };

  const clearStorage = () => {
    try {
      localStorage.clear();
      sessionStorage.clear();
      return true;
    } catch (error) {
      console.error('Failed to clear storage:', error);
      return false;
    }
  };

  return {
    storageError,
    handleStorageError,
    clearStorageError,
    exportData,
    clearStorage
  };
}