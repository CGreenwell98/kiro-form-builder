# Design Document: React Form Builder

## Overview

The React Form Builder is a client-side web application that provides an intuitive drag-and-drop interface for creating, editing, and managing forms. The application follows a component-based architecture using React with TypeScript, implementing a clean separation between the form list management, form editing capabilities, and form rendering systems.

The system uses local storage for data persistence, ensuring forms are preserved across browser sessions while maintaining fast performance. The architecture supports extensibility for future enhancements like cloud storage, real-time collaboration, or advanced form analytics.

## Architecture

The application follows a layered architecture with Redux for centralized state management and clear separation of concerns, implementing the UI design shown in the provided mockups:

```mermaid
graph TB
    subgraph "Presentation Layer"
        A[Form List Page - Grid Layout]
        B[Form Editor Page - Three Panel Layout]
        C[Form Preview Modal]
    end
    
    subgraph "Component Layer"
        D[Element Library Sidebar]
        E[Drag & Drop Canvas]
        F[Properties Panel]
        G[Form Renderer]
    end
    
    subgraph "State Management Layer"
        H[Redux Store]
        I[Form Slice]
        J[UI Slice]
        K[Theme Slice]
        L[I18n Slice]
    end
    
    subgraph "Business Logic Layer"
        M[Form Manager]
        N[Validation Engine]
        O[Export Service]
    end
    
    subgraph "Data Layer"
        P[Local Storage Service]
        Q[Form Schema]
    end
    
    A --> H
    B --> H
    C --> H
    D --> H
    E --> H
    F --> H
    G --> H
    H --> I
    H --> J
    H --> K
    H --> L
    I --> M
    J --> M
    K --> M
    L --> M
    M --> P
    N --> Q
    O --> Q
```

## UI/UX Design Implementation

Based on the provided mockups, the application implements a modern, clean interface with the following key design elements:

### Form List Page Design
- **Grid Layout**: Card-based display showing form thumbnails, names, creation dates, and status badges
- **Header Bar**: Dark navigation bar with search functionality and user profile
- **Action Buttons**: "Create" button prominently displayed, filter and sort options
- **Form Cards**: Preview thumbnails with form names, dates, and status indicators
- **Empty State**: Right panel showing "Choose a Form to start editing" when no form is selected

### Form Editor Layout
- **Three-Panel Design**: 
  - Left sidebar for element library (Widgets panel)
  - Center canvas for form preview and editing
  - Right sidebar for element properties
- **Top Navigation**: Form name, preview toggle, device view options (Tablet, Phone, Desktop)
- **Action Buttons**: Build, Settings, Dashboard, and Publish buttons in header
- **Collapsible Panels**: Both sidebars can be collapsed to focus on form editing
- **Preview Mode Behavior**: When preview mode is activated, both sidebars are automatically hidden completely (display: none) and the main content area expands to 100% width to provide a distraction-free, full-width preview experience, allowing users to see the form exactly as end users will experience it

### Device Preview System
- **Device Toggle Controls**: Three distinct buttons for Desktop, Tablet (iPad), and Phone (iPhone) views
- **Viewport Simulation**: Each device option applies specific CSS classes and container widths to simulate actual device viewports:
  - **Desktop**: Full width (100%) with standard desktop form styling
  - **Tablet/iPad**: 768px width with tablet-optimized spacing and touch-friendly controls
  - **Phone/iPhone**: 375px width with mobile-optimized layout and compact form elements
- **Responsive Form Rendering**: Form elements automatically adjust their layout, spacing, and sizing based on the selected device view
- **Visual Device Frame**: Optional device frame/bezel around the form canvas to enhance the simulation experience
- **State Persistence**: Selected device view is maintained when switching between edit and preview modes

### Key Architectural Decisions

