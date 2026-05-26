import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TripService } from '../../../core/services/trip.service';
import { ToastService } from '../../../core/services/toast.service';
import { ThemeService } from '../../../core/services/theme.service';
import { Booking } from '../../../core/models';
import { NavbarComponent } from '../../../shared/components/navbar/navbar.component';
import { SidebarComponent } from '../../../shared/components/sidebar/sidebar.component';

@Component({
  selector: 'app-bookings',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NavbarComponent, SidebarComponent],
  template: `
    <div class="page-layout">
      <app-sidebar />
      <app-navbar [collapsed]="theme.sidebarCollapsed()" pageTitle="Reservas" />

      <main class="page-content" [class.page-content--sidebar-collapsed]="theme.sidebarCollapsed()">
        <div class="page-inner">
          <div class="page-header flex justify-between items-center">
            <div>
              <h1 class="page-header__title">Minhas reservas</h1>
              <p class="page-header__subtitle">Acompanhe confirmacoes, cancelamentos e viagens futuras.</p>
            </div>
            <span class="badge badge--primary">{{ filtered().length }} reservas</span>
          </div>

          <section class="booking-toolbar card p-4">
            <div class="tabs">
              @for (item of filters; track item.value) {
                <button class="tabs__tab" [class.active]="status === item.value" (click)="status = item.value">{{ item.label }}</button>
              }
            </div>
            <div class="search-bar">
              <input [(ngModel)]="query" placeholder="Pesquisar rota ou motorista">
            </div>
          </section>

          @if (loading()) {
            <div class="cards-grid">
              @for (i of [1,2,3]; track i) { <div class="skeleton skeleton--rounded" style="height:250px"></div> }
            </div>
          } @else if (filtered().length === 0) {
            <div class="empty-state card">
              <div class="empty-state__icon">TK</div>
              <div class="empty-state__title">Sem reservas neste filtro</div>
              <div class="empty-state__message">Pesquise novas viagens ou altere o estado selecionado.</div>
            </div>
          } @else {
            <div class="booking-grid">
              @for (booking of filtered(); track booking.id) {
                <article class="booking-card">
                  <div class="booking-card__top">
                    <span class="badge" [class]="badge(booking.status)">{{ label(booking.status) }}</span>
                    <strong>{{ booking.total_price | number:'1.0-0' }} Kz</strong>
                  </div>

                  <div class="trip-card__route">
                    <div class="trip-card__point"><span class="point-dot"></span>{{ booking.trip?.origin }}</div>
                    <div class="trip-card__point"><span class="point-dot destination"></span>{{ booking.trip?.destination }}</div>
                  </div>

                  <div class="booking-meta">
                    <span>Partida: {{ booking.trip?.departure_time | date:'dd/MM HH:mm' }}</span>
                    <span>{{ booking.seats }} lugar(es)</span>
                    <span>Motorista: {{ booking.trip?.driver?.name || 'A confirmar' }}</span>
                  </div>

                  <div class="booking-actions">
                    @if (booking.status === 'confirmed') {
                      <a class="btn btn--secondary btn--sm" [routerLink]="['/chat']" [queryParams]="{ booking: booking.id }">Chat</a>
                    }
                    @if (booking.status !== 'cancelled' && booking.status !== 'completed') {
                      <button class="btn btn--danger btn--sm" (click)="cancel(booking)">Cancelar</button>
                    }
                  </div>
                </article>
              }
            </div>
          }
        </div>
      </main>
    </div>
  `,
  styles: [`
    .booking-toolbar { display:grid; grid-template-columns:minmax(560px, max-content) minmax(280px, 1fr); gap:var(--space-4); margin-bottom:var(--space-6); align-items:center; }
    .booking-toolbar .tabs { width:max-content; max-width:100%; }
    .booking-toolbar .tabs__tab { white-space:nowrap; min-width:92px; }
    .booking-toolbar .search-bar { min-width:0; }
    .booking-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(320px, 1fr)); gap:var(--space-5); align-items:stretch; }
    .booking-card { min-height:508px; display:flex; flex-direction:column; background:var(--bg-card); border:1px solid var(--border-default); border-radius:var(--radius-xl); padding:var(--space-5); box-shadow:var(--shadow-sm); transition:all var(--transition-base); }
    .booking-card:hover { transform:translateY(-3px); box-shadow:var(--shadow-lg); }
    .booking-card__top { display:flex; align-items:center; justify-content:space-between; margin-bottom:var(--space-5); }
    .booking-card__top strong { font-family:var(--font-display); color:var(--brand-primary); font-size:1.25rem; }
    .booking-meta { display:grid; gap:var(--space-2); padding:var(--space-4) 0; color:var(--text-muted); font-size:.875rem; }
    .booking-actions { min-height:58px; display:flex; justify-content:flex-end; align-items:center; gap:var(--space-3); border-top:1px solid var(--border-default); padding-top:var(--space-4); margin-top:auto; }
    .booking-actions .btn { min-width:86px; }
    @media (max-width: 980px) { .booking-toolbar { grid-template-columns:1fr; } .booking-toolbar .tabs { width:100%; overflow-x:auto; } }
  `]
})
export class BookingsComponent implements OnInit {
  theme = inject(ThemeService);
  private trips = inject(TripService);
  private toast = inject(ToastService);

  bookings = signal<Booking[]>([]);
  loading = signal(true);
  status = '';
  query = '';

  filters = [
    { value: '', label: 'Todas' },
    { value: 'pending', label: 'Pendentes' },
    { value: 'confirmed', label: 'Confirmadas' },
    { value: 'expired', label: 'Data excedida' },
    { value: 'completed', label: 'Concluidas' }
  ];

  filtered(): Booking[] {
    const q = this.query.toLowerCase();
    return this.bookings()
      .filter(booking => !this.status || booking.status === this.status)
      .filter(booking => !q || `${booking.trip?.origin} ${booking.trip?.destination} ${booking.trip?.driver?.name}`.toLowerCase().includes(q));
  }

  ngOnInit(): void {
    this.trips.getMyBookings().subscribe({
      next: res => { this.bookings.set(res.data); this.loading.set(false); },
      error: () => { this.bookings.set([]); this.loading.set(false); this.toast.error('Erro', 'Não foi possível carregar reservas reais.'); }
    });
  }

  cancel(booking: Booking): void {
    this.trips.cancelBooking(booking.id).subscribe({
      next: updated => {
        this.bookings.update(items => items.map(item => item.id === booking.id ? updated : item));
        this.toast.success('Reserva cancelada');
      },
      error: () => this.toast.error('Erro', 'Nao foi possivel cancelar a reserva.')
    });
  }

  badge(status: string): string {
    return ({ pending: 'badge--warning', confirmed: 'badge--success', cancelled: 'badge--error', completed: 'badge--neutral', expired: 'badge--warning' } as Record<string, string>)[status];
  }

  label(status: string): string {
    return ({ pending: 'Pendente', confirmed: 'Confirmada', cancelled: 'Cancelada', completed: 'Concluida', expired: 'Data excedida' } as Record<string, string>)[status] || status;
  }
}
