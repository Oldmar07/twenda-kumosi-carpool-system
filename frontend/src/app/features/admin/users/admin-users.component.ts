import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../../core/services/admin.service';
import { ThemeService } from '../../../core/services/theme.service';
import { ToastService } from '../../../core/services/toast.service';
import { NavbarComponent } from '../../../shared/components/navbar/navbar.component';
import { SidebarComponent } from '../../../shared/components/sidebar/sidebar.component';
import { User } from '../../../core/models';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NavbarComponent, SidebarComponent],
  styles: [`
    .layout { display: flex; min-height: 100vh; }
    .content { flex: 1; margin-left: var(--sidebar-width); padding-top: var(--navbar-height); transition: margin-left var(--transition-base); }
    .content.collapsed { margin-left: var(--sidebar-collapsed); }
    @media (max-width: 768px) { .content { margin-left: 0 !important; } }

    .inner { padding: var(--space-8); max-width: 1400px; margin: 0 auto; }

    .toolbar {
      display: flex;
      gap: var(--space-4);
      margin-bottom: var(--space-6);
      flex-wrap: wrap;
      align-items: center;
    }

    .table-container {
      background: var(--bg-card);
      border-radius: var(--radius-xl);
      border: 1px solid var(--border-default);
      overflow: hidden;
    }

    .user-cell {
      display: flex;
      align-items: center;
      gap: var(--space-3);

      .user-name { font-weight: 500; font-size: 0.9375rem; }
      .user-email { font-size: 0.8125rem; color: var(--text-muted); }
    }

    .role-badge {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      padding: 4px 10px;
      border-radius: var(--radius-full);
      font-size: 0.75rem;
      font-weight: 600;

      &.admin { background: rgba(239,68,68,0.1); color: #EF4444; }
      &.driver { background: rgba(255,213,0,0.14); color: var(--brand-primary); }
      &.passenger { background: var(--info-bg); color: var(--info); }
    }

    .action-menu {
      display: flex;
      gap: var(--space-2);
      justify-content: flex-end;
    }

    .stat-chips {
      display: flex;
      gap: var(--space-3);
      margin-bottom: var(--space-6);
      flex-wrap: wrap;
    }

    .stat-chip {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      padding: var(--space-3) var(--space-5);
      background: var(--bg-card);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-lg);
      cursor: pointer;
      transition: all var(--transition-fast);
      font-size: 0.875rem;
      font-weight: 500;

      &.active { border-color: var(--brand-primary); background: rgba(255,213,0,0.12); color: var(--brand-primary); }
      &:hover:not(.active) { border-color: var(--border-strong); }

      .count { font-family: var(--font-display); font-weight: 700; font-size: 1rem; }
    }

    .skeleton-table { padding:var(--space-5); display:grid; gap:var(--space-4); }
    .skeleton-row { display:grid; grid-template-columns:44px 1.2fr .8fr 120px; gap:var(--space-4); align-items:center; }
    .skeleton-row span { width:40px; height:40px; }
    .skeleton-row .skeleton--rounded { height:34px; }
    @media (max-width:700px) { .skeleton-row { grid-template-columns:44px 1fr; } .skeleton-row .skeleton:nth-child(n+3) { display:none; } }
  `],
  template: `
    <div class="layout">
      <app-sidebar />
      <app-navbar [collapsed]="themeService.sidebarCollapsed()" pageTitle="Utilizadores" />

      <main class="content" [class.collapsed]="themeService.sidebarCollapsed()">
        <div class="inner">

          <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:var(--space-8)">
            <div>
              <h1 style="font-size:1.5rem;font-weight:700">Gestão de Utilizadores</h1>
              <p style="color:var(--text-muted);font-size:0.875rem">{{ total() }} utilizadores registados</p>
            </div>
            <div style="display:flex;gap:var(--space-3)">
              <button class="btn btn--secondary btn--sm" (click)="exportUsers()">Exportar CSV</button>
            </div>
          </div>

          <!-- Filter chips -->
          <div class="stat-chips">
            @for (filter of roleFilters; track filter.value) {
              <div class="stat-chip" [class.active]="activeRole === filter.value" (click)="filterByRole(filter.value)">
                @if (filter.icon) { <span>{{ filter.icon }}</span> }
                <span>{{ filter.label }}</span>
                <span class="count">{{ filter.count }}</span>
              </div>
            }
          </div>

          <!-- Toolbar -->
          <div class="toolbar">
            <div class="search-bar" style="flex:1;min-width:280px;max-width:420px">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" style="color:var(--text-muted)">
                <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
              </svg>
              <input [(ngModel)]="searchQuery" (input)="onSearch()" placeholder="Pesquisar por nome ou email..." type="text">
            </div>
            <select class="form-select" style="width:160px" [(ngModel)]="statusFilter" (change)="loadUsers()">
              <option value="">Todos os estados</option>
              <option value="active">Ativo</option>
              <option value="inactive">Inativo</option>
            </select>
            <select class="form-select" style="width:160px" [(ngModel)]="sortBy" (change)="loadUsers()">
              <option value="created_at">Mais recentes</option>
              <option value="name">Nome A-Z</option>
              <option value="total_trips">Mais viagens</option>
            </select>
          </div>

          <!-- Table -->
          <div class="table-container">
            @if (loading()) {
              <div class="skeleton-table">
                @for (i of [1,2,3,4,5,6]; track i) {
                  <div class="skeleton-row">
                    <span class="skeleton skeleton--circle"></span>
                    <div class="skeleton skeleton--text"></div>
                    <div class="skeleton skeleton--text"></div>
                    <div class="skeleton skeleton--rounded"></div>
                  </div>
                }
              </div>
            } @else if (users().length === 0) {
              <div class="empty-state">
                <div class="empty-state__icon">
                  <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/>
                  </svg>
                </div>
                <div class="empty-state__title">Nenhum utilizador encontrado</div>
                <div class="empty-state__message">Tente alterar os filtros de pesquisa.</div>
              </div>
            } @else {
              <div style="overflow-x:auto">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Utilizador</th>
                      <th>Tipo</th>
                      <th>Estado</th>
                      <th>Viagens</th>
                      <th>Avaliação</th>
                      <th>Registo</th>
                      <th style="text-align:right">Ações</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (user of users(); track user.id) {
                      <tr>
                        <td>
                          <div class="user-cell">
                            <div class="avatar avatar--sm">{{ getInitials(user.name) }}</div>
                            <div>
                              <div class="user-name">{{ user.name }}</div>
                              <div class="user-email">{{ user.email }}</div>
                            </div>
                          </div>
                        </td>
                        <td>
                          <span class="role-badge {{ user.role }}">
                            {{ getRoleLabel(user.role) }}
                          </span>
                        </td>
                        <td>
                          <div style="display:flex;align-items:center;gap:var(--space-2)">
                            <div class="status-dot" [class.status-dot--online]="user.is_active && !user.is_blocked" [class.status-dot--offline]="!user.is_active || user.is_blocked"></div>
                            <span style="font-size:0.875rem;color:var(--text-secondary)">{{ user.is_blocked ? 'Bloqueado' : (user.is_active ? 'Ativo' : 'Inativo') }}</span>
                          </div>
                        </td>
                        <td>
                          <span style="font-weight:600">{{ user.total_trips || 0 }}</span>
                        </td>
                        <td>
                          @if (user.rating) {
                            <span style="display:flex;align-items:center;gap:4px">
                              <span style="color:var(--brand-gold)">★</span>
                              <strong>{{ user.rating.toFixed(1) }}</strong>
                            </span>
                          } @else {
                            <span style="color:var(--text-muted)">—</span>
                          }
                        </td>
                        <td style="color:var(--text-muted);font-size:0.875rem">
                          {{ formatDate(user.created_at) }}
                        </td>
                        <td>
                          <div class="action-menu">
                            <a class="btn btn--ghost btn--icon" title="Ver detalhes" [routerLink]="['/profiles', user.uuid || user.id]">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                              </svg>
                            </a>
                            <button class="btn btn--ghost btn--icon" [title]="user.is_blocked ? 'Desbloquear' : 'Bloquear'" (click)="toggleStatus(user)">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                @if (!user.is_blocked) {
                                  <path d="M18.36 6.64a9 9 0 11-12.73 0M12 2v10"/>
                                } @else {
                                  <circle cx="12" cy="12" r="10"/><polyline points="12,8 12,16"/><polyline points="8,12 16,12"/>
                                }
                              </svg>
                            </button>
                            <button class="btn btn--ghost btn--icon" title="Eliminar" style="color:var(--error)" (click)="deleteUser(user)">
                              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3,6 5,6 21,6"/><path d="M19,6v14a2,2,0,0,1-2,2H7a2,2,0,0,1-2-2V6m3,0V4a2,2,0,0,1,2-2h4a2,2,0,0,1,2,2v2"/>
                              </svg>
                            </button>
                          </div>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>

              <!-- Pagination -->
              <div style="display:flex;align-items:center;justify-content:space-between;padding:var(--space-5) var(--space-6);border-top:1px solid var(--border-default)">
                <span style="font-size:0.875rem;color:var(--text-muted)">
                  Mostrando {{ (currentPage() - 1) * perPage + 1 }}–{{ Math.min(currentPage() * perPage, total()) }} de {{ total() }}
                </span>
                <div class="pagination">
                  <button class="pagination__btn" (click)="changePage(currentPage() - 1)" [disabled]="currentPage() === 1">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M15 18l-6-6 6-6"/></svg>
                  </button>
                  @for (p of getPages(); track p) {
                    <button class="pagination__btn" [class.active]="p === currentPage()" (click)="changePage(p)">{{ p }}</button>
                  }
                  <button class="pagination__btn" (click)="changePage(currentPage() + 1)" [disabled]="currentPage() === lastPage()">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 18l6-6-6-6"/></svg>
                  </button>
                </div>
              </div>
            }
          </div>

        </div>
      </main>
    </div>
  `
})
export class AdminUsersComponent implements OnInit {
  themeService = inject(ThemeService);
  private adminService = inject(AdminService);
  private toast = inject(ToastService);

