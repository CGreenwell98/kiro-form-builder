import { Language } from '../types';
import i18n from '../i18n';

export class InternationalizationService {
  private static readonly STORAGE_KEY = 'form-builder-language';
  private static readonly DEFAULT_LANGUAGE = 'en';

  private availableLanguages: Language[] = [
    {
      code: 'en',
      name: 'English',
      nativeName: 'English',
      rtl: false,
    },
    {
      code: 'es',
      name: 'Spanish',
      nativeName: 'Español',
      rtl: false,
    },
    {
      code: 'fr',
      name: 'French',
      nativeName: 'Français',
      rtl: false,
    },
    {
      code: 'ar',
      name: 'Arabic',
      nativeName: 'العربية',
      rtl: true,
    },
    {
      code: 'he',
      name: 'Hebrew',
      nativeName: 'עברית',
      rtl: true,
    },
  ];

  constructor() {
    this.initializeLanguage();
  }

  /**
   * Get the current language code
   */
  getCurrentLanguage(): string {
    return i18n.language || InternationalizationService.DEFAULT_LANGUAGE;
  }

  /**
   * Set the application language
   */
  async setLanguage(languageCode: string): Promise<void> {
    try {
      const language = this.availableLanguages.find(lang => lang.code === languageCode);
      
      if (!language) {
        throw new Error(`Language '${languageCode}' is not supported`);
      }

      // Change i18n language
      await i18n.changeLanguage(languageCode);

      // Update document attributes for RTL support
      this.updateDocumentDirection(language);

      // Save preference
      this.saveLanguagePreference(languageCode);

      // Dispatch language change event
      window.dispatchEvent(new CustomEvent('languageChanged', {
        detail: { language }
      }));

    } catch (error) {
      console.error('Failed to set language:', error);
      throw new Error(`Failed to change language to ${languageCode}`);
    }
  }

  /**
   * Get all available languages
   */
  getAvailableLanguages(): Language[] {
    return [...this.availableLanguages];
  }

  /**
   * Translate a key with optional parameters
   */
  translate(key: string, params?: Record<string, any>): string {
    try {
      return i18n.t(key, params);
    } catch (error) {
      console.warn(`Translation missing for key: ${key}`);
      return key;
    }
  }

  /**
   * Format a date according to current locale
   */
  formatDate(date: Date, options?: Intl.DateTimeFormatOptions): string {
    try {
      const locale = this.getCurrentLanguage();
      const defaultOptions: Intl.DateTimeFormatOptions = {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      };

      return new Intl.DateTimeFormat(locale, { ...defaultOptions, ...options }).format(date);
    } catch (error) {
      console.warn('Date formatting failed, using fallback:', error);
      return date.toLocaleDateString();
    }
  }

  /**
   * Format a number according to current locale
   */
  formatNumber(number: number, options?: Intl.NumberFormatOptions): string {
    try {
      const locale = this.getCurrentLanguage();
      return new Intl.NumberFormat(locale, options).format(number);
    } catch (error) {
      console.warn('Number formatting failed, using fallback:', error);
      return number.toString();
    }
  }

  /**
   * Format currency according to current locale
   */
  formatCurrency(amount: number, currency: string = 'USD'): string {
    try {
      const locale = this.getCurrentLanguage();
      return new Intl.NumberFormat(locale, {
        style: 'currency',
        currency,
      }).format(amount);
    } catch (error) {
      console.warn('Currency formatting failed, using fallback:', error);
      return `${currency} ${amount}`;
    }
  }

  /**
   * Format relative time (e.g., "2 hours ago")
   */
  formatRelativeTime(date: Date): string {
    try {
      const locale = this.getCurrentLanguage();
      const now = new Date();
      const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

      // Use Intl.RelativeTimeFormat if available
      if ('RelativeTimeFormat' in Intl) {
        const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

        if (diffInSeconds < 60) {
          return rtf.format(-diffInSeconds, 'second');
        } else if (diffInSeconds < 3600) {
          return rtf.format(-Math.floor(diffInSeconds / 60), 'minute');
        } else if (diffInSeconds < 86400) {
          return rtf.format(-Math.floor(diffInSeconds / 3600), 'hour');
        } else {
          return rtf.format(-Math.floor(diffInSeconds / 86400), 'day');
        }
      }

      // Fallback for browsers without RelativeTimeFormat
      return this.formatDate(date);
    } catch (error) {
      console.warn('Relative time formatting failed, using fallback:', error);
      return this.formatDate(date);
    }
  }

