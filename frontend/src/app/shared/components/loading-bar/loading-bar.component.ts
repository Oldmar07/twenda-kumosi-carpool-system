import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LoadingService } from '../../../core/services/loading.service';

@Component({
  selector: 'app-loading-bar',
  standalone: true,
  imports: [CommonModule],
  styles: [`
    .loading-bar {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      height: 3px;
      z-index: 9999;
      background: linear-gradient(90deg, var(--brand-primary), var(--brand-gold), var(--brand-primary));
      background-size: 200% 100%;
      animation: loading-bar-slide 1.2s infinite linear;
      transform-origin: left;
    }

    @keyframes loading-bar-slide {
      0% { background-position: 200% 0; }
      100% { background-position: -200% 0; }
    }
  `],
  template: `
    @if (loading.loading()) {
      <div class="loading-bar" role="progressbar" aria-label="Carregando..."></div>
    }
  `
})
export class LoadingBarComponent {
  loading = inject(LoadingService);
}
