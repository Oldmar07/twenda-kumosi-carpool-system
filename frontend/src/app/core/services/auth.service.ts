import { Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap, catchError, throwError, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  User, AuthResponse, LoginRequest, RegisterRequest,
  ForgotPasswordRequest, ResetPasswordRequest
} from '../models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly API = environment.apiUrl;
  private readonly TOKEN_KEY = 'twenda_token';
  private readonly REFRESH_TOKEN_KEY = 'twenda_refresh_token';
  private readonly USER_KEY = 'twenda_user';

  // Signals
  private _currentUser = signal<User | null>(this.getStoredUser());
  private _token = signal<string | null>(this.getStoredToken());
  private _loading = signal(false);

  // Public computed
  readonly currentUser = this._currentUser.asReadonly();
  readonly token = this._token.asReadonly();
  readonly loading = this._loading.asReadonly();
  readonly isAuthenticated = computed(() => !!this._token() && !!this._currentUser());
  readonly isAdmin = computed(() => this._currentUser()?.role === 'admin');
  readonly isDriver = computed(() => this._currentUser()?.role === 'driver');
  readonly isPassenger = computed(() => this._currentUser()?.role === 'passenger');
  readonly isEmailVerified = computed(() => !!this._currentUser()?.email_verified_at);

  constructor(private http: HttpClient, private router: Router) {}

  login(data: LoginRequest): Observable<AuthResponse> {
    this._loading.set(true);
    return this.http.post<{ data: AuthResponse } | AuthResponse>(`${this.API}/auth/login`, data).pipe(
      map(res => this.unwrap<AuthResponse>(res)),
      tap(res => this.handleAuthResponse(res)),
      catchError(err => { this._loading.set(false); return throwError(() => err); }),
      tap(() => this._loading.set(false))
    );
  }

  register(data: RegisterRequest): Observable<{ message: string; user: User }> {
    this._loading.set(true);
    return this.http.post<any>(`${this.API}/auth/register`, data).pipe(
      map(res => this.unwrap(res)),
      catchError(err => { this._loading.set(false); return throwError(() => err); }),
      tap(() => this._loading.set(false))
    );
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.API}/auth/logout`, {}).pipe(
      tap(() => this.clearSession()),
      catchError(() => { this.clearSession(); return throwError(() => null); })
    );
  }

  logoutLocal(): void {
    this.clearSession();
  }

  forgotPassword(data: ForgotPasswordRequest): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.API}/auth/forgot-password`, data);
  }

  resetPassword(data: ResetPasswordRequest): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.API}/auth/reset-password`, data);
  }

  verifyEmail(token: string): Observable<{ message: string }> {
    return this.http.get<{ message: string }>(
      `${this.API}/auth/verify-email`,
      { params: { token } }
    ).pipe(tap(() => {
      const user = this._currentUser();
      if (user) {
        const updated = { ...user, email_verified_at: new Date().toISOString() };
        this._currentUser.set(updated);
        localStorage.setItem(this.USER_KEY, JSON.stringify(updated));
      }
    }));
  }

  resendVerification(email: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.API}/auth/resend-verification`, { email });
  }

  me(): Observable<User> {
    return this.http.get<{ data: User } | User>(`${this.API}/users/me`).pipe(
      map(res => this.unwrap<User>(res)),
      tap(user => {
        this._currentUser.set(user);
        localStorage.setItem(this.USER_KEY, JSON.stringify(user));
      })
    );
  }

  refreshToken(): Observable<AuthResponse> {
    return this.http.post<{ data: AuthResponse } | AuthResponse>(`${this.API}/auth/refresh`, {
      refresh_token: localStorage.getItem(this.REFRESH_TOKEN_KEY)
    }).pipe(
      map(res => this.unwrap<AuthResponse>(res)),
      tap(res => this.handleAuthResponse(res))
    );
  }

  updateProfile(data: Partial<User>): Observable<User> {
    return this.http.put<{ data: User } | User>(`${this.API}/users/me`, data).pipe(
      map(res => this.unwrap<User>(res)),
      tap(user => {
        this._currentUser.set(user);
        localStorage.setItem(this.USER_KEY, JSON.stringify(user));
      })
    );
  }

  uploadAvatar(file: File): Observable<{ avatar: string }> {
    const form = new FormData();
    form.append('avatar', file);
    return this.http.post<{ data: { avatar: string } } | { avatar: string }>(`${this.API}/users/me/avatar`, form).pipe(
      map(res => this.unwrap<{ avatar: string }>(res)),
      tap(({ avatar }) => {
        const user = this._currentUser();
        if (user) {
          const updated = { ...user, avatar };
          this._currentUser.set(updated);
          localStorage.setItem(this.USER_KEY, JSON.stringify(updated));
        }
      })
    );
  }

  changePassword(data: { current_password: string; password: string; password_confirmation: string }): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(`${this.API}/users/me/password`, data);
  }

  private handleAuthResponse(res: AuthResponse): void {
    const token = res.access_token || res.token;
    if (!token) return;
    this._token.set(token);
    if (res.user) this._currentUser.set(res.user);
    localStorage.setItem(this.TOKEN_KEY, token);
    if (res.refresh_token) localStorage.setItem(this.REFRESH_TOKEN_KEY, res.refresh_token);
    if (res.user) localStorage.setItem(this.USER_KEY, JSON.stringify(res.user));
  }

  private unwrap<T>(res: T | { data: T }): T {
    return res && typeof res === 'object' && 'data' in res ? (res as { data: T }).data : res as T;
  }

  private clearSession(): void {
    this._token.set(null);
    this._currentUser.set(null);
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.REFRESH_TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    this.router.navigate(['/auth/login']);
  }

  getStoredToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  private getStoredUser(): User | null {
    const stored = localStorage.getItem(this.USER_KEY);
    try { return stored ? JSON.parse(stored) : null; } catch { return null; }
  }

  redirectAfterLogin(): void {
    const user = this._currentUser();
    if (!user) return;
    switch (user.role) {
      case 'admin': this.router.navigate(['/admin/dashboard']); break;
      case 'driver': this.router.navigate(['/driver/dashboard']); break;
      case 'passenger': this.router.navigate(['/passenger/dashboard']); break;
      default: this.router.navigate(['/']);
    }
  }
}
