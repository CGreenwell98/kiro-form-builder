import { ToastMessage, ToastType } from '../components/Toast';

type ToastListener = (toasts: ToastMessage[]) => void;

export class ToastService {
  private static instance: ToastService;
  private toasts: ToastMessage[] = [];
  private listeners: ToastListener[] = [];
  private idCounter = 0;

  private constructor() {}

  static getInstance(): ToastService {
    if (!ToastService.instance) {
      ToastService.instance = new ToastService();
    }
    return ToastService.instance;
  }

  /**
   * Subscribe to toast updates
   */
  subscribe(listener: ToastListener): () => void {
    this.listeners.push(listener);
    
    // Return unsubscribe function
    return () => {
      this.listeners = this.listeners.filter(l => l !== listener);
    };
  }

  /**
   * Get current toasts
   */
  getToasts(): ToastMessage[] {
    return [...this.toasts];
  }

  /**
   * Add a new toast
   */
  show(options: {
    type: ToastType;
    title: string;
    message?: string;
    duration?: number;
    action?: {
      label: string;
      onClick: () => void;
    };
  }): string {
    const id = `toast-${++this.idCounter}-${Date.now()}`;
    
    const toast: ToastMessage = {
      id,
      type: options.type,
      title: options.title,
      message: options.message,
      duration: options.duration ?? this.getDefaultDuration(options.type),
      action: options.action,
    };

    this.toasts.push(toast);
    this.notifyListeners();

    return id;
  }

  /**
   * Show success toast
   */
  success(title: string, message?: string, duration?: number): string {
    return this.show({
      type: 'success',
      title,
      message,
      duration,
    });
  }

  /**
   * Show error toast
   */
  error(title: string, message?: string, duration?: number): string {
    return this.show({
      type: 'error',
      title,
      message,
      duration: duration ?? 0, // Errors don't auto-dismiss by default
    });
  }

  /**
   * Show warning toast
   */
  warning(title: string, message?: string, duration?: number): string {
    return this.show({
      type: 'warning',
      title,
      message,
      duration,
    });
  }

  /**
   * Show info toast
   */
  info(title: string, message?: string, duration?: number): string {
    return this.show({
      type: 'info',
      title,
      message,
      duration,
    });
  }

  /**
   * Show loading toast with progress
   */
  loading(title: string, message?: string): string {
    return this.show({
      type: 'info',
      title,
      message,
      duration: 0, // Loading toasts don't auto-dismiss
    });
  }

  /**
   * Update an existing toast
   */
  update(id: string, updates: Partial<Omit<ToastMessage, 'id'>>): void {
    const index = this.toasts.findIndex(toast => toast.id === id);
    if (index >= 0) {
      this.toasts[index] = { ...this.toasts[index], ...updates };
      this.notifyListeners();
    }
  }

  /**
   * Dismiss a specific toast
   */
  dismiss(id: string): void {
    this.toasts = this.toasts.filter(toast => toast.id !== id);
    this.notifyListeners();
  }

  /**
   * Dismiss all toasts
   */
  dismissAll(): void {
    this.toasts = [];
    this.notifyListeners();
  }

  /**
   * Dismiss all toasts of a specific type
   */
  dismissByType(type: ToastType): void {
    this.toasts = this.toasts.filter(toast => toast.type !== type);
    this.notifyListeners();
  }

  /**
   * Show a toast for storage operations
   */
  showStorageOperation(operation: 'save' | 'load' | 'delete' | 'export', status: 'loading' | 'success' | 'error', details?: string): string {
    const operationLabels = {
      save: 'Saving',
      load: 'Loading',
      delete: 'Deleting',
      export: 'Exporting',
    };

    const operationPastTense = {
      save: 'saved',
      load: 'loaded',
      delete: 'deleted',
      export: 'exported',
    };

    switch (status) {
      case 'loading':
        return this.loading(
          `${operationLabels[operation]}...`,
          details || `${operationLabels[operation]} your form`
        );
      
      case 'success':
        return this.success(
          `Successfully ${operationPastTense[operation]}`,
          details || `Your form has been ${operationPastTense[operation]} successfully`
        );
      
      case 'error':
        return this.error(
          `Failed to ${operation}`,
          details || `An error occurred while ${operationLabels[operation].toLowerCase()} your form`
        );
      
      default:
        return '';
    }
  }

  /**
   * Show a progress toast that can be updated
   */
  showProgress(title: string, progress: number = 0): string {
    const id = this.show({
      type: 'info',
      title,
      message: `${Math.round(progress)}% complete`,
      duration: 0,
    });

    return id;
  }

  /**
   * Update progress toast
   */
  updateProgress(id: string, progress: number, message?: string): void {
    this.update(id, {
      message: message || `${Math.round(progress)}% complete`,
    });

    // Auto-dismiss when complete
    if (progress >= 100) {
      setTimeout(() => {
        this.update(id, {
          type: 'success',
          title: 'Complete',
          message: 'Operation completed successfully',
          duration: 3000,
        });
      }, 500);
    }
  }

  private getDefaultDuration(type: ToastType): number {
    switch (type) {
      case 'success':
        return 4000;
      case 'info':
        return 5000;
      case 'warning':
        return 6000;
      case 'error':
        return 0; // Errors don't auto-dismiss
      default:
        return 5000;
    }
  }

  private notifyListeners(): void {
    this.listeners.forEach(listener => {
      try {
        listener([...this.toasts]);
      } catch (error) {
        console.error('Error in toast listener:', error);
      }
    });
  }
}

// Export singleton instance
export const toastService = ToastService.getInstance();