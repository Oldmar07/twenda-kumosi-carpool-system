import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink, Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

type State = 'verifying' | 'success' | 'expired' | 'error';

@Component({
  selector: 'app-confirm-email',
  standalone: true,
  imports: [CommonModule, RouterLink],
  styles: [`
    .confirm-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--bg-base);
      padding: var(--space-8);
    }

    .confirm-card {
      width: 100%;
      max-width: 440px;
      background: var(--bg-surface);
      border-radius: var(--radius-2xl);
      padding: var(--space-12) var(--space-10);
      box-shadow: var(--shadow-xl);
      border: 1px solid var(--border-default);
      text-align: center;
    }

    .state-icon {
      font-size: 4rem;
      margin-bottom: var(--space-5);
      display: block;
    }

    .verifying-ring {
      width: 80px; height: 80px;
      border-radius: 50%;
      border: 3px solid var(--border-default);
      border-top-color: var(--brand-primary);
      animation: spin 0.8s linear infinite;
      margin: 0 auto var(--space-6);
    }

    .success-ring {
      width: 80px; height: 80px;
      border-radius: 50%;
      background: var(--success-bg);
      border: 2px solid rgba(16, 185, 129, 0.3);
      display: flex; align-items: center; justify-content: center;
      margin: 0 auto var(--space-6);
      font-size: 2rem;
      animation: bounce-in 0.5s var(--transition-spring);
    }

    .error-ring {
      width: 80px; height: 80px;
      border-radius: 50%;
      background: var(--error-bg);
      border: 2px solid rgba(239, 68, 68, 0.3);
      display: flex; align-items: center; justify-content: center;
      margin: 0 auto var(--space-6);
      font-size: 2rem;
      animation: scale-in 0.3s ease;
    }

    .countdown {
      font-family: var(--font-display);
      font-size: 2rem;
      font-weight: 700;
      color: var(--brand-primary);
      margin-top: var(--space-4);
    }
  `],
  template: `
    <div class="confirm-page">
      <div class="confirm-card animate-fade-up">

        @switch (state()) {
          @case ('verifying') {
            <div class="verifying-ring"></div>
            <h2 style="font-size:1.5rem;font-weight:700;margin-bottom:var(--space-3)">A verificar...</h2>
            <p style="color:var(--text-muted)">Por favor aguarde enquanto confirmamos o seu email.</p>
          }

          @case ('success') {
            <div class="success-ring">✓</div>
            <h2 style="font-size:1.75rem;font-weight:700;color:var(--success);margin-bottom:var(--space-3)">
              Email confirmado!
            </h2>
            <p style="color:var(--text-muted);margin-bottom:var(--space-6)">
              A sua conta está agora totalmente verificada. Bem-vindo ao Twenda Kumosi!
            </p>
            <div class="alert alert--success" style="margin-bottom:var(--space-6)">
              <span class="alert__icon">✓</span>
              <span>Será redirecionado em <strong>{{ countdown() }}s</strong></span>
            </div>
            <a routerLink="/" class="btn btn--primary btn--full">Ir para a plataforma</a>
          }

          @case ('expired') {
            <div class="error-ring">⏱</div>
            <h2 style="font-size:1.5rem;font-weight:700;margin-bottom:var(--space-3)">Link expirado</h2>
            <p style="color:var(--text-muted);margin-bottom:var(--space-6)">
              O link de confirmação expirou. Solicite um novo link abaixo.
            </p>
            <a routerLink="/auth/verify-email" class="btn btn--primary btn--full" style="margin-bottom:var(--space-3)">
              Solicitar novo link
            </a>
            <a routerLink="/auth/login" class="btn btn--ghost btn--full">Voltar ao login</a>
          }

          @case ('error') {
            <div class="error-ring">✕</div>
            <h2 style="font-size:1.5rem;font-weight:700;margin-bottom:var(--space-3)">Erro de validação</h2>
            <p style="color:var(--text-muted);margin-bottom:var(--space-6)">
              O link é inválido ou já foi utilizado. Tente novamente.
            </p>
            <a routerLink="/auth/verify-email" class="btn btn--primary btn--full" style="margin-bottom:var(--space-3)">
              Reenviar email
            </a>
            <a routerLink="/auth/login" class="btn btn--ghost btn--full">Voltar ao login</a>
          }
        }
      </div>
    </div>
  `
})
export class ConfirmEmailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private auth = inject(AuthService);

  state = signal<State>('verifying');
  countdown = signal(5);

  ngOnInit(): void {
    const params = this.route.snapshot.queryParamMap;
    const token = params.get('token') || '';

    this.auth.verifyEmail(token).subscribe({
      next: () => {
        this.state.set('success');
        this.startRedirectCountdown();
      },
      error: (err) => {
        if (err.status === 410) this.state.set('expired');
        else this.state.set('error');
      }
    });
  }

  startRedirectCountdown(): void {
    const interval = setInterval(() => {
      this.countdown.update(c => {
        if (c <= 1) {
          clearInterval(interval);
          this.auth.redirectAfterLogin();
          return 0;
        }
        return c - 1;
      });
    }, 1000);
  }
}
