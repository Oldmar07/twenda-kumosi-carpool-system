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
        flex-shrink: 0;
        opacity: 0.7;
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
      .nav-label, .nav-badge { opacity: 0; width: 0; }
      .nav-item { justify-content: center; padding: 12px; }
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

      .collapsed & { justify-content: center; }
    }

    .toggle-btn {
      position: absolute;
      right: -12px;
      top: calc(var(--navbar-height) - 20px);
      width: 24px; height: 24px;
      border-radius: 50%;
      background: var(--bg-surface);
      border: 1px solid var(--border-default);
      cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      color: var(--text-muted);
      transition: all var(--transition-fast);
      z-index: 10;

      &:hover { background: var(--brand-primary); color: #111111; border-color: var(--brand-primary); }

      @media (max-width: 768px) { display: none; }
    }
  `],
  template: `
    <aside class="sidebar" [class.collapsed]="themeService.sidebarCollapsed()" [class.mobile-open]="mobileOpen">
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
                 [routerLinkActiveOptions]="{exact: item.route === '/home'}">
                <svg class="nav-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" [innerHTML]="item.icon"></svg>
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

  auth = inject(AuthService);
  themeService = inject(ThemeService);

  getNavSections(): { label: string; items: NavItem[] }[] {
    const role = this.auth.currentUser()?.role;
    const sections = [];

    sections.push({
      label: 'Principal',
      items: [
        { label: 'Início', route: '/home', icon: '<path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9,22 9,12 15,12 15,22"/>' }
      ]
    });

    if (role === 'driver') {
      sections.push({
        label: 'Motorista',
        items: [
          { label: 'Dashboard', route: '/driver/dashboard', icon: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>' },
          { label: 'Nova Viagem', route: '/driver/trips/create', icon: '<circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>' },
          { label: 'Chat', route: '/chat', icon: '<path d="M21 15a4 4 0 01-4 4H8l-5 3V7a4 4 0 014-4h10a4 4 0 014 4z"/>' },
          { label: 'Passageiros', route: '/driver/history', icon: '<path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>' },
          { label: 'Histórico', route: '/driver/history', icon: '<circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/>' },
          { label: 'Ganhos', route: '/driver/earnings', icon: '<line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>' },
          { label: 'Avaliações', route: '/driver/ratings', icon: '<polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/>' }
        ]
      });
    }

    if (role === 'passenger') {
      sections.push({
        label: 'Passageiro',
        items: [
          { label: 'Pesquisar', route: '/passenger/search', icon: '<circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>' },
          { label: 'Reservas', route: '/passenger/bookings', icon: '<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14,2 14,8 20,8"/>' },
          { label: 'Chat', route: '/chat', icon: '<path d="M21 15a4 4 0 01-4 4H8l-5 3V7a4 4 0 014-4h10a4 4 0 014 4z"/>' },
          { label: 'Histórico', route: '/passenger/history', icon: '<circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/>' },
          { label: 'Avaliações', route: '/passenger/ratings', icon: '<polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/>' }
        ]
      });
    }

    if (role === 'admin') {
      sections.push({
        label: 'Administração',
        items: [
          { label: 'Dashboard', route: '/admin/dashboard', icon: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/>' },
          { label: 'Utilizadores', route: '/admin/users', icon: '<path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75"/>' },
          { label: 'Viagens', route: '/admin/trips', icon: '<circle cx="12" cy="12" r="10"/><polygon points="10,8 16,12 10,16"/>' },
          { label: 'Logs do Sistema', route: '/admin/logs', icon: '<path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/><polyline points="14,2 14,8 20,8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>' }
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
