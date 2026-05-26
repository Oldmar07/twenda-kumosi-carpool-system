import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { environment } from '../../../environments/environment';
import { PassengerDashboardStats, User } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { PassengerDashboardService } from '../../core/services/passenger-dashboard.service';
import { ThemeService } from '../../core/services/theme.service';
import { ToastService } from '../../core/services/toast.service';
import { NavbarComponent } from '../../shared/components/navbar/navbar.component';
import { SidebarComponent } from '../../shared/components/sidebar/sidebar.component';

@Component({
  selector: 'app-profile-detail',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, TranslateModule, NavbarComponent, SidebarComponent],
  template: `
    <div class="page-layout">
      <app-sidebar />
      <app-navbar [collapsed]="theme.sidebarCollapsed()" [pageTitle]="'PROFILE.TITLE' | translate" />

      <main class="page-content" [class.page-content--sidebar-collapsed]="theme.sidebarCollapsed()">
        <div class="page-inner">
          @if (loading()) {
            <div class="profile-shell">
              <div class="skeleton skeleton--rounded hero-skeleton"></div>
              <div class="cards-grid"><div class="skeleton skeleton--rounded" style="height:220px"></div><div class="skeleton skeleton--rounded" style="height:220px"></div></div>
            </div>
          } @else if (!user()) {
            <div class="empty-state card">
              <div class="empty-state__icon">TK</div>
              <div class="empty-state__title">{{ 'PROFILE.NOT_FOUND' | translate }}</div>
              <div class="empty-state__message">{{ 'PROFILE.NOT_FOUND_MESSAGE' | translate }}</div>
              <a routerLink="/home" class="btn btn--secondary">{{ 'PROFILE.BACK' | translate }}</a>
            </div>
          } @else {
            <section class="profile-hero">
              <img src="assets/profile.png" alt="">
              <div class="profile-copy">
                <span class="badge badge--primary">{{ roleLabelKey(user()!.role) | translate }}</span>
                <h1>{{ user()!.name }}</h1>
                <p>{{ user()!.email || ('PROFILE.PRIVATE_EMAIL' | translate) }}</p>
                <div class="profile-actions">
                  @if (isOwnProfile()) {
                    <button class="btn btn--primary" (click)="editMode.set(!editMode())">{{ (editMode() ? 'PROFILE.VIEW_PROFILE' : 'PROFILE.EDIT_PROFILE') | translate }}</button>
                  }
                  @if (user()!.role === 'passenger') {
                    <a routerLink="/passenger/search" class="btn btn--secondary">{{ 'PROFILE.FIND_TRIP' | translate }}</a>
                  }
                </div>
              </div>
              <label class="profile-avatar" [class.clickable]="isOwnProfile()">
                @if (avatarPreview() || user()!.avatar) {
                  <img [src]="avatarPreview() || avatarSrc()" [alt]="'PROFILE.PHOTO_ALT' | translate">
                } @else {
                  {{ initials(user()!.name) }}
                }
                @if (isOwnProfile()) { <input type="file" accept="image/png,image/jpeg,image/webp" (change)="onAvatarSelected($event)"> }
              </label>
            </section>

            <div class="stats-grid">
              <div class="stat-card stat-card--gold"><div class="stat-value">{{ profileRating() }}</div><div class="stat-label">{{ 'PROFILE.RATING' | translate }}</div></div>
              <div class="stat-card stat-card--green"><div class="stat-value">{{ profileTrips() }}</div><div class="stat-label">{{ (user()!.role === 'passenger' ? 'PROFILE.BOOKINGS' : 'PROFILE.TRIPS') | translate }}</div></div>
              <div class="stat-card stat-card--blue"><div class="stat-value">{{ (user()!.is_active === false ? 'PROFILE.OFF' : 'PROFILE.ACTIVE') | translate }}</div><div class="stat-label">{{ 'PROFILE.STATUS' | translate }}</div></div>
              <div class="stat-card stat-card--orange"><div class="stat-value">{{ since(user()!.created_at) }}</div><div class="stat-label">{{ 'PROFILE.ON_PLATFORM' | translate }}</div></div>
            </div>

            @if (editMode() && isOwnProfile()) {
              <form class="profile-edit-form mt-4" [formGroup]="profileForm" (ngSubmit)="saveProfile()">
                <article class="card p-6 edit-card">
                  <div class="edit-card__header">
                    <div>
                      <h2 class="section__title">{{ 'PROFILE.PERSONAL_DATA' | translate }}</h2>
                      <p>{{ 'PROFILE.EDIT_HINT' | translate }}</p>
                    </div>
                    <button class="btn btn--secondary btn--sm" type="button" (click)="editMode.set(false)">{{ 'ACTIONS.CANCEL' | translate }}</button>
                  </div>

                  <div class="edit-grid">
                    <div class="form-group"><label class="form-label">{{ 'PROFILE.NAME' | translate }}</label><input class="form-input" formControlName="name"></div>
                    <div class="form-group"><label class="form-label">{{ 'PROFILE.PHONE' | translate }}</label><input class="form-input" formControlName="phone"></div>
                    <div class="form-group"><label class="form-label">{{ 'PROFILE.LANGUAGE' | translate }}</label><select class="form-select" formControlName="language"><option value="pt">{{ 'PROFILE.PORTUGUESE' | translate }}</option><option value="en">English</option></select></div>
                    <div class="form-group"><label class="form-label">{{ 'PROFILE.THEME' | translate }}</label><select class="form-select" formControlName="theme"><option value="light">Light</option><option value="dark">Dark</option></select></div>
                    <div class="form-group edit-grid__full"><label class="form-label">{{ 'PROFILE.BIO' | translate }}</label><textarea class="form-input" formControlName="bio" rows="4"></textarea></div>
                  </div>

                  <div class="edit-actions">
                    <button class="btn btn--primary" [disabled]="saving()">@if (saving()) { <span class="spinner spinner--white spinner--sm"></span> {{ 'PROFILE.SAVING' | translate }} } @else { {{ 'PROFILE.SAVE_CHANGES' | translate }} }</button>
                  </div>
                </article>

                @if (user()!.role === 'driver') {
                  <article class="card p-6 edit-card">
                    <div class="edit-card__header">
                      <div>
                        <h2 class="section__title">{{ 'PROFILE.VEHICLE' | translate }}</h2>
                        <p>{{ 'PROFILE.VEHICLE_HINT' | translate }}</p>
                      </div>
                    </div>
                    <div class="edit-grid">
                      <div class="form-group"><label class="form-label">{{ 'PROFILE.MODEL' | translate }}</label><input class="form-input" formControlName="car_model" placeholder="Toyota Corolla"></div>
                      <div class="form-group"><label class="form-label">{{ 'PROFILE.COLOR' | translate }}</label><input class="form-input" formControlName="car_color"></div>
                      <div class="form-group"><label class="form-label">{{ 'PROFILE.YEAR' | translate }}</label><input class="form-input" type="number" formControlName="car_year"></div>
                      <div class="form-group"><label class="form-label">{{ 'PROFILE.PLATE' | translate }}</label><input class="form-input" formControlName="car_plate"></div>
                      <div class="vehicle-preview edit-grid__full"><img src="assets/car.png" alt=""><div><strong>{{ profileForm.value.car_model || ('PROFILE.NO_VEHICLE_DEFINED' | translate) }}</strong><span>{{ profileForm.value.car_plate || ('PROFILE.PLATE_PENDING' | translate) }}</span></div></div>
                    </div>
                  </article>
                }
              </form>
            } @else {
              <section class="profile-grid mt-4">
                <article class="card p-6" [class.profile-details--wide]="user()!.role === 'admin'">
                  <h2 class="section__title">{{ 'PROFILE.DETAILS' | translate }}</h2>
                  <div class="detail-list">
                    <span>Email</span><strong>{{ user()!.email || ('PROFILE.PRIVATE' | translate) }}</strong>
                    <span>{{ 'PROFILE.PHONE' | translate }}</span><strong>{{ user()!.phone || ('PROFILE.NOT_INFORMED' | translate) }}</strong>
                    <span>{{ 'PROFILE.TYPE' | translate }}</span><strong>{{ roleLabelKey(user()!.role) | translate }}</strong>
                  </div>
                </article>
                @if (user()!.role === 'driver' || (user()!.role === 'passenger' && isOwnProfile())) {
                  <article class="card p-6">
                    @if (user()!.role === 'driver') {
                    <h2 class="section__title">{{ 'PROFILE.VEHICLE' | translate }}</h2>
                    @if (user()!.car_model) {
                      <div class="vehicle-line"><img src="assets/car.png" alt=""><strong>{{ user()!.car_model }}</strong><span>{{ user()!.car_plate || ('PROFILE.NO_PLATE' | translate) }} - {{ user()!.car_color || ('PROFILE.COLOR_NOT_INFORMED' | translate) }}</span></div>
                    } @else {
                      <p class="text-muted">{{ 'PROFILE.NO_ASSOCIATED_VEHICLE' | translate }}</p>
                    }
                    } @else {
                    <div class="section__header">
                      <h2 class="section__title">{{ 'PROFILE.DASHBOARD_DATA' | translate }}</h2>
                      @if (dashboardLoading()) {
                        <span class="badge badge--neutral">{{ 'PROFILE.LOADING' | translate }}</span>
                      }
                    </div>

                    @if (dashboardLoading()) {
                      <div class="profile-dashboard-grid">
                        @for (i of dashboardSkeleton; track i) {
                          <div class="skeleton skeleton--rounded" style="height:116px"></div>
                        }
                      </div>
                    } @else {
                      <div class="profile-dashboard-grid">
                        @for (card of passengerStatCards(); track card.label) {
                          <article class="dashboard-mini-card">
                            <div class="stat-icon" [style.background]="card.bg" [style.color]="card.color">{{ card.icon }}</div>
                            <div>
                              <strong>{{ card.value }}</strong>
                              <span>{{ card.label | translate }}</span>
                              <small>{{ card.note | translate }}</small>
                            </div>
                          </article>
                        }
                      </div>
                    }
                    }
                  </article>
                }
              </section>
            }
          }
        </div>
      </main>
    </div>
  `,
  styles: [`
    .profile-hero { position:relative; min-height:330px; border-radius:var(--radius-xl); overflow:hidden; display:flex; align-items:flex-end; padding:var(--space-8); margin-bottom:var(--space-8); background:#050505; color:white; }
    .profile-hero > img { position:absolute; inset:0; width:100%; height:100%; object-fit:cover; opacity:.38; }
    .profile-hero::after { content:''; position:absolute; inset:0; background:linear-gradient(90deg, rgba(0,0,0,.86), rgba(0,0,0,.28)); }
    .profile-copy { position:relative; z-index:1; max-width:680px; }
    .profile-copy h1 { color:white; font-size:clamp(2rem, 5vw, 4rem); margin:var(--space-3) 0 var(--space-2); }
    .profile-copy p { color:rgba(255,255,255,.76); }
    .profile-actions { display:flex; gap:var(--space-3); flex-wrap:wrap; margin-top:var(--space-6); }
    .profile-avatar { position:absolute; right:var(--space-8); bottom:var(--space-8); z-index:1; width:112px; height:112px; border-radius:50%; display:flex; align-items:center; justify-content:center; background:var(--brand-primary); color:#111; font-family:var(--font-display); font-size:2.4rem; font-weight:700; border:4px solid rgba(255,255,255,.7); overflow:hidden; }
    .profile-avatar.clickable { cursor:pointer; }
    .profile-avatar input { display:none; }
    .profile-avatar img { width:100%; height:100%; object-fit:cover; }
    .hero-skeleton { height:330px; margin-bottom:var(--space-8); }
    .profile-grid { display:grid; grid-template-columns:1fr 1fr; gap:var(--space-5); }
    .profile-details--wide { grid-column:1 / -1; }
    .profile-edit-form { display:grid; grid-template-columns:minmax(0, 1fr); gap:var(--space-5); max-width:980px; margin-left:auto; margin-right:auto; }
    .edit-card { overflow:hidden; }
    .edit-card__header { display:flex; align-items:flex-start; justify-content:space-between; gap:var(--space-4); padding-bottom:var(--space-5); margin-bottom:var(--space-5); border-bottom:1px solid var(--border-default); }
    .edit-card__header p { margin:6px 0 0; color:var(--text-muted); font-size:.92rem; }
    .edit-grid { display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:var(--space-5); }
    .edit-grid__full { grid-column:1 / -1; }
    .edit-grid textarea.form-input { min-height:124px; resize:vertical; }
    .edit-actions { display:flex; justify-content:flex-end; padding-top:var(--space-5); margin-top:var(--space-5); border-top:1px solid var(--border-default); }
    .edit-actions .btn { min-width:190px; }
    .form-stack { display:grid; gap:var(--space-4); margin-top:var(--space-5); }
    .form-row { display:grid; grid-template-columns:1fr 1fr; gap:var(--space-4); }
    .detail-list { display:grid; grid-template-columns:120px 1fr; gap:var(--space-3); margin-top:var(--space-5); }
    .detail-list span { color:var(--text-muted); }
    .vehicle-line, .vehicle-preview { display:grid; gap:var(--space-3); margin-top:var(--space-5); }
    .vehicle-line img, .vehicle-preview img { width:100%; max-height:160px; object-fit:cover; border-radius:var(--radius-lg); background:var(--bg-input); }
    .vehicle-line span, .vehicle-preview span { color:var(--text-muted); }
    .dashboard-summary-grid { display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:var(--space-3); margin-top:var(--space-5); }
    .dashboard-summary-item { min-height:88px; display:flex; flex-direction:column; justify-content:space-between; gap:var(--space-2); padding:var(--space-4); border:1px solid var(--border-default); border-radius:var(--radius-lg); background:var(--bg-input); }
    .dashboard-summary-item span { color:var(--text-muted); font-size:.875rem; }
    .dashboard-summary-item strong { font-family:var(--font-display); font-size:1.35rem; color:var(--text-primary); }
    .profile-dashboard-grid { display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:var(--space-3); margin-top:var(--space-5); }
    .dashboard-mini-card { min-height:116px; display:grid; grid-template-columns:48px 1fr; align-items:start; gap:var(--space-3); padding:var(--space-4); border:1px solid var(--border-default); border-radius:var(--radius-lg); background:var(--bg-input); }
    .dashboard-mini-card strong { display:block; color:var(--text-primary); font-family:var(--font-display); font-size:1.35rem; line-height:1.1; margin-bottom:4px; }
    .dashboard-mini-card span { display:block; color:var(--text-muted); font-size:.82rem; line-height:1.25; }
    .dashboard-mini-card small { display:block; color:var(--success); font-size:.78rem; font-weight:700; margin-top:8px; }
    .actions-card { grid-column:1 / -1; display:flex; justify-content:flex-end; }
    @media (max-width:800px) { .profile-grid, .profile-edit-form, .edit-grid, .form-row, .dashboard-summary-grid, .profile-dashboard-grid { grid-template-columns:1fr; } .edit-grid__full { grid-column:auto; } .edit-card__header { flex-direction:column; } .edit-card__header .btn, .edit-actions .btn { width:100%; } .profile-avatar { position:relative; right:auto; bottom:auto; margin-top:var(--space-6); } .profile-hero { display:block; } }
  `]
})
export class ProfileDetailComponent implements OnInit {
  theme = inject(ThemeService);
  auth = inject(AuthService);
  private route = inject(ActivatedRoute);
  private http = inject(HttpClient);
  private fb = inject(FormBuilder);
  private toast = inject(ToastService);
  private passengerDashboard = inject(PassengerDashboardService);

