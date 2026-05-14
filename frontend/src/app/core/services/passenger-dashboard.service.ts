import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { forkJoin, Observable, timer } from 'rxjs';
import { map, shareReplay, switchMap } from 'rxjs/operators';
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
      map(res => this.unwrap(res))
    );
  }

  getCharts(): Observable<PassengerDashboardCharts> {
    return this.http.get<{ data: PassengerDashboardCharts } | PassengerDashboardCharts>(`${this.API}/charts`).pipe(
      map(res => this.unwrap(res))
    );
  }

  getTrips(): Observable<PassengerDashboardTrips> {
    return this.http.get<{ data: PassengerDashboardTrips } | PassengerDashboardTrips>(`${this.API}/trips`).pipe(
      map(res => this.unwrap(res))
    );
  }

  getBookings(): Observable<PassengerDashboardBookings> {
    return this.http.get<{ data: PassengerDashboardBookings } | PassengerDashboardBookings>(`${this.API}/bookings`).pipe(
      map(res => this.unwrap(res))
    );
  }

  snapshot(): Observable<PassengerDashboardSnapshot> {
    return forkJoin({
      stats: this.getStats(),
      charts: this.getCharts(),
      trips: this.getTrips(),
      bookings: this.getBookings()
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
}
