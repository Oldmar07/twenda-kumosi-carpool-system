import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ThemeService } from '../../../core/services/theme.service';
import { TripService } from '../../../core/services/trip.service';
import { ToastService } from '../../../core/services/toast.service';
import { ReviewService } from '../../../core/services/review.service';
import { Booking } from '../../../core/models';
import { NavbarComponent } from '../../../shared/components/navbar/navbar.component';
import { SidebarComponent } from '../../../shared/components/sidebar/sidebar.component';

@Component({
  selector: 'app-passenger-history',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NavbarComponent, SidebarComponent],
  template: `
    <div class="page-layout">
      <app-sidebar />
      <app-navbar [collapsed]="theme.sidebarCollapsed()" pageTitle="Historico" />

      <main class="page-content" [class.page-content--sidebar-collapsed]="theme.sidebarCollapsed()">
        <div class="page-inner">
          <div class="history-hero">
            <div>
              <span class="badge badge--primary">Resumo de mobilidade</span>
              <h1>Historico de viagens</h1>
              <p>Todas as viagens que realizou como passageiro, com valores, rotas e avaliacoes.</p>
            </div>
            <a routerLink="/passenger/search" class="btn btn--primary">Nova pesquisa</a>
          </div>

          <div class="stats-grid mb-6">
            <div class="stat-card stat-card--orange"><div class="stat-value">{{ completedTrips().length }}</div><div class="stat-label">Viagens realizadas</div></div>
            <div class="stat-card stat-card--green"><div class="stat-value">{{ totalSpent() | number:'1.0-0' }} Kz</div><div class="stat-label">Total gasto</div></div>
            <div class="stat-card stat-card--blue"><div class="stat-value">{{ averageRating() | number:'1.1-1' }}</div><div class="stat-label">Avaliacao media</div></div>
          </div>

          @if (loading()) {
            <div class="skeleton skeleton--rounded" style="height:120px"></div>
          } @else if (!completedTrips().length) {
            <div class="empty-state card">
              <div class="empty-state__icon">TK</div>
              <div class="empty-state__title">Ainda sem viagens concluídas</div>
              <div class="empty-state__message">Quando uma viagem for concluída, ela aparecerá neste histórico.</div>
            </div>
          } @else {
          <section class="card overflow-hidden history-table-card">
            <table class="data-table">
              <thead><tr><th>Rota</th><th>Motorista</th><th>Data</th><th>Total</th><th>Avaliacao</th></tr></thead>
              <tbody>
                @for (booking of completedTrips(); track booking.id) {
                  <tr>
                    <td><strong>{{ booking.trip?.origin }}</strong><br><span class="text-muted">{{ booking.trip?.destination }}</span></td>
                    <td>{{ booking.trip?.driver?.name || 'Motorista' }}</td>
                    <td>{{ booking.trip?.departure_time | date:'dd/MM/yyyy HH:mm' }}</td>
                    <td><strong>{{ booking.total_price | number:'1.0-0' }} Kz</strong></td>
                    <td>
                      @if (numericRating(booking)) {
                        <span class="stars">{{ bookingRating(booking) }}</span>
                      } @else if (canRate(booking)) {
                        <button class="btn btn--primary btn--sm" type="button" (click)="openRating(booking)">Avaliar</button>
                      } @else {
                        <span class="text-muted">Indisponível</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </section>
          }
        </div>
      </main>

      @if (ratingBooking()) {
        <div class="rating-modal" (click)="closeRating()">
          <section class="rating-dialog" (click)="$event.stopPropagation()">
            <div class="rating-dialog__header">
              <div>
                <span class="badge badge--primary">Avaliação</span>
                <h2>{{ ratingBooking()?.trip?.driver?.name || 'Motorista' }}</h2>
              </div>
              <button class="icon-close" type="button" title="Fechar" (click)="closeRating()">×</button>
            </div>

            <div class="rating-stars" aria-label="Selecionar avaliação">
              @for (score of [1,2,3,4,5]; track score) {
                <button type="button" [class.active]="score <= ratingScore" (click)="ratingScore = score">★</button>
              }
            </div>

            <textarea class="form-input" rows="4" [(ngModel)]="ratingComment" maxlength="500" placeholder="Comentário opcional"></textarea>

            <div class="rating-actions">
              <button class="btn btn--secondary" type="button" (click)="closeRating()">Cancelar</button>
              <button class="btn btn--primary" type="button" [disabled]="submittingRating() || ratingScore < 1" (click)="submitRating()">Enviar avaliação</button>
            </div>
          </section>
        </div>
      }
    </div>
  `,
  styles: [`
    .history-hero { display:flex; align-items:flex-end; justify-content:space-between; gap:var(--space-6); margin-bottom:var(--space-8); padding:var(--space-8); border-radius:var(--radius-2xl); background:linear-gradient(135deg, var(--bg-surface), rgba(59,130,246,.08)); border:1px solid var(--border-default); }
    .history-hero h1 { margin:var(--space-3) 0; font-size:clamp(1.8rem,4vw,3rem); }
    .history-hero p { max-width:620px; }
    .history-table-card .data-table th,
    .history-table-card .data-table td { text-align:center; vertical-align:middle; }
    .history-table-card .data-table th:first-child,
    .history-table-card .data-table td:first-child { text-align:left; }
    .rating-modal { position:fixed; inset:0; z-index:var(--z-modal); display:flex; align-items:center; justify-content:center; padding:var(--space-4); background:rgba(0,0,0,.55); }
    .rating-dialog { width:min(480px, 100%); background:var(--bg-card); border:1px solid var(--border-default); border-radius:var(--radius-xl); box-shadow:var(--shadow-xl); padding:var(--space-6); }
    .rating-dialog__header { display:flex; align-items:flex-start; justify-content:space-between; gap:var(--space-4); margin-bottom:var(--space-5); }
    .rating-dialog__header h2 { margin:var(--space-2) 0 0; font-size:1.35rem; }
    .icon-close { width:36px; height:36px; border-radius:var(--radius-full); border:1px solid var(--border-default); background:var(--bg-input); color:var(--text-primary); cursor:pointer; font-size:1.4rem; line-height:1; }
    .rating-stars { display:flex; justify-content:center; gap:var(--space-2); margin-bottom:var(--space-5); }
    .rating-stars button { border:0; background:transparent; color:var(--border-strong); cursor:pointer; font-size:2.2rem; line-height:1; transition:color var(--transition-fast), transform var(--transition-fast); }
    .rating-stars button.active, .rating-stars button:hover { color:var(--brand-primary); transform:translateY(-1px); }
    .rating-actions { display:flex; justify-content:flex-end; gap:var(--space-3); margin-top:var(--space-5); }
    @media (max-width:720px) { .history-hero { flex-direction:column; align-items:flex-start; } }
  `]
})
export class PassengerHistoryComponent implements OnInit {
  theme = inject(ThemeService);
  private trips = inject(TripService);
  private toast = inject(ToastService);
  private reviews = inject(ReviewService);

