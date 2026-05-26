import { Component, OnDestroy, OnInit, inject, Input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { TranslateModule } from '@ngx-translate/core';
import { AuthService } from '../../../core/services/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, TranslateModule],
  styles: [`
    .navbar {
      position: fixed;
      top: 0;
      right: 0;
      left: var(--sidebar-width);
      height: var(--navbar-height);
      background: var(--bg-glass);
      backdrop-filter: blur(20px);
      -webkit-backdrop-filter: blur(20px);
      border-bottom: 1px solid var(--border-default);
      display: flex;
      align-items: center;
      padding: 0 clamp(12px, 2vw, var(--space-8));
      z-index: var(--z-navbar);
      gap: var(--space-3);
      transition: left var(--transition-base);
      overflow: hidden;

      &.collapsed { left: var(--sidebar-collapsed); }
      &.no-sidebar { left: 0; }

      @media (max-width: 768px) { left: 0 !important; padding: 0 var(--space-4); }
    }

    .nav-title {
      font-family: var(--font-display);
      font-weight: 600;
      font-size: clamp(0.95rem, 1.8vw, 1.1rem);
      color: var(--text-primary);
      min-width: 0;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      flex: 1 1 auto;

      @media (max-width: 768px) { display: none; }
    }

    .brand-link {
      display: inline-flex;
      align-items: center;
      flex: 0 1 214px;
      min-width: 156px;
      height: 64px;
      text-decoration: none;
      border-radius: var(--radius-md);
      padding: 4px 8px;
      transition: background var(--transition-fast), transform var(--transition-fast);

      &:hover {
        background: rgba(255, 213, 0, 0.12);
        transform: translateY(-1px);
      }

      img {
        display: block;
        width: 198px;
        max-width: 28vw;
        height: 56px;
        object-fit: contain;
        object-position: left center;
      }

      @media (max-width: 560px) {
        min-width: auto;
        flex-basis: 126px;
        img { width: 120px; height: 48px; }
      }
    }

    .nav-actions {
      margin-left: auto;
      display: flex;
      align-items: center;
      gap: var(--space-3);
      min-width: 0;
      flex: 0 0 auto;

      @media (max-width: 640px) { gap: var(--space-2); }
    }

    .icon-btn {
      width: 40px; height: 40px;
      border-radius: var(--radius-md);
      border: 1px solid var(--border-default);
      background: var(--bg-surface);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      color: var(--text-secondary);
      transition: all var(--transition-fast);

      &:hover {
        border-color: var(--brand-primary);
        color: var(--brand-primary);
        background: rgba(255, 213, 0, 0.10);
      }
    }

    .user-menu {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: 6px 12px 6px 6px;
      border-radius: var(--radius-full);
      border: 1px solid var(--border-default);
      background: var(--bg-surface);
      cursor: pointer;
      transition: all var(--transition-fast);
      min-width: 0;
      max-width: 220px;
      overflow: hidden;

      &:hover { border-color: var(--border-strong); box-shadow: var(--shadow-sm); }

      .user-name {
        font-size: 0.875rem;
        font-weight: 500;
        color: var(--text-primary);
        max-width: 120px;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      > svg { flex-shrink: 0; }

      @media (max-width: 640px) {
        max-width: 64px;
        padding-right: 6px;
        .user-name, > svg { display: none; }
      }
    }

    .hamburger {
      display: none;
      @media (max-width: 768px) { display: flex; }
    }
    .navbar.no-sidebar .hamburger { display: flex; }

    .notif-badge {
      position: relative;

      .badge-dot {
        position: absolute;
        top: 6px; right: 6px;
        width: 8px; height: 8px;
        border-radius: 50%;
        background: var(--error);
        border: 2px solid var(--bg-surface);
      }
    }

    .lang-selector {
      display: flex;
      align-items: center;
      gap: var(--space-1);
      padding: 6px 10px;
      border-radius: var(--radius-md);
      border: 1px solid var(--border-default);
      background: var(--bg-surface);
      cursor: pointer;
      font-size: 0.8125rem;
      font-weight: 500;
      color: var(--text-secondary);
      transition: all var(--transition-fast);

      &:hover { border-color: var(--brand-primary); color: var(--brand-primary); }
    }

  `],
  template: `
    <nav class="navbar" [class.collapsed]="collapsed" [class.no-sidebar]="noSidebar">
      <button class="icon-btn hamburger" (click)="onMenuToggle()">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M3 12h18M3 6h18M3 18h18"/>
        </svg>
      </button>

      <a class="brand-link" routerLink="/home" aria-label="Twenda Kumosi">
        <img [src]="logoSrc()" alt="Twenda Kumosi">
      </a>

      @if (pageTitle) {
        <span class="nav-title">{{ pageTitle }}</span>
      }

      <div class="nav-actions">
        <!-- Language Toggle -->
        <button class="lang-selector" (click)="toggleLang()">
          {{ themeService.language() === 'pt' ? '🇵🇹 PT' : '🇬🇧 EN' }}
        </button>

        <!-- Theme Toggle -->
        <button class="icon-btn" (click)="themeService.toggleTheme()" [title]="themeService.isDark() ? 'Modo claro' : 'Modo escuro'">
          @if (themeService.isDark()) {
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 3a9 9 0 109 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 01-4.4 2.26 5.403 5.403 0 01-3.14-9.8c-.44-.06-.9-.1-1.36-.1z"/>
            </svg>
          } @else {
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="5"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/>
            </svg>
          }
        </button>

        <!-- Notifications -->
        @if (auth.isAuthenticated()) {
          <a class="icon-btn notif-badge" routerLink="/notifications" title="Notificacoes">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9M13.73 21a2 2 0 01-3.46 0"/>
            </svg>
            @if (unreadNotifications() > 0) {
              <span class="badge-dot"></span>
            }
          </a>

          <!-- User Menu -->
          <a class="user-menu" [routerLink]="profileLink()" title="Meu perfil">
            <div class="avatar avatar--sm">
              @if (auth.currentUser()?.avatar) {
                <img [src]="avatarSrc(auth.currentUser()?.avatar)" [alt]="auth.currentUser()?.name">
              } @else {
                {{ getInitials(auth.currentUser()?.name) }}
              }
            </div>
            <span class="user-name">{{ auth.currentUser()?.name }}</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <path d="M6 9l6 6 6-6"/>
            </svg>
          </a>
        } @else {
          <a href="/auth/login" class="btn btn--primary btn--sm">{{ 'NAV.LOGIN' | translate }}</a>
        }
      </div>
    </nav>
  `
})
export class NavbarComponent implements OnInit, OnDestroy {
  @Input() collapsed = false;
  @Input() noSidebar = false;
  @Input() pageTitle = '';

