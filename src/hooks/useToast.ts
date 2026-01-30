import { useState, useEffect } from 'react';
import { ToastMessage } from '../components/Toast';
import { toastService } from '../services/ToastService';

export function useToast() {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    // Subscribe to toast updates
    const unsubscribe = toastService.subscribe(setToasts);
    
    return unsubscribe;
  }, []);

  const dismiss = (id: string) => {
    toastService.dismiss(id);
  };

  const dismissAll = () => {
    toastService.dismissAll();
  };

  return {
    toasts,
    dismiss,
    dismissAll,
    // Expose toast service methods for convenience
    success: toastService.success.bind(toastService),
    error: toastService.error.bind(toastService),
    warning: toastService.warning.bind(toastService),
    info: toastService.info.bind(toastService),
    loading: toastService.loading.bind(toastService),
    showStorageOperation: toastService.showStorageOperation.bind(toastService),
    showProgress: toastService.showProgress.bind(toastService),
    updateProgress: toastService.updateProgress.bind(toastService),
    update: toastService.update.bind(toastService),
  };
}