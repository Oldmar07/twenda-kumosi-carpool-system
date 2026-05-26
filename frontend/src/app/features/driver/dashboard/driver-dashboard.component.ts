import { Component, DestroyRef, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { forkJoin, of, timer } from 'rxjs';
import { catchError, switchMap } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { TranslateService } from '@ngx-translate/core';
import { AuthService } from '../../../core/services/auth.service';
import { TripService } from '../../../core/services/trip.service';
import { ReviewService } from '../../../core/services/review.service';
import { ThemeService } from '../../../core/services/theme.service';
import { NavbarComponent } from '../../../shared/components/navbar/navbar.component';
import { SidebarComponent } from '../../../shared/components/sidebar/sidebar.component';
import { Trip, DriverEarnings, Review } from '../../../core/models';

@Component({
  selector: 'app-driver-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent, SidebarComponent],
  styles: [`
    .layout { display: flex; min-height: 100vh; }
    .content { flex: 1; margin-left: var(--sidebar-width); padding-top: var(--navbar-height); transition: margin-left var(--transition-base); }
    .content.collapsed { margin-left: var(--sidebar-collapsed); }

    @media (max-width: 768px) { .content { margin-left: 0 !important; } }

    .inner { padding: var(--space-8); max-width: 1400px; margin: 0 auto; }

    .welcome-banner {
      background: linear-gradient(135deg, #000000 0%, #171717 60%, rgba(255,213,0,0.18) 100%);
      border-radius: var(--radius-2xl);
      padding: var(--space-8) var(--space-10);
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: var(--space-8);
      border: 1px solid rgba(255,213,0,0.20);
      position: relative;
      overflow: hidden;

      &::before {
        content: '';
        position: absolute;
        right: var(--space-10);
        font-size: 6rem;
        opacity: 0.08;
        top: 50%;
        transform: translateY(-50%);
      }

      @media (max-width: 768px) { flex-direction: column; align-items: flex-start; gap: var(--space-5); }

      .greeting { color: rgba(255,255,255,0.6); font-size: 0.9375rem; margin-bottom: var(--space-2); }
      .name { font-family: var(--font-display); font-size: 1.75rem; font-weight: 700; color: white; }
      .sub { color: rgba(255,255,255,0.45); font-size: 0.9375rem; margin-top: var(--space-1); }
    }

    .stats-row {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: var(--space-5);
      margin-bottom: var(--space-8);

      @media (max-width: 1024px) { grid-template-columns: repeat(2, 1fr); }
      @media (max-width: 480px) { grid-template-columns: 1fr; }
    }

    .quick-actions {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: var(--space-4);
      margin-bottom: var(--space-8);

      @media (max-width: 768px) { grid-template-columns: repeat(2, 1fr); }

      .qa-card {
        background: var(--bg-card);
        border: 1px solid var(--border-default);
        border-radius: var(--radius-xl);
        padding: var(--space-5);
        text-align: center;
        cursor: pointer;
        text-decoration: none;
        color: inherit;
        transition: all var(--transition-base);
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--space-3);

        &:hover {
          transform: translateY(-3px);
          box-shadow: var(--shadow-md);
          border-color: var(--brand-primary);
        }

        .qa-icon {
          width: 52px; height: 52px;
          border-radius: var(--radius-lg);
          display: flex; align-items: center; justify-content: center;
          font-size: 1.4rem;
        }

        .qa-label { font-weight: 600; font-size: 0.9375rem; color: var(--text-primary); }
        .qa-desc { font-size: 0.8125rem; color: var(--text-muted); }
      }
    }

    .bottom-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--space-6);

      @media (max-width: 1024px) { grid-template-columns: 1fr; }
    }

    .section-card {
      background: var(--bg-card);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-xl);
      overflow: hidden;

      .section-card__header {
        padding: var(--space-5) var(--space-6);
        border-bottom: 1px solid var(--border-default);
        display: flex;
        align-items: center;
        justify-content: space-between;

        h3 { font-size: 1rem; font-weight: 700; }
      }
    }

    .trip-list { padding: var(--space-2) 0; }
    .trip-item {
      display: flex;
      align-items: center;
      gap: var(--space-4);
      padding: var(--space-4) var(--space-6);
      transition: background var(--transition-fast);

      &:hover { background: var(--bg-input); }

      .trip-icon {
        width: 40px; height: 40px;
        border-radius: var(--radius-md);
        display: flex; align-items: center; justify-content: center;
        font-size: 1.1rem;
        flex-shrink: 0;
      }

      .trip-info { flex: 1; min-width: 0; }
      .trip-route { font-weight: 500; font-size: 0.9375rem; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .trip-date { font-size: 0.8125rem; color: var(--text-muted); }
      .trip-amount { font-family: var(--font-display); font-weight: 700; color: var(--brand-primary); white-space: nowrap; }
    }

    .earnings-card {
      background: linear-gradient(135deg, var(--brand-primary), var(--brand-primary-dark));
      border-radius: var(--radius-xl);
      padding: var(--space-6);
      color: white;
      margin-bottom: var(--space-5);

      .earnings-label { font-size: 0.8125rem; opacity: 0.75; margin-bottom: var(--space-2); }
      .earnings-value { font-family: var(--font-display); font-size: 2.5rem; font-weight: 700; }
      .earnings-sub { font-size: 0.875rem; opacity: 0.65; margin-top: 4px; }
    }

    .reviews-list { padding: var(--space-2) 0; }
    .review-item {
      padding: var(--space-4) var(--space-6);
      border-bottom: 1px solid var(--border-default);
      transition: background var(--transition-fast);

      &:last-child { border-bottom: none; }
      &:hover { background: var(--bg-input); }

      .reviewer { font-size: 0.875rem; font-weight: 500; margin-bottom: 3px; display: flex; align-items: center; justify-content: space-between; }
      .comment { font-size: 0.8125rem; color: var(--text-muted); line-height: 1.5; }
    }
  `],
  template: `
    <div class="layout">
      <app-sidebar />
      <app-navbar [collapsed]="themeService.sidebarCollapsed()" pageTitle="Dashboard" />

      <main class="content" [class.collapsed]="themeService.sidebarCollapsed()">
        <div class="inner">

          <!-- Welcome Banner -->
          <div class="welcome-banner animate-fade-up">
            <div>
              <div class="greeting">{{ getGreeting() }},</div>
              <div class="name">{{ auth.currentUser()?.name?.split(' ')[0] }}</div>
              <div class="sub">{{ todayDate }} · Motorista ativo</div>
            </div>
            <a routerLink="/driver/trips/create" class="btn btn--primary btn--lg">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/>
              </svg>
              Nova viagem
            </a>
          </div>

          <!-- Stats -->
          <div class="stats-row stagger">
            <div class="stat-card stat-card--orange">
              <div class="stat-icon" style="background:rgba(255,213,0,0.14);color:var(--brand-primary)">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>
              </div>
              <div class="stat-value">{{ earnings()?.today | number:'1.0-0' }} Kz</div>
              <div class="stat-label">Ganhos hoje</div>
              <div class="stat-change stat-change--up">dados reais</div>
            </div>
            <div class="stat-card stat-card--green">
              <div class="stat-icon" style="background:var(--success-bg);color:var(--success)">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 17h14M7 17l1-7h8l1 7M7 17v2M17 17v2"/></svg>
              </div>
              <div class="stat-value">{{ activeTripsCount() }}</div>
              <div class="stat-label">Viagens ativas</div>
            </div>
            <div class="stat-card stat-card--blue">
              <div class="stat-icon" style="background:var(--info-bg);color:var(--info)">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/></svg>
              </div>
              <div class="stat-value">{{ totalPassengers() }}</div>
              <div class="stat-label">Passageiros este mês</div>
            </div>
            <div class="stat-card stat-card--gold">
              <div class="stat-icon" style="background:rgba(244,162,97,0.12);color:var(--brand-gold)">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.3L5.8 21 7 14.2 2 9.3l6.9-1L12 2z"/></svg>
              </div>
              <div class="stat-value">{{ averageRating() }}</div>
              <div class="stat-label">Avaliação média</div>
            </div>
          </div>

          <!-- Quick Actions -->
          <div class="quick-actions stagger">
            <a routerLink="/driver/trips/create" class="qa-card">
              <div class="qa-icon" style="background:rgba(255,213,0,0.14)">➕</div>
              <div class="qa-label">Nova viagem</div>
              <div class="qa-desc">Criar nova rota</div>
            </a>
            <a routerLink="/driver/history" class="qa-card">
              <div class="qa-icon" style="background:var(--info-bg)">List</div>
              <div class="qa-label">Passageiros</div>
              <div class="qa-desc">Gerir reservas</div>
            </a>
            <a routerLink="/driver/earnings" class="qa-card">
              <div class="qa-icon" style="background:var(--success-bg)">Kz</div>
              <div class="qa-label">Ganhos</div>
              <div class="qa-desc">Ver relatório</div>
            </a>
            <a routerLink="/driver/ratings" class="qa-card">
              <div class="qa-icon" style="background:rgba(244,162,97,0.12)">{{ averageRating() }}</div>
              <div class="qa-label">Avaliações</div>
              <div class="qa-desc">Ver feedback</div>
            </a>
          </div>

          <!-- Bottom Grid -->
          <div class="bottom-grid">
            <!-- Recent Trips -->
            <div class="section-card">
              <div class="section-card__header">
                <h3>Viagens recentes</h3>
                <a routerLink="/driver/history" class="btn btn--ghost btn--sm" style="color:var(--brand-primary)">Ver todas</a>
              </div>
              <div class="trip-list">
                @if (myTrips().length === 0) {
                  <div class="empty-state" style="padding:var(--space-10)">
                    <div class="empty-state__icon">
                      <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M5 17h14M7 17l1-7h8l1 7M7 17v2M17 17v2"/></svg>
                    </div>
                    <div class="empty-state__title">Sem viagens ainda</div>
                    <div class="empty-state__message">Crie a sua primeira viagem!</div>
                  </div>
                } @else {
                  @for (trip of myTrips().slice(0, 5); track trip.id) {
                    <div class="trip-item">
                      <div class="trip-icon" [style.background]="getStatusBg(trip.status)">
                        {{ getStatusIcon(trip.status) }}
                      </div>
                      <div class="trip-info">
                        <div class="trip-route">{{ trip.origin }} → {{ trip.destination }}</div>
                        <div class="trip-date">{{ formatDate(trip.departure_time) }}</div>
                      </div>
                      <div>
                        <div class="trip-amount">{{ trip.price | number:'1.0-0' }} Kz</div>
                        <span class="badge badge--{{ getStatusClass(trip.status) }}">{{ getStatusLabel(trip.status) }}</span>
                      </div>
                    </div>
                  }
                }
              </div>
            </div>

            <!-- Earnings + Reviews -->
            <div>
              <div class="earnings-card">
                <div class="earnings-label">Ganhos este mês</div>
                <div class="earnings-value">{{ earnings()?.this_month | number:'1.0-0' }} Kz</div>
                <div class="earnings-sub">{{ earnings()?.trips_completed || 0 }} viagens concluídas</div>
              </div>

              <div class="section-card">
                <div class="section-card__header">
                  <h3>Últimas avaliações</h3>
                  <a routerLink="/driver/ratings" class="btn btn--ghost btn--sm" style="color:var(--brand-primary)">Ver todas</a>
                </div>
                <div class="reviews-list">
                  @if (!reviews().length) {
                    <div class="empty-state" style="padding:var(--space-8)">
                      <div class="empty-state__icon">★</div>
                      <div class="empty-state__title">Sem avaliações ainda</div>
                    </div>
                  }
                  @for (rev of reviews().slice(0, 3); track rev.id) {
                    <div class="review-item">
                      <div class="reviewer">
                        <span>{{ rev.reviewer?.name || 'Passageiro' }}</span>
                        <span style="color:var(--brand-gold)">{{ stars(rev.rating) }}</span>
                      </div>
                      <div class="comment">{{ rev.comment || 'Sem comentário.' }}</div>
                    </div>
                  }
                </div>
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  `
})
export class DriverDashboardComponent implements OnInit {
  auth = inject(AuthService);
  themeService = inject(ThemeService);
  private tripService = inject(TripService);
  private reviewService = inject(ReviewService);
  private translate = inject(TranslateService);
  private destroyRef = inject(DestroyRef);

  myTrips = signal<Trip[]>([]);
  earnings = signal<DriverEarnings | null>(null);
  reviews = signal<Review[]>([]);
  totalPassengers = signal(0);

  get todayDate() {
    return new Date().toLocaleDateString(this.locale(), { weekday: 'long', day: 'numeric', month: 'long' });
  }

  ngOnInit(): void {
    this.auth.me().subscribe({ error: () => undefined });

    timer(0, 30000).pipe(
      switchMap(() => {
        const userUuid = this.auth.currentUser()?.uuid;
        return forkJoin({
          trips: this.tripService.getMyTrips({ per_page: 100 }).pipe(catchError(() => of({ data: [] } as any))),
          earnings: this.reviewService.getDriverEarnings().pipe(catchError(() => of(this.emptyEarnings()))),
          reviews: userUuid
            ? this.reviewService.getUserRatings(userUuid).pipe(catchError(() => of({ data: [] } as any)))
            : of({ data: [] } as any)
        });
      }),
      takeUntilDestroyed(this.destroyRef)
    ).subscribe({
      next: ({ trips, earnings, reviews }) => {
        this.myTrips.set(trips.data);
        this.earnings.set(earnings);
        this.reviews.set(reviews.data);
        this.totalPassengers.set(this.realPassengerCount(trips.data));
      },
      error: () => {
        this.myTrips.set([]);
        this.reviews.set([]);
        this.totalPassengers.set(0);
        this.earnings.set(this.emptyEarnings());
      }
    });
  }

  activeTripsCount(): number {
    return this.myTrips().filter(trip => ['scheduled', 'active', 'ongoing', 'in_progress'].includes(trip.status)).length;
  }

  private emptyEarnings(): DriverEarnings {
    return { today: 0, this_week: 0, this_month: 0, total: 0, trips_completed: 0, average_per_trip: 0, chart_data: [] };
  }

  private realPassengerCount(trips: Trip[]): number {
    return trips.reduce((sum, trip) => {
      const totalSeats = Number(trip.total_seats ?? trip.seats_total ?? 0);
      const availableSeats = Number(trip.available_seats ?? trip.seats_available ?? 0);
      return sum + Math.max(0, totalSeats - availableSeats);
    }, 0);
  }

  getGreeting(): string {
    const h = new Date().getHours();
    const lang = this.currentLang();
    if (h < 12) return lang === 'en' ? 'Good morning' : 'Bom dia';
    if (h < 18) return lang === 'en' ? 'Good afternoon' : 'Boa tarde';
    return lang === 'en' ? 'Good evening' : 'Boa noite';
  }

  getStatusBg(s: string): string {
    const m: Record<string, string> = { scheduled: 'var(--success-bg)', active: 'var(--success-bg)', ongoing: 'var(--info-bg)', in_progress: 'var(--info-bg)', completed: 'var(--bg-input)', cancelled: 'var(--error-bg)', pending: 'var(--warning-bg)' };
    return m[s] || 'var(--bg-input)';
  }

  getStatusIcon(s: string): string {
    const m: Record<string, string> = { active: '✓', ongoing: '▶', completed: '✓', cancelled: '✕', pending: '...' };
    return m[s] || '●';
  }

  getStatusClass(s: string): string {
    const m: Record<string, string> = { scheduled: 'success', active: 'success', ongoing: 'info', in_progress: 'info', completed: 'neutral', cancelled: 'error', pending: 'warning' };
    return m[s] || 'neutral';
  }

  getStatusLabel(s: string): string {
    if (s === 'scheduled') return 'Agendada';
    if (s === 'in_progress') return 'Em curso';
    const m: Record<string, string> = { active: 'Ativa', ongoing: 'Em curso', completed: 'Concluída', cancelled: 'Cancelada', pending: 'Pendente' };
    return m[s] || s;
  }

  formatDate(dt?: string): string {
    if (!dt) return '--';
    return new Date(dt).toLocaleDateString(this.locale(), { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
  }

  stars(count: number): string {
    return '★★★★★'.slice(0, Math.max(0, Math.min(5, count)));
  }

  averageRating(): string {
    const userAverage = Number(this.auth.currentUser()?.average_rating || this.auth.currentUser()?.rating || 0);
    if (userAverage) return userAverage.toFixed(1);
    const ratings = this.reviews().map(review => review.rating).filter(Boolean);
    return ratings.length ? (ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length).toFixed(1) : '0.0';
  }

  private currentLang(): string {
    return this.translate.currentLang || this.themeService.language();
  }

  private locale(): string {
    return this.currentLang() === 'en' ? 'en-US' : 'pt-AO';
  }

}
