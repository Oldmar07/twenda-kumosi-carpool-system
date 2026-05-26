import { Component, inject, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ThemeService } from '../../../core/services/theme.service';

interface NavItem {
  label: string;
  route: string;
  icon: string;
  roles?: string[];
  badge?: number;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  styles: [`
    .sidebar {
      position: fixed;
      left: 0; top: 0; bottom: 0;
      width: var(--sidebar-width);
      background: var(--bg-sidebar);
      display: flex;
      flex-direction: column;
      z-index: var(--z-sidebar);
      transition: width var(--transition-base), transform var(--transition-base);
      overflow: hidden;

      &.collapsed { width: var(--sidebar-collapsed); }

      &.overlay {
        width: var(--sidebar-width) !important;
        transform: translateX(-100%);
        box-shadow: var(--shadow-xl);

        &.mobile-open { transform: translateX(0); }

        .toggle-btn { display: none; }
      }

      @media (max-width: 768px) {
        transform: translateX(-100%);
        width: var(--sidebar-width) !important;

        &.mobile-open { transform: translateX(0); }
      }
    }

    .sidebar-logo {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: 10px var(--space-4);
      height: var(--navbar-height);
      border-bottom: 1px solid rgba(255,255,255,0.06);
      flex-shrink: 0;
      text-decoration: none;

      .logo-full {
        width: 236px;
        height: 70px;
        object-fit: contain;
        object-position: left center;
        transition: width var(--transition-base), opacity var(--transition-fast);
      }

      .collapsed & .logo-full {
        width: 58px;
        object-position: left center;
      }

      &:hover .logo-full { opacity: 0.9; }
    }

    .sidebar-nav {
      flex: 1;
      overflow-y: auto;
      overflow-x: hidden;
      padding: var(--space-4) var(--space-3);

      &::-webkit-scrollbar { width: 0; }
    }

    .nav-section {
      margin-bottom: var(--space-6);

      .nav-section__label {
        font-size: 0.65rem;
        font-weight: 600;
        letter-spacing: 0.1em;
        text-transform: uppercase;
        color: rgba(255,255,255,0.25);
        padding: 0 var(--space-3);
        margin-bottom: var(--space-2);
        white-space: nowrap;
        overflow: hidden;
        transition: opacity var(--transition-base);

        .collapsed & { opacity: 0; }
      }
    }

    .nav-item {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: 10px var(--space-3);
      border-radius: var(--radius-md);
      color: var(--text-sidebar);
      cursor: pointer;
      text-decoration: none;
      transition: all var(--transition-fast);
      margin-bottom: 2px;
      position: relative;
      white-space: nowrap;
      overflow: hidden;

      .nav-icon {
        width: 20px; height: 20px;
        min-width: 20px;
        flex-shrink: 0;
        opacity: 0.7;
        color: currentColor;
        stroke: currentColor;
        overflow: visible;
        transition: opacity var(--transition-fast);
      }

      .nav-label {
        font-size: 0.9rem;
        font-weight: 450;
        flex: 1;
        transition: opacity var(--transition-base);
      }

      .nav-badge {
        background: var(--brand-primary);
        color: #111111;
        font-size: 0.65rem;
        font-weight: 600;
        padding: 1px 6px;
        border-radius: var(--radius-full);
        flex-shrink: 0;
      }

      &:hover {
        background: var(--bg-sidebar-hover);
        color: white;

        .nav-icon { opacity: 1; }
      }

      &.active {
        background: var(--bg-sidebar-hover);
        color: white;

        .nav-icon { opacity: 1; }

        &::before {
          content: '';
          position: absolute;
          left: 0; top: 6px; bottom: 6px;
          width: 3px;
          background: var(--brand-primary);
          border-radius: 0 var(--radius-xs) var(--radius-xs) 0;
        }
      }
    }

    .collapsed {
      .nav-label, .nav-badge { opacity: 0; width: 0; display: none; }
      .nav-item {
        justify-content: center;
        width: 44px;
        height: 44px;
        padding: 0;
        margin: 0 auto 6px;
        overflow: visible;
      }
      .nav-icon {
        width: 22px;
        height: 22px;
        min-width: 22px;
        opacity: 0.82;
      }
      .nav-item.active .nav-icon,
      .nav-item:hover .nav-icon { opacity: 1; }
      .nav-section__label { opacity: 0; }
    }

    .sidebar-footer {
      padding: var(--space-4) var(--space-3);
      border-top: 1px solid rgba(255,255,255,0.06);
      flex-shrink: 0;
    }

    .user-card {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      padding: var(--space-3);
      border-radius: var(--radius-md);
      transition: background var(--transition-fast);
      cursor: pointer;
      overflow: hidden;

      &:hover { background: rgba(255,255,255,0.05); }

      .user-info {
        flex: 1;
        min-width: 0;
        transition: opacity var(--transition-base);

        .name { font-size: 0.875rem; font-weight: 500; color: white; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
        .role { font-size: 0.75rem; color: rgba(255,255,255,0.45); }
      }

      .collapsed & .user-info { opacity: 0; width: 0; }
      .collapsed & {
        justify-content: center;
        padding: var(--space-2) 0;
      }
    }

    .logout-btn {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      width: 100%;
      padding: 10px var(--space-3);
      border: none;
      background: none;
      color: rgba(255,255,255,0.45);
      cursor: pointer;
      border-radius: var(--radius-md);
      font-size: 0.875rem;
      font-family: var(--font-body);
      transition: all var(--transition-fast);
      margin-top: var(--space-2);
      overflow: hidden;
      white-space: nowrap;

      &:hover { background: rgba(239, 68, 68, 0.15); color: #EF4444; }

      .collapsed & {
        justify-content: center;
        width: 44px;
        height: 44px;
        padding: 0;
        margin: var(--space-2) auto 0;
        overflow: visible;
      }

      .collapsed & span { display: none; }
      .collapsed & svg { width: 21px; height: 21px; flex-shrink: 0; }
    }

    .collapsed .logout-btn span { display: none; }
    .collapsed .logout-btn svg { width: 21px; height: 21px; flex-shrink: 0; }
    .collapsed .user-card .user-info { display: none; }

    .toggle-btn {
      position: absolute;
      right: 12px;
      top: calc(var(--navbar-height) - 18px);
      width: 34px; height: 34px;
      border-radius: 50%;
      background: var(--bg-card);
      border: 1px solid var(--border-strong);
      cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      color: var(--text-primary);
      box-shadow: var(--shadow-md);
      transition: background var(--transition-fast), color var(--transition-fast), border-color var(--transition-fast), transform var(--transition-fast);
      z-index: 20;

      &:hover { background: var(--brand-primary); color: #111111; border-color: var(--brand-primary); transform: translateY(-1px); }

      .collapsed & { right: 11px; }

      @media (max-width: 768px) { display: none; }
    }

    .mobile-close-btn {
      display: none;
      position: absolute;
      right: 14px;
      top: 14px;
      width: 38px;
      height: 38px;
      border-radius: var(--radius-md);
      border: 1px solid rgba(255,255,255,0.12);
      background: rgba(255,255,255,0.06);
      color: white;
      cursor: pointer;
      align-items: center;
      justify-content: center;
      z-index: 24;
      transition: background var(--transition-fast), color var(--transition-fast), border-color var(--transition-fast);

      &:hover {
        background: var(--brand-primary);
        border-color: var(--brand-primary);
        color: #111111;
      }

      @media (max-width: 768px) {
        display: flex;
      }
    }
  `],
  template: `
    <aside class="sidebar" [class.collapsed]="themeService.sidebarCollapsed()" [class.mobile-open]="mobileOpen || themeService.mobileSidebarOpen()" [class.overlay]="overlay">
      <button class="mobile-close-btn" type="button" (click)="themeService.closeMobileSidebar()" title="Fechar menu" aria-label="Fechar menu">
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round">
          <path d="M18 6L6 18M6 6l12 12"/>
        </svg>
      </button>

      <!-- Toggle button -->
      <button class="toggle-btn" (click)="themeService.toggleSidebar()" [title]="themeService.sidebarCollapsed() ? 'Expandir' : 'Recolher'">
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
          @if (themeService.sidebarCollapsed()) {
            <path d="M9 18l6-6-6-6"/>
          } @else {
            <path d="M15 18l-6-6 6-6"/>
          }
        </svg>
      </button>

      <!-- Logo -->
      <a class="sidebar-logo" routerLink="/">
        <img class="logo-full" src="assets/twenda_kumosi_logo.png" alt="Twenda Kumosi">
      </a>

      <!-- Navigation -->
      <nav class="sidebar-nav">
        @for (section of getNavSections(); track section.label) {
          <div class="nav-section">
            <div class="nav-section__label">{{ section.label }}</div>
            @for (item of section.items; track item.route) {
              <a class="nav-item"
                 [routerLink]="item.route"
                 routerLinkActive="active"
                 [routerLinkActiveOptions]="{exact: item.route === '/home'}"
                 (click)="themeService.closeMobileSidebar()">
                <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
                  @switch (item.icon) {
                    @case ('home') {
                      <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>
                      <polyline points="9,22 9,12 15,12 15,22"/>
                    }
                    @case ('dashboard') {
                      <rect x="3" y="3" width="7" height="7"/>
                      <rect x="14" y="3" width="7" height="7"/>
                      <rect x="14" y="14" width="7" height="7"/>
                      <rect x="3" y="14" width="7" height="7"/>
                    }
                    @case ('plus') {
                      <circle cx="12" cy="12" r="10"/>
                      <line x1="12" y1="8" x2="12" y2="16"/>
                      <line x1="8" y1="12" x2="16" y2="12"/>
                    }
                    @case ('chat') {
                      <path d="M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"/>
                    }
                    @case ('history') {
                      <circle cx="12" cy="12" r="10"/>
                      <polyline points="12,6 12,12 16,14"/>
                    }
                    @case ('money') {
                      <line x1="12" y1="1" x2="12" y2="23"/>
                      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
                    }
                    @case ('star') {
                      <polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/>
                    }
                    @case ('search') {
                      <circle cx="11" cy="11" r="8"/>
                      <line x1="21" y1="21" x2="16.65" y2="16.65"/>
                    }
                    @case ('file') {
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                      <polyline points="14,2 14,8 20,8"/>
                    }
                    @case ('users') {
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>
                      <circle cx="9" cy="7" r="4"/>
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87"/>
                      <path d="M16 3.13a4 4 0 0 1 0 7.75"/>
                    }
                    @case ('profile') {
                      <path d="M20 21a8 8 0 0 0-16 0"/>
                      <circle cx="12" cy="7" r="4"/>
                    }
                    @case ('play') {
                      <circle cx="12" cy="12" r="10"/>
                      <polygon points="10,8 16,12 10,16"/>
                    }
                    @default {
                      <circle cx="12" cy="12" r="9"/>
                    }
                  }
                </svg>
                <span class="nav-label">{{ item.label }}</span>
                @if (item.badge) {
                  <span class="nav-badge">{{ item.badge }}</span>
                }
              </a>
            }
          </div>
        }
      </nav>

      <!-- Footer -->
      <div class="sidebar-footer">
        @if (auth.isAuthenticated()) {
          <div class="user-card">
            <div class="avatar avatar--sm">
              {{ getInitials(auth.currentUser()?.name) }}
            </div>
            <div class="user-info">
              <div class="name">{{ auth.currentUser()?.name }}</div>
              <div class="role">{{ getRoleLabel(auth.currentUser()?.role) }}</div>
            </div>
          </div>
          <button class="logout-btn" (click)="onLogout()">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>
            </svg>
            <span>Sair</span>
          </button>
        }
      </div>
    </aside>
  `
})
export class SidebarComponent {
  @Input() mobileOpen = false;
  @Input() overlay = false;

