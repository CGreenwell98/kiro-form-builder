import { useState, useEffect, useRef, useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { useDrag } from 'react-dnd';
import { getEmptyImage } from 'react-dnd-html5-backend';
import { FormElementType, ElementCategory } from '../types';
import { accessibilityService, a11yUtils } from '../services/AccessibilityService';
import './ElementLibrary.css';

interface ElementLibraryProps {
  onElementDrag: (elementType: string, index: number) => void;
}

interface DraggableElementProps {
  elementType: FormElementType;
  icon: string;
  label: string;
  onElementDrag: (elementType: string, index: number) => void;
}

function DraggableElement({ elementType, icon, label, onElementDrag }: DraggableElementProps) {
  const { t } = useTranslation();
  const [dragState, setDragState] = useState<'idle' | 'dragging' | 'dropped'>('idle');
  const elementRef = useRef<HTMLDivElement | null>(null);
  const elementId = a11yUtils.generateId(`element-${elementType}`);
  
  const [{ isDragging }, drag, preview] = useDrag(() => ({
    type: 'form-element',
    item: () => {
      console.log('🚀 Drag started for element:', elementType);
      setDragState('dragging');
      
      // Announce drag start to screen readers
      accessibilityService.announceToScreenReader(
        t('formEditor.accessibility.dragStarted', { element: label }),
        'polite'
      );
      
      const dragItem = {
        elementType, 
        icon, 
        label,
        description: t(`formEditor.elements.${elementType}.description`, `Add ${label} to form`)
      };
      
      console.log('📦 Drag item created:', dragItem);
      return dragItem;
    },
    collect: (monitor) => ({
      isDragging: monitor.isDragging(),
    }),
    canDrag: true,
    end: (_, monitor) => {
      console.log('🏁 Drag ended for element:', elementType, 'didDrop:', monitor.didDrop());
      if (monitor.didDrop()) {
        setDragState('dropped');
        
        // Announce successful drop
        accessibilityService.announceToScreenReader(
          t('formEditor.accessibility.elementDropped', { element: label }),
          'polite'
        );
        
        // Provide success feedback
        setTimeout(() => setDragState('idle'), 1000);
      } else {
        setDragState('idle');
        
        // Announce cancelled drag
        accessibilityService.announceToScreenReader(
          t('formEditor.accessibility.dragCancelled', { element: label }),
          'polite'
        );
      }
    },
  }), [elementType, label, t]);

  // Use empty image for HTML5 drag preview to use our custom preview
  useEffect(() => {
    if (preview) {
      preview(getEmptyImage(), { captureDraggingState: true });
    }
  }, [preview]);

  const handleClick = () => {
    if (!isDragging) { // Only handle click if not dragging
      onElementDrag(elementType, -1); // -1 means append to end
      
      // Announce element addition via click
      accessibilityService.announceToScreenReader(
        t('formEditor.accessibility.elementAddedViaClick', { element: label }),
        'polite'
      );
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      handleClick();
    }
  };

  // Ref callback to properly handle drag setup
  const setElementRef = useCallback((node: HTMLDivElement | null) => {
    elementRef.current = node;
    if (node && drag) {
      drag(node);
    }
  }, [drag]);

  return (
    <div
      ref={setElementRef}
      id={elementId}
      className={`element-item ${isDragging ? 'dragging' : ''} ${dragState === 'dropped' ? 'dropped' : ''}`}
      onClick={handleClick}
      role="button"
      tabIndex={0}
      aria-label={t('formEditor.accessibility.dragElementLabel', `Drag ${label} to form`, { element: label })}
      aria-describedby={`${elementId}-description`}
      aria-pressed={isDragging}
      onKeyDown={handleKeyDown}
      data-testid={`draggable-element-${elementType}`}
    >
      <div className="element-icon" aria-hidden="true">{icon}</div>
      <div className="element-content">
        <span className="element-label">{label}</span>
        <span 
          id={`${elementId}-description`}
          className="element-description"
        >
          {t(`formEditor.elements.${elementType}.description`, `Add ${label} to your form`)}
        </span>
      </div>
      
      {/* Enhanced drag feedback */}
      {isDragging && (
        <div className="drag-feedback" aria-hidden="true">
          <span className="drag-indicator">⤴</span>
        </div>
      )}
      
      {/* Success feedback after drop */}
      {dragState === 'dropped' && (
        <div className="drop-success-feedback" aria-hidden="true">
          <span className="success-indicator">✓</span>
        </div>
      )}
      
      {/* Drag handle for better accessibility */}
      <div className="drag-handle" aria-hidden="true" title={t('formEditor.accessibility.dragHandle')}>
        <span className="drag-dots">⋮⋮</span>
      </div>
      
      {/* Keyboard instructions */}
      <div className="keyboard-instructions visually-hidden">
        {t('formEditor.accessibility.keyboardDragInstructions')}
      </div>
    </div>
  );
}

// Element categories with their respective elements
const elementCategories: ElementCategory[] = [
  {
    name: 'Basic Elements',
    icon: '📝',
    elements: ['text-field', 'text-area', 'select', 'button']
  },
  {
    name: 'Choice Elements', 
    icon: '☑️',
    elements: ['single-choice', 'multiple-choice', 'switch', 'toggle']
  },
  {
    name: 'Advanced Elements',
    icon: '🔧',
    elements: ['signature', 'date', 'file']
  },
  {
    name: 'Business Elements',
    icon: '💼', 
    elements: ['lead-capture', 'company', 'job-title', 'mobile-number']
  }
];

// Element definitions with icons and labels
const elementDefinitions: Record<FormElementType, { icon: string; label: string }> = {
  'text-field': { icon: '📝', label: 'Text Field' },
  'text-area': { icon: '📄', label: 'Text Area' },
  'single-choice': { icon: '🔘', label: 'Radio Buttons' },
  'multiple-choice': { icon: '☑️', label: 'Checkboxes' },
  'button': { icon: '🔲', label: 'Button' },
  'signature': { icon: '✍️', label: 'Signature' },
  'switch': { icon: '🔄', label: 'Switch' },
  'toggle': { icon: '🔀', label: 'Toggle' },
  'lead-capture': { icon: '📧', label: 'Lead Capture' },
  'company': { icon: '🏢', label: 'Company' },
  'job-title': { icon: '💼', label: 'Job Title' },
  'mobile-number': { icon: '📱', label: 'Mobile Number' },
  'select': { icon: '📋', label: 'Dropdown' },
  'date': { icon: '📅', label: 'Date Picker' },
  'file': { icon: '📎', label: 'File Upload' }
};

export function ElementLibrary({ onElementDrag }: ElementLibraryProps) {
  const { t } = useTranslation();
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set(['Basic Elements']));
  const [searchQuery, setSearchQuery] = useState('');

  const toggleCategory = (categoryName: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryName)) {
      newExpanded.delete(categoryName);
    } else {
      newExpanded.add(categoryName);
    }
    setExpandedCategories(newExpanded);
  };

  // Filter elements based on search query
  const filteredCategories = elementCategories.map(category => ({
    ...category,
    elements: category.elements.filter(elementType => {
      if (!searchQuery) return true;
      const definition = elementDefinitions[elementType];
      return definition.label.toLowerCase().includes(searchQuery.toLowerCase());
    })
  })).filter(category => category.elements.length > 0);

  const hasResults = filteredCategories.length > 0;

  return (
    <div className="element-library">
      <div className="library-header">
        <h3 className="library-title">{t('formEditor.elementLibrary.title', 'Form Elements')}</h3>
        <p className="library-description">
          {t('formEditor.elementLibrary.description', 'Drag elements to the canvas or click to add')}
        </p>
        
        {/* Search input */}
        <div className="search-container">
          <input
            type="search"
            role="searchbox"
            placeholder={t('formEditor.elementLibrary.searchPlaceholder', 'Search elements...')}
            aria-label={t('formEditor.elementLibrary.searchLabel', 'Search elements...')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input"
          />
        </div>
      </div>

      {!hasResults && searchQuery && (
        <div className="no-results">
          <p>{t('formEditor.elementLibrary.noResults', 'No elements found')}</p>
        </div>
      )}

      <div className="element-categories">
        {filteredCategories.map((category) => (
          <div key={category.name} className="element-category">
            <button
              className={`category-header ${expandedCategories.has(category.name) ? 'expanded' : ''}`}
              onClick={() => toggleCategory(category.name)}
              aria-expanded={expandedCategories.has(category.name)}
              aria-controls={category.name === 'Basic Elements' ? 'category-basic' : `category-${category.name.replace(/\s+/g, '-').toLowerCase()}`}
            >
              <span className="category-icon" aria-hidden="true">{category.icon}</span>
              <span className="category-name">{t(`formEditor.categories.${category.name}`, category.name)}</span>
              <span className="category-toggle" aria-hidden="true">
                {expandedCategories.has(category.name) ? '▼' : '▶'}
              </span>
            </button>

            {expandedCategories.has(category.name) && (
              <div 
                id={category.name === 'Basic Elements' ? 'category-basic' : `category-${category.name.replace(/\s+/g, '-').toLowerCase()}`}
                className="category-elements"
              >
                {category.elements.map((elementType) => {
                  const definition = elementDefinitions[elementType];
                  return (
                    <DraggableElement
                      key={elementType}
                      elementType={elementType}
                      icon={definition.icon}
                      label={definition.label}
                      onElementDrag={onElementDrag}
                    />
                  );
                })}
              </div>
            )}
          </div>
        ))}
      </div>
      
      {/* Drag hint */}
      <div className="drag-hint">
        <p>{t('formEditor.elementLibrary.dragHint', 'Drag elements to the form canvas or click to add')}</p>
      </div>
    </div>
  );
}