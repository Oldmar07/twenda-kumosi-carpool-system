import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { timer } from 'rxjs';
import { switchMap } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AdminService } from '../../../core/services/admin.service';
import { ThemeService } from '../../../core/services/theme.service';
import { AdminStats } from '../../../core/models';
import { NavbarComponent } from '../../../shared/components/navbar/navbar.component';
import { SidebarComponent } from '../../../shared/components/sidebar/sidebar.component';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, BaseChartDirective, NavbarComponent, SidebarComponent],
  template: `
    <div class="page-layout">
      <app-sidebar />
      <app-navbar [collapsed]="theme.sidebarCollapsed()" pageTitle="Admin Analytics" />
      <main class="page-content" [class.page-content--sidebar-collapsed]="theme.sidebarCollapsed()">
        <div class="page-inner">
          <div class="page-header flex justify-between items-center">
            <div>
              <h1 class="page-header__title">Dashboard administrativo</h1>
              <p class="page-header__subtitle">Metricas, operacao em tempo real e gestao da plataforma.</p>
            </div>
            <div class="page-header__actions">
              <button class="btn btn--secondary btn--sm" (click)="export('csv')">Exportar CSV</button>
              <button class="btn btn--primary btn--sm" (click)="export('pdf')">Exportar PDF</button>
            </div>
          </div>

          @if (loading()) {
            <div class="stats-grid">
              @for (i of skeleton; track i) { <div class="skeleton skeleton--rounded" style="height:150px"></div> }
            </div>
          } @else {
            <div class="stats-grid stagger">
              @for (card of statCards(); track card.label) {
                <div class="stat-card" [class]="card.kind">
                  <div class="stat-icon" [style.background]="card.bg" [style.color]="card.color">{{ card.icon }}</div>
                  <div class="stat-value">{{ card.value }}</div>
                  <div class="stat-label">{{ card.label }}</div>
                  <div class="stat-change stat-change--up">{{ card.change }}</div>
                </div>
              }
            </div>
          }

          <div class="admin-grid">
            <section class="card p-6">
              <div class="section__header">
                <h2 class="section__title">Viagens e faturamento</h2>
                <span class="badge badge--success"><span class="status-dot status-dot--online"></span> tempo real</span>
              </div>
              <canvas baseChart [data]="revenueChart.data" [options]="revenueChart.options" [type]="'line'"></canvas>
            </section>

            <section class="card p-6">
              <div class="section__header">
                <h2 class="section__title">Utilizadores por perfil</h2>
                <a routerLink="/admin/users" class="btn btn--ghost btn--sm">Gerir</a>
              </div>
              <canvas baseChart [data]="usersChart.data" [options]="usersChart.options" [type]="'doughnut'"></canvas>
            </section>
          </div>

          <div class="admin-grid admin-grid--equal">
            <section class="card p-6 equal-card">
              <div class="section__header">
                <h2 class="section__title">Rotas mais utilizadas</h2>
                <a routerLink="/admin/trips" class="btn btn--ghost btn--sm">Ver viagens</a>
              </div>
              <div class="routes-table-wrap">
                <table class="data-table">
                  <thead><tr><th>Rota</th><th>Viagens</th><th>Receita</th></tr></thead>
                  <tbody>
                    @for (route of stats()?.top_routes || []; track route.origin + route.destination) {
                      <tr>
                        <td><strong>{{ route.origin }}</strong> -> {{ route.destination }}</td>
                        <td>{{ route.count }}</td>
                        <td>{{ route.revenue | number:'1.0-0' }} Kz</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            </section>

            <section class="card p-6 equal-card">
              <div class="section__header">
                <h2 class="section__title">Centro de operacao</h2>
              </div>
              <div class="ops-list">
                <a routerLink="/admin/users">Gestao de utilizadores <span>Usuarios online: {{ stats()?.online_users || 0 }}</span></a>
                <a routerLink="/admin/trips">Gestao de viagens <span>{{ stats()?.ongoing_trips || 0 }} em curso</span></a>
                <a routerLink="/admin/logs">Logs do sistema <span>Auditoria e seguranca</span></a>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  `,
  styles: [`
    .admin-grid { display:grid; grid-template-columns:1.4fr 1fr; gap:var(--space-6); margin-top:var(--space-8); }
    .admin-grid--equal { align-items:stretch; }
    .equal-card { height:316px; min-height:0; display:flex; flex-direction:column; overflow:hidden; }
    .routes-table-wrap { flex:1; min-height:0; overflow:auto; padding-right:4px; }
    canvas { max-height:330px; }
    .ops-list { display:grid; gap:10px; align-content:start; flex:1; }
    .ops-list a { display:flex; align-items:center; justify-content:space-between; gap:var(--space-4); min-height:50px; padding:12px var(--space-4); border:1px solid var(--border-default); border-radius:var(--radius-md); color:var(--text-primary); background:var(--bg-input); }
    .ops-list span { color:var(--text-muted); font-size:.875rem; }
    @media (max-width: 980px) { .admin-grid { grid-template-columns:1fr; } .equal-card { height:auto; min-height:auto; } .routes-table-wrap { overflow:visible; } }
  `]
})
export class AdminDashboardComponent implements OnInit {
  theme = inject(ThemeService);
  private admin = inject(AdminService);
  private destroyRef = inject(DestroyRef);
  stats = signal<AdminStats | null>(null);
  loading = signal(true);
  skeleton = [1,2,3,4,5,6,7,8];