  auth = inject(AuthService);
  themeService = inject(ThemeService);

  getNavSections(): { label: string; items: NavItem[] }[] {
    const role = this.auth.currentUser()?.role;
    const sections = [];

    sections.push({
      label: 'Principal',
      items: [
        { label: 'Início', route: '/home', icon: 'home' }
      ]
    });

    if (role === 'driver') {
      sections.push({
        label: 'Motorista',
        items: [
          { label: 'Dashboard', route: '/driver/dashboard', icon: 'dashboard' },
          { label: 'Nova Viagem', route: '/driver/trips/create', icon: 'plus' },
          { label: 'Chat', route: '/chat', icon: 'chat' },
          { label: 'Histórico', route: '/driver/history', icon: 'history' },
          { label: 'Ganhos', route: '/driver/earnings', icon: 'money' },
          { label: 'Avaliações', route: '/driver/ratings', icon: 'star' }
        ]
      });
    }

    if (role === 'passenger') {
      sections.push({
        label: 'Passageiro',
        items: [
          { label: 'Perfil', route: '/profiles/me', icon: 'profile' },
          { label: 'Pesquisar', route: '/passenger/search', icon: 'search' },
          { label: 'Reservas', route: '/passenger/bookings', icon: 'file' },
          { label: 'Chat', route: '/chat', icon: 'chat' },
          { label: 'Histórico', route: '/passenger/history', icon: 'history' },
          { label: 'Avaliações', route: '/passenger/ratings', icon: 'star' }
        ]
      });
    }

    if (role === 'admin') {
      sections.push({
        label: 'Administração',
        items: [
          { label: 'Dashboard', route: '/admin/dashboard', icon: 'dashboard' },
          { label: 'Utilizadores', route: '/admin/users', icon: 'users' },
          { label: 'Viagens', route: '/admin/trips', icon: 'play' },
          { label: 'Logs do Sistema', route: '/admin/logs', icon: 'file' }
        ]
      });
    }

    return sections;
  }

  getInitials(name?: string): string {
    if (!name) return '?';
    return name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase();
  }

  getRoleLabel(role?: string): string {
    const labels: Record<string, string> = { admin: 'Administrador', driver: 'Motorista', passenger: 'Passageiro' };
    return labels[role || ''] || 'Utilizador';
  }

  onLogout(): void {
    this.auth.logout().subscribe();
  }
}