  auth = inject(AuthService);
  themeService = inject(ThemeService);
  private http = inject(HttpClient);
  private notificationTimer?: ReturnType<typeof setInterval>;
  unreadNotifications = signal(0);

  ngOnInit(): void {
    if (!this.auth.isAuthenticated()) return;
    this.loadUnreadNotifications();
    this.notificationTimer = setInterval(() => this.loadUnreadNotifications(), 30000);
  }

  ngOnDestroy(): void {
    if (this.notificationTimer) clearInterval(this.notificationTimer);
  }

  getInitials(name?: string): string {
    if (!name) return '?';
    return name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase();
  }

  onMenuToggle(): void {
    if (this.noSidebar) {
      this.themeService.toggleMobileSidebar();
      return;
    }
    if (window.innerWidth <= 768) {
      this.themeService.toggleMobileSidebar();
      return;
    }
    this.themeService.toggleSidebar();
  }

  toggleLang(): void {
    const newLang = this.themeService.language() === 'pt' ? 'en' : 'pt';
    this.themeService.setLanguage(newLang);
  }

  profileLink(): unknown[] {
    const user = this.auth.currentUser();
    return ['/profiles', user?.uuid || user?.id || 'me'];
  }

  logoSrc(): string {
    return this.themeService.isDark()
      ? 'assets/twenda_kumosi_logo.png'
      : 'assets/twenda_kumosi_logo_black_text.png';
  }

  avatarSrc(avatar?: string): string {
    if (!avatar) return '';
    if (/^https?:\/\//i.test(avatar) || avatar.startsWith('data:')) return avatar;
    const apiRoot = environment.apiUrl.replace(/\/api\/v1\/?$/, '');
    return `${apiRoot}/${avatar.replace(/^\/+/, '')}`;
  }

  private loadUnreadNotifications(): void {
    this.http.get<any>(`${environment.apiUrl}/notifications`, { params: { unread: '1', per_page: '1' } }).subscribe({
      next: res => {
        const data = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        this.unreadNotifications.set(Number(res?.meta?.unread_count ?? res?.unread_count ?? data.length));
      },
      error: () => this.unreadNotifications.set(0)
    });
  }
}