  revenueChart: ChartConfiguration<'line'> = {
    type: 'line',
    data: { labels: ['Seg','Ter','Qua','Qui','Sex','Sab','Dom'], datasets: [
      { label: 'Viagens', data: [0,0,0,0,0,0,0], borderColor: '#FFD500', backgroundColor: 'rgba(255,213,0,.18)', tension: .4, fill: true },
      { label: 'Receita x1000', data: [0,0,0,0,0,0,0], borderColor: '#10B981', backgroundColor: 'rgba(16,185,129,.12)', tension: .4, fill: true }
    ]},
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
  };
  usersChart: ChartConfiguration<'doughnut'> = {
    type: 'doughnut',
    data: { labels: ['Passageiros','Motoristas','Admins'], datasets: [{ data: [0,0,0], backgroundColor: ['#3B82F6','#FFD500','#EF4444'] }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } } }
  };

  ngOnInit(): void {
    timer(0, 30000).pipe(
      switchMap(() => this.admin.getStats()),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: stats => { this.stats.set(stats); this.updateCharts(stats); this.loading.set(false); },
      error: () => { this.stats.set(this.emptyStats()); this.loading.set(false); }
    });
  }

  statCards() {
    const s = this.stats() || this.emptyStats();
    return [
      { label:'Total utilizadores', value:s.total_users.toLocaleString('pt-AO'), icon:'U', change:'registados', kind:'stat-card--blue', bg:'var(--info-bg)', color:'var(--info)' },
      { label:'Total viagens', value:s.total_trips.toLocaleString('pt-AO'), icon:'T', change:'base real', kind:'stat-card--orange', bg:'rgba(255,213,0,.16)', color:'var(--brand-primary)' },
      { label:'Viagens do dia', value:s.trips_today, icon:'D', change:'hoje', kind:'stat-card--green', bg:'var(--success-bg)', color:'var(--success)' },
      { label:'Viagens do mes', value:s.trips_month, icon:'M', change:'mes atual', kind:'stat-card--gold', bg:'rgba(244,162,97,.12)', color:'var(--brand-gold)' },
      { label:'Faturamento diario', value:s.revenue_today.toLocaleString('pt-AO') + ' Kz', icon:'Kz', change:'pagamentos reais', kind:'stat-card--green', bg:'var(--success-bg)', color:'var(--success)' },
      { label:'Faturamento mensal', value:s.revenue_month.toLocaleString('pt-AO') + ' Kz', icon:'Kz', change:'mes atual', kind:'stat-card--orange', bg:'rgba(255,213,0,.16)', color:'var(--brand-primary)' },
      { label:'Usuarios online', value:s.online_users, icon:'ON', change:'agora', kind:'stat-card--blue', bg:'var(--info-bg)', color:'var(--info)' },
      { label:'Motoristas ativos', value:s.active_drivers, icon:'DR', change:'ativos', kind:'stat-card--gold', bg:'rgba(244,162,97,.12)', color:'var(--brand-gold)' }
    ];
  }

  export(type: 'csv' | 'pdf'): void {
    const request = type === 'pdf' ? this.admin.exportReportPDF() : this.admin.exportTripsCSV();
    request.subscribe();
  }

  private emptyStats(): AdminStats {
    return { total_users:0,total_drivers:0,total_passengers:0,users_today:0,online_users:0,active_drivers:0,total_trips:0,trips_today:0,trips_month:0,active_trips:0,ongoing_trips:0,completed_trips:0,cancelled_trips:0,revenue_today:0,revenue_month:0,revenue_total:0,estimated_revenue:0,top_routes:[],daily_stats:[],monthly_stats:[] };
  }

  private updateCharts(stats: AdminStats): void {
    const monthly = stats.monthly_stats || [];
    const labels = monthly.map(item => item.month);
    this.revenueChart.data = {
      labels,
      datasets: [
        { ...this.revenueChart.data.datasets[0], data: monthly.map(item => item.trips) },
        { ...this.revenueChart.data.datasets[1], data: monthly.map(item => Math.round(item.revenue / 1000)) }
      ]
    };
    this.usersChart.data = {
      labels: ['Passageiros','Motoristas','Admins'],
      datasets: [{
        ...this.usersChart.data.datasets[0],
        data: [stats.total_passengers, stats.total_drivers, Math.max(0, stats.total_users - stats.total_passengers - stats.total_drivers)]
      }]
    };
  }
}
