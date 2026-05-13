import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { NavbarComponent } from '../../shared/components/navbar/navbar.component';
import { SidebarComponent } from '../../shared/components/sidebar/sidebar.component';
import { ThemeService } from '../../core/services/theme.service';
import { Notification } from '../../core/models';
import { environment } from '../../../environments/environment';

@Component({
  selector: 'app-notifications',
  standalone: true,
  imports: [CommonModule, NavbarComponent, SidebarComponent],
  styles: [`
    .layout { display:flex; min-height:100vh; background:var(--bg-base); }
    .content { flex:1; margin-left:var(--sidebar-width); padding-top:var(--navbar-height); transition:margin-left var(--transition-base); }
    .content.collapsed { margin-left:var(--sidebar-collapsed); }
    .page { max-width:920px; margin:0 auto; padding:var(--space-8); }
    .toolbar { display:flex; align-items:center; justify-content:space-between; gap:var(--space-4); margin-bottom:var(--space-6); }
    .toolbar h1 { font-size:1.75rem; font-weight:700; }
    .notification-list { display:flex; flex-direction:column; gap:var(--space-3); }
    .notification-item { display:grid; grid-template-columns:44px 1fr auto; gap:var(--space-4); align-items:start; padding:var(--space-5); border:1px solid var(--border-default); border-radius:var(--radius-lg); background:var(--bg-card); }
    .notification-item.unread { border-color:rgba(255,213,0,.45); background:rgba(255,213,0,.06); }
    .notification-icon { width:44px; height:44px; border-radius:var(--radius-md); display:flex; align-items:center; justify-content:center; background:rgba(255,213,0,.14); color:var(--brand-primary); }
    .notification-title { font-weight:700; color:var(--text-primary); margin-bottom:4px; }
    .notification-message { color:var(--text-secondary); line-height:1.5; }
    .notification-date { color:var(--text-muted); font-size:.8125rem; white-space:nowrap; }
    .empty { padding:var(--space-10); text-align:center; color:var(--text-muted); border:1px dashed var(--border-default); border-radius:var(--radius-lg); background:var(--bg-card); }
    @media (max-width:768px) { .content, .content.collapsed { margin-left:0; } .page { padding:var(--space-5); } .notification-item { grid-template-columns:40px 1fr; } .notification-date { grid-column:2; } }
  `],
  template: `
    <div class="layout">
      <app-sidebar />
      <div class="content" [class.collapsed]="theme.sidebarCollapsed()">
        <app-navbar [collapsed]="theme.sidebarCollapsed()" pageTitle="Notificacoes" />
        <main class="page">
          <div class="toolbar">
            <h1>Notificacoes</h1>
            @if (unreadCount() > 0) {
              <button class="btn btn--secondary btn--sm" (click)="markAllRead()">Marcar todas como lidas</button>
            }
          </div>

          @if (loading()) {
            <div class="notification-list">
              @for (i of [1,2,3]; track i) {
                <div class="skeleton skeleton--rounded" style="height:92px"></div>
              }
            </div>
          } @else if (notifications().length === 0) {
            <div class="empty">Ainda nao existem notificacoes.</div>
          } @else {
            <div class="notification-list">
              @for (item of notifications(); track item.id) {
                <article class="notification-item" [class.unread]="!item.read_at">
                  <div class="notification-icon">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                      <path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/>
                      <path d="M13.73 21a2 2 0 01-3.46 0"/>
                    </svg>
                  </div>
                  <div>
                    <div class="notification-title">{{ item.title }}</div>
                    <div class="notification-message">{{ item.message }}</div>
                  </div>
                  <time class="notification-date">{{ item.created_at | date:'short' }}</time>
                </article>
              }
            </div>
          }
        </main>
      </div>
    </div>
  `
})
export class NotificationsComponent implements OnInit {
  theme = inject(ThemeService);
  private http = inject(HttpClient);

  notifications = signal<Notification[]>([]);
  loading = signal(true);
  unreadCount = signal(0);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.http.get<any>(`${environment.apiUrl}/notifications`).subscribe({
      next: (res) => {
        const data = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
        this.notifications.set(data);
        this.unreadCount.set(Number(res?.meta?.unread_count ?? res?.unread_count ?? data.filter((n: Notification) => !n.read_at).length));
        this.loading.set(false);
      },
      error: () => {
        this.notifications.set([]);
        this.unreadCount.set(0);
        this.loading.set(false);
      }
    });
  }

  markAllRead(): void {
    this.http.put(`${environment.apiUrl}/notifications/read-all`, {}).subscribe({
      next: () => {
        this.notifications.update(items => items.map(item => ({ ...item, read_at: item.read_at || new Date().toISOString() })));
        this.unreadCount.set(0);
      }
    });
  }
}
