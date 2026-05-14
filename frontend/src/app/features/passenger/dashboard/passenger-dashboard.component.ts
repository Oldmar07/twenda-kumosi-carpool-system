import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../core/services/auth.service';
import { ThemeService } from '../../../core/services/theme.service';
import { PassengerDashboardService } from '../../../core/services/passenger-dashboard.service';
import {
  PassengerDashboardBookings,
  PassengerDashboardCharts,
  PassengerDashboardStats,
  PassengerDashboardTrip,
  PassengerDashboardTrips
} from '../../../core/models';
import { NavbarComponent } from '../../../shared/components/navbar/navbar.component';
import { SidebarComponent } from '../../../shared/components/sidebar/sidebar.component';

@Component({
  selector: 'app-passenger-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, BaseChartDirective, NavbarComponent, SidebarComponent],
  template: `
    <div class="page-layout">
      <app-sidebar />
      <app-navbar [collapsed]="theme.sidebarCollapsed()" pageTitle="Dashboard Passageiro" />

      <main class="page-content" [class.page-content--sidebar-collapsed]="theme.sidebarCollapsed()">
        <div class="page-inner passenger-dashboard">
          <section class="passenger-hero animate-fade-up">
            <div>
              <span class="badge badge--primary">
                <span class="status-dot status-dot--online"></span>
                tempo real
              </span>
              <h1>{{ greeting() }}, {{ firstName() }}</h1>
              <p>Acompanhe reservas, gastos, proximas rotas e historico com dados reais da sua conta.</p>
            </div>
            <div class="hero-actions">
              <span class="last-sync">Atualizado: {{ lastSync() || '--' }}</span>
              <a routerLink="/passenger/search" class="btn btn--primary">Encontrar viagem</a>
            </div>
          </section>

          @if (loading()) {
            <div class="stats-grid">
              @for (i of skeletonStats; track i) {
                <div class="skeleton skeleton--rounded" style="height:150px"></div>
              }
            </div>
          } @else {
            <div class="stats-grid stagger">
              @for (card of statCards(); track card.label) {
                <article class="stat-card" [class]="card.kind">
                  <div class="stat-icon" [style.background]="card.bg" [style.color]="card.color">{{ card.icon }}</div>
                  <div class="stat-value">{{ card.value }}</div>
                  <div class="stat-label">{{ card.label }}</div>
                  <div class="stat-change" [class.stat-change--up]="card.note">{{ card.note }}</div>
                </article>
              }
            </div>
          }

          @if (error()) {
            <div class="alert alert--error mt-4">
              <div class="alert__content">
                <div class="alert__title">Nao foi possivel atualizar a dashboard</div>
                <div>Os dados apresentados podem estar desatualizados. A proxima tentativa acontece automaticamente.</div>
              </div>
            </div>
          }

          <section class="dashboard-grid dashboard-grid--charts">
            <article class="card p-6 chart-card">
              <div class="section__header">
                <h2 class="section__title">Gastos mensais</h2>
                <span class="badge badge--neutral">MySQL</span>
              </div>
              @if (hasChartData('spending')) {
                <canvas baseChart [data]="spendingChart.data" [options]="spendingChart.options" [type]="'line'"></canvas>
              } @else {
                <div class="empty-mini">Sem pagamentos ou reservas para desenhar o grafico.</div>
              }
            </article>

            <article class="card p-6 chart-card">
              <div class="section__header">
                <h2 class="section__title">Viagens e reservas</h2>
                <span class="badge badge--success">live</span>
              </div>
              @if (hasChartData('activity')) {
                <canvas baseChart [data]="activityChart.data" [options]="activityChart.options" [type]="'bar'"></canvas>
              } @else {
                <div class="empty-mini">A atividade aparece aqui quando tiver reservas reais.</div>
              }
            </article>
          </section>

          <section class="dashboard-grid">
            <article class="card p-6">
              <div class="section__header">
                <h2 class="section__title">Proximas viagens</h2>
                <a routerLink="/passenger/bookings" class="btn btn--ghost btn--sm">Ver reservas</a>
              </div>
              <div class="trip-stack">
                @if (!trips()?.upcoming?.length) {
                  <div class="empty-mini">Nao existem viagens futuras confirmadas ou pendentes.</div>
                }
                @for (trip of trips()?.upcoming || []; track trip.booking_id) {
                  <a class="ride-row" [routerLink]="['/trips', trip.trip_uuid]">
                    <div class="route-line">
                      <span></span><i></i><b></b>
                    </div>
                    <div class="ride-main">
                      <strong>{{ trip.origin_address }}</strong>
                      <span>{{ trip.dest_address }}</span>
                      <small>{{ trip.driver_name }} · {{ formatDateTime(trip) }}</small>
                    </div>
                    <div class="ride-side">
                      <strong>{{ trip.total_price | number:'1.0-0' }} Kz</strong>
                      <span class="badge" [class]="badge(trip.booking_status)">{{ statusLabel(trip.booking_status) }}</span>
                    </div>
                  </a>
                }
              </div>
            </article>

            <article class="card p-6">
              <div class="section__header">
                <h2 class="section__title">Mapa de rotas</h2>
                <span class="badge badge--info">{{ routeCount() }} rotas</span>
              </div>
              <div class="route-map">
                @if (!routeCount()) {
                  <div class="empty-mini">As rotas com coordenadas reais aparecem neste mapa.</div>
                }
                @for (route of trips()?.routes || []; track route.id) {
                  @if (pinStyle(route, 'origin')) {
                    <span class="route-pin route-pin--origin" [style.left.%]="pinStyle(route, 'origin')?.x" [style.top.%]="pinStyle(route, 'origin')?.y" [title]="route.origin_address"></span>
                  }
                  @if (pinStyle(route, 'dest')) {
                    <span class="route-pin route-pin--dest" [style.left.%]="pinStyle(route, 'dest')?.x" [style.top.%]="pinStyle(route, 'dest')?.y" [title]="route.dest_address"></span>
                  }
                }
              </div>
              <div class="map-list">
                @for (route of (trips()?.routes || []).slice(0, 4); track route.id) {
                  <div><strong>{{ route.origin_city || route.origin_address }}</strong><span>{{ route.dest_city || route.dest_address }}</span></div>
                }
              </div>
            </article>
          </section>

          <section class="dashboard-grid dashboard-grid--tables">
            <article class="card p-6 table-card">
              <div class="section__header">
                <h2 class="section__title">Ultimas viagens</h2>
                <a routerLink="/passenger/history" class="btn btn--ghost btn--sm">Historico</a>
              </div>
              <table class="data-table compact-table">
                <thead><tr><th>Rota</th><th>Data</th><th>Total</th><th>Estado</th></tr></thead>
                <tbody>
                  @for (trip of trips()?.history || []; track trip.booking_id) {
                    <tr>
                      <td><strong>{{ trip.origin_city || trip.origin_address }}</strong><br><span class="text-muted">{{ trip.dest_city || trip.dest_address }}</span></td>
                      <td>{{ formatDateTime(trip) }}</td>
                      <td>{{ trip.total_price | number:'1.0-0' }} Kz</td>
                      <td><span class="badge" [class]="badge(trip.booking_status)">{{ statusLabel(trip.booking_status) }}</span></td>
                    </tr>
                  }
                </tbody>
              </table>
              @if (!trips()?.history?.length) { <div class="empty-mini">Sem historico de viagens ainda.</div> }
            </article>

            <article class="card p-6 table-card">
              <div class="section__header">
                <h2 class="section__title">Pagamentos</h2>
                <span class="badge badge--neutral">{{ bookings()?.payments?.length || 0 }}</span>
              </div>
              <table class="data-table compact-table">
                <thead><tr><th>Viagem</th><th>Metodo</th><th>Valor</th><th>Estado</th></tr></thead>
                <tbody>
                  @for (payment of bookings()?.payments || []; track payment.id) {
                    <tr>
                      <td><strong>{{ payment.origin_address }}</strong><br><span class="text-muted">{{ payment.dest_address }}</span></td>
                      <td>{{ payment.method || '--' }}</td>
                      <td>{{ payment.amount | number:'1.0-0' }} Kz</td>
                      <td><span class="badge" [class]="payment.status === 'completed' ? 'badge--success' : 'badge--warning'">{{ statusLabel(payment.status) }}</span></td>
                    </tr>
                  }
                </tbody>
              </table>
              @if (!bookings()?.payments?.length) { <div class="empty-mini">Sem pagamentos registados na base de dados.</div> }
            </article>
          </section>

          <section class="card p-6">
            <div class="section__header">
              <h2 class="section__title">Atividade recente</h2>
              <span class="badge badge--primary">{{ trips()?.recent?.length || 0 }} eventos</span>
            </div>
            <div class="activity-list">
              @if (!trips()?.recent?.length) { <div class="empty-mini">A atividade recente sera criada a partir das suas reservas reais.</div> }
              @for (trip of trips()?.recent || []; track trip.booking_id) {
                <div class="activity-item">
                  <span class="activity-dot"></span>
                  <div>
                    <strong>{{ statusLabel(trip.booking_status) }} · {{ trip.origin_city || trip.origin_address }} para {{ trip.dest_city || trip.dest_address }}</strong>
                    <small>{{ trip.driver_name }} · {{ formatDateTime(trip) }}</small>
                  </div>
                  <span>{{ trip.total_price | number:'1.0-0' }} Kz</span>
                </div>
              }
            </div>
          </section>
        </div>
      </main>
    </div>
  `,
  styles: [`
    .passenger-dashboard { display:grid; gap:var(--space-8); }
    .passenger-hero { display:flex; align-items:flex-end; justify-content:space-between; gap:var(--space-6); padding:var(--space-8); border-radius:var(--radius-2xl); background:linear-gradient(135deg, #050505 0%, #171717 62%, rgba(255,213,0,.2) 100%); border:1px solid rgba(255,213,0,.22); overflow:hidden; }
    .passenger-hero h1 { color:#fff; margin:var(--space-4) 0 var(--space-2); font-size:clamp(2rem,4vw,3.5rem); }
    .passenger-hero p { color:rgba(255,255,255,.62); max-width:680px; }
    .hero-actions { display:flex; flex-direction:column; align-items:flex-end; gap:var(--space-3); }
    .last-sync { color:rgba(255,255,255,.55); font-size:.875rem; white-space:nowrap; }
    .dashboard-grid { display:grid; grid-template-columns:1.15fr .85fr; gap:var(--space-6); }
    .dashboard-grid--charts { grid-template-columns:1fr 1fr; }
    .dashboard-grid--tables { grid-template-columns:1fr 1fr; align-items:start; }
    .chart-card { min-height:390px; }
    canvas { max-height:300px; }
    .trip-stack { display:grid; gap:var(--space-3); }
    .ride-row { display:grid; grid-template-columns:28px 1fr auto; gap:var(--space-4); align-items:center; padding:var(--space-4); border:1px solid var(--border-default); border-radius:var(--radius-lg); background:var(--bg-input); color:var(--text-primary); transition:all var(--transition-base); }
    .ride-row:hover { transform:translateY(-2px); box-shadow:var(--shadow-md); border-color:var(--brand-primary); }
    .route-line { position:relative; height:58px; display:flex; justify-content:center; }
    .route-line i { width:2px; height:100%; background:linear-gradient(var(--brand-primary), var(--success)); border-radius:var(--radius-full); }
    .route-line span, .route-line b { position:absolute; left:7px; width:14px; height:14px; border-radius:50%; background:var(--bg-card); border:3px solid var(--brand-primary); }
    .route-line span { top:0; }
    .route-line b { bottom:0; border-color:var(--success); background:var(--success); }
    .ride-main { min-width:0; display:grid; gap:2px; }
    .ride-main strong, .ride-main span { overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
    .ride-main small, .ride-side span { color:var(--text-muted); }
    .ride-side { text-align:right; display:grid; justify-items:end; gap:var(--space-2); }
    .ride-side strong { color:var(--brand-primary); font-family:var(--font-display); }
    .route-map { min-height:290px; position:relative; overflow:hidden; border:1px solid var(--border-default); border-radius:var(--radius-xl); background:radial-gradient(circle at 20% 20%, rgba(255,213,0,.18), transparent 28%), linear-gradient(135deg, var(--bg-input), var(--bg-card)); }
    .route-map::before { content:''; position:absolute; inset:28px; border:1px dashed var(--border-strong); border-radius:var(--radius-xl); opacity:.45; }
    .route-pin { position:absolute; width:16px; height:16px; border-radius:50%; border:3px solid #fff; box-shadow:0 8px 22px rgba(0,0,0,.28); transform:translate(-50%, -50%); }
    .route-pin--origin { background:var(--brand-primary); }
    .route-pin--dest { background:var(--success); }
    .map-list { display:grid; gap:var(--space-2); margin-top:var(--space-4); }
    .map-list div { display:flex; justify-content:space-between; gap:var(--space-3); font-size:.875rem; color:var(--text-muted); }
    .map-list strong { color:var(--text-primary); }
    .table-card { overflow:auto; }
    .compact-table th, .compact-table td { padding:12px; }
    .empty-mini { min-height:120px; display:flex; align-items:center; justify-content:center; text-align:center; color:var(--text-muted); background:var(--bg-input); border:1px dashed var(--border-default); border-radius:var(--radius-lg); padding:var(--space-6); }
    .activity-list { display:grid; gap:var(--space-3); }
    .activity-item { display:grid; grid-template-columns:auto 1fr auto; align-items:center; gap:var(--space-4); padding:var(--space-4); border:1px solid var(--border-default); border-radius:var(--radius-lg); background:var(--bg-input); }
    .activity-item div { display:grid; gap:2px; }
    .activity-item small { color:var(--text-muted); }
    .activity-item > span:last-child { color:var(--brand-primary); font-weight:700; white-space:nowrap; }
    .activity-dot { width:10px; height:10px; border-radius:50%; background:var(--brand-primary); box-shadow:0 0 0 6px rgba(255,213,0,.12); }
    @media (max-width: 1120px) { .dashboard-grid, .dashboard-grid--charts, .dashboard-grid--tables { grid-template-columns:1fr; } }
    @media (max-width: 720px) { .passenger-hero { flex-direction:column; align-items:flex-start; } .hero-actions { align-items:flex-start; width:100%; } .hero-actions .btn { width:100%; } .ride-row { grid-template-columns:22px 1fr; } .ride-side { grid-column:2; text-align:left; justify-items:start; } .activity-item { grid-template-columns:auto 1fr; } .activity-item > span:last-child { grid-column:2; } }
  `]
})
export class PassengerDashboardComponent implements OnInit {
  auth = inject(AuthService);
  theme = inject(ThemeService);
  private dashboard = inject(PassengerDashboardService);
  private destroyRef = inject(DestroyRef);

