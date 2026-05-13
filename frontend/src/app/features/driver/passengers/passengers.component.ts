import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { TripService } from '../../../core/services/trip.service';
import { ToastService } from '../../../core/services/toast.service';
import { ThemeService } from '../../../core/services/theme.service';
import { Booking } from '../../../core/models';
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

          <div class="passenger-grid">
            @for (booking of bookings(); track booking.id) {
              <article class="passenger-card">
                <div class="passenger-card__avatar">
                  <div class="avatar avatar--xl">{{ initials(booking.passenger?.name || 'Passageiro') }}</div>
                  <span class="badge" [class]="booking.status === 'confirmed' ? 'badge--success' : 'badge--warning'">{{ label(booking.status) }}</span>
                </div>
                <div class="passenger-card__body">
                  <h3>{{ booking.passenger?.name || 'Passageiro #' + booking.passenger_id }}</h3>
                  <p>{{ booking.seats }} lugar(es) reservados - {{ booking.total_price | number:'1.0-0' }} Kz</p>
                </div>
                <div class="passenger-card__actions">
                  <button class="btn btn--secondary btn--sm">Mensagem</button>
                  <button class="btn btn--success btn--sm" (click)="confirm(booking)">Confirmar</button>
                </div>
              </article>
            }
          </div>
        </div>
      </main>
    </div>
  `,
  styles: [`
    .passenger-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(300px, 1fr)); gap:var(--space-5); }
    .passenger-card { display:grid; gap:var(--space-4); padding:var(--space-6); border:1px solid var(--border-default); border-radius:var(--radius-xl); background:var(--bg-card); box-shadow:var(--shadow-sm); transition:all var(--transition-base); }
    .passenger-card:hover { transform:translateY(-3px); box-shadow:var(--shadow-lg); }
    .passenger-card__avatar { display:flex; justify-content:space-between; align-items:flex-start; gap:var(--space-3); }
    .passenger-card__body h3 { margin-bottom:var(--space-1); }
    .mini-metrics { display:flex; flex-wrap:wrap; gap:var(--space-2); margin-top:var(--space-4); }
    .mini-metrics span { padding:5px 9px; border-radius:var(--radius-full); background:var(--bg-input); color:var(--text-muted); font-size:.75rem; }
    .passenger-card__actions { display:flex; justify-content:flex-end; gap:var(--space-3); }
  `]
})
export class PassengersComponent implements OnInit {
  theme = inject(ThemeService);
  private route = inject(ActivatedRoute);
  private api = inject(TripService);
  private toast = inject(ToastService);
  bookings = signal<Booking[]>([]);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id') || 1);
    this.api.getTripPassengers(id).subscribe({
      next: bookings => this.bookings.set(bookings),
      error: () => this.bookings.set([])
    });
  }

  confirm(booking: Booking): void {
    this.api.confirmPassenger(booking.id).subscribe({
      next: () => this.toast.success('Passageiro confirmado'),
      error: () => this.toast.error('Erro', 'Não foi possível confirmar o passageiro.')
    });
  }

  initials(name: string): string { return name.split(' ').map(part => part[0]).slice(0, 2).join('').toUpperCase(); }
  label(status: string): string { return ({ pending: 'Pendente', confirmed: 'Confirmado', cancelled: 'Cancelado', completed: 'Concluido' } as Record<string, string>)[status] || status; }
}
