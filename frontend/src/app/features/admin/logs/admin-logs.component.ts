import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { ThemeService } from '../../../core/services/theme.service';
import { SystemLog } from '../../../core/models';
import { NavbarComponent } from '../../../shared/components/navbar/navbar.component';
import { SidebarComponent } from '../../../shared/components/sidebar/sidebar.component';

@Component({
  selector: 'app-admin-logs',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent, SidebarComponent],
  template: `
    <div class="page-layout">
      <app-sidebar />
      <app-navbar [collapsed]="theme.sidebarCollapsed()" pageTitle="Logs do sistema" />

      <main class="page-content" [class.page-content--sidebar-collapsed]="theme.sidebarCollapsed()">
        <div class="page-inner">
          <div class="logs-hero">
            <div>
              <span class="badge badge--info">Auditoria</span>
              <h1>Logs do sistema</h1>
              <p>Rastreie autenticacao, reservas, verificacoes de email, operacoes administrativas e eventos de seguranca.</p>
            </div>
            <div class="live-pill"><span class="status-dot status-dot--online status-dot--pulsing"></span> Monitorizacao ativa</div>
          </div>

          <section class="admin-toolbar card p-4">
            <div class="search-bar"><input [(ngModel)]="search" placeholder="Pesquisar nos logs"></div>
            <select class="form-select" [(ngModel)]="action">
              <option value="">Todas as acoes</option>
              <option value="login">Login</option>
              <option value="booking">Reservas</option>
              <option value="admin">Admin</option>
              <option value="email">Email</option>
            </select>
          </section>

          <section class="card overflow-hidden">
            @if (loading()) {
              <div class="empty-state"><div class="spinner spinner--lg"></div><div class="empty-state__title">A carregar logs</div></div>
            } @else {
              <table class="data-table">
                <thead><tr><th>Acao</th><th>Descricao</th><th>Utilizador</th><th>IP</th><th>Data</th></tr></thead>
                <tbody>
                  @for (log of filtered(); track log.id) {
                    <tr>
                      <td><span class="badge" [class]="level(log.action)">{{ log.action }}</span></td>
                      <td>{{ log.description }}</td>
                      <td>{{ log.user?.name || 'Sistema' }}</td>
                      <td class="text-muted">{{ log.ip_address || '-' }}</td>
                      <td>{{ log.created_at | date:'dd/MM/yyyy HH:mm:ss' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            }
          </section>
        </div>
      </main>
    </div>
  `,
  styles: [`
    .logs-hero { display:flex; justify-content:space-between; align-items:flex-end; gap:var(--space-6); padding:var(--space-8); margin-bottom:var(--space-6); border-radius:var(--radius-2xl); background:linear-gradient(135deg, var(--bg-surface), rgba(59,130,246,.08)); border:1px solid var(--border-default); }
    .logs-hero h1 { margin:var(--space-3) 0; font-size:clamp(1.8rem,4vw,3rem); }
    .logs-hero p { max-width:680px; }
    .live-pill { display:flex; align-items:center; gap:var(--space-2); padding:var(--space-3) var(--space-4); border-radius:var(--radius-full); background:var(--success-bg); color:var(--success); font-weight:600; white-space:nowrap; }
    .admin-toolbar { display:grid; grid-template-columns:1fr 220px; gap:var(--space-4); margin-bottom:var(--space-6); }
    @media (max-width:780px) { .logs-hero { flex-direction:column; align-items:flex-start; } .admin-toolbar { grid-template-columns:1fr; } }
  `]
})
export class AdminLogsComponent implements OnInit {
  theme = inject(ThemeService);
  private admin = inject(AdminService);

  logs = signal<SystemLog[]>([]);
  loading = signal(true);
  search = '';
  action = '';

  filtered(): SystemLog[] {
    const q = this.search.toLowerCase();
    return this.logs()
      .filter(log => !this.action || log.action.includes(this.action))
      .filter(log => !q || `${log.action} ${log.description} ${log.user?.name} ${log.ip_address}`.toLowerCase().includes(q));
  }

  ngOnInit(): void { this.loadLogs(); }

  loadLogs(): void {
    this.loading.set(true);
    this.admin.getLogs({ search: this.search, action: this.action, per_page: 40 }).subscribe({
      next: res => { this.logs.set(res.data); this.loading.set(false); },
      error: () => { this.logs.set([]); this.loading.set(false); }
    });
  }

  level(action: string): string {
    if (action.includes('disabled') || action.includes('failed')) return 'badge--error';
    if (action.includes('email')) return 'badge--warning';
    if (action.includes('confirmed') || action.includes('success')) return 'badge--success';
    return 'badge--info';
  }
}