1. **Client-Side Only**: No backend required, using browser local storage for persistence
2. **Redux State Management**: Centralized state management with Redux Toolkit for predictable state updates
3. **Component-Based**: Modular React components for reusability and maintainability
4. **Schema-Driven**: JSON schema defines form structure, enabling easy serialization/deserialization
5. **Drag-and-Drop**: HTML5 drag-and-drop API with React DnD for smooth interactions
6. **Responsive Design**: Mobile-first approach using CSS Grid and Flexbox
7. **Three-Panel Layout**: Collapsible sidebars for element library and properties
8. **Card-Based UI**: Modern card design for form list with thumbnails and metadata
9. **Real-time Preview**: Live form preview with device-specific views (tablet, phone, desktop)
10. **Device Preview System**: Interactive device toggles that simulate different viewport sizes and apply device-specific styling to show accurate form rendering across devices
11. **Redux DevTools**: Time-travel debugging and state inspection capabilities

### Design System

#### Design System

#### Color Palette and Theming
- **CSS Custom Properties**: All colors, fonts, and spacing defined as CSS variables
- **Theme Support**: Light, dark, and high-contrast theme options
- **Primary Colors**: Configurable through CSS variables (--primary-color, --accent-color)
- **Background**: Configurable backgrounds (--bg-primary, --bg-secondary, --bg-card)
- **Text Colors**: Semantic color variables (--text-primary, --text-secondary, --text-muted)
- **Interactive States**: Hover, focus, and active states using CSS variables

#### Typography and Internationalization
- **Font System**: CSS variables for font families (--font-primary, --font-secondary)
- **Font Sizing**: Responsive typography using CSS clamp() and variables
- **Line Height**: Configurable line heights for accessibility (--line-height-base, --line-height-heading)
- **RTL Support**: Logical properties and directional CSS for right-to-left languages
- **Language Switching**: Dynamic font loading for different language requirements

#### Layout Principles
- **Responsive Grid**: CSS Grid with configurable breakpoints via CSS variables
- **Spacing System**: Consistent spacing scale using CSS custom properties (--space-xs to --space-xl)
- **Component Sizing**: Flexible sizing using CSS variables (--component-height, --sidebar-width)
- **Accessibility**: Focus indicators, sufficient color contrast, and keyboard navigation
- **Visual Hierarchy**: Clear distinction between primary and secondary actions using semantic CSS variables

## Components and Interfaces

### Redux State Management

#### Root State Structure
```typescript
interface RootState {
  forms: FormsState;
  ui: UIState;
  theme: ThemeState;
  i18n: I18nState;
}

interface FormsState {
  forms: FormListItem[];
  currentForm: FormSchema | null;
  selectedElementId: string | null;
  isDirty: boolean;
  loading: boolean;
  error: string | null;
}

interface UIState {
  previewMode: boolean;
  leftSidebarCollapsed: boolean;
  rightSidebarCollapsed: boolean;
  confirmationDialog: ConfirmationDialog | null;
  toast: ToastMessage | null;
}

interface ThemeState {
  currentTheme: string;
  customVariables: ThemeVariables;
  availableThemes: Theme[];
}

interface I18nState {
  currentLanguage: string;
  availableLanguages: Language[];
  translations: Record<string, any>;
}
```

