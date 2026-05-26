import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Trip } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { ThemeService } from '../../core/services/theme.service';
import { ToastService } from '../../core/services/toast.service';
import { TripService } from '../../core/services/trip.service';
import { AvatarService } from '../../core/services/avatar.service';
import { NavbarComponent } from '../../shared/components/navbar/navbar.component';
import { SidebarComponent } from '../../shared/components/sidebar/sidebar.component';

@Component({
  selector: 'app-trip-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent, SidebarComponent],
  template: `
    <div class="page-layout">
      <app-sidebar />
      <app-navbar [collapsed]="theme.sidebarCollapsed()" pageTitle="Detalhes da viagem" />

      <main class="page-content" [class.page-content--sidebar-collapsed]="theme.sidebarCollapsed()">
        <div class="page-inner">
          @if (loading()) {
            <div class="skeleton skeleton--rounded" style="height:360px;margin-bottom:var(--space-8)"></div>
            <div class="cards-grid"><div class="skeleton skeleton--rounded" style="height:180px"></div><div class="skeleton skeleton--rounded" style="height:180px"></div></div>
          } @else if (trip()) {
            <section class="trip-hero">
              <img src="assets/map.png" alt="">
              <div>
                <span class="badge badge--primary">{{ label(trip()!.status) }}</span>
                <h1>{{ trip()!.origin }} até {{ trip()!.destination }}</h1>
                <p>{{ trip()!.departure_time | date:'dd/MM/yyyy HH:mm' }} · {{ trip()!.seats_available }} lugares disponíveis</p>
                <div class="trip-actions">
                  @if (canBook()) {
                    <button class="btn btn--primary" type="button" (click)="book(trip()!)" [disabled]="booking() || trip()!.seats_available < 1">
                      {{ booking() ? 'A reservar...' : 'Reservar viagem' }}
                    </button>
                  } @else if (unavailableReason()) {
                    <span class="badge badge--warning">{{ unavailableReason() }}</span>
                  }
                  <a [routerLink]="driverProfileLink(trip()!)" class="btn btn--secondary">Ver motorista</a>
                </div>
              </div>
            </section>

            <div class="stats-grid">
              <div class="stat-card stat-card--gold"><div class="stat-value">{{ trip()!.price | number:'1.0-0' }}</div><div class="stat-label">Kz por lugar</div></div>
              <div class="stat-card stat-card--green"><div class="stat-value">{{ trip()!.seats_available }}/{{ trip()!.seats_total }}</div><div class="stat-label">Lugares</div></div>
              <div class="stat-card stat-card--blue"><div class="stat-value">{{ trip()!.distance_km || 0 }}</div><div class="stat-label">Km estimados</div></div>
              <div class="stat-card stat-card--orange"><div class="stat-value">{{ trip()!.driver?.rating || '0.0' }}</div><div class="stat-label">Motorista</div></div>
            </div>

            <section class="two-col mt-4">
              <article class="card p-6">
                <h2 class="section__title">Rota</h2>
                <div class="route-list">
                  <span></span><strong>{{ trip()!.origin }}</strong>
                  <span class="dest"></span><strong>{{ trip()!.destination }}</strong>
                </div>
              </article>
              <article class="card p-6">
                <h2 class="section__title">Motorista</h2>
                <a class="driver-link" [routerLink]="driverProfileLink(trip()!)">
                  <div class="avatar avatar--lg">
                    @if (driverAvatar(trip()!)) {
                      <img [src]="driverAvatar(trip()!)" [alt]="trip()!.driver?.name || 'Motorista'">
                    } @else {
                      {{ avatar.initials(trip()!.driver?.name || 'Motorista') }}
                    }
                  </div>
                  <div><strong>{{ trip()!.driver?.name || 'Motorista verificado' }}</strong><span>{{ trip()!.driver?.vehicle?.make || 'Viatura' }} {{ trip()!.driver?.vehicle?.model || '' }}</span></div>
                </a>
              </article>
            </section>
          } @else {
            <div class="empty-state card">
              <div class="empty-state__icon">TK</div>
              <div class="empty-state__title">Viagem não encontrada</div>
              <div class="empty-state__message">Não foram carregados dados fictícios para esta viagem.</div>
              <a routerLink="/passenger/search" class="btn btn--secondary">Pesquisar viagens</a>
            </div>
          }
        </div>
      </main>
    </div>
  `,
  styles: [`
    .trip-hero { position:relative; min-height:360px; border-radius:var(--radius-2xl); overflow:hidden; display:flex; align-items:flex-end; padding:var(--space-8); margin-bottom:var(--space-8); color:white; background:#050505; }
    .trip-hero img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; opacity:.42; }
    .trip-hero::after { content:''; position:absolute; inset:0; background:linear-gradient(90deg, rgba(0,0,0,.86), rgba(0,0,0,.24)); }
    .trip-hero > div { position:relative; z-index:1; max-width:760px; }
    .trip-hero h1 { color:white; font-size:clamp(2rem, 5vw, 4rem); margin:var(--space-3) 0; }
    .trip-hero p { color:rgba(255,255,255,.76); }
    .trip-actions { display:flex; flex-wrap:wrap; gap:var(--space-3); margin-top:var(--space-6); }
    .route-list { display:grid; grid-template-columns:16px 1fr; gap:var(--space-4); margin-top:var(--space-5); align-items:center; }
    .route-list span { width:14px; height:14px; border-radius:50%; border:3px solid var(--brand-primary); }
    .route-list .dest { background:var(--success); border-color:var(--success); }
    .driver-link { display:flex; align-items:center; gap:var(--space-4); margin-top:var(--space-5); color:var(--text-primary); }
    .driver-link span { display:block; color:var(--text-muted); margin-top:4px; }
  `]
})
export class TripDetailComponent implements OnInit {
  theme = inject(ThemeService);
  private route = inject(ActivatedRoute);
  private trips = inject(TripService);
  private toast = inject(ToastService);
  private auth = inject(AuthService);
  avatar = inject(AvatarService);

