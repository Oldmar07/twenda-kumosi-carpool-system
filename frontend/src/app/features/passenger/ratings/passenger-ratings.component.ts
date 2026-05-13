import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ThemeService } from '../../../core/services/theme.service';
import { NavbarComponent } from '../../../shared/components/navbar/navbar.component';
import { SidebarComponent } from '../../../shared/components/sidebar/sidebar.component';

@Component({
  selector: 'app-passenger-ratings',
  standalone: true,
  imports: [CommonModule, FormsModule, NavbarComponent, SidebarComponent],
  template: `
    <div class="page-layout">
      <app-sidebar />
      <app-navbar [collapsed]="theme.sidebarCollapsed()" pageTitle="Avaliacoes" />

      <main class="page-content" [class.page-content--sidebar-collapsed]="theme.sidebarCollapsed()">
        <div class="page-inner">
          <div class="page-header">
            <h1 class="page-header__title">Avaliacoes</h1>
            <p class="page-header__subtitle">Feedback recebido e comentarios enviados aos motoristas.</p>
          </div>

          <div class="rating-summary">
            <div class="rating-number">0.0</div>
            <div>
              <div class="stars text-xl">★★★★★</div>
              <p>Sem avaliações reais carregadas.</p>
            </div>
          </div>

          <div class="cards-grid">
            @for (review of reviews; track review.name) {
              <article class="review-card">
                <div class="review-head">
                  <div class="avatar avatar--md">{{ initials(review.name) }}</div>
                  <div>
                    <h3>{{ review.name }}</h3>
                    <span>{{ review.route }}</span>
                  </div>
                  <strong class="stars">{{ stars(review.rating) }}</strong>
                </div>
                <p>{{ review.comment }}</p>
              </article>
            }
          </div>
        </div>
      </main>
    </div>
  `,
  styles: [`
    .rating-summary { display:flex; align-items:center; gap:var(--space-6); padding:var(--space-8); margin-bottom:var(--space-8); border-radius:var(--radius-2xl); background:linear-gradient(135deg, rgba(244,162,97,.16), var(--bg-surface)); border:1px solid var(--border-default); }
    .rating-number { font-family:var(--font-display); font-size:4rem; font-weight:700; color:var(--brand-primary); line-height:1; }
    .review-card { background:var(--bg-card); border:1px solid var(--border-default); border-radius:var(--radius-xl); padding:var(--space-6); box-shadow:var(--shadow-sm); }
    .review-head { display:flex; align-items:center; gap:var(--space-3); margin-bottom:var(--space-4); }
    .review-head h3 { font-size:1rem; margin:0; }
    .review-head span { color:var(--text-muted); font-size:.82rem; }
    .review-head strong { margin-left:auto; white-space:nowrap; }
    @media (max-width:640px) { .rating-summary { flex-direction:column; align-items:flex-start; } }
  `]
})
export class PassengerRatingsComponent {
  theme = inject(ThemeService);
  reviews: { name: string; route: string; rating: number; comment: string }[] = [];
  initials(name: string): string { return name.split(' ').map(part => part[0]).slice(0, 2).join(''); }
  stars(count: number): string { return '★★★★★'.slice(0, count); }
}
