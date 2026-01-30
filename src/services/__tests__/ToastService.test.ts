import { ToastService } from '../ToastService';

describe('ToastService', () => {
  let toastService: ToastService;

  beforeEach(() => {
    // Get a fresh instance for each test
    toastService = ToastService.getInstance();
    // Clear any existing toasts
    toastService.dismissAll();
  });

  afterEach(() => {
    toastService.dismissAll();
  });

  describe('Singleton Pattern', () => {
    it('returns the same instance', () => {
      const instance1 = ToastService.getInstance();
      const instance2 = ToastService.getInstance();
      expect(instance1).toBe(instance2);
    });
  });

  describe('Basic Toast Operations', () => {
    it('creates a success toast', () => {
      const id = toastService.success('Success!', 'Operation completed');
      const toasts = toastService.getToasts();
      
      expect(toasts).toHaveLength(1);
      expect(toasts[0].id).toBe(id);
      expect(toasts[0].type).toBe('success');
      expect(toasts[0].title).toBe('Success!');
      expect(toasts[0].message).toBe('Operation completed');
    });

    it('creates an error toast', () => {
      const id = toastService.error('Error!', 'Something went wrong');
      const toasts = toastService.getToasts();
      
      expect(toasts).toHaveLength(1);
      expect(toasts[0].id).toBe(id);
      expect(toasts[0].type).toBe('error');
      expect(toasts[0].title).toBe('Error!');
      expect(toasts[0].message).toBe('Something went wrong');
      expect(toasts[0].duration).toBe(0); // Errors don't auto-dismiss
    });

    it('creates a warning toast', () => {
      const id = toastService.warning('Warning!', 'Please be careful');
      const toasts = toastService.getToasts();
      
      expect(toasts).toHaveLength(1);
      expect(toasts[0].type).toBe('warning');
      expect(toasts[0].title).toBe('Warning!');
    });

    it('creates an info toast', () => {
      const id = toastService.info('Info', 'Just so you know');
      const toasts = toastService.getToasts();
      
      expect(toasts).toHaveLength(1);
      expect(toasts[0].type).toBe('info');
      expect(toasts[0].title).toBe('Info');
    });

    it('creates a loading toast', () => {
      const id = toastService.loading('Loading...', 'Please wait');
      const toasts = toastService.getToasts();
      
      expect(toasts).toHaveLength(1);
      expect(toasts[0].type).toBe('info');
      expect(toasts[0].title).toBe('Loading...');
      expect(toasts[0].duration).toBe(0); // Loading toasts don't auto-dismiss
    });
  });

  describe('Toast Management', () => {
    it('dismisses a specific toast', () => {
      const id1 = toastService.success('Toast 1');
      const id2 = toastService.success('Toast 2');
      
      expect(toastService.getToasts()).toHaveLength(2);
      
      toastService.dismiss(id1);
      const remainingToasts = toastService.getToasts();
      
      expect(remainingToasts).toHaveLength(1);
      expect(remainingToasts[0].id).toBe(id2);
    });

    it('dismisses all toasts', () => {
      toastService.success('Toast 1');
      toastService.error('Toast 2');
      toastService.warning('Toast 3');
      
      expect(toastService.getToasts()).toHaveLength(3);
      
      toastService.dismissAll();
      
      expect(toastService.getToasts()).toHaveLength(0);
    });

    it('dismisses toasts by type', () => {
      toastService.success('Success toast');
      toastService.error('Error toast');
      toastService.warning('Warning toast');
      
      expect(toastService.getToasts()).toHaveLength(3);
      
      toastService.dismissByType('error');
      const remainingToasts = toastService.getToasts();
      
      expect(remainingToasts).toHaveLength(2);
      expect(remainingToasts.find(t => t.type === 'error')).toBeUndefined();
    });

    it('updates an existing toast', () => {
      const id = toastService.info('Original title', 'Original message');
      
      toastService.update(id, {
        type: 'success',
        title: 'Updated title',
        message: 'Updated message',
      });
      
      const toasts = toastService.getToasts();
      expect(toasts).toHaveLength(1);
      expect(toasts[0].type).toBe('success');
      expect(toasts[0].title).toBe('Updated title');
      expect(toasts[0].message).toBe('Updated message');
    });
  });

  describe('Storage Operations', () => {
    it('shows storage operation loading toast', () => {
      const id = toastService.showStorageOperation('save', 'loading', 'Saving form...');
      const toasts = toastService.getToasts();
      
      expect(toasts).toHaveLength(1);
      expect(toasts[0].type).toBe('info');
      expect(toasts[0].title).toBe('Saving...');
      expect(toasts[0].message).toBe('Saving form...');
    });

    it('shows storage operation success toast', () => {
      const id = toastService.showStorageOperation('save', 'success', 'Form saved!');
      const toasts = toastService.getToasts();
      
      expect(toasts).toHaveLength(1);
      expect(toasts[0].type).toBe('success');
      expect(toasts[0].title).toBe('Successfully saved');
      expect(toasts[0].message).toBe('Form saved!');
    });

    it('shows storage operation error toast', () => {
      const id = toastService.showStorageOperation('delete', 'error', 'Failed to delete');
      const toasts = toastService.getToasts();
      
      expect(toasts).toHaveLength(1);
      expect(toasts[0].type).toBe('error');
      expect(toasts[0].title).toBe('Failed to delete');
      expect(toasts[0].message).toBe('Failed to delete');
    });
  });

  describe('Progress Toasts', () => {
    it('creates a progress toast', () => {
      const id = toastService.showProgress('Processing...', 25);
      const toasts = toastService.getToasts();
      
      expect(toasts).toHaveLength(1);
      expect(toasts[0].title).toBe('Processing...');
      expect(toasts[0].message).toBe('25% complete');
      expect(toasts[0].duration).toBe(0);
    });

    it('updates progress toast', () => {
      const id = toastService.showProgress('Processing...', 0);
      
      toastService.updateProgress(id, 50, 'Halfway there');
      const toasts = toastService.getToasts();
      
      expect(toasts[0].message).toBe('Halfway there');
    });

    it('auto-completes progress toast at 100%', (done) => {
      const id = toastService.showProgress('Processing...', 0);
      
      toastService.updateProgress(id, 100);
      
      // Should update to success after a delay
      setTimeout(() => {
        const toasts = toastService.getToasts();
        expect(toasts[0].type).toBe('success');
        expect(toasts[0].title).toBe('Complete');
        done();
      }, 600);
    });
  });

  describe('Subscription System', () => {
    it('notifies subscribers of toast changes', () => {
      const mockListener = jest.fn();
      const unsubscribe = toastService.subscribe(mockListener);
      
      toastService.success('Test toast');
      
      expect(mockListener).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({
            type: 'success',
            title: 'Test toast',
          }),
        ])
      );
      
      unsubscribe();
    });

    it('unsubscribes listeners correctly', () => {
      const mockListener = jest.fn();
      const unsubscribe = toastService.subscribe(mockListener);
      
      unsubscribe();
      toastService.success('Test toast');
      
      expect(mockListener).not.toHaveBeenCalled();
    });

    it('handles listener errors gracefully', () => {
      const errorListener = jest.fn(() => {
        throw new Error('Listener error');
      });
      const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation();
      
      toastService.subscribe(errorListener);
      toastService.success('Test toast');
      
      expect(consoleErrorSpy).toHaveBeenCalledWith('Error in toast listener:', expect.any(Error));
      
      consoleErrorSpy.mockRestore();
    });
  });

  describe('Default Durations', () => {
    it('sets correct default durations for different toast types', () => {
      const successId = toastService.success('Success');
      const infoId = toastService.info('Info');
      const warningId = toastService.warning('Warning');
      const errorId = toastService.error('Error');
      
      const toasts = toastService.getToasts();
      
      const successToast = toasts.find(t => t.id === successId);
      const infoToast = toasts.find(t => t.id === infoId);
      const warningToast = toasts.find(t => t.id === warningId);
      const errorToast = toasts.find(t => t.id === errorId);
      
      expect(successToast?.duration).toBe(4000);
      expect(infoToast?.duration).toBe(5000);
      expect(warningToast?.duration).toBe(6000);
      expect(errorToast?.duration).toBe(0); // Errors don't auto-dismiss
    });
  });
});