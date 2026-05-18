import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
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
  imports: [CommonModule, ReactiveFormsModule, RouterLink, NavbarComponent, SidebarComponent],
  template: `
    <div class="page-layout">
      <app-sidebar />
      <app-navbar [collapsed]="theme.sidebarCollapsed()" pageTitle="Perfil" />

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
              <div class="empty-state__title">Perfil não encontrado</div>
              <div class="empty-state__message">Não foram carregados dados fictícios. Verifique se o utilizador existe na base de dados.</div>
              <a routerLink="/home" class="btn btn--secondary">Voltar</a>
            </div>
          } @else {
            <section class="profile-hero">
              <img src="assets/profile.png" alt="">
              <div class="profile-copy">
                <span class="badge badge--primary">{{ roleLabel(user()!.role) }}</span>
                <h1>{{ user()!.name }}</h1>
                <p>{{ user()!.email || 'Email privado' }}</p>
                <div class="profile-actions">
                  @if (isOwnProfile()) { <button class="btn btn--primary" (click)="editMode.set(!editMode())">{{ editMode() ? 'Ver perfil' : 'Editar perfil' }}</button> }
                  <a routerLink="/passenger/search" class="btn btn--secondary">Encontrar viagem</a>
                </div>
              </div>
              <label class="profile-avatar" [class.clickable]="isOwnProfile()">
                @if (avatarPreview() || user()!.avatar) { <img [src]="avatarPreview() || avatarSrc()" alt="Foto de perfil"> } @else { {{ initials(user()!.name) }} }
                @if (isOwnProfile()) { <input type="file" accept="image/png,image/jpeg,image/webp" (change)="onAvatarSelected($event)"> }
              </label>
            </section>

            <div class="stats-grid">
              <div class="stat-card stat-card--gold"><div class="stat-value">{{ profileRating() }}</div><div class="stat-label">Avaliação</div></div>
              <div class="stat-card stat-card--green"><div class="stat-value">{{ profileTrips() }}</div><div class="stat-label">{{ user()!.role === 'passenger' ? 'Reservas' : 'Viagens' }}</div></div>
              <div class="stat-card stat-card--blue"><div class="stat-value">{{ user()!.is_active === false ? 'Off' : 'Ativo' }}</div><div class="stat-label">Estado</div></div>
              <div class="stat-card stat-card--orange"><div class="stat-value">{{ since(user()!.created_at) }}</div><div class="stat-label">Na plataforma</div></div>
            </div>

            @if (editMode() && isOwnProfile()) {
              <form class="profile-grid mt-4" [formGroup]="profileForm" (ngSubmit)="saveProfile()">
                @if (user()!.role === 'driver') {
                <article class="card p-6">
                  <h2 class="section__title">Dados pessoais</h2>
                  <div class="form-stack">
                    <div class="form-group"><label class="form-label">Nome</label><input class="form-input" formControlName="name"></div>
                    <div class="form-group"><label class="form-label">Telefone</label><input class="form-input" formControlName="phone"></div>
                    <div class="form-group"><label class="form-label">Idioma</label><select class="form-select" formControlName="language"><option value="pt">Português</option><option value="en">English</option></select></div>
                    <div class="form-group"><label class="form-label">Tema</label><select class="form-select" formControlName="theme"><option value="light">Light</option><option value="dark">Dark</option></select></div>
                    <div class="form-group"><label class="form-label">Bio</label><textarea class="form-input" formControlName="bio" rows="4"></textarea></div>
                  </div>
                </article>
                }

                @if (user()!.role === 'driver') {
                <article class="card p-6">
                  <h2 class="section__title">Viatura</h2>
                  @if (user()!.role === 'driver') {
                    <div class="form-stack">
                      <div class="form-group"><label class="form-label">Modelo</label><input class="form-input" formControlName="car_model" placeholder="Toyota Corolla"></div>
                      <div class="form-row">
                        <div class="form-group"><label class="form-label">Cor</label><input class="form-input" formControlName="car_color"></div>
                        <div class="form-group"><label class="form-label">Ano</label><input class="form-input" type="number" formControlName="car_year"></div>
                      </div>
                      <div class="form-group"><label class="form-label">Matrícula</label><input class="form-input" formControlName="car_plate"></div>
                      <div class="vehicle-preview"><img src="assets/car.png" alt=""><div><strong>{{ profileForm.value.car_model || 'Sem viatura definida' }}</strong><span>{{ profileForm.value.car_plate || 'Matrícula por preencher' }}</span></div></div>
                    </div>
                  } @else {
                    <p class="text-muted">Passageiros não possuem viatura e não podem criar viagens.</p>
                  }
                </article>
                }

                <div class="card p-6 actions-card">
                  <button class="btn btn--primary" [disabled]="saving()">@if (saving()) { <span class="spinner spinner--white spinner--sm"></span> A guardar... } @else { Guardar alterações }</button>
                </div>
              </form>
            } @else {
              <section class="profile-grid mt-4">
                <article class="card p-6">
                  <h2 class="section__title">Detalhes</h2>
                  <div class="detail-list">
                    <span>Email</span><strong>{{ user()!.email || 'Privado' }}</strong>
                    <span>Telefone</span><strong>{{ user()!.phone || 'Não informado' }}</strong>
                    <span>Tipo</span><strong>{{ roleLabel(user()!.role) }}</strong>
                  </div>
                </article>
                <article class="card p-6">
                  @if (user()!.role === 'passenger') {
                    <div class="section__header">
                      <h2 class="section__title">Dados da dashboard</h2>
                      @if (dashboardLoading()) { <span class="badge badge--neutral">A carregar</span> }
                    </div>
                    <div class="dashboard-summary-grid">
                      @for (item of passengerDashboardItems(); track item.label) {
                        <div class="dashboard-summary-item">
                          <span>{{ item.label }}</span>
                          <strong>{{ item.value }}</strong>
                        </div>
                      }
                    </div>
                  } @else {
                  <h2 class="section__title">Viatura</h2>
                  @if (user()!.role === 'driver' && user()!.car_model) {
                    <div class="vehicle-line"><img src="assets/car.png" alt=""><strong>{{ user()!.car_model }}</strong><span>{{ user()!.car_plate || 'Sem matrícula' }} · {{ user()!.car_color || 'Cor não informada' }}</span></div>
                  } @else {
                    <p class="text-muted">{{ user()!.role === 'driver' ? 'Sem viatura associada.' : 'Passageiro sem viatura.' }}</p>
                  }
                  }
                </article>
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
    .actions-card { grid-column:1 / -1; display:flex; justify-content:flex-end; }
    @media (max-width:800px) { .profile-grid, .form-row, .dashboard-summary-grid { grid-template-columns:1fr; } .profile-avatar { position:relative; right:auto; bottom:auto; margin-top:var(--space-6); } .profile-hero { display:block; } }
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
      this.toast.error('Imagem inválida', 'Use JPG, PNG ou WEBP até 5MB.');
      return;
    }
    this.avatarPreview.set(URL.createObjectURL(file));
    this.auth.uploadAvatar(file).subscribe({
      next: ({ avatar }) => {
        this.user.update(user => user ? { ...user, avatar } : user);
        this.toast.success('Foto atualizada', 'A imagem de perfil foi alterada.');
      },
      error: () => this.toast.error('Upload falhou', 'Não foi possível enviar a imagem.')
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
        this.toast.success('Perfil atualizado', 'As alterações foram guardadas.');
      },
      error: err => {
        this.saving.set(false);
        this.toast.error('Erro ao guardar', err.error?.message || 'Não foi possível atualizar o perfil.');
      }
    });
  }

  initials(name: string): string { return name.split(' ').slice(0, 2).map(part => part[0]).join('').toUpperCase(); }
  roleLabel(role: string): string { return ({ admin: 'Administrador', driver: 'Motorista', passenger: 'Passageiro' } as Record<string, string>)[role] || role; }
  since(dt?: string): string { return dt ? new Date(dt).getFullYear().toString() : '-'; }
  profileRating(): string {
    return Number(this.user()?.average_rating || this.user()?.rating || 0).toLocaleString('pt-AO', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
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
      { label: 'Total de reservas', value: this.number(s?.total_bookings) },
      { label: 'Viagens realizadas', value: this.number(s?.completed_trips) },
      { label: 'Viagens pendentes', value: this.number(s?.pending_trips) },
      { label: 'Viagens canceladas', value: this.number(s?.cancelled_trips) },
      { label: 'Gastos do mes', value: this.money(s?.monthly_spent) },
      { label: 'Gastos totais', value: this.money(s?.total_spent) },
      { label: 'Avaliacoes feitas', value: this.number(s?.reviews_made) },
      { label: 'Motoristas favoritos', value: this.number(s?.favorite_drivers) }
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
    return Number(value || 0).toLocaleString('pt-AO');
  }

  private money(value?: number): string {
    return `${Number(value || 0).toLocaleString('pt-AO', { maximumFractionDigits: 0 })} Kz`;
  }
}
