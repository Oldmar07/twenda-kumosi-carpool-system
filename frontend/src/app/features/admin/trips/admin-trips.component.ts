import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AdminService } from '../../../core/services/admin.service';
import { ThemeService } from '../../../core/services/theme.service';
import { ToastService } from '../../../core/services/toast.service';
import { Trip } from '../../../core/models';
import { NavbarComponent } from '../../../shared/components/navbar/navbar.component';
import { SidebarComponent } from '../../../shared/components/sidebar/sidebar.component';

@Component({
  selector: 'app-admin-trips',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NavbarComponent, SidebarComponent],
  template: `
    <div class="page-layout">
      <app-sidebar />
      <app-navbar [collapsed]="theme.sidebarCollapsed()" pageTitle="Gestao de viagens" />

      <main class="page-content" [class.page-content--sidebar-collapsed]="theme.sidebarCollapsed()">
        <div class="page-inner">
          <div class="page-header flex justify-between items-center">
            <div>
              <h1 class="page-header__title">Viagens</h1>
              <p class="page-header__subtitle">Monitorize rotas, reservas, estados e faturamento.</p>
            </div>
            <div class="page-header__actions">
              <button class="btn btn--secondary btn--sm" (click)="refresh()">Atualizar</button>
              <button class="btn btn--primary btn--sm" (click)="exportCsv()">Exportar CSV</button>
            </div>
          </div>

          <div class="stats-grid mb-6">
            <div class="stat-card stat-card--orange"><div class="stat-value">{{ totalTrips() }}</div><div class="stat-label">Total listado</div></div>
            <div class="stat-card stat-card--green"><div class="stat-value">{{ activeCount() }}</div><div class="stat-label">Ativas</div></div>
            <div class="stat-card stat-card--blue"><div class="stat-value">{{ countBy('ongoing') }}</div><div class="stat-label">Em curso</div></div>
            <div class="stat-card stat-card--gold"><div class="stat-value">{{ revenue() | number:'1.0-0' }} Kz</div><div class="stat-label">Receita estimada</div></div>
          </div>

          <section class="admin-toolbar card p-4">
            <div class="search-bar"><input [(ngModel)]="search" placeholder="Pesquisar origem, destino ou motorista"></div>
            <select class="form-select" [(ngModel)]="status">
              <option value="">Todos os estados</option>
              <option value="scheduled">Ativas</option>
              <option value="ongoing">Em curso</option>
              <option value="completed">Concluidas</option>
              <option value="cancelled">Canceladas</option>
            </select>
            <select class="form-select" [(ngModel)]="sort">
              <option value="date">Partida</option>
              <option value="price">Preco</option>
              <option value="seats">Lugares</option>
            </select>
          </section>

          <section class="card overflow-hidden">
            @if (loading()) {
              <div class="skeleton-table">
                @for (i of [1,2,3,4,5]; track i) {
                  <div class="skeleton-row">
                    <div class="skeleton skeleton--text"></div>
                    <div class="skeleton skeleton--text"></div>
                    <div class="skeleton skeleton--rounded"></div>
                    <div class="skeleton skeleton--rounded"></div>
                  </div>
                }
              </div>
            } @else {
              <div style="overflow-x:auto">
                <table class="data-table">
                  <thead><tr><th>Rota</th><th>Motorista</th><th>Partida</th><th>Lugares</th><th>Preco</th><th>Estado</th><th style="text-align:right">Acoes</th></tr></thead>
                  <tbody>
                    @for (trip of filtered(); track trip.id) {
                      <tr>
                        <td>
                          <div class="route-cell">
                            <span></span>
                            <div><strong>{{ trip.origin }}</strong><small>{{ trip.destination }}</small></div>
                          </div>
                        </td>
                        <td>{{ trip.driver?.name || 'Motorista #' + trip.driver_id }}</td>
                        <td>{{ trip.departure_time | date:'dd/MM/yyyy HH:mm' }}</td>
                        <td>{{ trip.seats_available }}/{{ trip.seats_total }}</td>
                        <td><strong>{{ trip.price | number:'1.0-0' }} Kz</strong></td>
                        <td><span class="badge" [class]="badge(trip.status)">{{ label(trip.status) }}</span></td>
                        <td>
                          <div class="data-table__actions">
                            <a class="btn btn--ghost btn--icon" title="Ver detalhes" [routerLink]="['/trips', trip.uuid || trip.id]">i</a>
                            <button class="btn btn--danger btn--sm" (click)="flagTrip(trip)">Sinalizar</button>
                          </div>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </section>
        </div>
      </main>
    </div>
  `,
  styles: [`
    .admin-toolbar { display:grid; grid-template-columns:1fr 190px 160px; gap:var(--space-4); margin-bottom:var(--space-6); align-items:center; }
    .route-cell { display:flex; align-items:center; gap:var(--space-3); }
    .route-cell > span { width:10px; height:38px; border-radius:var(--radius-full); background:linear-gradient(var(--brand-primary), var(--success)); flex:0 0 auto; }
    .route-cell small { display:block; color:var(--text-muted); margin-top:2px; }
    .skeleton-table { padding:var(--space-5); display:grid; gap:var(--space-4); }
    .skeleton-row { display:grid; grid-template-columns:1.4fr 1fr 140px 100px; gap:var(--space-4); align-items:center; }
    .skeleton-row .skeleton--rounded { height:34px; }
    @media (max-width:850px) { .admin-toolbar { grid-template-columns:1fr; } }
  `]
})
export class AdminTripsComponent implements OnInit {
  theme = inject(ThemeService);
  private admin = inject(AdminService);
  private toast = inject(ToastService);

