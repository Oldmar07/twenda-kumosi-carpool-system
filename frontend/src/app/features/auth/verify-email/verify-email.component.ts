import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-verify-email',
  standalone: true,
  imports: [CommonModule, RouterLink],
  styles: [`
    .verify-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--bg-base);
      padding: var(--space-8);
    }

    .verify-card {
      width: 100%;
      max-width: 480px;
      background: var(--bg-surface);
      border-radius: var(--radius-2xl);
      padding: var(--space-12) var(--space-10);
      box-shadow: var(--shadow-xl);
      border: 1px solid var(--border-default);
      text-align: center;
      animation: fade-in-up 0.4s ease;
    }

    .email-animation {
      position: relative;
      width: 100px;
      height: 100px;
      margin: 0 auto var(--space-8);

      .email-icon {
        width: 100px; height: 100px;
        border-radius: var(--radius-2xl);
        background: linear-gradient(135deg, rgba(255,213,0,0.14), rgba(255,196,0,0.12));
        display: flex; align-items: center; justify-content: center;
        font-size: 2.5rem;
        animation: float 3s ease-in-out infinite;
      }

      .dot {
        position: absolute;
        border-radius: 50%;
        background: var(--brand-primary);
        animation: dot-float 2s ease-in-out infinite;

        &:nth-child(2) { width: 10px; height: 10px; top: 10px; right: 5px; animation-delay: 0.3s; }
        &:nth-child(3) { width: 7px; height: 7px; bottom: 15px; left: 5px; animation-delay: 0.7s; opacity: 0.6; }
        &:nth-child(4) { width: 5px; height: 5px; top: 50%; right: -5px; animation-delay: 1s; opacity: 0.4; background: var(--brand-gold); }
      }
    }

    @keyframes float {
      0%, 100% { transform: translateY(0); }
      50% { transform: translateY(-8px); }
    }

    @keyframes dot-float {
      0%, 100% { transform: translateY(0) scale(1); opacity: 1; }
      50% { transform: translateY(-6px) scale(0.8); opacity: 0.5; }
    }

    .resend-section {
      margin-top: var(--space-8);
      padding-top: var(--space-6);
      border-top: 1px solid var(--border-default);
    }

    .cooldown-text {
      font-size: 0.875rem;
      color: var(--text-muted);
    }

    .user-email-badge {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      padding: 6px 14px;
      background: rgba(255, 213, 0, 0.12);
      border-radius: var(--radius-full);
      font-size: 0.9rem;
      font-weight: 500;
      color: var(--brand-primary);
      margin: var(--space-3) 0;
    }

    .steps {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      text-align: left;
      background: var(--bg-input);
      border-radius: var(--radius-lg);
      padding: var(--space-5);
      margin: var(--space-6) 0;

      .step {
        display: flex;
        align-items: center;
        gap: var(--space-3);
        font-size: 0.875rem;
        color: var(--text-secondary);

        .step-num {
          width: 24px; height: 24px;
          border-radius: 50%;
          background: var(--brand-primary);
          color: white;
          font-size: 0.75rem;
          font-weight: 700;
          display: flex; align-items: center; justify-content: center;
          flex-shrink: 0;
        }
      }
    }
  `],
  template: `
    <div class="verify-page">
      <div class="verify-card">
        <!-- Animated email icon -->
        <div class="email-animation">
          <div class="email-icon">
            <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <path d="M4 4h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2z"/><path d="M22 6l-10 7L2 6"/>
            </svg>
          </div>
          <div class="dot"></div>
          <div class="dot"></div>
          <div class="dot"></div>
        </div>

        <h1 style="font-size:1.75rem;font-weight:700;margin-bottom:var(--space-3)">
          Verifique o seu email
        </h1>

        <p style="color:var(--text-muted);line-height:1.7">
          Enviámos um link de confirmação para
        </p>

        <div class="user-email-badge">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
            <path d="M4 4h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2z"/><path d="M22 6l-10 7L2 6"/>
          </svg>
          {{ email() || 'o seu email' }}
        </div>

        <div class="steps">
          <div class="step">
            <div class="step-num">1</div>
            <span>Abra a sua caixa de entrada de email</span>
          </div>
          <div class="step">
            <div class="step-num">2</div>
            <span>Clique no link de confirmação que enviámos</span>
          </div>
          <div class="step">
            <div class="step-num">3</div>
            <span>Será redirecionado automaticamente</span>
          </div>
        </div>

        <div class="resend-section">
          <p class="cooldown-text" style="margin-bottom:var(--space-4)">
            Não recebeu o email? Verifique a pasta de spam ou
          </p>

          @if (cooldown() > 0) {
            <button class="btn btn--secondary btn--full" disabled>
              Reenviar em {{ cooldown() }}s
            </button>
          } @else {
            <button class="btn btn--outline btn--full" (click)="resend()" [disabled]="resending()">
              @if (resending()) {
                <div class="spinner spinner--sm"></div> A reenviar...
              } @else {
                Reenviar email de verificacao
              }
            </button>
          }

          @if (resentSuccess()) {
            <div class="alert alert--success" style="margin-top:var(--space-4)">
              <span class="alert__icon">✓</span>
              <span>Email reenviado com sucesso!</span>
            </div>
          }
        </div>

        <div style="margin-top:var(--space-6)">
          <button class="btn btn--ghost btn--sm" (click)="logout()">
            Usar outro email
          </button>
        </div>
      </div>
    </div>
  `
})
export class VerifyEmailComponent {
  auth = inject(AuthService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);

  resending = signal(false);
  resentSuccess = signal(false);
  cooldown = signal(0);

  private cooldownInterval?: ReturnType<typeof setInterval>;

  email(): string {
    return this.auth.currentUser()?.email || this.route.snapshot.queryParamMap.get('email') || '';
  }

  resend(): void {
    const email = this.email();
    if (!email) {
      this.toast.warning('Email em falta', 'Volte ao registo e informe o seu email.');
      return;
    }

    this.resending.set(true);
    this.resentSuccess.set(false);
    this.auth.resendVerification(email).subscribe({
      next: () => {
        this.resending.set(false);
        this.resentSuccess.set(true);
        this.startCooldown(60);
        this.toast.success('Email reenviado!', 'Verifique a sua caixa de entrada.');
      },
      error: (err) => {
        this.resending.set(false);
        this.toast.error('Erro', err.error?.message || 'Tente novamente.');
      }
    });
  }

  startCooldown(seconds: number): void {
    this.cooldown.set(seconds);
    this.cooldownInterval = setInterval(() => {
      this.cooldown.update(c => {
        if (c <= 1) { clearInterval(this.cooldownInterval); return 0; }
        return c - 1;
      });
    }, 1000);
  }

  logout(): void {
    this.auth.logoutLocal();
  }
}
