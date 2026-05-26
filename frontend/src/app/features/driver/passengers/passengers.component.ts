import { CommonModule } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Booking } from '../../../core/models';
import { ChatService } from '../../../core/services/chat.service';
import { AvatarService } from '../../../core/services/avatar.service';
import { ThemeService } from '../../../core/services/theme.service';
import { ToastService } from '../../../core/services/toast.service';
import { TripService } from '../../../core/services/trip.service';
import { NavbarComponent } from '../../../shared/components/navbar/navbar.component';
import { SidebarComponent } from '../../../shared/components/sidebar/sidebar.component';

@Component({
  selector: 'app-passengers',
  standalone: true,
  imports: [CommonModule, NavbarComponent, SidebarComponent],
  template: `
    <div class="page-layout">
      <app-sidebar />
      <app-navbar [collapsed]="theme.sidebarCollapsed()" pageTitle="Passageiros" />

      <main class="page-content" [class.page-content--sidebar-collapsed]="theme.sidebarCollapsed()">
        <div class="page-inner">
          <div class="page-header">
            <h1 class="page-header__title">Lista de passageiros</h1>
            <p class="page-header__subtitle">Confirme reservas, lugares e observacoes da viagem.</p>
          </div>

          @if (loading()) {
            <div class="passenger-grid">
              @for (i of [1,2,3]; track i) {
                <div class="skeleton skeleton--rounded" style="height:220px"></div>
              }
            </div>
          } @else if (!bookings().length) {
            <div class="empty-state card">
              <div class="empty-state__icon">TK</div>
              <div class="empty-state__title">Sem reservas nesta viagem</div>
              <div class="empty-state__message">Quando um passageiro reservar lugar, aparece aqui para confirmar ou rejeitar.</div>
            </div>
          } @else {
            <div class="passenger-toolbar">
              <span class="metric-pill">{{ pendingCount() }} pendente(s)</span>
              <span class="metric-pill metric-pill--success">{{ confirmedCount() }} confirmada(s)</span>
              <span class="metric-pill">{{ totalSeats() }} lugar(es)</span>
            </div>

            <div class="passenger-grid">
              @for (booking of bookings(); track booking.id) {
                <article class="passenger-card">
                  <div class="passenger-card__avatar">
                    <div class="avatar avatar--xl">
                      @if (passengerAvatar(booking)) {
                        <img [src]="passengerAvatar(booking)" [alt]="booking.passenger?.name || 'Passageiro'">
                      } @else {
                        {{ avatar.initials(booking.passenger?.name || 'Passageiro') }}
                      }
                    </div>
                    <span class="badge" [class]="badge(booking.status)">{{ label(booking.status) }}</span>
                  </div>

                  <div class="passenger-card__body">
                    <h3>{{ booking.passenger?.name || 'Passageiro #' + booking.passenger_id }}</h3>
                    <p>{{ booking.seats }} lugar(es) reservados - {{ booking.total_price | number:'1.0-0' }} Kz</p>
                    <div class="mini-metrics">
                      <span>Pedido em {{ booking.created_at | date:'dd/MM HH:mm' }}</span>
                      @if (booking.passenger?.phone) {
                        <span>{{ booking.passenger?.phone }}</span>
                      }
                    </div>
                  </div>

                  <div class="passenger-card__actions">
                    @if (booking.status === 'pending') {
                      <button class="btn btn--secondary btn--sm" type="button" [disabled]="isBusy(booking)" (click)="reject(booking)">Rejeitar</button>
                      <button class="btn btn--success btn--sm" type="button" [disabled]="isBusy(booking)" (click)="confirm(booking)">Confirmar</button>
                    } @else if (booking.status === 'confirmed') {
                      <button class="btn btn--primary btn--sm" type="button" [disabled]="isBusy(booking)" (click)="openChat(booking)">Abrir chat</button>
                    } @else {
                      <span class="text-muted">{{ label(booking.status) }}</span>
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
    .passenger-toolbar { display:flex; flex-wrap:wrap; gap:var(--space-3); margin-bottom:var(--space-5); }
    .passenger-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(300px, 1fr)); gap:var(--space-5); }
    .passenger-card { display:grid; gap:var(--space-4); padding:var(--space-6); border:1px solid var(--border-default); border-radius:var(--radius-lg); background:var(--bg-card); box-shadow:var(--shadow-sm); transition:all var(--transition-base); }
    .passenger-card:hover { transform:translateY(-2px); box-shadow:var(--shadow-md); }
    .passenger-card__avatar { display:flex; justify-content:space-between; align-items:flex-start; gap:var(--space-3); }
    .passenger-card__body h3 { margin-bottom:var(--space-1); }
    .passenger-card__body p { color:var(--text-secondary); margin:0; }
    .mini-metrics { display:flex; flex-wrap:wrap; gap:var(--space-2); margin-top:var(--space-4); }
    .mini-metrics span { padding:5px 9px; border-radius:var(--radius-full); background:var(--bg-input); color:var(--text-muted); font-size:.75rem; }
    .passenger-card__actions { display:flex; justify-content:flex-end; align-items:center; gap:var(--space-3); min-height:36px; }
    .metric-pill { display:inline-flex; align-items:center; gap:6px; padding:8px 12px; border-radius:var(--radius-full); background:var(--bg-input); color:var(--text-secondary); font-weight:700; font-size:.85rem; }
    .metric-pill--success { color:var(--success); background:var(--success-bg); }
  `]
})
export class PassengersComponent implements OnInit {
  theme = inject(ThemeService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private api = inject(TripService);
  private chat = inject(ChatService);
  private toast = inject(ToastService);
  avatar = inject(AvatarService);

  bookings = signal<Booking[]>([]);
  loading = signal(true);
  busyBookingId = signal<number | null>(null);
  private tripId = '';

  ngOnInit(): void {
    this.tripId = this.route.snapshot.paramMap.get('id') || '';
    this.loadBookings();
  }

  confirm(booking: Booking): void {
    this.busyBookingId.set(booking.id);
    this.api.confirmPassenger(booking.id).subscribe({
      next: () => {
        this.toast.success('Reserva confirmada', 'O passageiro foi notificado e o chat foi criado.');
        this.openChat(booking);
      },
      error: () => {
        this.busyBookingId.set(null);
        this.toast.error('Erro', 'Nao foi possivel confirmar o passageiro.');
      }
    });
  }

  reject(booking: Booking): void {
    this.busyBookingId.set(booking.id);
    this.api.rejectPassenger(booking.id).subscribe({
      next: () => {
        this.busyBookingId.set(null);
        this.toast.success('Reserva rejeitada', 'O passageiro foi notificado.');
        this.loadBookings();
      },
      error: () => {
        this.busyBookingId.set(null);
        this.toast.error('Erro', 'Nao foi possivel rejeitar a reserva.');
      }
    });
  }

  openChat(booking: Booking): void {
    this.busyBookingId.set(booking.id);
    this.chat.conversationByBooking(booking.id).subscribe({
      next: detail => {
        this.busyBookingId.set(null);
        this.router.navigate(['/chat', detail.conversation.uuid || detail.conversation.id]);
      },
      error: () => {
        this.busyBookingId.set(null);
        this.toast.error('Chat indisponivel', 'Confirme a reserva para criar a conversa.');
        this.loadBookings();
      }
    });
  }

  loadBookings(): void {
    this.loading.set(true);
    this.api.getTripPassengers(this.tripId).subscribe({
      next: bookings => { this.bookings.set(bookings); this.loading.set(false); },
      error: () => { this.bookings.set([]); this.loading.set(false); }
    });
  }

  isBusy(booking: Booking): boolean { return this.busyBookingId() === booking.id; }
  pendingCount(): number { return this.bookings().filter(booking => booking.status === 'pending').length; }
  confirmedCount(): number { return this.bookings().filter(booking => booking.status === 'confirmed').length; }
  totalSeats(): number { return this.bookings().reduce((sum, booking) => sum + booking.seats, 0); }
  passengerAvatar(booking: Booking): string { return this.avatar.src(booking.passenger?.avatar); }
  label(status: string): string { return ({ pending: 'Pendente', confirmed: 'Confirmada', rejected: 'Rejeitada', cancelled: 'Cancelada', completed: 'Concluida', expired: 'Data excedida' } as Record<string, string>)[status] || status; }
  badge(status: string): string { return ({ pending: 'badge--warning', confirmed: 'badge--success', rejected: 'badge--error', cancelled: 'badge--neutral', completed: 'badge--info', expired: 'badge--warning' } as Record<string, string>)[status] || 'badge--neutral'; }
}