  /**
   * Get the current language object
   */
  getCurrentLanguageInfo(): Language {
    const currentCode = this.getCurrentLanguage();
    return this.availableLanguages.find(lang => lang.code === currentCode) || this.availableLanguages[0];
  }

  /**
   * Check if current language is RTL
   */
  isRTL(): boolean {
    return this.getCurrentLanguageInfo().rtl;
  }

  /**
   * Get text direction for current language
   */
  getTextDirection(): 'ltr' | 'rtl' {
    return this.isRTL() ? 'rtl' : 'ltr';
  }

  /**
   * Add a new language (for extensibility)
   */
  addLanguage(language: Language, translations: Record<string, any>): void {
    // Add to available languages
    if (!this.availableLanguages.find(lang => lang.code === language.code)) {
      this.availableLanguages.push(language);
    }

    // Add translations to i18n
    i18n.addResourceBundle(language.code, 'translation', translations, true, true);
  }

  /**
   * Remove a language
   */
  removeLanguage(languageCode: string): void {
    if (languageCode === InternationalizationService.DEFAULT_LANGUAGE) {
      throw new Error('Cannot remove default language');
    }

    this.availableLanguages = this.availableLanguages.filter(lang => lang.code !== languageCode);
    i18n.removeResourceBundle(languageCode, 'translation');
  }

  /**
   * Get browser's preferred language
   */
  getBrowserLanguage(): string {
    const browserLang = navigator.language.split('-')[0];
    const supportedLang = this.availableLanguages.find(lang => lang.code === browserLang);
    return supportedLang ? browserLang : InternationalizationService.DEFAULT_LANGUAGE;
  }

  /**
   * Auto-detect and set language based on browser preference
   */
  async autoDetectLanguage(): Promise<void> {
    const browserLang = this.getBrowserLanguage();
    await this.setLanguageInternal(browserLang);
  }

  // Private methods

  private initializeLanguage(): void {
    try {
      // Try to load saved language preference
      const savedLanguage = localStorage.getItem(InternationalizationService.STORAGE_KEY);
      
      if (savedLanguage && this.availableLanguages.find(lang => lang.code === savedLanguage)) {
        // Set language without dispatching events during initialization
        this.setLanguageInternal(savedLanguage);
      } else {
        // Auto-detect from browser
        this.autoDetectLanguage();
      }
    } catch (error) {
      console.warn('Failed to initialize language, using default:', error);
      this.setLanguageInternal(InternationalizationService.DEFAULT_LANGUAGE);
    }
  }

  /**
   * Internal method to set language without dispatching events
   */
  private async setLanguageInternal(languageCode: string): Promise<void> {
    try {
      const language = this.availableLanguages.find(lang => lang.code === languageCode);
      
      if (!language) {
        throw new Error(`Language '${languageCode}' is not supported`);
      }

      // Change i18n language
      await i18n.changeLanguage(languageCode);

      // Update document attributes for RTL support
      this.updateDocumentDirection(language);

      // Save preference
      this.saveLanguagePreference(languageCode);

      // Don't dispatch event during initialization
    } catch (error) {
      console.error('Failed to set language internally:', error);
    }
  }

  private updateDocumentDirection(language: Language): void {
    const html = document.documentElement;
    
    // Set direction attribute
    html.setAttribute('dir', language.rtl ? 'rtl' : 'ltr');
    
    // Set lang attribute
    html.setAttribute('lang', language.code);

    // Add/remove RTL class for CSS styling
    if (language.rtl) {
      html.classList.add('rtl');
    } else {
      html.classList.remove('rtl');
    }
  }

  private saveLanguagePreference(languageCode: string): void {
    try {
      localStorage.setItem(InternationalizationService.STORAGE_KEY, languageCode);
    } catch (error) {
      console.warn('Failed to save language preference:', error);
    }
  }
}