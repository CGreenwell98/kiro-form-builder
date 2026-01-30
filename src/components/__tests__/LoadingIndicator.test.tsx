import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { LoadingIndicator, LoadingOverlay, ProgressBar, InlineLoading } from '../LoadingIndicator';

// Mock react-i18next
jest.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string) => key,
  }),
}));

describe('LoadingIndicator Component', () => {
  it('renders spinner variant by default', () => {
    render(<LoadingIndicator />);
    
    const indicator = screen.getByRole('status');
    expect(indicator).toHaveClass('loading-indicator-spinner');
    expect(indicator.querySelector('.loading-spinner')).toBeInTheDocument();
  });

  it('renders dots variant', () => {
    render(<LoadingIndicator variant="dots" />);
    
    const indicator = screen.getByRole('status');
    expect(indicator).toHaveClass('loading-indicator-dots');
    expect(indicator.querySelector('.loading-dots')).toBeInTheDocument();
  });

  it('renders pulse variant', () => {
    render(<LoadingIndicator variant="pulse" />);
    
    const indicator = screen.getByRole('status');
    expect(indicator).toHaveClass('loading-indicator-pulse');
    expect(indicator.querySelector('.loading-pulse')).toBeInTheDocument();
  });

  it('renders skeleton variant', () => {
    render(<LoadingIndicator variant="skeleton" />);
    
    const indicator = screen.getByRole('status');
    expect(indicator).toHaveClass('loading-indicator-skeleton');
    expect(indicator.querySelector('.loading-skeleton')).toBeInTheDocument();
  });

  it('displays custom message', () => {
    render(<LoadingIndicator message="Loading data..." />);
    
    expect(screen.getByText('Loading data...')).toBeInTheDocument();
  });

  it('shows progress bar when progress is provided', () => {
    render(<LoadingIndicator progress={50} />);
    
    const progressBar = screen.getByRole('status').querySelector('.loading-progress-bar');
    expect(progressBar).toBeInTheDocument();
    
    const progressFill = progressBar?.querySelector('.loading-progress-fill') as HTMLElement;
    expect(progressFill?.style.width).toBe('50%');
  });

  it('applies size classes correctly', () => {
    const { rerender } = render(<LoadingIndicator size="small" />);
    expect(screen.getByRole('status')).toHaveClass('loading-indicator-small');
    
    rerender(<LoadingIndicator size="large" />);
    expect(screen.getByRole('status')).toHaveClass('loading-indicator-large');
  });

  it('applies inline class when inline prop is true', () => {
    render(<LoadingIndicator inline />);
    
    expect(screen.getByRole('status')).toHaveClass('loading-indicator-inline');
  });

  it('applies overlay class when overlay prop is true', () => {
    render(<LoadingIndicator overlay />);
    
    expect(screen.getByRole('status')).toHaveClass('loading-indicator-overlay');
  });

  it('has correct accessibility attributes', () => {
    render(<LoadingIndicator message="Loading..." />);
    
    const indicator = screen.getByRole('status');
    expect(indicator).toHaveAttribute('aria-live', 'polite');
    expect(indicator).toHaveAttribute('aria-label', 'Loading...');
  });
});

describe('LoadingOverlay Component', () => {
  it('renders nothing when not visible', () => {
    const { container } = render(<LoadingOverlay isVisible={false} />);
    
    expect(container.firstChild).toBeNull();
  });

  it('renders overlay when visible', () => {
    render(<LoadingOverlay isVisible={true} message="Processing..." />);
    
    const overlay = screen.getByRole('dialog');
    expect(overlay).toHaveClass('loading-overlay');
    expect(overlay).toHaveAttribute('aria-modal', 'true');
    expect(screen.getByText('Processing...')).toBeInTheDocument();
  });

  it('shows cancel button when onCancel is provided', () => {
    const mockCancel = jest.fn();
    render(<LoadingOverlay isVisible={true} onCancel={mockCancel} />);
    
    const cancelButton = screen.getByText('common.cancel');
    expect(cancelButton).toBeInTheDocument();
    
    fireEvent.click(cancelButton);
    expect(mockCancel).toHaveBeenCalled();
  });

  it('shows progress when provided', () => {
    render(<LoadingOverlay isVisible={true} progress={75} />);
    
    const progressBar = screen.getByRole('dialog').querySelector('.loading-progress-bar');
    expect(progressBar).toBeInTheDocument();
  });
});

describe('ProgressBar Component', () => {
  it('renders progress bar with correct width', () => {
    render(<ProgressBar progress={60} />);
    
    const progressFill = screen.getByRole('progressbar').querySelector('.progress-bar-fill') as HTMLElement;
    expect(progressFill?.style.width).toBe('60%');
  });

  it('clamps progress to 0-100 range', () => {
    const { rerender } = render(<ProgressBar progress={-10} />);
    let progressFill = screen.getByRole('progressbar').querySelector('.progress-bar-fill') as HTMLElement;
    expect(progressFill?.style.width).toBe('0%');
    
    rerender(<ProgressBar progress={150} />);
    progressFill = screen.getByRole('progressbar').querySelector('.progress-bar-fill') as HTMLElement;
    expect(progressFill?.style.width).toBe('100%');
  });

  it('shows percentage when showPercentage is true', () => {
    render(<ProgressBar progress={45} showPercentage={true} />);
    
    expect(screen.getByText('45%')).toBeInTheDocument();
  });

  it('hides percentage when showPercentage is false', () => {
    render(<ProgressBar progress={45} showPercentage={false} />);
    
    expect(screen.queryByText('45%')).not.toBeInTheDocument();
  });

  it('displays custom message', () => {
    render(<ProgressBar progress={30} message="Uploading files..." />);
    
    expect(screen.getByText('Uploading files...')).toBeInTheDocument();
  });

  it('applies variant classes correctly', () => {
    const { rerender } = render(<ProgressBar progress={50} variant="success" />);
    expect(screen.getByRole('progressbar')).toHaveClass('progress-bar-success');
    
    rerender(<ProgressBar progress={50} variant="error" />);
    expect(screen.getByRole('progressbar')).toHaveClass('progress-bar-error');
  });

  it('has correct accessibility attributes', () => {
    render(<ProgressBar progress={75} message="Loading..." />);
    
    const progressBar = screen.getByRole('progressbar');
    expect(progressBar).toHaveAttribute('aria-valuenow', '75');
    expect(progressBar).toHaveAttribute('aria-valuemin', '0');
    expect(progressBar).toHaveAttribute('aria-valuemax', '100');
    expect(progressBar).toHaveAttribute('aria-label', 'Loading...');
  });
});

describe('InlineLoading Component', () => {
  it('shows loading indicator when isLoading is true', () => {
    render(
      <InlineLoading isLoading={true} loadingText="Loading...">
        <div>Content</div>
      </InlineLoading>
    );
    
    expect(screen.getByRole('status')).toBeInTheDocument();
    expect(screen.getByText('Loading...')).toBeInTheDocument();
    expect(screen.queryByText('Content')).not.toBeInTheDocument();
  });

  it('shows children when isLoading is false', () => {
    render(
      <InlineLoading isLoading={false}>
        <div>Content</div>
      </InlineLoading>
    );
    
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByText('Content')).toBeInTheDocument();
  });

  it('applies correct size and variant to loading indicator', () => {
    render(
      <InlineLoading isLoading={true} size="large" variant="dots">
        <div>Content</div>
      </InlineLoading>
    );
    
    const indicator = screen.getByRole('status');
    expect(indicator).toHaveClass('loading-indicator-large');
    expect(indicator).toHaveClass('loading-indicator-dots');
  });
});