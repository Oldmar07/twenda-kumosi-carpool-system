import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TripService } from '../../../core/services/trip.service';
import { ThemeService } from '../../../core/services/theme.service';
import { ToastService } from '../../../core/services/toast.service';
import { Trip } from '../../../core/models';
import { NavbarComponent } from '../../../shared/components/navbar/navbar.component';
import { SidebarComponent } from '../../../shared/components/sidebar/sidebar.component';

@Component({
  selector: 'app-driver-history',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NavbarComponent, SidebarComponent],
  template: `
    <div class="page-layout">
      <app-sidebar />
      <app-navbar [collapsed]="theme.sidebarCollapsed()" pageTitle="Historico do motorista" />

      <main class="page-content" [class.page-content--sidebar-collapsed]="theme.sidebarCollapsed()">
        <div class="page-inner">
          <div class="page-header flex justify-between items-center">
            <div>
              <h1 class="page-header__title">Minhas viagens</h1>
              <p class="page-header__subtitle">Historico, viagens ativas e proximas partidas.</p>
            </div>
            <a routerLink="/driver/trips/create" class="btn btn--primary">Nova viagem</a>
          </div>

          <div class="filter-bar">
            <div class="search-bar"><input [(ngModel)]="query" placeholder="Pesquisar rota"></div>
            <select class="form-select" [(ngModel)]="status">
              <option value="">Todos os estados</option>
              <option value="scheduled">Agendadas</option>
              <option value="ongoing">Em curso</option>
              <option value="completed">Concluidas</option>
              <option value="cancelled">Canceladas</option>
            </select>
          </div>

          <section class="card overflow-hidden">
            <table class="driver-trips-table">
              <thead><tr><th>Rota</th><th>Partida</th><th>Lugares</th><th>Preço</th><th>Estado</th><th>Ações</th></tr></thead>
              <tbody>
                @for (trip of filtered(); track trip.id) {
                  <tr>
                    <td>
                      <div class="route-cell">
                        <span class="route-dot"></span>
                        <div>
                          <strong>{{ trip.origin }}</strong>
                          <span>{{ trip.destination }}</span>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div class="date-cell">
                        <strong>{{ trip.departure_time | date:'dd/MM' }}</strong>
                        <span>{{ trip.departure_time | date:'HH:mm' }}</span>
                      </div>
                    </td>
                    <td><span class="metric-pill">{{ trip.seats_available }}/{{ trip.seats_total }}</span></td>
                    <td><strong class="price-cell">{{ trip.price | number:'1.0-0' }} Kz</strong></td>
                    <td><span class="badge" [class]="badge(trip.status)">{{ label(trip.status) }}</span></td>
                    <td>
                      <div class="trip-actions">
                        @if (canManageStatus(trip)) {
                          <button class="btn btn--success btn--sm" [disabled]="isActionLoading(trip.id)" (click)="complete(trip)">Concluir</button>
                          <button class="btn btn--danger btn--sm" [disabled]="isActionLoading(trip.id)" (click)="cancel(trip)">Cancelar</button>
                        }
                        @if (canReuse(trip)) {
                          <a class="btn btn--primary btn--sm" [routerLink]="['/driver/trips/create']" [queryParams]="{ reuse: trip.uuid || trip.id }">{{ reuseLabel(trip) }}</a>
                        }
                        <a class="btn btn--secondary btn--sm" [routerLink]="['/driver/trips', trip.id, 'passengers']">Passageiros</a>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </section>
        </div>
      </main>
    </div>
  `,
  styles: [`
    .filter-bar { display:grid; grid-template-columns:minmax(0, 1fr) 240px; gap:var(--space-3); margin-bottom:var(--space-5); }
    .driver-trips-table { width:100%; border-collapse:separate; border-spacing:0; table-layout:fixed; }
    .driver-trips-table th { padding:var(--space-4); color:var(--text-muted); font-size:.72rem; letter-spacing:.08em; text-transform:uppercase; text-align:center; border-bottom:1px solid var(--border-default); }
    .driver-trips-table td { padding:var(--space-4); border-bottom:1px solid var(--border-default); vertical-align:middle; text-align:center; }
    .driver-trips-table tr:last-child td { border-bottom:0; }
    .driver-trips-table th:nth-child(1), .driver-trips-table td:nth-child(1) { width:34%; }
    .driver-trips-table th:nth-child(2), .driver-trips-table td:nth-child(2) { width:12%; }
    .driver-trips-table th:nth-child(3), .driver-trips-table td:nth-child(3) { width:9%; }
    .driver-trips-table th:nth-child(4), .driver-trips-table td:nth-child(4) { width:12%; }
    .driver-trips-table th:nth-child(5), .driver-trips-table td:nth-child(5) { width:11%; }
    .driver-trips-table th:nth-child(6), .driver-trips-table td:nth-child(6) { width:300px; text-align:center; }
    .route-cell { display:grid; grid-template-columns:18px minmax(0, 1fr); gap:var(--space-3); align-items:start; text-align:left; }
    .route-dot { width:12px; height:12px; border-radius:50%; border:2px solid var(--brand-primary); margin-top:5px; box-shadow:0 34px 0 var(--success); position:relative; }
    .route-dot::after { content:''; position:absolute; left:4px; top:12px; width:2px; height:34px; background:var(--border-strong); }
    .route-cell strong, .route-cell span { display:-webkit-box; -webkit-line-clamp:2; -webkit-box-orient:vertical; overflow:hidden; }
    .route-cell strong { color:var(--text-primary); line-height:1.35; }
    .route-cell span { color:var(--text-muted); margin-top:6px; line-height:1.35; }
    .date-cell strong, .date-cell span { display:block; }
    .date-cell span { color:var(--text-muted); margin-top:2px; }
    .metric-pill { display:inline-flex; align-items:center; justify-content:center; min-width:54px; padding:7px 10px; border-radius:var(--radius-full); background:var(--bg-input); color:var(--text-primary); font-weight:700; }
    .price-cell { color:var(--brand-primary); white-space:nowrap; }
    .trip-actions { display:grid; grid-template-columns:repeat(2, minmax(92px, 1fr)); gap:var(--space-2); align-items:center; justify-content:center; max-width:236px; margin:0 auto; }
    .trip-actions .btn { width:100%; min-width:0; padding-left:10px; padding-right:10px; white-space:nowrap; }
    @media (max-width: 900px) {
      .filter-bar { grid-template-columns:1fr; }
      .card.overflow-hidden { overflow-x:auto; }
      .driver-trips-table { min-width:1040px; }
    }
  `]
})
export class DriverHistoryComponent implements OnInit {
  theme = inject(ThemeService);
  private api = inject(TripService);
  private toast = inject(ToastService);
  trips = signal<Trip[]>([]);
  actionLoading = signal<number | null>(null);
  query = '';
  status = '';

