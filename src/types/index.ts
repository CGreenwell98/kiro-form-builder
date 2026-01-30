// Core form builder type definitions

// Form Element Types matching the UI mockups
export type FormElementType = 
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

// Validation Rules
export interface ValidationRule {
  type: 'required' | 'email' | 'phone' | 'url' | 'regex' | 'min-length' | 'max-length' | 'min-value' | 'max-value';
  value?: string | number;
  message: string;
}

// Element Styling
export interface ElementStyling {
  width: 'full' | 'half' | 'third';
  alignment: 'left' | 'center' | 'right';
  spacing: 'compact' | 'normal' | 'spacious';
}

// Form Element
export interface FormElement {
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

// Form Styling
export interface FormStyling {
  theme: 'default' | 'minimal' | 'modern';
  primaryColor: string;
  fontFamily: string;
  spacing: 'compact' | 'normal' | 'spacious';
}

// Global Validation Settings
export interface GlobalValidationSettings {
  validateOnBlur: boolean;
  validateOnSubmit: boolean;
  showErrorsInline: boolean;
}

// Form Settings
export interface FormSettings {
  submitButtonText: string;
  successMessage: string;
  styling: FormStyling;
  validation: GlobalValidationSettings;
}

// Main Form Schema
export interface FormSchema {
  id: string;
  name: string;
  description?: string;
  elements: FormElement[];
  settings: FormSettings;
  createdAt: Date;
  updatedAt: Date;
  version: number;
}

// Form List Item (for display in form list)
export interface FormListItem {
  id: string;
  name: string;
  createdAt: Date;
  updatedAt: Date;
  elementCount: number;
  thumbnail?: string;
  status: 'draft' | 'published' | 'archived';
}

// Form List Page State
export interface FormListPageState {
  forms: FormListItem[];
  searchQuery: string;
  selectedFilters: string[];
  sortBy: 'name' | 'date' | 'modified';
  viewMode: 'grid' | 'list';
}

// Form Editor State
export interface FormEditorState {
  currentForm: FormSchema;
  selectedElement: string | null;
  previewMode: boolean;
  isDirty: boolean;
}

// Theme System
export interface ThemeVariables {
  colors: Record<string, string>;
  fonts: Record<string, string>;
  spacing: Record<string, string>;
  breakpoints: Record<string, string>;
}

export interface Theme {
  id: string;
  name: string;
  variables: ThemeVariables;
}

// Internationalization
export interface Language {
  code: string;
  name: string;
  nativeName: string;
  rtl: boolean;
}

// Element Categories for the widget library
export interface ElementCategory {
  name: string;
  elements: FormElementType[];
  icon: string;
}

// Property Panel
export interface PropertySection {
  title: string;
  properties: PropertyField[];
  collapsible: boolean;
}

export interface PropertyField {
  key: string;
  label: string;
  type: 'text' | 'number' | 'boolean' | 'select' | 'color' | 'textarea';
  options?: string[];
  validation?: ValidationRule[];
}

// Validation Results
export interface ValidationResult {
  isValid: boolean;
  errors: string[];
}

export interface FormValidationResult {
  isValid: boolean;
  elementErrors: Record<string, string[]>;
  globalErrors: string[];
}

// Export and Import
export interface ExportOptions {
  format: 'json' | 'html';
  includeStyles: boolean;
  includeValidation: boolean;
}

export interface ImportResult {
  success: boolean;
  form?: FormSchema;
  errors: string[];
}