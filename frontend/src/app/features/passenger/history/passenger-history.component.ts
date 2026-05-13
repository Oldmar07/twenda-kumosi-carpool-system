import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ThemeService } from '../../../core/services/theme.service';
import { NavbarComponent } from '../../../shared/components/navbar/navbar.component';
import { SidebarComponent } from '../../../shared/components/sidebar/sidebar.component';

@Component({
  selector: 'app-passenger-history',
  standalone: true,
  imports: [CommonModule, RouterLink, NavbarComponent, SidebarComponent],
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
            <div class="stat-card stat-card--orange"><div class="stat-value">0</div><div class="stat-label">Viagens realizadas</div></div>
            <div class="stat-card stat-card--green"><div class="stat-value">0 Kz</div><div class="stat-label">Economia estimada</div></div>
            <div class="stat-card stat-card--blue"><div class="stat-value">0.0</div><div class="stat-label">Avaliacao media</div></div>
          </div>

          <section class="card overflow-hidden">
            <table class="data-table">
              <thead><tr><th>Rota</th><th>Motorista</th><th>Data</th><th>Total</th><th>Avaliacao</th></tr></thead>
              <tbody>
                @for (trip of history; track trip.route) {
                  <tr>
                    <td><strong>{{ trip.route }}</strong><br><span class="text-muted">{{ trip.distance }} km</span></td>
                    <td>{{ trip.driver }}</td>
                    <td>{{ trip.date }}</td>
                    <td><strong>{{ trip.total }} Kz</strong></td>
                    <td><span class="stars">{{ trip.rating }}</span></td>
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
    .history-hero { display:flex; align-items:flex-end; justify-content:space-between; gap:var(--space-6); margin-bottom:var(--space-8); padding:var(--space-8); border-radius:var(--radius-2xl); background:linear-gradient(135deg, var(--bg-surface), rgba(59,130,246,.08)); border:1px solid var(--border-default); }
    .history-hero h1 { margin:var(--space-3) 0; font-size:clamp(1.8rem,4vw,3rem); }
    .history-hero p { max-width:620px; }
    @media (max-width:720px) { .history-hero { flex-direction:column; align-items:flex-start; } }
  `]
})
export class PassengerHistoryComponent {
  theme = inject(ThemeService);
  history: any[] = [];
}