  trip = signal<Trip | null>(null);
  loading = signal(true);
  booking = signal(false);

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id') || '';
    this.trips.getTripById(id).subscribe({
      next: trip => { this.trip.set(trip); this.loading.set(false); },
      error: () => { this.trip.set(null); this.loading.set(false); }
    });
  }

  book(trip: Trip): void {
    if (!this.canBook() || trip.seats_available < 1 || this.booking()) return;
    this.booking.set(true);
    this.trips.bookTrip(trip.id, 1).subscribe({
      next: () => {
        this.booking.set(false);
        this.toast.success('Reserva criada', 'Aguarde confirmaÃ§Ã£o do motorista.');
      },
      error: err => {
        this.booking.set(false);
        this.toast.error('Reserva nÃ£o criada', err.error?.message || 'A API recusou o pedido.');
      }
    });
  }

  canBook(): boolean {
    const trip = this.trip();
    return this.auth.currentUser()?.role === 'passenger'
      && !!trip
      && trip.status === 'scheduled'
      && trip.seats_available > 0
      && !this.isPastTrip(trip);
  }
  unavailableReason(): string {
    const trip = this.trip();
    if (!trip) return '';
    if (trip.status === 'completed') return 'Viagem concluida';
    if (trip.status === 'cancelled') return 'Viagem cancelada';
    if (trip.status !== 'scheduled') return 'Reserva indisponivel';
    if (this.isPastTrip(trip)) return 'Data expirada';
    if (trip.seats_available < 1) return 'Sem lugares';
    return '';
  }
  driverProfileLink(trip: Trip): unknown[] { return ['/profiles', trip.driver?.uuid || trip.driver?.id || trip.driver_id]; }
  driverAvatar(trip: Trip): string { return this.avatar.src(trip.driver?.avatar); }
  private isPastTrip(trip: Trip): boolean {
    const departure = new Date(trip.departure_time || '');
    return !Number.isNaN(departure.getTime()) && departure.getTime() < Date.now();
  }
  label(status: string): string { return ({ scheduled:'Agendada', active:'Ativa', ongoing:'Em curso', completed:'Concluída', cancelled:'Cancelada', pending:'Pendente' } as Record<string, string>)[status] || status; }
}
