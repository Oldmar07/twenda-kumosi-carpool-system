import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="toast-container" aria-live="polite">
      @for (toast of toastService.toasts(); track toast.id) {
        <div class="toast toast--{{ toast.type }}" [class.leaving]="toast.leaving">
          <span class="toast__icon">{{ getIcon(toast.type) }}</span>
          <div class="toast__content">
            <div class="toast__title">{{ toast.title }}</div>
            @if (toast.message) {
              <div class="toast__message">{{ toast.message }}</div>
            }
          </div>
          <button class="toast__close" (click)="toastService.dismiss(toast.id)" aria-label="Fechar">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>
      }
    </div>
  `
})
export class ToastContainerComponent {
  toastService = inject(ToastService);

  getIcon(type: string): string {
    const icons: Record<string, string> = {
      success: '✓', error: '✕', warning: '⚠', info: 'ℹ'
    };
    return icons[type] || 'ℹ';
  }
}