  filtered(): Trip[] {
    const q = this.query.toLowerCase();
    return this.trips()
      .filter(trip => !this.status || trip.status === this.status)
      .filter(trip => !q || `${trip.origin} ${trip.destination}`.toLowerCase().includes(q));
  }

  ngOnInit(): void {
    this.api.getMyTrips({ per_page: 30 }).subscribe({ next: response => this.trips.set(response.data), error: () => this.trips.set([]) });
  }

  canManageStatus(trip: Trip): boolean {
    return ['scheduled', 'active', 'ongoing', 'in_progress'].includes(trip.status);
  }

  canReuse(trip: Trip): boolean {
    return ['completed', 'cancelled'].includes(trip.status) || this.isPastTrip(trip);
  }

  reuseLabel(trip: Trip): string {
    return this.isPastTrip(trip) && trip.status === 'scheduled' ? 'Reagendar' : 'Reutilizar';
  }

  isActionLoading(tripId: number): boolean {
    return this.actionLoading() === tripId;
  }

  complete(trip: Trip): void {
    if (!confirm('Marcar esta viagem como concluída?')) return;
    this.actionLoading.set(trip.id);
    this.api.completeTrip(trip.id).subscribe({
      next: updated => {
        this.replaceTrip(updated || { ...trip, status: 'completed' });
        this.toast.success('Viagem concluída');
        this.actionLoading.set(null);
      },
      error: () => {
        this.toast.error('Erro', 'Não foi possível concluir a viagem.');
        this.actionLoading.set(null);
      }
    });
  }

  cancel(trip: Trip): void {
    if (!confirm('Cancelar esta viagem? As reservas pendentes ou confirmadas também serão canceladas.')) return;
    this.actionLoading.set(trip.id);
    this.api.cancelTrip(trip.id).subscribe({
      next: updated => {
        this.replaceTrip(updated || { ...trip, status: 'cancelled' });
        this.toast.success('Viagem cancelada');
        this.actionLoading.set(null);
      },
      error: () => {
        this.toast.error('Erro', 'Não foi possível cancelar a viagem.');
        this.actionLoading.set(null);
      }
    });
  }

  private replaceTrip(updated: Trip): void {
    this.trips.update(items => items.map(item => item.id === updated.id ? updated : item));
  }

  private isPastTrip(trip: Trip): boolean {
    const departure = new Date(trip.departure_time || '');
    return !Number.isNaN(departure.getTime()) && departure.getTime() < Date.now();
  }

  badge(status: string): string {
    return ({ scheduled: 'badge--success', active: 'badge--success', ongoing: 'badge--info', in_progress: 'badge--info', completed: 'badge--neutral', cancelled: 'badge--error', pending: 'badge--warning' } as Record<string, string>)[status] || 'badge--neutral';
  }

  label(status: string): string {
    return ({ scheduled: 'Agendada', active: 'Ativa', ongoing: 'Em curso', in_progress: 'Em curso', completed: 'Concluída', cancelled: 'Cancelada', pending: 'Pendente' } as Record<string, string>)[status] || status;
  }
}
