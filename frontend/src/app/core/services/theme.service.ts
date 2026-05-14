import { Injectable, signal, effect } from '@angular/core';
import { TranslateService } from '@ngx-translate/core';

export type Theme = 'light' | 'dark';
export type Language = 'pt' | 'en';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly THEME_KEY = 'twenda_theme';
  private readonly LANG_KEY = 'twenda_lang';

  private _theme = signal<Theme>(this.getStoredTheme());
  private _language = signal<Language>(this.getStoredLang());
  private _sidebarCollapsed = signal(false);
  private _mobileSidebarOpen = signal(false);

  readonly theme = this._theme.asReadonly();
  readonly language = this._language.asReadonly();
  readonly sidebarCollapsed = this._sidebarCollapsed.asReadonly();
  readonly mobileSidebarOpen = this._mobileSidebarOpen.asReadonly();
  readonly isDark = () => this._theme() === 'dark';

  constructor(private translate: TranslateService) {
    effect(() => {
      const theme = this._theme();
      document.documentElement.setAttribute('data-theme', theme);
      localStorage.setItem(this.THEME_KEY, theme);
    });
  }

  toggleTheme(): void {
    this._theme.update(t => t === 'light' ? 'dark' : 'light');
  }

  setTheme(theme: Theme): void {
    this._theme.set(theme);
  }

  setLanguage(lang: Language): void {
    this._language.set(lang);
    localStorage.setItem(this.LANG_KEY, lang);
    this.translate.use(lang);
    document.documentElement.lang = lang;
  }

  toggleSidebar(): void {
    this._sidebarCollapsed.update(c => !c);
  }

  toggleMobileSidebar(): void {
    this._mobileSidebarOpen.update(open => !open);
  }

  closeMobileSidebar(): void {
    this._mobileSidebarOpen.set(false);
  }

  setSidebarCollapsed(collapsed: boolean): void {
    this._sidebarCollapsed.set(collapsed);
  }

  private getStoredTheme(): Theme {
    const stored = localStorage.getItem(this.THEME_KEY) as Theme;
    if (stored === 'dark' || stored === 'light') return stored;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  private getStoredLang(): Language {
    const stored = localStorage.getItem(this.LANG_KEY) as Language;
    return stored === 'en' || stored === 'pt' ? stored : 'pt';
  }
}
