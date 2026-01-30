import { useState, useRef, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { InternationalizationService } from '../services';
import { Language } from '../types';
import './LanguageSwitcher.css';

interface LanguageSwitcherProps {
  className?: string;
  showLabel?: boolean;
  compact?: boolean;
}

export function LanguageSwitcher({ 
  className = '', 
  showLabel = true, 
  compact = false 
}: LanguageSwitcherProps) {
  const { t } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  const [availableLanguages, setAvailableLanguages] = useState<Language[]>([]);
  const [currentLanguage, setCurrentLanguage] = useState<Language | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const i18nService = useRef<InternationalizationService | null>(null);

  // Initialize service only once
  if (!i18nService.current) {
    i18nService.current = new InternationalizationService();
  }

  useEffect(() => {
    if (!i18nService.current) return;
    
    try {
      // Initialize languages and current language
      const languages = i18nService.current.getAvailableLanguages();
      setAvailableLanguages(languages);
      
      const current = i18nService.current.getCurrentLanguageInfo();
      setCurrentLanguage(current);
    } catch (error) {
      console.error('Failed to initialize language switcher:', error);
      // Set fallback values
      setAvailableLanguages([
        { code: 'en', name: 'English', nativeName: 'English', rtl: false }
      ]);
      setCurrentLanguage({ code: 'en', name: 'English', nativeName: 'English', rtl: false });
    }

    // Listen for language changes
    const handleLanguageChange = (event: CustomEvent) => {
      setCurrentLanguage(event.detail.language);
    };

    window.addEventListener('languageChanged', handleLanguageChange as EventListener);
    
    return () => {
      window.removeEventListener('languageChanged', handleLanguageChange as EventListener);
    };
  }, []);

  useEffect(() => {
    // Close dropdown when clicking outside
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current && 
        !dropdownRef.current.contains(event.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  const handleLanguageChange = async (languageCode: string) => {
    if (!i18nService.current) return;
    
    try {
      await i18nService.current.setLanguage(languageCode);
      setIsOpen(false);
      
      // Announce language change to screen readers
      const newLanguage = availableLanguages.find(lang => lang.code === languageCode);
      if (newLanguage) {
        const announcement = `Language changed to ${newLanguage.name}`;
        // Create a temporary element for screen reader announcement
        const announcer = document.createElement('div');
        announcer.setAttribute('aria-live', 'polite');
        announcer.setAttribute('aria-atomic', 'true');
        announcer.className = 'sr-only';
        announcer.textContent = announcement;
        document.body.appendChild(announcer);
        setTimeout(() => document.body.removeChild(announcer), 1000);
      }
    } catch (error) {
      console.error('Failed to change language:', error);
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent, languageCode?: string) => {
    switch (event.key) {
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (languageCode) {
          handleLanguageChange(languageCode);
        } else {
          setIsOpen(!isOpen);
        }
        break;
      case 'Escape':
        setIsOpen(false);
        buttonRef.current?.focus();
        break;
      case 'ArrowDown':
        if (!isOpen) {
          event.preventDefault();
          setIsOpen(true);
        }
        break;
      case 'ArrowUp':
        if (isOpen) {
          event.preventDefault();
          setIsOpen(false);
          buttonRef.current?.focus();
        }
        break;
    }
  };

  if (!currentLanguage) {
    return null;
  }

  const dropdownId = 'language-switcher-dropdown';
  const buttonId = 'language-switcher-button';

  return (
    <div className={`language-switcher ${compact ? 'language-switcher--compact' : ''} ${className}`}>
      {showLabel && !compact && (
        <label htmlFor={buttonId} className="language-switcher__label">
          {t('common.language', 'Language')}
        </label>
      )}
      
      <div className="language-switcher__container">
        <button
          ref={buttonRef}
          id={buttonId}
          type="button"
          className="language-switcher__button"
          onClick={() => setIsOpen(!isOpen)}
          onKeyDown={(e) => handleKeyDown(e)}
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          aria-controls={dropdownId}
          aria-label={`Current language: ${currentLanguage.name}. Click to change language`}
        >
          <span className="language-switcher__current">
            <span className="language-switcher__flag" aria-hidden="true">
              {getLanguageFlag(currentLanguage.code)}
            </span>
            <span className="language-switcher__name">
              {compact ? currentLanguage.code.toUpperCase() : currentLanguage.nativeName}
            </span>
          </span>
          <span 
            className={`language-switcher__arrow ${isOpen ? 'language-switcher__arrow--open' : ''}`}
            aria-hidden="true"
          >
            ▼
          </span>
        </button>

        {isOpen && (
          <div
            ref={dropdownRef}
            id={dropdownId}
            className="language-switcher__dropdown"
            role="listbox"
            aria-label="Available languages"
          >
            {availableLanguages.map((language) => (
              <button
                key={language.code}
                type="button"
                className={`language-switcher__option ${
                  language.code === currentLanguage.code ? 'language-switcher__option--selected' : ''
                }`}
                onClick={() => handleLanguageChange(language.code)}
                onKeyDown={(e) => handleKeyDown(e, language.code)}
                role="option"
                aria-selected={language.code === currentLanguage.code}
                aria-label={`Switch to ${language.name}`}
              >
                <span className="language-switcher__flag" aria-hidden="true">
                  {getLanguageFlag(language.code)}
                </span>
                <span className="language-switcher__details">
                  <span className="language-switcher__native-name">
                    {language.nativeName}
                  </span>
                  <span className="language-switcher__english-name">
                    {language.name}
                  </span>
                </span>
                {language.code === currentLanguage.code && (
                  <span className="language-switcher__checkmark" aria-hidden="true">
                    ✓
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Helper function to get flag emoji for language codes
function getLanguageFlag(languageCode: string): string {
  const flags: Record<string, string> = {
    en: '🇺🇸', // English - US flag
    es: '🇪🇸', // Spanish - Spain flag
    fr: '🇫🇷', // French - France flag
    ar: '🇸🇦', // Arabic - Saudi Arabia flag
    he: '🇮🇱', // Hebrew - Israel flag
  };
  
  return flags[languageCode] || '🌐';
}