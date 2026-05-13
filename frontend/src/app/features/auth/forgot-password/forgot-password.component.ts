import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  styles: [`
    .auth-page {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      background: var(--bg-base);
      padding: var(--space-8);
    }

    .auth-card {
      width: 100%;
      max-width: 420px;
      background: var(--bg-surface);
      border-radius: var(--radius-2xl);
      padding: var(--space-10);
      box-shadow: var(--shadow-xl);
      border: 1px solid var(--border-default);
      animation: fade-in-up 0.4s ease;
    }

    .back-link {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      font-size: 0.875rem;
      color: var(--text-muted);
      text-decoration: none;
      margin-bottom: var(--space-8);
      transition: color var(--transition-fast);

      &:hover { color: var(--text-primary); }
    }

    .icon-box {
      width: 64px; height: 64px;
      border-radius: var(--radius-xl);
      background: rgba(255, 213, 0, 0.14);
      display: flex; align-items: center; justify-content: center;
      font-size: 1.75rem;
      margin-bottom: var(--space-6);
    }

    .success-state {
      text-align: center;
      padding: var(--space-6) 0;
      animation: bounce-in 0.5s var(--transition-spring);

      .success-icon { font-size: 4rem; margin-bottom: var(--space-5); display: block; }
    }
  `],
  template: `
    <div class="auth-page">
      <div class="auth-card">
        <a routerLink="/auth/login" class="back-link">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M19 12H5M12 5l-7 7 7 7"/>
          </svg>
          Voltar ao login
        </a>

        @if (!sent) {
          <div class="icon-box">
            <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
              <circle cx="7.5" cy="15.5" r="5.5"/><path d="M12 12l8-8M17 4h3v3M15 6l3 3"/>
            </svg>
          </div>
          <h1 style="font-size:1.5rem;font-weight:700;margin-bottom:var(--space-2)">Recuperar palavra-passe</h1>
          <p style="color:var(--text-muted);margin-bottom:var(--space-8)">
            Insira o seu email e enviaremos um link para redefinir a sua palavra-passe.
          </p>

          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            <div class="form-group" style="margin-bottom:var(--space-6)">
              <label class="form-label">Email</label>
              <div class="input-group">
                <svg class="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
                  <path d="M20 4H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V6a2 2 0 00-2-2z"/>
                  <polyline points="22,6 12,13 2,6"/>
                </svg>
                <input type="email" formControlName="email" class="form-input" placeholder="o.seu@email.com"
                  [class.error]="form.get('email')?.invalid && form.get('email')?.touched">
              </div>
              @if (form.get('email')?.invalid && form.get('email')?.touched) {
                <span class="form-error">Email inválido</span>
              }
            </div>
            <button type="submit" class="btn btn--primary btn--full" [disabled]="loading">
              @if (loading) {
                <div class="spinner spinner--white spinner--sm"></div> A enviar...
              } @else {
                Enviar link de recuperação
              }
            </button>
          </form>
        } @else {
          <div class="success-state">
            <span class="success-icon">
              <svg width="42" height="42" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M4 4h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2z"/><path d="M22 6l-10 7L2 6"/>
              </svg>
            </span>
            <h2 style="font-size:1.4rem;font-weight:700;margin-bottom:var(--space-3)">Email enviado!</h2>
            <p style="color:var(--text-muted);margin-bottom:var(--space-6)">
              Verifique a sua caixa de entrada em <strong>{{ form.get('email')?.value }}</strong>.
              O link expira em 60 minutos.
            </p>
            <button class="btn btn--secondary btn--full" (click)="sent = false">Reenviar email</button>
            <a routerLink="/auth/login" class="btn btn--ghost btn--full" style="margin-top:var(--space-3)">
              Voltar ao login
            </a>
          </div>
        }
      </div>
    </div>
  `
})
export class ForgotPasswordComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private toast = inject(ToastService);

  sent = false;
  loading = false;

  form = this.fb.group({
    email: ['', [Validators.required, Validators.email]]
  });

  onSubmit(): void {
    if (this.form.invalid) { this.form.markAllAsTouched(); return; }
    this.loading = true;
    this.auth.forgotPassword(this.form.value as any).subscribe({
      next: () => { this.sent = true; this.loading = false; },
      error: (err) => {
        this.loading = false;
        this.toast.error('Erro', err.error?.message || 'Tente novamente.');
      }
    });
  }
}