  stats = signal<PassengerDashboardStats | null>(null);
  charts = signal<PassengerDashboardCharts | null>(null);
  trips = signal<PassengerDashboardTrips | null>(null);
  bookings = signal<PassengerDashboardBookings | null>(null);
  loading = signal(true);
  error = signal(false);
  lastSync = signal('');
  skeletonStats = [1, 2, 3, 4, 5, 6, 7, 8];

  spendingChart: ChartConfiguration<'line'> = {
    type: 'line',
    data: { labels: [], datasets: [
      { label: 'Gastos', data: [], borderColor: '#FFD500', backgroundColor: 'rgba(255,213,0,.18)', fill: true, tension: .35 },
      { label: 'Viagens', data: [], borderColor: '#3B82F6', backgroundColor: 'rgba(59,130,246,.12)', fill: true, tension: .35 }
    ] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } }, scales: { y: { beginAtZero: true } } }
  };

  activityChart: ChartConfiguration<'bar'> = {
    type: 'bar',
    data: { labels: [], datasets: [
      { label: 'Pendentes', data: [], backgroundColor: '#F59E0B' },
      { label: 'Aceites', data: [], backgroundColor: '#3B82F6' },
      { label: 'Concluidas', data: [], backgroundColor: '#10B981' },
      { label: 'Canceladas', data: [], backgroundColor: '#EF4444' }
    ] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom' } }, scales: { x: { stacked: true }, y: { stacked: true, beginAtZero: true } } }
  };

  ngOnInit(): void {
    this.auth.me().subscribe({ error: () => undefined });
    this.dashboard.liveSnapshot(30000)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: snapshot => {
          this.stats.set(snapshot.stats);
          this.charts.set(snapshot.charts);
          this.trips.set(snapshot.trips);
          this.bookings.set(snapshot.bookings);
          this.updateCharts(snapshot.charts);
          this.loading.set(false);
          this.error.set(false);
          this.lastSync.set(new Date().toLocaleTimeString('pt-AO', { hour: '2-digit', minute: '2-digit' }));
        },
        error: () => {
          this.loading.set(false);
          this.error.set(true);
        }
      });
  }

  statCards() {
    const s = this.stats();
    return [
      { label: 'Total de reservas', value: this.number(s?.total_bookings), icon: 'R', note: 'reservas reais', kind: 'stat-card--blue', bg: 'var(--info-bg)', color: 'var(--info)' },
      { label: 'Viagens realizadas', value: this.number(s?.completed_trips), icon: 'V', note: 'concluidas', kind: 'stat-card--green', bg: 'var(--success-bg)', color: 'var(--success)' },
      { label: 'Viagens canceladas', value: this.number(s?.cancelled_trips), icon: 'X', note: 'cancelamentos', kind: 'stat-card--orange', bg: 'var(--error-bg)', color: 'var(--error)' },
      { label: 'Viagens pendentes', value: this.number(s?.pending_trips), icon: 'P', note: 'por acontecer', kind: 'stat-card--gold', bg: 'var(--warning-bg)', color: 'var(--warning)' },
      { label: 'Gastos do mes', value: this.money(s?.monthly_spent), icon: 'Kz', note: 'mes atual', kind: 'stat-card--green', bg: 'var(--success-bg)', color: 'var(--success)' },
      { label: 'Gastos totais', value: this.money(s?.total_spent), icon: 'T', note: 'acumulado', kind: 'stat-card--orange', bg: 'rgba(255,213,0,.16)', color: 'var(--brand-primary)' },
      { label: 'Avaliacoes feitas', value: this.number(s?.reviews_made), icon: '*', note: 'feedback enviado', kind: 'stat-card--blue', bg: 'var(--info-bg)', color: 'var(--info)' },
      { label: 'Motoristas favoritos', value: this.number(s?.favorite_drivers), icon: 'F', note: 'repetidos', kind: 'stat-card--gold', bg: 'rgba(244,162,97,.12)', color: 'var(--brand-gold)' }
    ];
  }

  firstName(): string {
    return this.auth.currentUser()?.name?.split(' ')[0] || 'Passageiro';
  }

  greeting(): string {
    const h = new Date().getHours();
    if (h < 12) return 'Bom dia';
    if (h < 18) return 'Boa tarde';
    return 'Boa noite';
  }

  hasChartData(kind: 'spending' | 'activity'): boolean {
    const c = this.charts();
    if (!c) return false;
    return kind === 'spending'
      ? c.monthly_spending.some(item => Number(item.amount) > 0) || c.trips_by_month.some(item => Number(item.count) > 0)
      : c.monthly_activity.some(item => item.pending + item.accepted + item.completed + item.cancelled > 0);
  }

  routeCount(): number {
    return this.trips()?.routes?.length || 0;
  }

  pinStyle(route: any, kind: 'origin' | 'dest'): { x: number; y: number } | null {
    const lat = Number(kind === 'origin' ? route.origin_lat : route.dest_lat);
    const lng = Number(kind === 'origin' ? route.origin_lng : route.dest_lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return {
      x: Math.max(8, Math.min(92, ((lng + 20) / 44) * 100)),
      y: Math.max(8, Math.min(92, ((-lat + 19) / 27) * 100))
    };
  }

  formatDateTime(trip: PassengerDashboardTrip | any): string {
    const dt = `${trip.departure_date || ''}T${trip.departure_time || '00:00:00'}`;
    const date = new Date(dt);
    if (Number.isNaN(date.getTime())) return '--';
    return date.toLocaleDateString('pt-AO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  badge(status: string): string {
    return ({ pending: 'badge--warning', accepted: 'badge--success', confirmed: 'badge--success', completed: 'badge--neutral', cancelled: 'badge--error', rejected: 'badge--error' } as Record<string, string>)[status] || 'badge--neutral';
  }

  statusLabel(status: string): string {
    return ({ pending: 'Pendente', accepted: 'Aceite', confirmed: 'Confirmada', completed: 'Concluida', cancelled: 'Cancelada', rejected: 'Rejeitada', failed: 'Falhou', refunded: 'Reembolsado' } as Record<string, string>)[status] || status || '--';
  }

  private updateCharts(charts: PassengerDashboardCharts): void {
    const monthlyLabels = charts.monthly_spending.map(item => item.label);
    this.spendingChart.data = {
      labels: monthlyLabels,
      datasets: [
        { ...this.spendingChart.data.datasets[0], data: charts.monthly_spending.map(item => item.amount) },
        { ...this.spendingChart.data.datasets[1], data: charts.trips_by_month.map(item => item.count) }
      ]
    };

    this.activityChart.data = {
      labels: charts.monthly_activity.map(item => item.label),
      datasets: [
        { ...this.activityChart.data.datasets[0], data: charts.monthly_activity.map(item => item.pending) },
        { ...this.activityChart.data.datasets[1], data: charts.monthly_activity.map(item => item.accepted) },
        { ...this.activityChart.data.datasets[2], data: charts.monthly_activity.map(item => item.completed) },
        { ...this.activityChart.data.datasets[3], data: charts.monthly_activity.map(item => item.cancelled) }
      ]
    };
  }

  private number(value?: number): string {
    return Number(value || 0).toLocaleString('pt-AO');
  }

  private money(value?: number): string {
    return `${Number(value || 0).toLocaleString('pt-AO', { maximumFractionDigits: 0 })} Kz`;
  }
}
