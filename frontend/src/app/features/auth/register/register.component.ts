import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators, AbstractControl } from '@angular/forms';
import { RouterLink, Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { ToastService } from '../../../core/services/toast.service';

@Component({
  selector: 'app-register',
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
      background: linear-gradient(150deg, #000000 0%, #171717 55%, #3B3000 100%);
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
          linear-gradient(150deg, rgba(0,0,0,.74), rgba(0,0,0,.34)),
          var(--register-slide, url('/assets/angola_ride_1.png')) center/cover;
        animation: register-bg-cycle 20s infinite;
      }

      .features-list {
        display: flex;
        flex-direction: column;
        gap: var(--space-5);
        margin-top: var(--space-8);
        width: 100%;
        max-width: 360px;

        .feature-item {
          display: flex;
          align-items: center;
          gap: var(--space-4);
          padding: var(--space-4);
          background: rgba(255,255,255,0.06);
          border-radius: var(--radius-md);
          border: 1px solid rgba(255,255,255,0.08);
          position: relative;
          z-index: 1;

          .f-icon { width: 28px; height: 28px; flex-shrink: 0; color: var(--brand-primary); display: flex; align-items: center; justify-content: center; }
          .f-title { font-weight: 500; color: white; font-size: 0.9375rem; }
          .f-desc { font-size: 0.8125rem; color: rgba(255,255,255,0.45); }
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
      min-height: 100vh;
    }

    .auth-form-container {
      width: 100%;
      max-width: 440px;
      padding: var(--space-4) 0;
      margin: auto;
    }

    .auth-logo {
      display: flex;
      align-items: center;
      gap: var(--space-3);
      margin-bottom: var(--space-8);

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

    .role-selector {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--space-3);
      margin-bottom: var(--space-5);

      .role-card {
        padding: var(--space-4);
        border: 2px solid var(--border-default);
        border-radius: var(--radius-lg);
        cursor: pointer;
        transition: all var(--transition-fast);
        text-align: center;
        background: var(--bg-surface);

        .role-icon { width: 40px; height: 40px; margin: 0 auto var(--space-2); color: var(--brand-primary); display: flex; align-items: center; justify-content: center; }
        .role-name { font-weight: 600; font-size: 0.9375rem; color: var(--text-primary); }
        .role-desc { font-size: 0.8125rem; color: var(--text-muted); margin-top: 2px; }

        &.selected {
          border-color: var(--brand-primary);
          background: rgba(255, 213, 0, 0.10);

          .role-name { color: var(--brand-primary); }
        }

        &:hover:not(.selected) { border-color: var(--border-strong); }
      }
    }

    .form-row {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: var(--space-4);

      @media (max-width: 480px) { grid-template-columns: 1fr; }
    }

    .strength-bar {
      margin-top: var(--space-2);

      .bars {
        display: flex;
        gap: 4px;
        margin-bottom: 4px;

        span {
          flex: 1;
          height: 3px;
          border-radius: var(--radius-full);
          background: var(--border-default);
          transition: background var(--transition-base);

          &.filled { background: var(--success); }
          &.medium { background: var(--warning); }
          &.weak { background: var(--error); }
        }
      }

      .label { font-size: 0.75rem; color: var(--text-muted); }
    }

    @keyframes register-bg-cycle {
      0%, 24% { --register-slide: url('/assets/angola_ride_1.png'); }
      28%, 52% { --register-slide: url('/assets/angola_ride_4.png'); }
      56%, 76% { --register-slide: url('/assets/ride_share_1.png'); }
      80%, 100% { --register-slide: url('/assets/angola_ride_3.png'); }
    }
  `],
  template: `
    <div class="auth-layout">
      <div class="auth-hero">
        <div style="text-align:center;position:relative;z-index:1">
          <span style="display:inline-flex;color:var(--brand-primary)">
            <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M5 17h14M7 17l1-7h8l1 7M7 17v2M17 17v2M8 10l1.3-3.2A2 2 0 0111.15 5h1.7a2 2 0 011.85 1.24L16 10"/>
            </svg>
          </span>
          <h2 style="font-family:var(--font-display);font-size:2.25rem;font-weight:700;color:white;margin:var(--space-5) 0 var(--space-4)">
            Junte-se à <span style="color:var(--brand-primary)">comunidade</span>
          </h2>
          <p style="color:rgba(255,255,255,0.55);max-width:320px;margin:0 auto">
            Milhares de angolanos já partilham viagens todos os dias. Faça parte!
          </p>
        </div>
        <div class="features-list">
          <div class="feature-item">
            <span class="f-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <rect x="3" y="11" width="18" height="10" rx="2"/><path d="M7 11V7a5 5 0 0110 0v4"/>
              </svg>
            </span>
            <div>
              <div class="f-title">100% Seguro</div>
              <div class="f-desc">Utilizadores verificados e avaliados</div>
            </div>
          </div>
          <div class="feature-item">
            <span class="f-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <path d="M12 1v22M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/>
              </svg>
            </span>
            <div>
              <div class="f-title">Economize dinheiro</div>
              <div class="f-desc">Divida os custos de combustível</div>
            </div>
          </div>
          <div class="feature-item">
            <span class="f-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                <circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 010 20M12 2a15 15 0 000 20"/>
              </svg>
            </span>
            <div>
              <div class="f-title">Toda Angola</div>
              <div class="f-desc">Cobrindo todas as províncias</div>
            </div>
          </div>
        </div>
      </div>

      <div class="auth-form-side">
        <div class="auth-form-container animate-fade-up">
          <div class="auth-logo">
            <img class="logo-light" src="assets/twenda_kumosi_logo_black_text.png" alt="Twenda Kumosi">
            <img class="logo-dark" src="assets/twenda_kumosi_logo.png" alt="Twenda Kumosi">
          </div>

          <div style="margin-bottom:var(--space-6)">
            <h1 style="font-size:1.75rem;font-weight:700;margin-bottom:var(--space-1)">Criar conta gratuita</h1>
            <p style="color:var(--text-muted)">Preencha os dados abaixo para começar</p>
          </div>

          <!-- Role selector -->
          <div class="form-group" style="margin-bottom:var(--space-5)">
            <label class="form-label">Eu sou...</label>
            <div class="role-selector">
              <div class="role-card" [class.selected]="selectedRole === 'passenger'" (click)="selectedRole = 'passenger'">
                <div class="role-icon">
                  <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <path d="M16 21v-2a4 4 0 00-8 0v2"/><circle cx="12" cy="7" r="4"/>
                  </svg>
                </div>
                <div class="role-name">Passageiro</div>
                <div class="role-desc">Quero pedir viagens</div>
              </div>
              <div class="role-card" [class.selected]="selectedRole === 'driver'" (click)="selectedRole = 'driver'">
                <div class="role-icon">
                  <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                    <path d="M5 17h14M7 17l1-7h8l1 7M7 17v2M17 17v2M8 10l1.3-3.2A2 2 0 0111.15 5h1.7a2 2 0 011.85 1.24L16 10"/>
                  </svg>
                </div>
                <div class="role-name">Motorista</div>
                <div class="role-desc">Quero oferecer viagens</div>
              </div>
            </div>
          </div>

          <form [formGroup]="registerForm" (ngSubmit)="onSubmit()">
            <div style="display:flex;flex-direction:column;gap:var(--space-4);margin-bottom:var(--space-5)">
              <!-- Name -->
              <div class="form-group">
                <label class="form-label">Nome completo</label>
                <div class="input-group">
                  <svg class="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
                    <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/>
                    <circle cx="12" cy="7" r="4"/>
                  </svg>
                  <input type="text" formControlName="name" class="form-input" placeholder="João Silva" [class.error]="f['name'].invalid && f['name'].touched">
                </div>
                @if (f['name'].invalid && f['name'].touched) {
                  <span class="form-error">Nome obrigatório (mín. 3 caracteres)</span>
                }
              </div>

              <!-- Email -->
              <div class="form-group">
                <label class="form-label">Email</label>
                <div class="input-group">
                  <svg class="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
                    <path d="M20 4H4a2 2 0 00-2 2v12a2 2 0 002 2h16a2 2 0 002-2V6a2 2 0 00-2-2z"/>
                    <polyline points="22,6 12,13 2,6"/>
                  </svg>
                  <input type="email" formControlName="email" class="form-input" placeholder="o.seu@email.com" [class.error]="f['email'].invalid && f['email'].touched">
                </div>
                @if (f['email'].invalid && f['email'].touched) {
                  <span class="form-error">Email inválido</span>
                }
              </div>

              <!-- Phone -->
              <div class="form-group">
                <label class="form-label">Telemóvel <span style="color:var(--text-muted)">(opcional)</span></label>
                <div class="input-group">
                  <svg class="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
                    <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07A19.5 19.5 0 013.07 9.81a19.79 19.79 0 01-3.07-8.68A2 2 0 012 1h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L6.91 8.9a16 16 0 006.19 6.19l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z"/>
                  </svg>
                  <input type="tel" formControlName="phone" class="form-input" placeholder="+244 9XX XXX XXX">
                </div>
              </div>

              <div class="form-group">
                <label class="form-label">Data de nascimento</label>
                <div class="input-group">
                  <svg class="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
                    <rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>
                  </svg>
                  <input type="date" formControlName="date_of_birth" class="form-input" [class.error]="f['date_of_birth'].invalid && f['date_of_birth'].touched">
                </div>
                @if (f['date_of_birth'].invalid && f['date_of_birth'].touched) {
                  <span class="form-error">Informe a data de nascimento. Apenas maiores de 18 anos podem criar conta.</span>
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
                  <input [type]="showPwd ? 'text' : 'password'" formControlName="password" class="form-input" placeholder="Mín. 8 caracteres" [class.error]="f['password'].invalid && f['password'].touched">
                  <button type="button" class="input-suffix" (click)="showPwd = !showPwd">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>
                    </svg>
                  </button>
                </div>
                @if (registerForm.get('password')?.value) {
                  <div class="strength-bar">
                    <div class="bars">
                      @for (i of [1,2,3,4]; track i) {
                        <span [class]="getStrengthClass(i)"></span>
                      }
                    </div>
                    <div class="label">{{ getStrengthLabel() }}</div>
                  </div>
                }
              </div>

              <!-- Confirm Password -->
              <div class="form-group">
                <label class="form-label">Confirmar palavra-passe</label>
                <div class="input-group">
                  <svg class="input-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                    <path d="M7 11V7a5 5 0 0110 0v4"/>
                  </svg>
                  <input [type]="showPwd ? 'text' : 'password'" formControlName="password_confirmation" class="form-input" placeholder="Repita a palavra-passe" [class.error]="registerForm.errors?.['mismatch'] && f['password_confirmation'].touched">
                </div>
                @if (registerForm.errors?.['mismatch'] && f['password_confirmation'].touched) {
                  <span class="form-error">As palavras-passe não coincidem</span>
                }
              </div>

              <!-- Terms -->
              <label class="custom-checkbox">
                <input type="checkbox" formControlName="terms">
                <span style="font-size:0.875rem;color:var(--text-secondary)">
                  Aceito os <a href="#" style="color:var(--brand-primary)">Termos de Serviço</a> e a
                  <a href="#" style="color:var(--brand-primary)">Política de Privacidade</a>
                </span>
              </label>
            </div>

            <button type="submit" class="btn btn--primary btn--full" [disabled]="loading || !registerForm.get('terms')?.value">
              @if (loading) {
                <div class="spinner spinner--white spinner--sm"></div>
                A criar conta...
              } @else {
                Criar conta
              }
            </button>
          </form>

          <div style="text-align:center;margin-top:var(--space-5);font-size:0.9375rem;color:var(--text-muted)">
            Já tem conta? <a routerLink="/auth/login" style="color:var(--brand-primary);font-weight:500">Entrar</a>
          </div>
        </div>
      </div>
    </div>
  `
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private toast = inject(ToastService);
  private router = inject(Router);

  selectedRole: 'driver' | 'passenger' = 'passenger';
  showPwd = false;
  loading = false;

  registerForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    phone: [''],
    date_of_birth: ['', Validators.required],
    password: ['', [Validators.required, Validators.minLength(8)]],
    password_confirmation: ['', Validators.required],
    terms: [false]
  }, { validators: this.passwordMatch });

  get f() { return this.registerForm.controls; }

  passwordMatch(control: AbstractControl) {
    const pwd = control.get('password')?.value;
    const confirm = control.get('password_confirmation')?.value;
    return pwd && confirm && pwd !== confirm ? { mismatch: true } : null;
  }

  getPasswordStrength(): number {
    const pwd = this.registerForm.get('password')?.value || '';
    let score = 0;
    if (pwd.length >= 8) score++;
    if (/[A-Z]/.test(pwd)) score++;
    if (/[0-9]/.test(pwd)) score++;
    if (/[^A-Za-z0-9]/.test(pwd)) score++;
    return score;
  }

  getStrengthClass(bar: number): string {
    const strength = this.getPasswordStrength();
    if (strength < 2) return bar <= strength ? 'filled weak' : '';
    if (strength < 3) return bar <= strength ? 'filled medium' : '';
    return bar <= strength ? 'filled' : '';
  }

  getStrengthLabel(): string {
    const s = this.getPasswordStrength();
    if (s <= 1) return 'Fraca';
    if (s === 2) return 'Média';
    if (s === 3) return 'Boa';
    return 'Excelente';
  }

  onSubmit(): void {
    if (this.registerForm.invalid || !this.registerForm.get('terms')?.value) {
      this.registerForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    const { terms, ...data } = this.registerForm.value as any;
    data.role = this.selectedRole;
    data.terms_accepted = !!terms;

    this.auth.register(data).subscribe({
      next: () => {
        this.toast.success('Conta criada!', 'Verifique o seu email para continuar.');
        this.router.navigate(['/auth/verify-email'], {
          queryParams: { email: data.email }
        });
      },
      error: (err) => {
        this.loading = false;
        this.toast.error('Erro ao criar conta', this.getErrorMessage(err));
      },
      complete: () => { this.loading = false; }
    });
  }

  private getErrorMessage(err: any): string {
    if (err.status === 429) return 'Muitas tentativas. Aguarde alguns minutos e tente novamente.';
    const errors = err.error?.errors;
    if (errors && typeof errors === 'object') {
      const first = Object.values(errors)[0];
      if (Array.isArray(first)) return String(first[0]);
      if (first) return String(first);
    }
    return err.error?.message || err.error?.error || 'Tente novamente.';
  }
}
