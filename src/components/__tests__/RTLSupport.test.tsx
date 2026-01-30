import { render } from '@testing-library/react';
import { InternationalizationService } from '../../services';

describe('RTL Support', () => {
  let i18nService: InternationalizationService;

  beforeEach(() => {
    i18nService = new InternationalizationService();
    // Reset document attributes
    document.documentElement.removeAttribute('dir');
    document.documentElement.removeAttribute('lang');
    document.documentElement.classList.remove('rtl');
  });

  afterEach(() => {
    // Clean up
    document.documentElement.removeAttribute('dir');
    document.documentElement.removeAttribute('lang');
    document.documentElement.classList.remove('rtl');
  });

  it('sets RTL direction for Arabic language', async () => {
    await i18nService.setLanguage('ar');
    
    expect(document.documentElement.getAttribute('dir')).toBe('rtl');
    expect(document.documentElement.getAttribute('lang')).toBe('ar');
    expect(document.documentElement.classList.contains('rtl')).toBe(true);
  });

  it('sets RTL direction for Hebrew language', async () => {
    await i18nService.setLanguage('he');
    
    expect(document.documentElement.getAttribute('dir')).toBe('rtl');
    expect(document.documentElement.getAttribute('lang')).toBe('he');
    expect(document.documentElement.classList.contains('rtl')).toBe(true);
  });

  it('sets LTR direction for English language', async () => {
    await i18nService.setLanguage('en');
    
    expect(document.documentElement.getAttribute('dir')).toBe('ltr');
    expect(document.documentElement.getAttribute('lang')).toBe('en');
    expect(document.documentElement.classList.contains('rtl')).toBe(false);
  });

  it('sets LTR direction for Spanish language', async () => {
    await i18nService.setLanguage('es');
    
    expect(document.documentElement.getAttribute('dir')).toBe('ltr');
    expect(document.documentElement.getAttribute('lang')).toBe('es');
    expect(document.documentElement.classList.contains('rtl')).toBe(false);
  });

  it('sets LTR direction for French language', async () => {
    await i18nService.setLanguage('fr');
    
    expect(document.documentElement.getAttribute('dir')).toBe('ltr');
    expect(document.documentElement.getAttribute('lang')).toBe('fr');
    expect(document.documentElement.classList.contains('rtl')).toBe(false);
  });

  it('correctly identifies RTL languages', () => {
    const languages = i18nService.getAvailableLanguages();
    
    const arabic = languages.find(lang => lang.code === 'ar');
    const hebrew = languages.find(lang => lang.code === 'he');
    const english = languages.find(lang => lang.code === 'en');
    const spanish = languages.find(lang => lang.code === 'es');
    const french = languages.find(lang => lang.code === 'fr');
    
    expect(arabic?.rtl).toBe(true);
    expect(hebrew?.rtl).toBe(true);
    expect(english?.rtl).toBe(false);
    expect(spanish?.rtl).toBe(false);
    expect(french?.rtl).toBe(false);
  });

  it('formats dates according to locale', async () => {
    const testDate = new Date('2023-12-25');
    
    // Test English locale
    await i18nService.setLanguage('en');
    const englishFormat = i18nService.formatDate(testDate);
    expect(englishFormat).toContain('2023');
    expect(englishFormat).toContain('25');
    
    // Test Spanish locale
    await i18nService.setLanguage('es');
    const spanishFormat = i18nService.formatDate(testDate);
    expect(spanishFormat).toContain('2023');
    expect(spanishFormat).toContain('25');
    
    // Test French locale
    await i18nService.setLanguage('fr');
    const frenchFormat = i18nService.formatDate(testDate);
    expect(frenchFormat).toContain('2023');
    expect(frenchFormat).toContain('25');
  });

  it('formats numbers according to locale', async () => {
    const testNumber = 1234.56;
    
    // Test English locale
    await i18nService.setLanguage('en');
    const englishFormat = i18nService.formatNumber(testNumber);
    expect(englishFormat).toContain('1');
    expect(englishFormat).toContain('234');
    expect(englishFormat).toContain('56');
    
    // Test French locale
    await i18nService.setLanguage('fr');
    const frenchFormat = i18nService.formatNumber(testNumber);
    expect(frenchFormat).toContain('1');
    expect(frenchFormat).toContain('234');
    expect(frenchFormat).toContain('56');
  });
});