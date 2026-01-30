import { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppDispatch, useAppSelector } from '../store';
import { 
  loadForms, 
  createForm, 
  deleteForm, 
  duplicateForm 
} from '../store/slices/formsSlice';
import { 
  showConfirmationDialog, 
  hideConfirmationDialog,
  showToast 
} from '../store/slices/uiSlice';
import { 
  selectAllForms, 
  selectFormsLoading, 
  selectFormsError 
} from '../store/selectors';
import { FormListItem } from '../types';
import { accessibilityService, a11yUtils } from '../services/AccessibilityService';
import { LoadingIndicator } from './LoadingIndicator';
import { ConfirmationDialog } from './ConfirmationDialog';
import './FormListPage.css';

interface FormListPageProps {
  onCreateForm: () => void;
  onEditForm: (formId: string) => void;
}

export function FormListPage({ onCreateForm, onEditForm }: FormListPageProps) {
  const { t } = useTranslation();
  const dispatch = useAppDispatch();
  
  // Redux state
  const forms = useAppSelector(selectAllForms);
  const loading = useAppSelector(selectFormsLoading);
  const error = useAppSelector(selectFormsError);
  
  // Local state for UI
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedFilters, setSelectedFilters] = useState<string[]>([]);
  const [sortBy, setSortBy] = useState<'name' | 'date' | 'modified'>('modified');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [operationLoading, setOperationLoading] = useState<{ [key: string]: boolean }>({});
  
  // Confirmation dialog state
  const [confirmationDialog, setConfirmationDialog] = useState<{
    isOpen: boolean;
    formId: string;
    formName: string;
  }>({
    isOpen: false,
    formId: '',
    formName: '',
  });
  const mainContentRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const pageId = useRef(a11yUtils.generateId('form-list-page'));

  useEffect(() => {
    dispatch(loadForms());
  }, [dispatch]);

  const loadFormsData = async () => {
    dispatch(loadForms());
  };

  const handleDeleteForm = (formId: string, formName: string) => {
    // Show confirmation dialog instead of browser confirm
    setConfirmationDialog({
      isOpen: true,
      formId,
      formName,
    });
  };

  const handleConfirmDelete = async () => {
    const { formId, formName } = confirmationDialog;
    
    // Close dialog first
    setConfirmationDialog({
      isOpen: false,
      formId: '',
      formName: '',
    });

    try {
      setOperationLoading(prev => ({ ...prev, [formId]: true }));
      
      // Dispatch Redux action to delete form
      await dispatch(deleteForm(formId)).unwrap();
      
      // Show success toast
      dispatch(showToast({
        message: `"${formName}" has been deleted successfully`,
        type: 'success',
        duration: 4000,
      }));
      
      // Announce successful deletion
      accessibilityService.announceToScreenReader(
        t('formList.accessibility.formDeleted', { name: formName }),
        'polite'
      );
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : t('common.error');
      console.error('Failed to delete form:', err);
      
      // Show error toast
      dispatch(showToast({
        message: `Failed to delete "${formName}": ${errorMessage}`,
        type: 'error',
        duration: 5000,
      }));
      
      // Announce deletion error
      accessibilityService.announceToScreenReader(
        t('formList.accessibility.deleteError'),
        'assertive'
      );
    } finally {
      setOperationLoading(prev => ({ ...prev, [formId]: false }));
    }
  };

  const handleCancelDelete = () => {
    setConfirmationDialog({
      isOpen: false,
      formId: '',
      formName: '',
    });
  };

  const handleDuplicateForm = async (formId: string) => {
    try {
      setOperationLoading(prev => ({ ...prev, [`duplicate-${formId}`]: true }));
      
      // Dispatch Redux action to duplicate form
      const duplicatedForm = await dispatch(duplicateForm(formId)).unwrap();
      
      // Show success toast
      dispatch(showToast({
        message: `"${duplicatedForm.name}" has been created successfully`,
        type: 'success',
        duration: 4000,
      }));
      
      // Announce successful duplication
      accessibilityService.announceToScreenReader(
        t('formList.accessibility.formDuplicated'),
        'polite'
      );
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : t('common.error');
      console.error('Failed to duplicate form:', err);
      
      // Show error toast
      dispatch(showToast({
        message: `Failed to duplicate form: ${errorMessage}`,
        type: 'error',
        duration: 5000,
      }));
      
      // Announce duplication error
      accessibilityService.announceToScreenReader(
        t('formList.accessibility.duplicateError'),
        'assertive'
      );
    } finally {
      setOperationLoading(prev => ({ ...prev, [`duplicate-${formId}`]: false }));
    }
  };

  const filteredAndSortedForms = forms
    .filter(form => {
      // Search filter
      const matchesSearch = form.name.toLowerCase().includes(searchQuery.toLowerCase());
      
      // Status filter
      const matchesFilter = selectedFilters.length === 0 || selectedFilters.includes(form.status);
      
      return matchesSearch && matchesFilter;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'name':
          return a.name.localeCompare(b.name);
        case 'date':
          return b.createdAt.getTime() - a.createdAt.getTime();
        case 'modified':
        default:
          return b.updatedAt.getTime() - a.updatedAt.getTime();
      }
    });

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(date);
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'published':
        return 'status-badge status-published';
      case 'archived':
        return 'status-badge status-archived';
      case 'draft':
      default:
        return 'status-badge status-draft';
    }
  };

  if (loading) {
    return (
      <div className="form-list-page">
        <div className="loading-state">
          <div className="loading-spinner" aria-label={t('common.loading')}></div>
          <p>{t('common.loading')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="form-list-page">
      {/* Skip Link */}
      <a 
        href="#main-content" 
        className="skip-link"
        onClick={(e) => {
          e.preventDefault();
          if (mainContentRef.current) {
            mainContentRef.current.focus();
            mainContentRef.current.scrollIntoView({ behavior: 'smooth' });
          }
        }}
      >
        {t('formList.accessibility.skipToMain')}
      </a>

      <header className="form-list-header" role="banner">
        <div className="header-content">
          <h1 id={`${pageId.current}-title`}>{t('formList.title')}</h1>
          <button 
            className="create-form-btn primary-btn"
            onClick={onCreateForm}
            aria-describedby={`${pageId.current}-create-help`}
          >
            {t('formList.createForm')}
          </button>
          <div id={`${pageId.current}-create-help`} className="visually-hidden">
            {t('formList.accessibility.createFormHelp')}
          </div>
        </div>
        
        <div className="form-list-controls" role="search" aria-labelledby={`${pageId.current}-controls-heading`}>
          <h2 id={`${pageId.current}-controls-heading`} className="visually-hidden">
            {t('formList.accessibility.searchAndFilter')}
          </h2>
          
          <div className="search-container">
            <label htmlFor={`${pageId.current}-search`} className="visually-hidden">
              {t('formList.accessibility.searchForms')}
            </label>
            <input
              ref={searchInputRef}
              id={`${pageId.current}-search`}
              type="search"
              className="search-input"
              placeholder={t('formList.searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-describedby={`${pageId.current}-search-help`}
            />
            <div id={`${pageId.current}-search-help`} className="visually-hidden">
              {t('formList.accessibility.searchHelp')}
            </div>
          </div>
          
          <div className="filter-controls">
            <label htmlFor={`${pageId.current}-sort`} className="visually-hidden">
              {t('formList.accessibility.sortBy')}
            </label>
            <select
              id={`${pageId.current}-sort`}
              className="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'name' | 'date' | 'modified')}
              aria-describedby={`${pageId.current}-sort-help`}
            >
              <option value="modified">{t('formList.lastModified')}</option>
              <option value="date">{t('formList.created')}</option>
              <option value="name">{t('formList.name')}</option>
            </select>
            <div id={`${pageId.current}-sort-help`} className="visually-hidden">
              {t('formList.accessibility.sortHelp')}
            </div>
            
            <fieldset className="status-filters">
              <legend className="visually-hidden">{t('formList.accessibility.filterByStatus')}</legend>
              {['draft', 'published', 'archived'].map(status => (
                <label key={status} className="filter-checkbox">
                  <input
                    type="checkbox"
                    checked={selectedFilters.includes(status)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedFilters([...selectedFilters, status]);
                      } else {
                        setSelectedFilters(selectedFilters.filter(f => f !== status));
                      }
                    }}
                    aria-describedby={`${pageId.current}-filter-${status}-help`}
                  />
                  <span className="checkbox-label">{t(`formList.status.${status}`)}</span>
                  <div id={`${pageId.current}-filter-${status}-help`} className="visually-hidden">
                    {t('formList.accessibility.filterHelp', { status: t(`formList.status.${status}`) })}
                  </div>
                </label>
              ))}
            </fieldset>
            
            <fieldset className="view-mode-toggle">
              <legend className="visually-hidden">{t('formList.accessibility.viewMode')}</legend>
              <button
                className={`view-mode-btn ${viewMode === 'grid' ? 'active' : ''}`}
                onClick={() => setViewMode('grid')}
                aria-label={t('formList.accessibility.gridView')}
                aria-pressed={viewMode === 'grid'}
                title={t('formList.gridView')}
              >
                <span className="icon-grid" aria-hidden="true"></span>
              </button>
              <button
                className={`view-mode-btn ${viewMode === 'list' ? 'active' : ''}`}
                onClick={() => setViewMode('list')}
                aria-label={t('formList.accessibility.listView')}
                aria-pressed={viewMode === 'list'}
                title={t('formList.listView')}
              >
                <span className="icon-list" aria-hidden="true"></span>
              </button>
            </fieldset>
          </div>
        </div>
      </header>

      {error && (
        <div className="error-message" role="alert" aria-live="assertive">
          {error}
          <button onClick={loadForms} className="retry-btn">
            {t('common.retry')}
          </button>
        </div>
      )}

      <main 
        ref={mainContentRef}
        className="form-list-content" 
        id="main-content"
        tabIndex={-1}
        aria-labelledby={`${pageId.current}-title`}
      >
        {filteredAndSortedForms.length === 0 ? (
          <div className="empty-state" role="status">
            <div className="empty-state-icon" aria-hidden="true"></div>
            <h2>{t('formList.noForms')}</h2>
            <p>{t('formList.noFormsDescription')}</p>
            <button className="create-form-btn primary-btn" onClick={onCreateForm}>
              {t('formList.createFirstForm')}
            </button>
          </div>
        ) : (
          <>
            <div className="results-summary" role="status" aria-live="polite">
              <span className="visually-hidden">
                {t('formList.accessibility.resultsCount', { 
                  count: filteredAndSortedForms.length,
                  total: forms.length 
                })}
              </span>
            </div>
            
            <div 
              className={`forms-container ${viewMode}`}
              role={viewMode === 'grid' ? 'grid' : 'list'}
              aria-label={t('formList.accessibility.formsList')}
            >
              {filteredAndSortedForms.map(form => (
                <article 
                  key={form.id} 
                  className="form-card"
                  role={viewMode === 'grid' ? 'gridcell' : 'listitem'}
                >
                  <div className="form-card-thumbnail">
                    {form.thumbnail ? (
                      <img 
                        src={form.thumbnail} 
                        alt={t('formList.accessibility.formThumbnail', { name: form.name })}
                      />
                    ) : (
                      <div className="form-card-placeholder">
                        <span className="form-icon" aria-hidden="true"></span>
                      </div>
                    )}
                    <div 
                      className={getStatusBadgeClass(form.status)}
                      role="status"
                      aria-label={t('formList.accessibility.formStatus', { 
                        status: t(`formList.status.${form.status}`)
                      })}
                    >
                      {t(`formList.status.${form.status}`)}
                    </div>
                  </div>
                  
                  <div className="form-card-content">
                    <h3 className="form-card-title">{form.name}</h3>
                    <div className="form-card-meta">
                      <span 
                        className="form-card-elements"
                        aria-label={t('formList.accessibility.elementCount', { count: form.elementCount })}
                      >
                        {t('formList.elementCount', { count: form.elementCount })}
                      </span>
                      <span 
                        className="form-card-date"
                        aria-label={t('formList.accessibility.lastModified', { 
                          date: formatDate(form.updatedAt) 
                        })}
                      >
                        {t('formList.lastModified')}: {formatDate(form.updatedAt)}
                      </span>
                    </div>
                  </div>
                  
                  <div className="form-card-actions">
                    <button
                      className="form-card-btn edit-btn"
                      onClick={() => onEditForm(form.id)}
                      aria-label={t('formList.accessibility.editForm', { name: form.name })}
                    >
                      {t('common.edit')}
                    </button>
                    <div className="form-card-menu">
                      <button 
                        className="menu-trigger" 
                        aria-label={t('formList.accessibility.moreActions', { name: form.name })}
                        aria-haspopup="menu"
                        aria-expanded="false"
                        disabled={operationLoading[form.id] || operationLoading[`duplicate-${form.id}`]}
                      >
                        {operationLoading[form.id] || operationLoading[`duplicate-${form.id}`] ? (
                          <LoadingIndicator size="small" variant="spinner" inline />
                        ) : (
                          <span className="icon-more" aria-hidden="true"></span>
                        )}
                      </button>
                      <div className="menu-dropdown" role="menu">
                        <button
                          className="menu-item"
                          onClick={() => handleDuplicateForm(form.id)}
                          role="menuitem"
                          disabled={operationLoading[`duplicate-${form.id}`]}
                        >
                          {operationLoading[`duplicate-${form.id}`] ? (
                            <>
                              <LoadingIndicator size="small" variant="spinner" inline />
                              {t('common.duplicating')}
                            </>
                          ) : (
                            t('formList.duplicate')
                          )}
                        </button>
                        <button
                          className="menu-item danger"
                          onClick={() => handleDeleteForm(form.id, form.name)}
                          role="menuitem"
                          disabled={operationLoading[form.id]}
                        >
                          {operationLoading[form.id] ? (
                            <>
                              <LoadingIndicator size="small" variant="spinner" inline />
                              {t('common.deleting')}
                            </>
                          ) : (
                            t('common.delete')
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </main>

      {/* Permanent Floating Action Button for Creating New Form */}
      <div className="permanent-create-fab">
        <button 
          className="fab-create-btn primary-btn"
          onClick={onCreateForm}
          aria-label={t('formList.accessibility.createNewFormFab')}
          title={t('formList.createNewForm')}
        >
          <span className="fab-icon" aria-hidden="true">+</span>
          <span className="fab-text">{t('formList.newForm')}</span>
        </button>
      </div>

      {/* Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={confirmationDialog.isOpen}
        title={t('confirmationDialog.deleteTitle')}
        message={t('confirmationDialog.deleteMessage', { name: confirmationDialog.formName })}
        type="error"
        destructive={true}
        itemName={confirmationDialog.formName}
        confirmText={t('common.delete')}
        cancelText={t('common.cancel')}
        onConfirm={handleConfirmDelete}
        onCancel={handleCancelDelete}
      />
    </div>
  );
}