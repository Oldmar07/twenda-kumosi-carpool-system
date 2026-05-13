import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { ReviewService } from '../../../core/services/review.service';
import { ThemeService } from '../../../core/services/theme.service';
import { DriverEarnings } from '../../../core/models';
import { NavbarComponent } from '../../../shared/components/navbar/navbar.component';
import { SidebarComponent } from '../../../shared/components/sidebar/sidebar.component';

@Component({
  selector: 'app-earnings',
  standalone: true,
  imports: [CommonModule, BaseChartDirective, NavbarComponent, SidebarComponent],
  template: `
    <div class="page-layout">
      <app-sidebar />
      <app-navbar [collapsed]="theme.sidebarCollapsed()" pageTitle="Ganhos" />

      <main class="page-content" [class.page-content--sidebar-collapsed]="theme.sidebarCollapsed()">
        <div class="page-inner">
          <section class="earnings-hero">
            <div>
              <span class="badge badge--success">Carteira do motorista</span>
              <h1>{{ data()?.this_month | number:'1.0-0' }} Kz</h1>
              <p>Ganhos estimados neste mes, com base nas viagens confirmadas e concluidas.</p>
            </div>
            <button class="btn btn--primary">Solicitar levantamento</button>
          </section>

          <div class="stats-grid">
            <div class="stat-card stat-card--green"><div class="stat-value">{{ data()?.today | number:'1.0-0' }} Kz</div><div class="stat-label">Hoje</div></div>
            <div class="stat-card stat-card--orange"><div class="stat-value">{{ data()?.this_week | number:'1.0-0' }} Kz</div><div class="stat-label">Semana</div></div>
            <div class="stat-card stat-card--blue"><div class="stat-value">{{ data()?.trips_completed }}</div><div class="stat-label">Viagens concluidas</div></div>
            <div class="stat-card stat-card--gold"><div class="stat-value">{{ data()?.average_per_trip | number:'1.0-0' }} Kz</div><div class="stat-label">Media por viagem</div></div>
          </div>

          <div class="earnings-grid">
            <section class="card p-6">
              <div class="section__header"><h2 class="section__title">Evolucao semanal</h2><span class="badge badge--primary">Chart.js</span></div>
              <canvas baseChart [data]="chart.data" [options]="chart.options" [type]="'bar'"></canvas>
            </section>
            <section class="card p-6">
              <div class="section__header"><h2 class="section__title">Ultimas transacoes</h2></div>
              <div class="transaction-list">
                @for (item of transactions; track item.id) {
                  <div class="transaction">
                    <div><strong>{{ item.title }}</strong><span>{{ item.date }}</span></div>
                    <strong>{{ item.amount }} Kz</strong>
                  </div>
                }
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  `,
  styles: [`
    .earnings-hero { display:flex; justify-content:space-between; align-items:flex-end; gap:var(--space-6); padding:var(--space-8); margin-bottom:var(--space-8); border-radius:var(--radius-2xl); background:linear-gradient(135deg, #050505, #171717 70%, rgba(255,213,0,.22)); border:1px solid rgba(255,255,255,.08); color:white; }
    .earnings-hero h1 { color:white; margin:var(--space-3) 0; font-size:clamp(2.2rem,5vw,4rem); }
    .earnings-hero p { color:rgba(255,255,255,.65); max-width:620px; }
    .earnings-grid { display:grid; grid-template-columns:1.4fr .8fr; gap:var(--space-6); margin-top:var(--space-8); }
    canvas { max-height:330px; }
    .transaction-list { display:grid; gap:var(--space-3); }
    .transaction { display:flex; justify-content:space-between; gap:var(--space-4); padding:var(--space-4); border-radius:var(--radius-md); background:var(--bg-input); }
    .transaction span { display:block; color:var(--text-muted); font-size:.8rem; margin-top:2px; }
    .transaction > strong { color:var(--success); }
    @media (max-width:900px) { .earnings-hero { flex-direction:column; align-items:flex-start; } .earnings-grid { grid-template-columns:1fr; } }
  `]
})
export class EarningsComponent implements OnInit {
  theme = inject(ThemeService);
  private reviews = inject(ReviewService);
  data = signal<DriverEarnings | null>(null);

  chart: ChartConfiguration<'bar'> = {
    type: 'bar',
    data: { labels: ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sab', 'Dom'], datasets: [{ label: 'Ganhos Kz', data: [6000, 7800, 4200, 9100, 12000, 15300, 8300], backgroundColor: '#FFD500', borderRadius: 8 }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } }
  };

  transactions = [
    { id: 1, title: 'Luanda -> Viana', date: 'Hoje, 08:40', amount: '4.500' },
    { id: 2, title: 'Talatona -> Mutamba', date: 'Ontem, 17:10', amount: '6.000' },
    { id: 3, title: 'Kilamba -> Maianga', date: '10/05/2026', amount: '5.400' }
  ];

  ngOnInit(): void {
    this.reviews.getDriverEarnings().subscribe({
      next: earnings => this.data.set(earnings),
      error: () => this.data.set({ today: 4500, this_week: 48000, this_month: 115000, total: 890000, trips_completed: 87, average_per_trip: 1322, chart_data: [] })
    });
  }
}