  users = signal<User[]>([]);
  loading = signal(true);
  total = signal(0);
  currentPage = signal(1);
  lastPage = signal(1);
  perPage = 15;

  searchQuery = '';
  activeRole = '';
  statusFilter = '';
  sortBy = 'created_at';
  Math = Math;

  roleFilters = [
    { value: '', label: 'Todos', icon: '', count: 0 },
    { value: 'passenger', label: 'Passageiros', icon: '', count: 0 },
    { value: 'driver', label: 'Motoristas', icon: '', count: 0 },
    { value: 'admin', label: 'Admins', icon: '', count: 0 }
  ];

  ngOnInit(): void {
    this.loadRoleCounts();
    this.loadUsers();
  }

  loadUsers(): void {
    this.loading.set(true);
    const params: Record<string, string | number> = {
      page: this.currentPage(),
      per_page: this.perPage,
      role: this.activeRole,
      search: this.searchQuery,
      sort_by: this.sortBy
    };
    if (this.statusFilter === 'active') params['blocked'] = 0;
    if (this.statusFilter === 'inactive') params['blocked'] = 1;

    this.adminService.getUsers(params).subscribe({
      next: (res) => {
        this.users.set(this.sortUsers(res.data));
        this.total.set(res.meta.total);
        this.lastPage.set(res.meta.last_page);
        this.loading.set(false);
      },
      error: () => {
        this.users.set([]);
        this.total.set(0);
        this.lastPage.set(1);
        this.loading.set(false);
      }
    });
  }

