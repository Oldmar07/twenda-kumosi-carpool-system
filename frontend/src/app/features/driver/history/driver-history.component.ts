import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TripService } from '../../../core/services/trip.service';
import { ThemeService } from '../../../core/services/theme.service';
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
              <option value="active">Ativas</option>
              <option value="completed">Concluidas</option>
              <option value="cancelled">Canceladas</option>
            </select>
          </div>

          <section class="card overflow-hidden">
            <table class="data-table">
              <thead><tr><th>Rota</th><th>Partida</th><th>Lugares</th><th>Preco</th><th>Estado</th><th></th></tr></thead>
              <tbody>
                @for (trip of filtered(); track trip.id) {
                  <tr>
                    <td><strong>{{ trip.origin }}</strong><br><span class="text-muted">{{ trip.destination }}</span></td>
                    <td>{{ trip.departure_time | date:'dd/MM HH:mm' }}</td>
                    <td>{{ trip.seats_available }}/{{ trip.seats_total }}</td>
                    <td>{{ trip.price | number:'1.0-0' }} Kz</td>
                    <td><span class="badge" [class]="badge(trip.status)">{{ trip.status }}</span></td>
                    <td><a class="btn btn--ghost btn--sm" [routerLink]="['/driver/trips', trip.id, 'passengers']">Passageiros</a></td>
                  </tr>
                }
              </tbody>
            </table>
          </section>
        </div>
      </main>
    </div>
  `
})
export class DriverHistoryComponent implements OnInit {
  theme = inject(ThemeService);
  private api = inject(TripService);
  trips = signal<Trip[]>([]);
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

  badge(status: string): string {
    return ({ active: 'badge--success', ongoing: 'badge--info', completed: 'badge--neutral', cancelled: 'badge--error', pending: 'badge--warning' } as Record<string, string>)[status] || 'badge--neutral';
  }
}
