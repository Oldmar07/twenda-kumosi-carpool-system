import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { Trip, Booking, PaginatedResponse, TripSearchParams } from '../models';

@Injectable({ providedIn: 'root' })
export class TripService {
  private readonly API = environment.apiUrl;

  constructor(private http: HttpClient) {}

  // Public
  searchTrips(params: TripSearchParams): Observable<PaginatedResponse<Trip>> {
    let httpParams = new HttpParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== null && value !== undefined && value !== '') {
        httpParams = httpParams.set(key, String(value));
      }
    });
    return this.http.get<PaginatedResponse<Trip>>(`${this.API}/trips`, { params: httpParams }).pipe(
      map(res => ({ ...res, data: res.data.map(trip => this.normalizeTrip(trip as any)) }))
    );
  }

  getTripById(id: number | string): Observable<Trip> {
    return this.http.get<{ data: Trip } | Trip>(`${this.API}/trips/${encodeURIComponent(String(id))}`).pipe(map(res => this.normalizeTrip(this.unwrap<Trip>(res) as any)));
  }

  getPopularTrips(): Observable<Trip[]> {
    return this.http.get<PaginatedResponse<Trip>>(`${this.API}/trips`, { params: { per_page: 3, status: 'active' } as any }).pipe(
      map(res => res.data.map(trip => this.normalizeTrip(trip as any)))
    );
  }

  // Driver
  getMyTrips(params?: Partial<TripSearchParams>): Observable<PaginatedResponse<Trip>> {
    let httpParams = new HttpParams();
    if (params) {
      Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== null) httpParams = httpParams.set(key, String(value));
      });
    }
    return this.http.get<PaginatedResponse<Trip>>(`${this.API}/trips/my`, { params: httpParams }).pipe(
      map(res => ({ ...res, data: res.data.map(trip => this.normalizeTrip(trip as any)) }))
    );
  }

  createTrip(data: Partial<Trip>): Observable<Trip> {
    return this.http.post<{ data: Trip } | Trip>(`${this.API}/trips`, this.toBackendTrip(data)).pipe(
      map(res => this.normalizeTrip(this.unwrap<Trip>(res) as any))
    );
  }

  updateTrip(id: number, data: Partial<Trip>): Observable<Trip> {
    return this.http.put<{ data: Trip } | Trip>(`${this.API}/trips/${id}`, this.toBackendTrip(data)).pipe(
      map(res => this.normalizeTrip(this.unwrap<Trip>(res) as any))
    );
  }

  cancelTrip(id: number): Observable<Trip> {
    return this.http.post<{ data: Trip } | Trip>(`${this.API}/trips/${id}/cancel`, {}).pipe(
      map(res => this.normalizeTrip(this.unwrap<Trip>(res) as any))
    );
  }

  startTrip(id: number): Observable<Trip> {
    return this.http.post<Trip>(`${this.API}/driver/trips/${id}/start`, {});
  }

  completeTrip(id: number): Observable<Trip> {
    return this.http.post<{ data: Trip } | Trip>(`${this.API}/trips/${id}/complete`, {}).pipe(
      map(res => this.normalizeTrip(this.unwrap<Trip>(res) as any))
    );
  }

  getTripPassengers(tripId: number | string): Observable<Booking[]> {
    return this.http.get<PaginatedResponse<Booking>>(`${this.API}/bookings`, { params: { trip_id: String(tripId), per_page: 100 } as any }).pipe(
      map(res => res.data.map(booking => this.normalizeBooking(booking as any)))
    );
  }

  // Passenger
  bookTrip(tripId: number, seats: number, notes?: string): Observable<Booking> {
    return this.http.post<{ data: Booking } | Booking>(`${this.API}/bookings`, { trip_id: tripId, seats_booked: seats, notes })
      .pipe(map(res => this.normalizeBooking(this.unwrap<Booking>(res) as any)));
  }

  getMyBookings(params?: Record<string, string>): Observable<PaginatedResponse<Booking>> {
    let httpParams = new HttpParams();
    if (params) {
      Object.entries(params).forEach(([k, v]) => { if (v) httpParams = httpParams.set(k, v); });
    }
    return this.http.get<PaginatedResponse<Booking>>(`${this.API}/bookings`, { params: httpParams }).pipe(
      map(res => ({ ...res, data: res.data.map(booking => this.normalizeBooking(booking as any)) }))
    );
  }

  cancelBooking(bookingId: number): Observable<Booking> {
    return this.http.post<{ data: Booking } | Booking>(`${this.API}/bookings/${bookingId}/cancel`, {})
      .pipe(map(res => this.normalizeBooking(this.unwrap<Booking>(res) as any)));
  }

  confirmPassenger(bookingId: number): Observable<Booking> {
    return this.http.post<{ data: Booking } | Booking>(`${this.API}/bookings/${bookingId}/accept`, {})
      .pipe(map(res => this.normalizeBooking(this.unwrap<Booking>(res) as any)));
  }

  rejectPassenger(bookingId: number): Observable<Booking> {
    return this.http.post<{ data: Booking } | Booking>(`${this.API}/bookings/${bookingId}/reject`, {})
      .pipe(map(res => this.normalizeBooking(this.unwrap<Booking>(res) as any)));
  }

  private normalizeBooking(raw: any): Booking {
    const statusMap: Record<string, Booking['status']> = {
      accepted: 'confirmed',
      pending: 'pending',
      cancelled: 'cancelled',
      completed: 'completed',
      expired: 'expired',
      rejected: 'rejected'
    };

    return {
      ...raw,
      seats: Number(raw.seats ?? raw.seats_booked ?? 1),
      total_price: Number(raw.total_price ?? 0),
      status: statusMap[raw.status] || raw.status,
      trip: raw.trip ? this.normalizeTrip(raw.trip) : {
        id: Number(raw.trip_id || 0),
        uuid: raw.trip_uuid,
        driver_id: Number(raw.driver_id || 0),
        origin: raw.origin_address || raw.origin || '',
        destination: raw.dest_address || raw.destination || '',
        departure_time: `${raw.departure_date || ''}T${raw.departure_time || '00:00:00'}`,
        seats_available: 0,
        seats_total: 0,
        price: Number(raw.price_per_seat || 0),
        status: this.normalizeTripStatus(raw.trip_status || 'scheduled'),
        driver: raw.driver || {
          id: Number(raw.driver_id || 0),
          uuid: raw.driver_uuid,
          name: raw.driver_name || 'Motorista',
          email: '',
          role: 'driver'
        }
      },
      passenger: raw.passenger || {
        id: Number(raw.passenger_id || 0),
        name: raw.passenger_name || 'Passageiro',
        email: '',
        role: 'passenger',
        avatar: raw.passenger_avatar,
        phone: raw.passenger_phone
      }
    };
  }

  private unwrap<T>(res: T | { data: T }): T {
    return res && typeof res === 'object' && 'data' in res ? (res as { data: T }).data : res as T;
  }

  private normalizeTrip(raw: any): Trip {
    const departure = raw.departure_time?.includes('T')
      ? raw.departure_time
      : `${raw.departure_date || ''}T${raw.departure_time || '00:00:00'}`;
    return {
      ...raw,
      origin: raw.origin || raw.origin_address || raw.origin_city || '',
      destination: raw.destination || raw.dest_address || raw.dest_city || '',
      departure_time: departure,
      seats_available: Number(raw.seats_available ?? raw.available_seats ?? 0),
      seats_total: Number(raw.seats_total ?? raw.total_seats ?? raw.available_seats ?? 0),
      price: Number(raw.price ?? raw.price_per_seat ?? 0),
      duration_min: Number(raw.duration_min ?? raw.duration_minutes ?? 0),
      origin_lat: raw.origin_lat !== null && raw.origin_lat !== undefined ? Number(raw.origin_lat) : undefined,
      origin_lng: raw.origin_lng !== null && raw.origin_lng !== undefined ? Number(raw.origin_lng) : undefined,
      destination_lat: raw.destination_lat ?? raw.dest_lat,
      destination_lng: raw.destination_lng ?? raw.dest_lng,
      status: this.normalizeTripStatus(raw.status),
      driver: raw.driver || {
        id: Number(raw.driver_id || 0),
        uuid: raw.driver_uuid,
        name: raw.driver_name || 'Motorista',
        email: '',
        role: 'driver',
        avatar: raw.driver_avatar,
        rating: Number(raw.driver_rating || 0),
        vehicle: raw.car_model ? {
          id: 0,
          model: raw.car_model,
          plate: raw.car_plate || '',
          color: raw.car_color || '',
          seats: Number(raw.total_seats || 0)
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

  private toBackendTrip(data: Partial<Trip>): Record<string, unknown> {
    const departure = data.departure_time ? new Date(data.departure_time) : null;
    const date = data.departure_date || (departure && !Number.isNaN(departure.getTime()) ? data.departure_time!.slice(0, 10) : undefined);
    const time = departure && !Number.isNaN(departure.getTime()) ? data.departure_time!.slice(11, 16) : undefined;
    const amenities = (data as any).amenities || {};
    const smokingAllowed = (data as any).smoking_allowed ?? (amenities.smoking === true ? 0 : 1);
    const originAddress = this.limitText(data.origin_address || data.origin, 255);
    const destAddress = this.limitText(data.dest_address || data.destination, 255);

    return {
      origin_address: originAddress,
      origin_city: this.cityFrom(data.origin_city || originAddress),
      origin_lat: data.origin_lat,
      origin_lng: data.origin_lng,
      dest_address: destAddress,
      dest_city: this.cityFrom(data.dest_city || destAddress),
      dest_lat: data.dest_lat ?? data.destination_lat,
      dest_lng: data.dest_lng ?? data.destination_lng,
      departure_date: date,
      departure_time: time,
      price_per_seat: data.price_per_seat ?? data.price,
      total_seats: data.total_seats ?? data.seats_total ?? data.seats_available,
      description: data.description ?? data.notes,
      luggage_allowed: (data as any).luggage_allowed ?? amenities.luggage ?? 1,
      pets_allowed: (data as any).pets_allowed ?? amenities.pets ?? 0,
      smoking_allowed: smokingAllowed,
      air_conditioning: (data as any).air_conditioning ?? amenities.ac ?? 0,
      music_allowed: (data as any).music_allowed ?? amenities.music ?? 0,
      booking_mode: (data as any).booking_mode ?? 'manual',
      conversation_preference: (data as any).conversation_preference ?? 'flexible',
      stops: (data as any).stops ?? [],
      pickup_points: (data as any).pickup_points ?? [],
      dropoff_points: (data as any).dropoff_points ?? [],
      distance_km: data.distance_km,
      duration_minutes: data.duration_minutes ?? data.duration_min
    };
  }

  private cityFrom(value?: string): string | undefined {
    const text = String(value || '').trim();
    if (!text) return undefined;
    const parts = text.split(',').map(part => part.trim()).filter(Boolean);
    const city = parts.find(part => !/^\d+$/.test(part)) || parts[0] || text;
    return this.limitText(city, 100);
  }

  private limitText(value: unknown, max: number): string | undefined {
    const text = String(value || '').trim();
    return text ? text.slice(0, max) : undefined;
  }
}