  loadRoleCounts(): void {
    this.adminService.getStats().subscribe({
      next: stats => {
        this.roleFilters = this.roleFilters.map(filter => ({
          ...filter,
          count: filter.value === 'passenger'
            ? stats.total_passengers
            : filter.value === 'driver'
              ? stats.total_drivers
              : filter.value === 'admin'
                ? Math.max(stats.total_users - stats.total_passengers - stats.total_drivers, 0)
                : stats.total_users
        }));
      },
      error: () => undefined
    });
  }

  filterByRole(role: string): void {
    this.activeRole = role;
    this.currentPage.set(1);
    this.loadUsers();
  }

  onSearch(): void {
    this.currentPage.set(1);
    this.loadUsers();
  }

  changePage(p: number): void {
    if (p < 1 || p > this.lastPage()) return;
    this.currentPage.set(p);
    this.loadUsers();
  }

  getPages(): number[] {
    const pages: number[] = [];
    const last = this.lastPage();
    const cur = this.currentPage();
    for (let p = Math.max(1, cur - 2); p <= Math.min(last, cur + 2); p++) pages.push(p);
    return pages;
  }

  toggleStatus(user: User): void {
    const request = !user.is_blocked
      ? this.adminService.blockUser(user.uuid || user.id)
      : this.adminService.unblockUser(user.uuid || user.id);

    request.subscribe({
      next: () => {
        this.users.update(us => us.map(u => u.id === user.id ? { ...u, is_blocked: !user.is_blocked } : u));
        this.toast.success(user.is_blocked ? 'Utilizador desbloqueado' : 'Utilizador bloqueado');
      },
      error: () => this.toast.error('Erro', 'Não foi possível alterar o estado.')
    });
  }

  deleteUser(user: User): void {
    if (!confirm(`Eliminar o utilizador "${user.name}"? Esta ação é irreversível.`)) return;
    this.adminService.deleteUser(user.uuid || user.id).subscribe({
      next: () => {
        this.users.update(us => us.filter(u => u.id !== user.id));
        this.toast.success('Utilizador eliminado');
      },
      error: () => this.toast.error('Erro', 'Não foi possível eliminar.')
    });
  }

  exportUsers(): void {
    this.adminService.exportUsersCSV().subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a'); a.href = url; a.download = `utilizadores-${Date.now()}.csv`; a.click();
        URL.revokeObjectURL(url);
        this.toast.success('Exportado!');
      },
      error: () => this.toast.error('Erro', 'Não foi possível exportar.')
    });
  }

  getInitials(name: string): string {
    return name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase();
  }

  getRoleLabel(role: string): string {
    return { admin: 'Admin', driver: 'Motorista', passenger: 'Passageiro' }[role] || role;
  }

  getRoleIcon(role: string): string {
    return { admin: 'ADM', driver: 'DRV', passenger: 'PSG' }[role] || 'USR';
  }

  formatDate(dt?: string): string {
    if (!dt) return '—';
    return new Date(dt).toLocaleDateString('pt-AO', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  private sortUsers(users: User[]): User[] {
    return [...users].sort((a, b) => {
      if (this.sortBy === 'name') return a.name.localeCompare(b.name, 'pt-AO');
      if (this.sortBy === 'total_trips') return Number(b.total_trips || 0) - Number(a.total_trips || 0);
      return new Date(b.created_at || '').getTime() - new Date(a.created_at || '').getTime();
    });
  }
}