  trips = signal<Trip[]>([]);
  totalTrips = signal(0);
  loading = signal(true);
  search = '';
  status = '';
  sort = 'date';

  filtered(): Trip[] {
    const q = this.search.toLowerCase();
    return this.trips()
      .filter(trip => !this.status || trip.status === this.status)
      .filter(trip => !q || `${trip.origin} ${trip.destination} ${trip.driver?.name}`.toLowerCase().includes(q))
      .sort((a, b) => {
        if (this.sort === 'price') return b.price - a.price;
        if (this.sort === 'seats') return b.seats_available - a.seats_available;
        return new Date(a.departure_time).getTime() - new Date(b.departure_time).getTime();
      });
  }

  ngOnInit(): void { this.loadTrips(); }

  loadTrips(): void {
    this.loading.set(true);
    const backendStatus = this.status === 'ongoing' ? 'in_progress' : this.status;
    this.admin.getAllTrips({ search: this.search, status: backendStatus, per_page: 30 }).subscribe({
      next: res => { this.trips.set(res.data); this.totalTrips.set(res.meta?.total ?? res.data.length); this.loading.set(false); },
      error: () => { this.trips.set([]); this.totalTrips.set(0); this.loading.set(false); this.toast.error('Erro', 'Não foi possível carregar viagens reais.'); }
    });
  }

  refresh(): void { this.loadTrips(); }
  exportCsv(): void { this.admin.exportTripsCSV().subscribe({ next: () => this.toast.success('Exportacao iniciada'), error: () => this.toast.error('Erro ao exportar') }); }
  flagTrip(trip: Trip): void { this.toast.info('Viagem sinalizada', `${trip.origin} -> ${trip.destination}`); }
  countBy(status: string): number { return this.trips().filter(trip => trip.status === status).length; }
  activeCount(): number { return this.trips().filter(trip => ['scheduled', 'active'].includes(trip.status)).length; }
  revenue(): number { return this.trips().reduce((sum, trip) => sum + trip.price * (trip.seats_total - trip.seats_available), 0); }
  badge(status: string): string { return ({ scheduled:'badge--success', active:'badge--success', ongoing:'badge--info', in_progress:'badge--info', completed:'badge--neutral', cancelled:'badge--error', pending:'badge--warning' } as Record<string, string>)[status] || 'badge--neutral'; }
  label(status: string): string { return ({ scheduled:'Ativa', active:'Ativa', ongoing:'Em curso', in_progress:'Em curso', completed:'Concluida', cancelled:'Cancelada', pending:'Pendente' } as Record<string, string>)[status] || status; }
}
