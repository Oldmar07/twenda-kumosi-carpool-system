import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  styles: [`
    .auth-layout {
      display: grid;
      grid-template-columns: 1fr 1fr;
      min-height: 100vh;

      @media (max-width: 900px) { grid-template-columns: 1fr; }
    }

    .auth-hero {
      background: linear-gradient(135deg, #000000 0%, #171717 62%, #4A3A00 100%);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: var(--space-12);
      position: relative;
      overflow: hidden;

      @media (max-width: 900px) { display: none; }

      &::before {
        content: '';
        position: absolute;
        inset: 0;
        background:
          linear-gradient(135deg, rgba(0,0,0,.72), rgba(0,0,0,.35));
        z-index: 1;
      }

      &::after {
        content: '';
        position: absolute;
        inset: 0;
        background: radial-gradient(circle at 70% 30%, rgba(255,213,0,.24), transparent 36%);
        z-index: 1;
      }

      .hero-slides,
      .hero-slide {
        position: absolute;
        inset: 0;
      }

      .hero-slides {
        z-index: 0;
      }

      .hero-slide {
        background-position: center;
        background-size: cover;
        opacity: 0;
        transform: scale(1.035);
        animation: auth-slide-fade 24s ease-in-out infinite;
        will-change: opacity, transform;
      }

      .hero-slide:nth-child(1) {
        background-image: url('/assets/angola_ride_2.png');
      }

      .hero-slide:nth-child(2) {
        background-image: url('/assets/angola_ride_3.png');
        animation-delay: 8s;
      }

      .hero-slide:nth-child(3) {
        background-image: url('/assets/ride_share_1.png');
        animation-delay: 16s;
      }

      .hero-circles {
        position: absolute;
        width: 400px; height: 400px;
        border-radius: 50%;
        border: 1px solid rgba(255,255,255,0.06);
        top: -100px; right: -100px;
        z-index: 2;

        &::after {
          content: '';
          position: absolute;
          width: 250px; height: 250px;
          border-radius: 50%;
          border: 1px solid rgba(255,255,255,0.08);
          top: 80px; left: 80px;
        }
      }

      .hero-content {
        position: relative;
        z-index: 2;
        text-align: center;
      }

      .hero-icon {
        font-size: 4rem;
        margin-bottom: var(--space-6);
        display: block;
      }

      .hero-title {
        font-family: var(--font-display);
        font-size: 2.5rem;
        font-weight: 700;
        color: white;
        margin-bottom: var(--space-4);

        span { color: var(--brand-primary); }
      }

      .hero-desc {
        font-size: 1rem;
        color: rgba(255,255,255,0.6);
        max-width: 360px;
        line-height: 1.8;
      }

      .hero-stats {
        display: flex;
        gap: var(--space-8);
        margin-top: var(--space-10);

        .stat {
          text-align: center;

          .value {
            font-family: var(--font-display);
            font-size: 1.75rem;
            font-weight: 700;
            color: white;
          }
          .label { font-size: 0.8rem; color: rgba(255,255,255,0.45); margin-top: 2px; }
        }
      }
    }

    .auth-form-side {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: var(--space-8);
      background: var(--bg-base);
      overflow-y: auto;
    }

    .auth-form-container {
      width: 100%;
      max-width: 400px;
      animation: fade-in-up 0.5s ease;
      margin: auto;
    }

    .auth-logo {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      margin-bottom: var(--space-10);

      img {
        width: 286px;
        height: 86px;
        object-fit: contain;
        object-position: left center;

        @media (max-width: 480px) {
          width: 230px;
          height: 70px;
        }
      }

      .logo-dark { display: none; }
      :host-context([data-theme="dark"]) & {
        .logo-light { display: none; }
        .logo-dark { display: block; }
      }
    }

    .auth-heading {
      margin-bottom: var(--space-8);

      h1 {
        font-size: 1.75rem;
        font-weight: 700;
        margin-bottom: var(--space-2);
        color: var(--text-primary);
      }
      p { color: var(--text-muted); }
    }

    .auth-fields {
      display: flex;
      flex-direction: column;
      gap: var(--space-5);
      margin-bottom: var(--space-6);
    }

    .forgot-link {
      text-align: right;
      margin-top: -var(--space-3);

      a {
        font-size: 0.875rem;
        color: var(--brand-primary);
        text-decoration: none;

        &:hover { text-decoration: underline; }
      }
    }

    .auth-footer {
      text-align: center;
      margin-top: var(--space-6);
      font-size: 0.9375rem;
      color: var(--text-muted);

      a { color: var(--brand-primary); font-weight: 500; }
    }

    .unverified-alert {
      background: var(--warning-bg);
      border: 1px solid rgba(245, 158, 11, 0.25);
      border-radius: var(--radius-md);
      padding: var(--space-4);
      margin-bottom: var(--space-5);
      font-size: 0.875rem;
      color: var(--warning);
      display: flex;
      align-items: flex-start;
      gap: var(--space-3);
    }

    @keyframes auth-slide-fade {
      0% { opacity: 0; transform: scale(1.035); }
      8%, 33% { opacity: 1; transform: scale(1); }
      42%, 100% { opacity: 0; transform: scale(1.035); }
    }
  `],
  template: `
    <div class="auth-layout">
      <!-- Hero Side -->
      <div class="auth-hero">
        <div class="hero-slides" aria-hidden="true">
          <span class="hero-slide"></span>
          <span class="hero-slide"></span>
          <span class="hero-slide"></span>
        </div>
        <div class="hero-circles"></div>
        <div class="hero-content">
          <span class="hero-icon">
            <svg width="72" height="72" viewBox="0 0 24 24" fill="none" stroke="var(--brand-primary)" stroke-width="1.5">
              <path d="M5 17h14M7 17l1-7h8l1 7M7 17v2M17 17v2M8 10l1.3-3.2A2 2 0 0111.15 5h1.7a2 2 0 011.85 1.24L16 10"/>
            </svg>
          </span>
          <h2 class="hero-title">Twenda <span>Kumosi</span></h2>
          <p class="hero-desc">
            Viagens partilhadas seguras e confortáveis por toda Angola.
            Conectamos motoristas e passageiros de forma inteligente.
          </p>
          <div class="hero-stats">
            @for (stat of heroStats; track stat.label) {
              <div class="stat">
                <div class="value">{{ stat.value }}</div>
                <div class="label">{{ stat.label }}</div>
              </div>
            }
          </div>
        </div>
      </div>

      <!-- Form Side -->
      <div class="auth-form-side">
        <div class="auth-form-container">
          <div class="auth-logo">
            <img class="logo-light" src="assets/twenda_kumosi_logo_black_text.png" alt="Twenda Kumosi">
            <img class="logo-dark" src="assets/twenda_kumosi_logo.png" alt="Twenda Kumosi">
          </div>

          <div class="auth-heading">
            <h1>Bem-vindo de volta!</h1>
            <p>Entre na sua conta para continuar</p>
          </div>

          @if (showUnverifiedAlert) {
            <div class="unverified-alert">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"/>
                <path d="M12 9v4M12 17h.01"/>
              </svg>
              <div>
                <strong>Email não verificado.</strong>
                <a routerLink="/auth/verify-email" [queryParams]="{ email: loginForm.get('email')?.value }"> Verificar agora</a>
              </div>
            </div>
          }

          <form [formGroup]="loginForm" (ngSubmit)="onSubmit()">
            <div class="auth-fields">
              <!-- Email -->
              <div class="form-group">
                <label class="form-label">Email</label>
                <div class="input-group">
                  <svg class="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
                    <path d="M20 4H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V6a2 2 0 00-2-2z"/>
                    <polyline points="22,6 12,13 2,6"/>
                  </svg>
                  <input
                    type="email"
                    formControlName="email"
                    class="form-input"
                    [class.error]="loginForm.get('email')?.invalid && loginForm.get('email')?.touched"
                    placeholder="o.seu@email.com"
                    autocomplete="email">
                </div>
                @if (loginForm.get('email')?.invalid && loginForm.get('email')?.touched) {
                  <span class="form-error">Email inválido</span>
                }
              </div>

              <!-- Password -->
              <div class="form-group">
                <label class="form-label">Palavra-passe</label>
                <div class="input-group">
                  <svg class="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                    <path d="M7 11V7a5 5 0 0110 0v4"/>
                  </svg>
                  <input
                    [type]="showPassword ? 'text' : 'password'"
                    formControlName="password"
                    class="form-input"
                    [class.error]="loginForm.get('password')?.invalid && loginForm.get('password')?.touched"
                    placeholder="••••••••"
                    autocomplete="current-password">
                  <button type="button" class="input-suffix" (click)="showPassword = !showPassword">
                    @if (showPassword) {
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
                        <path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24M1 1l22 22"/>
                      </svg>
                    } @else {
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
                        <circle cx="12" cy="12" r="3"/>
                      </svg>
                    }
                  </button>
                </div>
                @if (loginForm.get('password')?.invalid && loginForm.get('password')?.touched) {
                  <span class="form-error">Palavra-passe obrigatória</span>
                }
              </div>
            </div>

            <div class="forgot-link">
              <a routerLink="/auth/forgot-password">Esqueceu a palavra-passe?</a>
            </div>

            <br>

            <button type="submit" class="btn btn--primary btn--full" [disabled]="loading">
              @if (loading) {
                <div class="spinner spinner--white spinner--sm"></div>
                A entrar...
              } @else {
                Entrar
              }
            </button>
          </form>

          <div class="divider divider--text" style="margin: var(--space-6) 0">ou</div>

          <div class="auth-footer">
            Não tem conta?
            <a routerLink="/auth/register">Criar conta gratuita</a>
          </div>
        </div>
      </div>
    </div>
  `
})
export class LoginComponent implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private http = inject(HttpClient);

  showPassword = false;
  loading = false;
  showUnverifiedAlert = false;
  heroStats = [
    { value: '0', label: 'Utilizadores' },
    { value: '0', label: 'Viagens' },
    { value: '0.0', label: 'Avaliação' }
  ];

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required]
  });

  ngOnInit(): void {
    this.http.get<{ data: any }>(`${environment.apiUrl}/home`, { params: { t: String(Date.now()) } }).subscribe({
      next: res => this.updateHeroStats(res.data?.stats),
      error: () => undefined
    });
  }

  onSubmit(): void {
    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.showUnverifiedAlert = false;

    this.auth.login(this.loginForm.value as any).subscribe({
      next: () => {
        this.toast.success('Bem-vindo!', 'Login realizado com sucesso.');
        this.auth.redirectAfterLogin();
      },
      error: (err) => {
        this.loading = false;
        if (this.isEmailNotVerified(err)) {
          this.showUnverifiedAlert = true;
          this.toast.warning('Email não verificado', 'Confirme o email antes de entrar.');
        } else {
          this.toast.error('Erro de login', err.error?.message || err.error?.error || 'Credenciais incorretas.');
        }
      },
      complete: () => { this.loading = false; }
    });
  }

  private isEmailNotVerified(err: any): boolean {
    const message = String(err.error?.message || err.error?.error || '').toLowerCase();
    return err.status === 403 && (
      err.error?.code === 'EMAIL_NOT_VERIFIED' ||
      message.includes('confirme o seu email') ||
      message.includes('confirm your email')
    );
  }

  private updateHeroStats(stats?: any): void {
    if (!stats) return;
    this.heroStats = [
      { value: Number(stats.users || 0).toLocaleString('pt-AO'), label: 'Utilizadores' },
      { value: Number(stats.trips || 0).toLocaleString('pt-AO'), label: 'Viagens' },
      { value: Number(stats.rating || 0).toLocaleString('pt-AO', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), label: 'Avaliação' }
    ];
  }
}