  bookings = signal<Booking[]>([]);
  loading = signal(true);
  ratingBooking = signal<Booking | null>(null);
  submittingRating = signal(false);
  ratingScore = 5;
  ratingComment = '';

  ngOnInit(): void {
    this.trips.getMyBookings({ per_page: '100' }).subscribe({
      next: response => {
        this.bookings.set(response.data);
        this.loading.set(false);
      },
      error: () => {
        this.bookings.set([]);
        this.loading.set(false);
        this.toast.error('Erro', 'Não foi possível carregar o histórico de viagens.');
      }
    });
  }

  completedTrips(): Booking[] {
    return this.bookings().filter(booking => booking.status === 'completed' || booking.trip?.status === 'completed');
  }

  totalSpent(): number {
    return this.completedTrips().reduce((sum, booking) => sum + Number(booking.total_price || 0), 0);
  }

  averageRating(): number {
    const ratings = this.completedTrips()
      .map(booking => this.numericRating(booking))
      .filter(rating => rating > 0);
    return ratings.length ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length : 0;
  }

  canRate(booking: Booking): boolean {
    return !!booking.trip?.uuid && !!booking.trip?.driver?.uuid && (booking.status === 'completed' || booking.trip?.status === 'completed');
  }

  openRating(booking: Booking): void {
    this.ratingBooking.set(booking);
    this.ratingScore = 5;
    this.ratingComment = '';
  }

  closeRating(): void {
    if (this.submittingRating()) return;
    this.ratingBooking.set(null);
  }

  submitRating(): void {
    const booking = this.ratingBooking();
    const tripUuid = booking?.trip?.uuid;
    const driverUuid = booking?.trip?.driver?.uuid;
    if (!booking || !tripUuid || !driverUuid) return;

    this.submittingRating.set(true);
    this.reviews.createRating({
      trip_uuid: tripUuid,
      rated_uuid: driverUuid,
      score: this.ratingScore,
      comment: this.ratingComment.trim()
    }).subscribe({
      next: rating => {
        this.bookings.update(items => items.map(item => item.id === booking.id
          ? { ...item, rating_score: rating.score, rating_comment: rating.comment } as Booking
          : item
        ));
        this.toast.success('Avaliação enviada', 'A avaliação do motorista foi atualizada.');
        this.submittingRating.set(false);
        this.ratingBooking.set(null);
      },
      error: () => {
        this.toast.error('Erro', 'Não foi possível enviar a avaliação.');
        this.submittingRating.set(false);
      }
    });
  }

  bookingRating(booking: Booking): string {
    const rating = this.numericRating(booking);
    return rating ? `${rating.toFixed(1)} ★` : 'Por avaliar';
  }

  numericRating(booking: Booking): number {
    return Number((booking as any).rating_score || (booking as any).rating || (booking as any).review?.rating || 0);
  }
}