#### Redux Slices and Actions
```typescript
// Forms Slice
interface FormsSlice {
  actions: {
    loadForms: () => void;
    createForm: (name: string) => void;
    loadForm: (id: string) => void;
    saveForm: (form: FormSchema) => void;
    deleteForm: (id: string) => void;
    duplicateForm: (id: string) => void;
    updateFormElement: (elementId: string, updates: Partial<FormElement>) => void;
    addFormElement: (element: FormElement, index: number) => void;
    removeFormElement: (elementId: string) => void;
    reorderFormElements: (fromIndex: number, toIndex: number) => void;
    selectElement: (elementId: string | null) => void;
    setDirty: (isDirty: boolean) => void;
  };
  selectors: {
    selectAllForms: (state: RootState) => FormListItem[];
    selectCurrentForm: (state: RootState) => FormSchema | null;
    selectSelectedElement: (state: RootState) => FormElement | null;
    selectFormById: (id: string) => (state: RootState) => FormSchema | null;
    selectIsDirty: (state: RootState) => boolean;
  };
}

// UI Slice
interface UISlice {
  actions: {
    setPreviewMode: (enabled: boolean) => void;
    toggleLeftSidebar: () => void;
    toggleRightSidebar: () => void;
    showConfirmationDialog: (dialog: ConfirmationDialog) => void;
    hideConfirmationDialog: () => void;
    showToast: (message: ToastMessage) => void;
    hideToast: () => void;
  };
  selectors: {
    selectPreviewMode: (state: RootState) => boolean;
    selectLeftSidebarCollapsed: (state: RootState) => boolean;
    selectRightSidebarCollapsed: (state: RootState) => boolean;
    selectConfirmationDialog: (state: RootState) => ConfirmationDialog | null;
    selectToast: (state: RootState) => ToastMessage | null;
  };
}

// Preview Mode Sidebar Behavior: When preview mode is enabled via setPreviewMode(true), 
// the form editor automatically hides both the element library (left sidebar) and 
// property panel (right sidebar) completely (display: none) and expands the main 
// content area to 100% width to provide a distraction-free, full-width preview experience. 
// This allows users to see the form exactly as end users will experience it, 
// without any editing interface elements.

// Theme Slice
interface ThemeSlice {
  actions: {
    setTheme: (themeId: string) => void;
    updateCustomVariables: (variables: Partial<ThemeVariables>) => void;
    resetCustomVariables: () => void;
  };
  selectors: {
    selectCurrentTheme: (state: RootState) => Theme;
    selectCustomVariables: (state: RootState) => ThemeVariables;
    selectAvailableThemes: (state: RootState) => Theme[];
  };
}

// I18n Slice
interface I18nSlice {
  actions: {
    setLanguage: (languageCode: string) => void;
    loadTranslations: (languageCode: string) => void;
  };
  selectors: {
    selectCurrentLanguage: (state: RootState) => string;
    selectAvailableLanguages: (state: RootState) => Language[];
    selectTranslations: (state: RootState) => Record<string, any>;
  };
}
```

#### Redux Middleware and Store Configuration
```typescript
interface StoreConfiguration {
  middleware: [
    typeof thunk,
    typeof persistenceMiddleware,
    typeof validationMiddleware,
    typeof devToolsMiddleware
  ];
  enhancers: [
    typeof reduxDevToolsExtension
  ];
  preloadedState?: Partial<RootState>;
}

interface PersistenceMiddleware {
  // Automatically sync form changes to local storage
  syncToStorage: (action: any, state: RootState) => void;
  // Load initial state from local storage
  loadFromStorage: () => Partial<RootState>;
}

interface ValidationMiddleware {
  // Validate form schema before state updates
  validateFormSchema: (form: FormSchema) => boolean;
  // Validate element properties before updates
  validateElementProperties: (element: FormElement) => boolean;
}
```

### Core Components

#### FormListPage Component
```typescript
interface FormListPageProps {
  // Redux connected component - no direct props needed
}

// Redux selectors used by component
const useFormListSelectors = () => ({
  forms: useSelector(selectAllForms),
  loading: useSelector(selectFormsLoading),
  error: useSelector(selectFormsError)
});

// Redux actions used by component
const useFormListActions = () => {
  const dispatch = useDispatch();
  return {
    createForm: (name: string) => dispatch(formsActions.createForm(name)),
    deleteForm: (id: string) => dispatch(formsActions.deleteForm(id)),
    duplicateForm: (id: string) => dispatch(formsActions.duplicateForm(id)),
    loadForms: () => dispatch(formsActions.loadForms())
  };
};

interface FormListItem {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  elementCount: number;
  thumbnail?: string;
  status: 'draft' | 'published' | 'archived';
}

interface FormListPageState {
  searchQuery: string;
  selectedFilters: string[];
  sortBy: 'name' | 'date' | 'modified';
  viewMode: 'grid' | 'list';
}
```

Responsibilities:
- Connect to Redux store for forms data and actions
- Display forms in responsive grid layout with card previews
- Implement search functionality with real-time filtering
- Provide sorting options (name, date, last modified)
- Handle form deletion with confirmation modal via Redux actions
- Show form status badges and metadata
- Navigate to form editor for selected forms
- Display empty state when no forms exist
- Provide a permanent, always-visible "Create New Form" button

