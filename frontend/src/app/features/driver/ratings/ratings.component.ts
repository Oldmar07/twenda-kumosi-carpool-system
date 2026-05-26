import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReviewService } from '../../../core/services/review.service';
import { ThemeService } from '../../../core/services/theme.service';
import { AuthService } from '../../../core/services/auth.service';
import { AvatarService } from '../../../core/services/avatar.service';
import { Review } from '../../../core/models';
import { NavbarComponent } from '../../../shared/components/navbar/navbar.component';
import { SidebarComponent } from '../../../shared/components/sidebar/sidebar.component';

@Component({
  selector: 'app-ratings',
  standalone: true,
  imports: [CommonModule, NavbarComponent, SidebarComponent],
  template: `
    <div class="page-layout">
      <app-sidebar />
      <app-navbar [collapsed]="theme.sidebarCollapsed()" pageTitle="Avaliacoes" />

      <main class="page-content" [class.page-content--sidebar-collapsed]="theme.sidebarCollapsed()">
        <div class="page-inner">
          <section class="rating-hero">
            <div class="rating-score">{{ averageRating() }}</div>
            <div>
              <span class="stars text-2xl">{{ stars(Math.round(Number(averageRating()))) }}</span>
              <h1>Reputacao do motorista</h1>
              <p>Feedback dos passageiros, confianca e qualidade das viagens.</p>
            </div>
          </section>

          @if (!reviews().length) {
            <div class="empty-state card">
              <div class="empty-state__icon">★</div>
              <div class="empty-state__title">Sem avaliacoes ainda</div>
              <div class="empty-state__message">Quando passageiros avaliarem as suas viagens, o feedback aparece aqui.</div>
            </div>
          }

          <div class="cards-grid">
            @for (review of reviews(); track review.id) {
              <article class="review-card">
                <div class="review-head">
                  <div class="avatar avatar--md">
                    @if (reviewerAvatar(review)) {
                      <img [src]="reviewerAvatar(review)" [alt]="review.reviewer?.name || 'Passageiro'">
                    } @else {
                      {{ avatar.initials(review.reviewer?.name || 'Passageiro') }}
                    }
                  </div>
                  <div><strong>{{ review.reviewer?.name || 'Passageiro' }}</strong><span>{{ review.created_at | date:'dd/MM/yyyy HH:mm' }}</span></div>
                  <span class="stars">{{ stars(review.rating) }}</span>
                </div>
                <p>{{ review.comment || 'Sem comentario.' }}</p>
              </article>
            }
          </div>
        </div>
      </main>
    </div>
  `,
  styles: [`
    .rating-hero { display:flex; align-items:center; gap:var(--space-6); padding:var(--space-8); margin-bottom:var(--space-8); border-radius:var(--radius-2xl); background:linear-gradient(135deg, rgba(244,162,97,.16), var(--bg-surface)); border:1px solid var(--border-default); }
    .rating-score { font-family:var(--font-display); font-size:5rem; font-weight:700; color:var(--brand-primary); line-height:1; }
    .review-card { padding:var(--space-6); border-radius:var(--radius-xl); background:var(--bg-card); border:1px solid var(--border-default); box-shadow:var(--shadow-sm); }
    .review-head { display:flex; align-items:center; gap:var(--space-3); margin-bottom:var(--space-4); }
    .review-head div span { display:block; color:var(--text-muted); font-size:.8rem; }
    .review-head > span { margin-left:auto; }
    @media (max-width:620px) { .rating-hero { flex-direction:column; align-items:flex-start; } }
  `]
})
export class RatingsComponent implements OnInit {
  theme = inject(ThemeService);
  private api = inject(ReviewService);
  auth = inject(AuthService);
  avatar = inject(AvatarService);
  reviews = signal<Review[]>([]);
  Math = Math;
  Number = Number;

  ngOnInit(): void {
    this.auth.me().subscribe({ error: () => undefined });
    const userUuid = this.auth.currentUser()?.uuid;
    if (!userUuid) {
      this.reviews.set([]);
      return;
    }
    this.api.getUserRatings(userUuid).subscribe({
      next: response => this.reviews.set(response.data),
      error: () => this.reviews.set([])
    });
  }

  reviewerAvatar(review: Review): string { return this.avatar.src(review.reviewer?.avatar); }

  stars(count: number): string {
    return '★★★★★'.slice(0, Math.max(0, Math.min(5, count)));
  }

  averageRating(): string {
    const userAverage = Number(this.auth.currentUser()?.average_rating || this.auth.currentUser()?.rating || 0);
    if (userAverage) return userAverage.toFixed(1);
    const ratings = this.reviews().map(review => review.rating).filter(Boolean);
    return ratings.length ? (ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length).toFixed(1) : '0.0';
  }
}
