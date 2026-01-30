import { useTranslation } from 'react-i18next';
import './LoadingIndicator.css';

export type LoadingSize = 'small' | 'medium' | 'large';
export type LoadingVariant = 'spinner' | 'dots' | 'pulse' | 'skeleton';

interface LoadingIndicatorProps {
  size?: LoadingSize;
  variant?: LoadingVariant;
  message?: string;
  progress?: number;
  className?: string;
  inline?: boolean;
  overlay?: boolean;
}

export function LoadingIndicator({
  size = 'medium',
  variant = 'spinner',
  message,
  progress,
  className = '',
  inline = false,
  overlay = false,
}: LoadingIndicatorProps) {
  const { t } = useTranslation();

  const renderSpinner = () => (
    <div className={`loading-spinner loading-spinner-${size}`} aria-hidden="true">
      <div className="loading-spinner-circle"></div>
    </div>
  );

  const renderDots = () => (
    <div className={`loading-dots loading-dots-${size}`} aria-hidden="true">
      <div className="loading-dot"></div>
      <div className="loading-dot"></div>
      <div className="loading-dot"></div>
    </div>
  );

  const renderPulse = () => (
    <div className={`loading-pulse loading-pulse-${size}`} aria-hidden="true">
      <div className="loading-pulse-circle"></div>
    </div>
  );

  const renderSkeleton = () => (
    <div className={`loading-skeleton loading-skeleton-${size}`} aria-hidden="true">
      <div className="loading-skeleton-line"></div>
      <div className="loading-skeleton-line loading-skeleton-line-short"></div>
      <div className="loading-skeleton-line loading-skeleton-line-medium"></div>
    </div>
  );

  const renderIndicator = () => {
    switch (variant) {
      case 'dots':
        return renderDots();
      case 'pulse':
        return renderPulse();
      case 'skeleton':
        return renderSkeleton();
      case 'spinner':
      default:
        return renderSpinner();
    }
  };

  const containerClasses = [
    'loading-indicator',
    `loading-indicator-${size}`,
    `loading-indicator-${variant}`,
    inline ? 'loading-indicator-inline' : '',
    overlay ? 'loading-indicator-overlay' : '',
    className,
  ].filter(Boolean).join(' ');

  return (
    <div 
      className={containerClasses}
      role="status"
      aria-live="polite"
      aria-label={message || t('common.loading')}
    >
      {overlay && <div className="loading-overlay-backdrop" />}
      
      <div className="loading-indicator-content">
        {renderIndicator()}
        
        {message && (
          <div className="loading-message">
            {message}
          </div>
        )}
        
        {typeof progress === 'number' && (
          <div className="loading-progress">
            <div className="loading-progress-bar">
              <div 
                className="loading-progress-fill"
                style={{ width: `${Math.max(0, Math.min(100, progress))}%` }}
              />
            </div>
            <div className="loading-progress-text">
              {Math.round(progress)}%
            </div>
          </div>
        )}
      </div>
      
      <span className="visually-hidden">
        {message || t('common.loading')}
        {typeof progress === 'number' && `, ${Math.round(progress)}% complete`}
      </span>
    </div>
  );
}

interface LoadingOverlayProps {
  isVisible: boolean;
  message?: string;
  progress?: number;
  variant?: LoadingVariant;
  onCancel?: () => void;
}

export function LoadingOverlay({
  isVisible,
  message,
  progress,
  variant = 'spinner',
  onCancel,
}: LoadingOverlayProps) {
  const { t } = useTranslation();

  if (!isVisible) {
    return null;
  }

  return (
    <div 
      className="loading-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loading-overlay-message"
      aria-describedby={typeof progress === 'number' ? 'loading-overlay-progress' : undefined}
    >
      <div className="loading-overlay-backdrop" />
      
      <div className="loading-overlay-content">
        <LoadingIndicator
          size="large"
          variant={variant}
          message={message}
          progress={progress}
        />
        
        {onCancel && (
          <button
            className="loading-overlay-cancel"
            onClick={onCancel}
            aria-label={t('common.cancel')}
          >
            {t('common.cancel')}
          </button>
        )}
      </div>
    </div>
  );
}

interface ProgressBarProps {
  progress: number;
  message?: string;
  showPercentage?: boolean;
  variant?: 'default' | 'success' | 'warning' | 'error';
  size?: 'small' | 'medium' | 'large';
  className?: string;
}

export function ProgressBar({
  progress,
  message,
  showPercentage = true,
  variant = 'default',
  size = 'medium',
  className = '',
}: ProgressBarProps) {
  const normalizedProgress = Math.max(0, Math.min(100, progress));
  
  const containerClasses = [
    'progress-bar-container',
    `progress-bar-${variant}`,
    `progress-bar-${size}`,
    className,
  ].filter(Boolean).join(' ');

  return (
    <div 
      className={containerClasses}
      role="progressbar"
      aria-valuenow={normalizedProgress}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={message}
    >
      {message && (
        <div className="progress-bar-message">
          {message}
        </div>
      )}
      
      <div className="progress-bar-track">
        <div 
          className="progress-bar-fill"
          style={{ width: `${normalizedProgress}%` }}
        />
      </div>
      
      {showPercentage && (
        <div className="progress-bar-percentage">
          {Math.round(normalizedProgress)}%
        </div>
      )}
    </div>
  );
}

interface InlineLoadingProps {
  isLoading: boolean;
  children: React.ReactNode;
  loadingText?: string;
  size?: LoadingSize;
  variant?: LoadingVariant;
}

export function InlineLoading({
  isLoading,
  children,
  loadingText,
  size = 'small',
  variant = 'spinner',
}: InlineLoadingProps) {
  if (isLoading) {
    return (
      <LoadingIndicator
        size={size}
        variant={variant}
        message={loadingText}
        inline
      />
    );
  }

  return <>{children}</>;
}