#### FormEditorPage Component
```typescript
interface FormEditorPageProps {
  formId?: string;
}

// Redux selectors used by component
const useFormEditorSelectors = () => ({
  currentForm: useSelector(selectCurrentForm),
  selectedElement: useSelector(selectSelectedElement),
  previewMode: useSelector(selectPreviewMode),
  isDirty: useSelector(selectIsDirty),
  leftSidebarCollapsed: useSelector(selectLeftSidebarCollapsed),
  rightSidebarCollapsed: useSelector(selectRightSidebarCollapsed)
});

// Redux actions used by component
const useFormEditorActions = () => {
  const dispatch = useDispatch();
  return {
    loadForm: (id: string) => dispatch(formsActions.loadForm(id)),
    saveForm: (form: FormSchema) => dispatch(formsActions.saveForm(form)),
    setPreviewMode: (enabled: boolean) => dispatch(uiActions.setPreviewMode(enabled)),
    toggleLeftSidebar: () => dispatch(uiActions.toggleLeftSidebar()),
    toggleRightSidebar: () => dispatch(uiActions.toggleRightSidebar())
  };
};
```

Responsibilities:
- Connect to Redux store for form editing state and actions
- Manage form editing state through Redux actions
- Coordinate between element library, canvas, and property panel
- Handle auto-save functionality through Redux middleware
- Provide preview mode switching via Redux state

#### ElementLibrary Component
```typescript
interface ElementLibraryProps {
  // Redux connected component - no direct props needed
}

// Redux selectors used by component
const useElementLibrarySelectors = () => ({
  leftSidebarCollapsed: useSelector(selectLeftSidebarCollapsed)
});

// Redux actions used by component
const useElementLibraryActions = () => {
  const dispatch = useDispatch();
  return {
    toggleLeftSidebar: () => dispatch(uiActions.toggleLeftSidebar()),
    addElement: (elementType: FormElementType, index: number) => 
      dispatch(formsActions.addFormElement(createElement(elementType), index))
  };
};

type FormElementType = 
  | 'text-field'
  | 'text-area' 
  | 'single-choice'
  | 'multiple-choice'
  | 'button'
  | 'signature'
  | 'switch'
  | 'toggle'
  | 'lead-capture'
  | 'company'
  | 'job-title'
  | 'mobile-number'
  | 'select'
  | 'date'
  | 'file';

interface ElementCategory {
  name: string;
  elements: FormElementType[];
  icon: string;
}
```

Responsibilities:
- Connect to Redux store for sidebar state and form actions
- Display categorized element library in collapsible sidebar
- Show element icons and names for easy identification
- Initiate drag operations for new elements via Redux actions
- Provide search functionality within elements
- Group elements by categories (Basic, Advanced, etc.)
- Handle sidebar collapse/expand functionality through Redux

#### FormCanvas Component
```typescript
interface FormCanvasProps {
  // Redux connected component - no direct props needed
}

// Redux selectors used by component
const useFormCanvasSelectors = () => ({
  currentForm: useSelector(selectCurrentForm),
  selectedElement: useSelector(selectSelectedElement),
  previewMode: useSelector(selectPreviewMode)
});

// Redux actions used by component
const useFormCanvasActions = () => {
  const dispatch = useDispatch();
  return {
    selectElement: (elementId: string | null) => dispatch(formsActions.selectElement(elementId)),
    moveElement: (fromIndex: number, toIndex: number) => 
      dispatch(formsActions.reorderFormElements(fromIndex, toIndex)),
    deleteElement: (elementId: string) => dispatch(formsActions.removeFormElement(elementId)),
    addElement: (element: FormElement, index: number) => 
      dispatch(formsActions.addFormElement(element, index))
  };
};
```

Responsibilities:
- Connect to Redux store for form data and element actions
- Render form elements in editable layout
- Handle drag-and-drop operations for reordering via Redux actions
- Manage element selection and highlighting through Redux state
- Provide drop zones for new elements

