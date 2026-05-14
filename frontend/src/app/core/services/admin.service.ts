import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { AdminStats, User, Trip, PaginatedResponse, SystemLog } from '../models';

@Injectable({ providedIn: 'root' })
export class AdminService {
  private readonly API = `${environment.apiUrl}/admin`;

  constructor(private http: HttpClient) {}

  getStats(): Observable<AdminStats> {
    return this.http.get<{ data: any } | any>(`${this.API}/dashboard`).pipe(
      map(res => this.normalizeStats(this.unwrap<any>(res)))
    );
  }

  // Users
  getUsers(params?: Record<string, string | number>): Observable<PaginatedResponse<User>> {
    let httpParams = new HttpParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '') httpParams = httpParams.set(k, String(v));
      });
    }
    return this.http.get<PaginatedResponse<User>>(`${this.API}/users`, { params: httpParams });
  }

  getUserById(id: number): Observable<User> {
    return this.http.get<{ data: User } | User>(`${environment.apiUrl}/users/${id}`).pipe(map(res => this.unwrap<User>(res)));
  }

  updateUser(id: number, data: Partial<User>): Observable<User> {
    return this.http.put<{ data: User } | User>(`${environment.apiUrl}/users/${id}`, data).pipe(map(res => this.unwrap<User>(res)));
  }

  blockUser(uuidOrId: string | number): Observable<User> {
    return this.http.put<{ data: User } | User>(`${this.API}/users/${uuidOrId}/block`, {}).pipe(map(res => this.unwrap<User>(res)));
  }

  unblockUser(uuidOrId: string | number): Observable<User> {
    return this.http.put<{ data: User } | User>(`${this.API}/users/${uuidOrId}/unblock`, {}).pipe(map(res => this.unwrap<User>(res)));
  }

  deleteUser(uuidOrId: string | number): Observable<void> {
    return this.http.delete<void>(`${this.API}/users/${uuidOrId}`);
  }

  // Trips
  getAllTrips(params?: Record<string, string | number>): Observable<PaginatedResponse<Trip>> {
    let httpParams = new HttpParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null) httpParams = httpParams.set(k, String(v));
      });
    }
    return this.http.get<PaginatedResponse<Trip>>(`${this.API}/trips`, { params: httpParams });
  }

  // Logs
  getLogs(params?: Record<string, string | number>): Observable<PaginatedResponse<SystemLog>> {
    let httpParams = new HttpParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== null) httpParams = httpParams.set(k, String(v));
      });
    }
    return this.http.get<PaginatedResponse<SystemLog>>(`${this.API}/logs`, { params: httpParams });
  }

  // Export
  exportUsersCSV(): Observable<Blob> {
    return this.http.get(`${environment.apiUrl}/reports/csv`, { params: { type: 'users' }, responseType: 'blob' });
  }

  exportTripsCSV(): Observable<Blob> {
    return this.http.get(`${environment.apiUrl}/reports/csv`, { params: { type: 'trips' }, responseType: 'blob' });
  }

  exportReportPDF(): Observable<Blob> {
    return this.http.get(`${environment.apiUrl}/reports/pdf`, { responseType: 'blob' });
  }

  private unwrap<T>(res: T | { data: T }): T {
    return res && typeof res === 'object' && 'data' in res ? (res as { data: T }).data : res as T;
  }

  private normalizeStats(data: any): AdminStats {
    if ('total_users' in data) return data as AdminStats;
    return {
      total_users: data.users?.total || 0,
      total_drivers: data.users?.drivers || 0,
      total_passengers: data.users?.passengers || 0,
      users_today: data.user_growth?.[data.user_growth.length - 1]?.registrations || 0,
      online_users: 0,
      active_drivers: data.users?.drivers || 0,
      total_trips: data.trips?.total || 0,
      trips_today: data.trips?.today || 0,
      trips_month: data.trips?.month || 0,
      ongoing_trips: data.trips?.scheduled || 0,
      revenue_today: data.earnings?.today || 0,
      revenue_month: data.earnings?.month || 0,
      revenue_total: data.earnings?.total || 0,
      top_routes: (data.top_routes || []).map((route: any) => ({
        origin: route.origin || route.origin_city || '',
        destination: route.destination || route.dest_city || '',
        count: Number(route.count || route.trip_count || 0),
        revenue: Number(route.revenue || (Number(route.booking_count || 0) * Number(route.avg_price || 0)) || 0)
      })),
      daily_stats: data.daily_stats || [],
      monthly_stats: (data.monthly_stats || []).map((item: any) => ({
        month: item.month,
        trips: Number(item.trips || 0),
        revenue: Number(item.revenue || 0),
        new_users: Number(item.new_users || item.registrations || 0)
      }))
    };
  }
}
