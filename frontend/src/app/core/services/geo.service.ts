import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map, of, catchError } from 'rxjs';
import { MapLocation } from '../models';
import { environment } from '../../../environments/environment';

interface NominatimPlace {
  display_name: string;
  lat: string;
  lon: string;
  address?: Record<string, string>;
}

export interface RouteInfo {
  distance_km: number;
  duration_minutes: number;
  coordinates?: [number, number][];
}

@Injectable({ providedIn: 'root' })
export class GeoService {
  private readonly nominatimUrl = 'https://nominatim.openstreetmap.org/search';
  private readonly API = environment.apiUrl;

  constructor(private http: HttpClient) {}

  searchLocations(query: string): Observable<MapLocation[]> {
    if (!query || query.trim().length < 2) return of([]);

    const params = new HttpParams()
      .set('q', query)
      .set('limit', '6');

    return this.http.get<{ data: any[] } | any[]>(`${this.API}/geo/search`, { params }).pipe(
      map(res => this.unwrap<any[]>(res).map(place => ({
        lat: Number(place.lat),
        lng: Number(place.lng),
        label: this.placeLabel(place.display_name),
        address: place.display_name
      }))),
      catchError(() => this.searchLocationsDirect(query))
    );
  }

  searchLocationsDirect(query: string): Observable<MapLocation[]> {
    const params = new HttpParams()
      .set('q', `${query}, Angola`)
      .set('format', 'json')
      .set('addressdetails', '1')
      .set('countrycodes', 'ao')
      .set('limit', '6');

    return this.http.get<NominatimPlace[]>(this.nominatimUrl, { params }).pipe(
      map(places => places.map(place => ({
        lat: Number(place.lat),
        lng: Number(place.lon),
        label: this.placeLabel(place.display_name),
        address: place.display_name
      }))),
      catchError(() => of([]))
    );
  }

  reverseGeocode(lat: number, lng: number): Observable<MapLocation | null> {
    const params = new HttpParams().set('lat', lat).set('lng', lng);
    return this.http.get<{ data: any } | any>(`${this.API}/geo/reverse`, { params }).pipe(
      map(res => {
        const place = this.unwrap<any>(res);
        return {
          lat,
          lng,
          label: this.placeLabel(place.display_name || 'Minha localização atual'),
          address: place.display_name || 'Minha localização atual'
        };
      }),
      catchError(() => of({ lat, lng, label: 'Minha localização atual', address: 'Minha localização atual' }))
    );
  }

  route(origin: MapLocation, destination: MapLocation): Observable<RouteInfo> {
    const params = new HttpParams()
      .set('olat', origin.lat).set('olng', origin.lng)
      .set('dlat', destination.lat).set('dlng', destination.lng);

    return this.http.get<{ data: RouteInfo } | RouteInfo>(`${this.API}/geo/route`, { params }).pipe(
      map(res => this.unwrap<RouteInfo>(res)),
      catchError(() => of(this.fallbackRoute(origin, destination)))
    );
  }

  currentPosition(): Promise<MapLocation> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        position => resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          label: 'Minha localização atual',
          address: 'Minha localização atual'
        }),
        reject,
        { enableHighAccuracy: true, timeout: 10000 }
      );
    });
  }

  distanceKm(a: MapLocation, b: MapLocation): number {
    const earthRadiusKm = 6371;
    const dLat = this.toRad(b.lat - a.lat);
    const dLng = this.toRad(b.lng - a.lng);
    const lat1 = this.toRad(a.lat);
    const lat2 = this.toRad(b.lat);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
    return earthRadiusKm * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  }

  private toRad(value: number): number {
    return value * Math.PI / 180;
  }

  private fallbackRoute(origin: MapLocation, destination: MapLocation): RouteInfo {
    const distance = this.distanceKm(origin, destination);
    return {
      distance_km: Number(distance.toFixed(2)),
      duration_minutes: Math.max(1, Math.round(distance * 1.2)),
      coordinates: [[origin.lat, origin.lng], [destination.lat, destination.lng]]
    };
  }

  private placeLabel(displayName?: string): string {
    return (displayName || '').split(',')[0]?.trim() || 'Localização';
  }

  private unwrap<T>(res: T | { data: T }): T {
    return res && typeof res === 'object' && 'data' in res ? (res as { data: T }).data : res as T;
  }
}