#### PropertyPanel Component
```typescript
interface PropertyPanelProps {
  // Redux connected component - no direct props needed
}

// Redux selectors used by component
const usePropertyPanelSelectors = () => ({
  selectedElement: useSelector(selectSelectedElement),
  rightSidebarCollapsed: useSelector(selectRightSidebarCollapsed)
});

// Redux actions used by component
const usePropertyPanelActions = () => {
  const dispatch = useDispatch();
  return {
    updateElement: (elementId: string, updates: Partial<FormElement>) => 
      dispatch(formsActions.updateFormElement(elementId, updates)),
    toggleRightSidebar: () => dispatch(uiActions.toggleRightSidebar())
  };
};

interface FormElement {
  id: string;
  type: FormElementType;
  label: string;
  placeholder?: string;
  required: boolean;
  validation: ValidationRule[];
  options?: string[]; // for select, radio, checkbox
  properties: Record<string, any>;
  styling: ElementStyling;
}

interface ElementStyling {
  width: 'full' | 'half' | 'third';
  alignment: 'left' | 'center' | 'right';
  spacing: 'compact' | 'normal' | 'spacious';
}

interface PropertySection {
  title: string;
  properties: PropertyField[];
  collapsible: boolean;
}

interface PropertyField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'boolean' | 'select' | 'color' | 'textarea';
  options?: string[];
  validation?: ValidationRule[];
}
```

Responsibilities:
- Connect to Redux store for selected element data and update actions
- Display properties for selected form element in collapsible sidebar
- Organize properties into logical sections (General, Validation, Styling)
- Provide appropriate input controls for each property type
- Show real-time preview of property changes via Redux state updates
- Handle validation rule configuration with visual feedback
- Support property search and filtering
- Implement property panel collapse/expand functionality through Redux

### Data Models

#### FormSchema
```typescript
interface FormSchema {
  id: string;
  name: string;
  description?: string;
  elements: FormElement[];
  settings: FormSettings;
  createdAt: Date;
  updatedAt: Date;
  version: number;
}

interface FormSettings {
  submitButtonText: string;
  successMessage: string;
  styling: FormStyling;
  validation: GlobalValidationSettings;
}

interface FormStyling {
  theme: 'default' | 'minimal' | 'modern';
  primaryColor: string;
  fontFamily: string;
  spacing: 'compact' | 'normal' | 'spacious';
}
```

#### ValidationRule
```typescript
interface ValidationRule {
  type: 'required' | 'email' | 'phone' | 'url' | 'regex' | 'min-length' | 'max-length' | 'min-value' | 'max-value';
  value?: string | number;
  message: string;
}

interface GlobalValidationSettings {
  validateOnBlur: boolean;
  validateOnSubmit: boolean;
  showErrorsInline: boolean;
}
```

### Services and Utilities

#### FormStorageService
```typescript
interface FormStorageService {
  getAllForms(): Promise<FormListItem[]>;
  getForm(id: string): Promise<FormSchema | null>;
  saveForm(form: FormSchema): Promise<void>;
  deleteForm(id: string): Promise<void>;
  exportForm(id: string, format: 'json' | 'html'): Promise<string>;
}
```

#### ValidationEngine
```typescript
interface ValidationEngine {
  validateElement(element: FormElement, value: any): ValidationResult;
  validateForm(form: FormSchema, data: Record<string, any>): FormValidationResult;
  getValidationMessage(rule: ValidationRule, value: any): string;
}

interface ValidationResult {
  isValid: boolean;
  errors: string[];
}
```

#### ThemeService
```typescript
interface ThemeService {
  getCurrentTheme(): Theme;
  setTheme(theme: Theme): void;
  getAvailableThemes(): Theme[];
  applyCustomTheme(variables: ThemeVariables): void;
}

interface Theme {
  id: string;
  name: string;
  variables: ThemeVariables;
}

interface ThemeVariables {
  colors: Record<string, string>;
  fonts: Record<string, string>;
  spacing: Record<string, string>;
  breakpoints: Record<string, string>;
}
```