  user = signal<any | null>(null);
  loading = signal(true);
  saving = signal(false);
  editMode = signal(false);
  avatarPreview = signal<string | null>(null);
  dashboardLoading = signal(false);
  passengerStats = signal<PassengerDashboardStats | null>(null);
  dashboardSkeleton = [1, 2, 3, 4, 5, 6];

  profileForm = this.fb.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    phone: [''],
    language: ['pt'],
    theme: ['light'],
    bio: [''],
    car_model: [''],
    car_plate: [''],
    car_color: [''],
    car_year: ['']
  });

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    const current = this.auth.currentUser();
    const request$ = !id || id === 'me' || id === String(current?.id) || id === current?.uuid
      ? this.auth.me()
      : this.http.get<{ data: User } | User>(`${environment.apiUrl}/users/${id}`);

    request$.subscribe({
      next: res => {
        const user = this.unwrap<User>(res as any);
        this.user.set(user);
        this.profileForm.patchValue(user as any);
        this.loading.set(false);
        if (user.role === 'passenger' && this.isOwnProfile()) {
          this.loadPassengerDashboardData();
        }
      },
      error: () => {
        this.user.set(null);
        this.loading.set(false);
      }
    });
  }

  isOwnProfile(): boolean {
    const user = this.user();
    const current = this.auth.currentUser();
    return !!user && !!current && Number(user.id) === Number(current.id);
  }

  onAvatarSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
      this.toast.error('Imagem invalida', 'Use JPG, PNG ou WEBP ate 5MB.');
      return;
    }
    this.avatarPreview.set(URL.createObjectURL(file));
    this.auth.uploadAvatar(file).subscribe({
      next: ({ avatar }) => {
        this.user.update(user => user ? { ...user, avatar } : user);
        this.toast.success('Foto atualizada', 'A imagem de perfil foi alterada.');
      },
      error: () => this.toast.error('Upload falhou', 'Nao foi possivel enviar a imagem.')
    });
  }

  saveProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }
    this.saving.set(true);
    this.auth.updateProfile(this.profileForm.value as any).subscribe({
      next: user => {
        this.user.set(user);
        this.saving.set(false);
        this.editMode.set(false);
        this.theme.setTheme((user.theme as any) || this.theme.theme());
        this.theme.setLanguage((user.language as any) || this.theme.language());
        this.toast.success('Perfil atualizado', 'As alteracoes foram guardadas.');
      },
      error: err => {
        this.saving.set(false);
        this.toast.error('Erro ao guardar', err.error?.message || 'Nao foi possivel atualizar o perfil.');
      }
    });
  }

  initials(name: string): string { return name.split(' ').slice(0, 2).map(part => part[0]).join('').toUpperCase(); }
  roleLabelKey(role: string): string { return `PROFILE.ROLES.${role || 'user'}`; }
  since(dt?: string): string { return dt ? new Date(dt).getFullYear().toString() : '-'; }
  profileRating(): string {
    return Number(this.user()?.average_rating || this.user()?.rating || 0).toLocaleString(this.locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  }
  profileTrips(): string {
    const user = this.user();
    if (user?.role === 'passenger' && this.isOwnProfile()) {
      return this.number(this.passengerStats()?.total_bookings);
    }
    return this.number(user?.total_trips);
  }
  passengerDashboardItems(): Array<{ label: string; value: string }> {
    const s = this.passengerStats();
    return [
      { label: 'PROFILE.TOTAL_BOOKINGS', value: this.number(s?.total_bookings) },
      { label: 'PROFILE.COMPLETED_TRIPS', value: this.number(s?.completed_trips) },
      { label: 'PROFILE.PENDING_TRIPS', value: this.number(s?.pending_trips) },
      { label: 'PROFILE.CANCELLED_TRIPS', value: this.number(s?.cancelled_trips) },
      { label: 'PROFILE.MONTHLY_SPENT', value: this.money(s?.monthly_spent) },
      { label: 'PROFILE.TOTAL_SPENT', value: this.money(s?.total_spent) }
    ];
  }
  passengerStatCards() {
    const s = this.passengerStats();
    return [
      { label: 'PROFILE.TOTAL_BOOKINGS', value: this.number(s?.total_bookings), icon: 'R', note: 'PROFILE.REAL_BOOKINGS', kind: 'stat-card--blue', bg: 'var(--info-bg)', color: 'var(--info)' },
      { label: 'PROFILE.COMPLETED_TRIPS', value: this.number(s?.completed_trips), icon: 'V', note: 'PROFILE.COMPLETED_NOTE', kind: 'stat-card--green', bg: 'var(--success-bg)', color: 'var(--success)' },
      { label: 'PROFILE.CANCELLED_TRIPS', value: this.number(s?.cancelled_trips), icon: 'X', note: 'PROFILE.CANCELLATIONS_NOTE', kind: 'stat-card--orange', bg: 'var(--error-bg)', color: 'var(--error)' },
      { label: 'PROFILE.PENDING_TRIPS', value: this.number(s?.pending_trips), icon: 'P', note: 'PROFILE.PENDING_NOTE', kind: 'stat-card--gold', bg: 'var(--warning-bg)', color: 'var(--warning)' },
      { label: 'PROFILE.MONTHLY_SPENT', value: this.money(s?.monthly_spent), icon: 'Kz', note: 'PROFILE.CURRENT_MONTH', kind: 'stat-card--green', bg: 'var(--success-bg)', color: 'var(--success)' },
      { label: 'PROFILE.TOTAL_SPENT', value: this.money(s?.total_spent), icon: 'T', note: 'PROFILE.ACCUMULATED', kind: 'stat-card--orange', bg: 'rgba(255,213,0,.16)', color: 'var(--brand-primary)' }
    ];
  }
  avatarSrc(): string {
    const avatar = this.user()?.avatar || '';
    if (!avatar || avatar.startsWith('http') || avatar.startsWith('blob:')) return avatar;
    const apiRoot = environment.apiUrl.replace('/api/v1', '');
    return `${apiRoot}${avatar.startsWith('/') ? avatar : '/' + avatar}`;
  }

  private unwrap<T>(res: T | { data: T }): T {
    return res && typeof res === 'object' && 'data' in res ? (res as { data: T }).data : res as T;
  }

  private loadPassengerDashboardData(): void {
    this.dashboardLoading.set(true);
    this.passengerDashboard.getStats().subscribe({
      next: stats => {
        this.passengerStats.set(stats);
        this.dashboardLoading.set(false);
      },
      error: () => {
        this.dashboardLoading.set(false);
      }
    });
  }

  private number(value?: number): string {
    return Number(value || 0).toLocaleString(this.locale());
  }

  private money(value?: number): string {
    return `${Number(value || 0).toLocaleString(this.locale(), { maximumFractionDigits: 0 })} Kz`;
  }

  private locale(): string {
    return this.theme.language() === 'en' ? 'en-US' : 'pt-AO';
  }
}
