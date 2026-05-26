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
    return this.http.get<PaginatedResponse<User>>(`${this.API}/users`, { params: httpParams }).pipe(
      map(res => ({ ...res, data: res.data.map(user => this.normalizeUser(user as any)) }))
    );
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
    return this.http.get<PaginatedResponse<Trip>>(`${this.API}/trips`, { params: httpParams }).pipe(
      map(res => ({ ...res, data: res.data.map(trip => this.normalizeTrip(trip as any)) }))
    );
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
    if ('total_users' in data) {
      return {
        ...data,
        active_trips: Number(data.active_trips || 0),
        ongoing_trips: Number(data.ongoing_trips || 0),
        completed_trips: Number(data.completed_trips || 0),
        cancelled_trips: Number(data.cancelled_trips || 0),
        estimated_revenue: Number(data.estimated_revenue ?? data.revenue_total ?? 0)
      } as AdminStats;
    }
    return {
      total_users: data.users?.total || 0,
      total_drivers: data.users?.drivers || 0,
      total_passengers: data.users?.passengers || 0,
      users_today: data.user_growth?.[data.user_growth.length - 1]?.registrations || 0,
      online_users: Number(data.users?.online || data.online_users || 0),
      active_drivers: data.users?.drivers || 0,
      total_trips: data.trips?.total || 0,
      trips_today: data.trips?.today || 0,
      trips_month: data.trips?.month || 0,
      active_trips: data.trips?.active ?? data.trips?.scheduled ?? 0,
      ongoing_trips: data.trips?.ongoing ?? data.trips?.in_progress ?? 0,
      completed_trips: data.trips?.completed || 0,
      cancelled_trips: data.trips?.cancelled || 0,
      revenue_today: data.earnings?.today || 0,
      revenue_month: data.earnings?.month || 0,
      revenue_total: data.earnings?.total || 0,
      estimated_revenue: data.earnings?.estimated ?? data.earnings?.total ?? 0,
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

  private normalizeUser(raw: any): User {
    return {
      ...raw,
      id: Number(raw.id || 0),
      rating: Number(raw.rating ?? raw.average_rating ?? 0),
      average_rating: Number(raw.average_rating ?? raw.rating ?? 0),
      total_trips: Number(raw.total_trips || 0),
      phone_verified: Boolean(Number(raw.phone_verified ?? 0)),
      identity_verified: Boolean(Number(raw.identity_verified ?? 0)),
      is_active: raw.is_active === undefined ? true : Boolean(Number(raw.is_active)),
      is_blocked: Boolean(Number(raw.is_blocked ?? 0))
    } as User;
  }

  private normalizeTrip(raw: any): Trip {
    const departure = raw.departure_time?.includes?.('T')
      ? raw.departure_time
      : `${raw.departure_date || ''}T${raw.departure_time || '00:00:00'}`;
    const status = this.normalizeTripStatus(raw.status);
    const totalSeats = Number(raw.seats_total ?? raw.total_seats ?? 0);
    const availableSeats = Number(raw.seats_available ?? raw.available_seats ?? totalSeats);

    return {
      ...raw,
      origin: raw.origin || raw.origin_address || raw.origin_city || '',
      destination: raw.destination || raw.dest_address || raw.dest_city || '',
      departure_time: departure,
      seats_available: availableSeats,
      seats_total: totalSeats || availableSeats,
      price: Number(raw.price ?? raw.price_per_seat ?? 0),
      duration_min: Number(raw.duration_min ?? raw.duration_minutes ?? 0),
      origin_lat: raw.origin_lat !== null && raw.origin_lat !== undefined ? Number(raw.origin_lat) : undefined,
      origin_lng: raw.origin_lng !== null && raw.origin_lng !== undefined ? Number(raw.origin_lng) : undefined,
      destination_lat: raw.destination_lat ?? raw.dest_lat,
      destination_lng: raw.destination_lng ?? raw.dest_lng,
      status,
      driver: raw.driver || {
        id: Number(raw.driver_id || 0),
        uuid: raw.driver_uuid,
        name: raw.driver_name || `Motorista #${raw.driver_id || ''}`.trim(),
        email: '',
        role: 'driver',
        avatar: raw.driver_avatar,
        rating: Number(raw.driver_rating || 0),
        average_rating: Number(raw.driver_rating || 0),
        total_trips: Number(raw.driver_total_trips || 0),
        vehicle: raw.car_model ? {
          id: 0,
          model: raw.car_model,
          plate: raw.car_plate || '',
          color: raw.car_color || '',
          seats: totalSeats
        } : undefined
      }
    } as Trip;
  }

  private normalizeTripStatus(status?: string): Trip['status'] {
    return ({
      scheduled: 'scheduled',
      in_progress: 'ongoing',
      active: 'active',
      ongoing: 'ongoing',
      completed: 'completed',
      cancelled: 'cancelled',
      pending: 'pending'
    } as Record<string, Trip['status']>)[status || ''] || 'scheduled';
  }
}
