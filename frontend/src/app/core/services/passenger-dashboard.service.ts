import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { forkJoin, Observable, of, timer } from 'rxjs';
import { catchError, map, shareReplay, switchMap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import {
  PassengerDashboardBookings,
  PassengerDashboardCharts,
  PassengerDashboardStats,
  PassengerDashboardTrips
} from '../models';

export interface PassengerDashboardSnapshot {
  stats: PassengerDashboardStats;
  charts: PassengerDashboardCharts;
  trips: PassengerDashboardTrips;
  bookings: PassengerDashboardBookings;
}

@Injectable({ providedIn: 'root' })
export class PassengerDashboardService {
  private readonly API = `${environment.apiUrl}/passenger/dashboard`;

  constructor(private http: HttpClient) {}

  getStats(): Observable<PassengerDashboardStats> {
    return this.http.get<{ data: PassengerDashboardStats } | PassengerDashboardStats>(`${this.API}/stats`).pipe(
      map(res => this.normalizeStats(this.unwrap(res)))
    );
  }

  getCharts(): Observable<PassengerDashboardCharts> {
    return this.http.get<{ data: PassengerDashboardCharts } | PassengerDashboardCharts>(`${this.API}/charts`).pipe(
      map(res => this.normalizeCharts(this.unwrap(res)))
    );
  }

  getTrips(): Observable<PassengerDashboardTrips> {
    return this.http.get<{ data: PassengerDashboardTrips } | PassengerDashboardTrips>(`${this.API}/trips`).pipe(
      map(res => this.normalizeTrips(this.unwrap(res)))
    );
  }

  getBookings(): Observable<PassengerDashboardBookings> {
    return this.http.get<{ data: PassengerDashboardBookings } | PassengerDashboardBookings>(`${this.API}/bookings`).pipe(
      map(res => this.normalizeBookings(this.unwrap(res)))
    );
  }

  snapshot(): Observable<PassengerDashboardSnapshot> {
    return forkJoin({
      stats: this.getStats().pipe(catchError(() => of(this.emptyStats()))),
      charts: this.getCharts().pipe(catchError(() => of(this.emptyCharts()))),
      trips: this.getTrips().pipe(catchError(() => of(this.emptyTrips()))),
      bookings: this.getBookings().pipe(catchError(() => of(this.emptyBookings())))
    });
  }

  liveSnapshot(intervalMs = 30000): Observable<PassengerDashboardSnapshot> {
    return timer(0, intervalMs).pipe(
      switchMap(() => this.snapshot()),
      shareReplay({ bufferSize: 1, refCount: true })
    );
  }

  private unwrap<T>(res: T | { data: T }): T {
    return res && typeof res === 'object' && 'data' in res ? (res as { data: T }).data : res as T;
  }

  private normalizeStats(raw: any): PassengerDashboardStats {
    return {
      total_bookings: Number(raw?.total_bookings || 0),
      completed_trips: Number(raw?.completed_trips || 0),
      cancelled_trips: Number(raw?.cancelled_trips || 0),
      pending_trips: Number(raw?.pending_trips || 0),
      monthly_spent: Number(raw?.monthly_spent || 0),
      total_spent: Number(raw?.total_spent || 0),
      reviews_made: Number(raw?.reviews_made || 0),
      favorite_drivers: Number(raw?.favorite_drivers || 0),
      updated_at: raw?.updated_at || new Date().toISOString()
    };
  }

  private normalizeCharts(raw: any): PassengerDashboardCharts {
    return {
      monthly_spending: (raw?.monthly_spending || []).map((item: any) => ({
        label: item.label || '',
        amount: Number(item.amount || 0)
      })),
      trips_by_month: (raw?.trips_by_month || []).map((item: any) => ({
        label: item.label || '',
        count: Number(item.count || 0)
      })),
      weekly_bookings: (raw?.weekly_bookings || []).map((item: any) => ({
        label: item.label || '',
        count: Number(item.count || 0)
      })),
      monthly_activity: (raw?.monthly_activity || []).map((item: any) => ({
        label: item.label || '',
        pending: Number(item.pending || 0),
        accepted: Number(item.accepted || 0),
        completed: Number(item.completed || 0),
        cancelled: Number(item.cancelled || 0)
      }))
    };
  }

  private normalizeTrips(raw: any): PassengerDashboardTrips {
    return {
      upcoming: (raw?.upcoming || []).map((trip: any) => this.normalizeTrip(trip)),
      history: (raw?.history || []).map((trip: any) => this.normalizeTrip(trip)),
      recent: (raw?.recent || []).map((trip: any) => this.normalizeTrip(trip)),
      routes: (raw?.routes || []).map((route: any) => ({
        ...route,
        id: Number(route.id || 0),
        origin_address: route.origin_address || route.origin_city || '',
        dest_address: route.dest_address || route.dest_city || '',
        origin_lat: this.optionalNumber(route.origin_lat),
        origin_lng: this.optionalNumber(route.origin_lng),
        dest_lat: this.optionalNumber(route.dest_lat),
        dest_lng: this.optionalNumber(route.dest_lng)
      }))
    };
  }

  private normalizeBookings(raw: any): PassengerDashboardBookings {
    return {
      recent: (raw?.recent || []).map((booking: any) => ({
        ...booking,
        id: Number(booking.id || 0),
        seats_booked: Number(booking.seats_booked || 0),
        total_price: Number(booking.total_price || 0),
        price_per_seat: Number(booking.price_per_seat || 0),
        payment_amount: Number(booking.payment_amount || 0)
      })),
      payments: (raw?.payments || []).map((payment: any) => ({
        ...payment,
        id: Number(payment.id || 0),
        amount: Number(payment.amount || 0)
      }))
    };
  }

  private normalizeTrip(raw: any): any {
    return {
      ...raw,
      booking_id: Number(raw.booking_id || 0),
      seats_booked: Number(raw.seats_booked || 0),
      total_price: Number(raw.total_price || 0),
      trip_id: Number(raw.trip_id || 0),
      price_per_seat: Number(raw.price_per_seat || 0),
      distance_km: this.optionalNumber(raw.distance_km),
      duration_minutes: this.optionalNumber(raw.duration_minutes),
      driver_id: Number(raw.driver_id || 0),
      driver_rating: Number(raw.driver_rating || 0),
      rating_score: this.optionalNumber(raw.rating_score),
      origin_address: raw.origin_address || raw.origin_city || '',
      dest_address: raw.dest_address || raw.dest_city || ''
    };
  }

  private optionalNumber(value: unknown): number | null {
    if (value === null || value === undefined || value === '') return null;
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  private emptyStats(): PassengerDashboardStats {
    return {
      total_bookings: 0,
      completed_trips: 0,
      cancelled_trips: 0,
      pending_trips: 0,
      monthly_spent: 0,
      total_spent: 0,
      reviews_made: 0,
      favorite_drivers: 0,
      updated_at: new Date().toISOString()
    };
  }

  private emptyCharts(): PassengerDashboardCharts {
    return {
      monthly_spending: [],
      trips_by_month: [],
      weekly_bookings: [],
      monthly_activity: []
    };
  }

  private emptyTrips(): PassengerDashboardTrips {
    return {
      upcoming: [],
      history: [],
      recent: [],
      routes: []
    };
  }

  private emptyBookings(): PassengerDashboardBookings {
    return {
      recent: [],
      payments: []
    };
  }
}