#### InternationalizationService
```typescript
interface I18nService {
  getCurrentLanguage(): string;
  setLanguage(language: string): Promise<void>;
  getAvailableLanguages(): Language[];
  translate(key: string, params?: Record<string, any>): string;
  formatDate(date: Date): string;
  formatNumber(number: number): string;
}

interface Language {
  code: string;
  name: string;
  nativeName: string;
  rtl: boolean;
}
```

#### AccessibilityService
```typescript
interface AccessibilityService {
  announceToScreenReader(message: string): void;
  setFocusToElement(elementId: string): void;
  getKeyboardNavigationOrder(): string[];
  validateColorContrast(foreground: string, background: string): boolean;
}
```

#### ConfirmationDialogService
```typescript
interface ConfirmationDialogService {
  showConfirmation(options: ConfirmationOptions): Promise<boolean>;
  showDestructiveConfirmation(options: DestructiveConfirmationOptions): Promise<boolean>;
}

interface ConfirmationOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'info' | 'warning' | 'error';
}

interface DestructiveConfirmationOptions extends ConfirmationOptions {
  destructiveAction: string;
  itemName?: string;
  requiresTyping?: boolean;
  confirmationPhrase?: string;
}

interface ConfirmationDialog {
  id: string;
  isOpen: boolean;
  options: ConfirmationOptions | DestructiveConfirmationOptions;
  onConfirm: () => void;
  onCancel: () => void;
}
```

## Error Handling

The application implements comprehensive error handling at multiple levels:

### Storage Errors
- **Quota Exceeded**: Notify user and provide cleanup options
- **Storage Unavailable**: Fallback to session storage with warnings
- **Corruption Detection**: Validate data integrity and offer recovery options

### User Input Errors
- **Invalid Property Values**: Real-time validation with inline error messages
- **Drag-and-Drop Failures**: Visual feedback and automatic cleanup
- **Navigation Conflicts**: Unsaved changes detection with confirmation dialogs

### System Errors
- **Component Rendering Failures**: Error boundaries with graceful degradation
- **Export Failures**: Detailed error messages with retry options
- **Browser Compatibility**: Feature detection with polyfills or alternative approaches

## Testing Strategy

The testing strategy employs a dual approach combining unit tests for specific functionality and property-based tests for comprehensive validation:

### Unit Testing Approach
- **Component Testing**: React Testing Library for user interaction testing
- **Service Testing**: Jest for business logic and data operations
- **Integration Testing**: End-to-end workflows using testing scenarios
- **Error Handling**: Specific test cases for error conditions and edge cases

### Property-Based Testing Configuration
- **Library**: fast-check for TypeScript property-based testing
- **Test Configuration**: Minimum 100 iterations per property test
- **Coverage**: Universal properties that must hold across all valid inputs
- **Tagging**: Each test tagged with feature name and property reference

The testing framework will validate both concrete examples (unit tests) and universal correctness properties (property tests) to ensure comprehensive coverage of the form builder's functionality.

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

After analyzing the acceptance criteria, I've identified several key properties that can be consolidated to avoid redundancy. For example, multiple element creation properties can be combined into a single comprehensive property, and various UI update properties can be unified under broader correctness guarantees.

### Property 1: Form List Display Completeness
*For any* collection of stored forms, the form list display should include all forms with their complete metadata (name, creation date, status, element count)
**Validates: Requirements 1.1**

### Property 2: Form Navigation Consistency  
*For any* form selected from the list, clicking it should navigate to the editor with that exact form loaded and ready for editing
**Validates: Requirements 1.2**

### Property 3: Form Deletion Integrity
*For any* form in the system, deleting it should remove it from both storage and the UI list, with no traces remaining
**Validates: Requirements 1.3**

### Property 4: Form Creation Workflow
*For any* new form creation, the system should assign a unique ID, add it to storage, display it in the list, and navigate to the editor
**Validates: Requirements 1.4**

### Property 5: Search and Filter Accuracy
*For any* search query or filter criteria, all returned results should match the specified criteria and no matching forms should be excluded
**Validates: Requirements 1.5**

### Property 6: Element Addition Precision
*For any* form element dragged to a specific position on the canvas, the element should be added at exactly that position in the form structure
**Validates: Requirements 2.2**

### Property 7: Property Panel Synchronization
*For any* selected form element, the property panel should display all configurable properties and immediately reflect any changes made
**Validates: Requirements 2.3, 2.4**

### Property 8: Element Reordering Preservation
*For any* sequence of form elements that are reordered, the new sequence should be maintained exactly in both the form structure and visual display
**Validates: Requirements 2.5**

### Property 9: Element Removal Completeness
*For any* form element that is removed, it should be completely eliminated from the form structure, preview, and any related configurations
**Validates: Requirements 2.6**

### Property 10: Element Type Availability
*For any* supported form element type (text, select, checkbox, radio, textarea, date, file, number), the system should provide creation and configuration capabilities
**Validates: Requirements 3.1, 3.2, 3.3, 3.4, 3.5, 3.6, 3.7**

### Property 11: Validation Rule Persistence
*For any* validation rule configured on a form element, the rule should be stored with the element and enforced during form validation
**Validates: Requirements 4.1, 4.2, 4.5**

### Property 12: Preview Mode Accuracy
*For any* form in the editor, the preview mode should display the form exactly as end users will see it, including all styling, validation indicators, and interactive behavior
**Validates: Requirements 5.1, 5.2, 5.4**

### Property 13: Auto-Save Reliability
*For any* change made to a form, the change should be immediately persisted to storage without user intervention
**Validates: Requirements 6.1**

### Property 14: State Restoration Fidelity
*For any* form that was previously edited, reopening it should restore the exact state from the last editing session
**Validates: Requirements 6.2**

### Property 15: Unique ID Assignment
*For any* newly created form, the system should assign a globally unique identifier that doesn't conflict with existing forms
**Validates: Requirements 6.3**

### Property 16: Storage Error Handling
*For any* storage operation that fails due to quota or availability issues, the system should notify the user and provide alternative options
**Validates: Requirements 6.5**

### Property 17: Drag-and-Drop Feedback
*For any* drag-and-drop operation, the system should provide appropriate visual feedback including drop zones and drag states
**Validates: Requirements 7.2**

### Property 18: Navigation Change Protection
*For any* navigation attempt when unsaved changes exist, the system should either preserve the changes or prompt for user confirmation
**Validates: Requirements 7.4**

### Property 19: Keyboard Shortcut Functionality
*For any* supported keyboard shortcut, triggering it should execute the corresponding action (save, preview, undo) correctly
**Validates: Requirements 7.5**

### Property 20: Export Format Correctness
*For any* form exported in a specified format (JSON, HTML), the output should be valid and contain all necessary form structure and configuration data
**Validates: Requirements 8.1, 8.2**

### Property 21: Form Duplication Accuracy
*For any* existing form that is duplicated, the copy should contain identical structure and configuration while having a unique identifier
**Validates: Requirements 8.5**

### Property 22: Form Serialization Round Trip
*For any* valid form schema, serializing it to storage format and then deserializing should produce an equivalent form structure
**Validates: Requirements 6.1, 6.2**

### Property 26: Redux State Consistency
*For any* state change in the application, Redux should maintain consistency across all components and ensure predictable state updates
**Validates: Requirements 6.6, 6.7**

### Property 27: Redux Action Dispatch Reliability
*For any* user action that modifies application state, the corresponding Redux action should be dispatched and processed correctly
**Validates: Requirements 6.6, 6.7**

### Property 28: Redux DevTools Integration
*For any* state change in the application, Redux DevTools should capture the action and state transition for debugging purposes
**Validates: Requirements 6.8**

### Property 29: Preview Mode Sidebar Hiding and Full Width
*For any* activation of preview mode, both the element library (left sidebar) and property panel (right sidebar) should be automatically hidden completely (display: none) and the main content area should expand to 100% width to provide a distraction-free, full-width preview experience
**Validates: Requirements 5.6**

### Property 30: Device Preview Accuracy
*For any* device view selection (Desktop, Tablet/iPad, Phone/iPhone), the form canvas should adjust its dimensions and apply device-specific styling to accurately simulate how the form will appear on that device type
**Validates: Requirements 5.7, 5.8**