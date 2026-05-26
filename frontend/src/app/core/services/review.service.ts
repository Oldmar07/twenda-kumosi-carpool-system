import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Review, DriverEarnings, PaginatedResponse } from '../models';

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly API = environment.apiUrl;

  constructor(private http: HttpClient) {}

  createRating(data: { trip_uuid: string; rated_uuid: string; score: number; comment?: string }): Observable<{ uuid: string; score: number; comment?: string; type: string }> {
    return this.http.post<{ data: { uuid: string; score: number; comment?: string; type: string } } | { uuid: string; score: number; comment?: string; type: string }>(`${this.API}/ratings`, data).pipe(
      map(res => this.unwrap(res))
    );
  }

  createReview(data: { reviewed_id: number; trip_id: number; rating: number; comment?: string }): Observable<Review> {
    return this.http.post<Review>(`${this.API}/reviews`, data);
  }

  getUserRatings(userUuid: string): Observable<PaginatedResponse<Review>> {
    return this.http.get<PaginatedResponse<any>>(`${this.API}/ratings/${encodeURIComponent(userUuid)}`).pipe(
      map(res => ({
        ...res,
        data: res.data.map(item => ({
          id: item.id || item.uuid,
          uuid: item.uuid,
          reviewer_id: item.rater_id || 0,
          reviewer: {
            id: item.rater_id || 0,
            name: item.rater_name || 'Passageiro',
            email: '',
            role: 'passenger',
            avatar: item.rater_avatar
          },
          reviewed_id: item.rated_id || 0,
          trip_id: item.trip_id || 0,
          rating: Number(item.score || item.rating || 0),
          comment: item.comment || '',
          created_at: item.created_at
        } as Review))
      }))
    );
  }

  getMyReviews(): Observable<PaginatedResponse<Review>> {
    return this.http.get<PaginatedResponse<Review>>(`${this.API}/reviews/mine`);
  }

  getDriverReviews(driverId: number): Observable<PaginatedResponse<Review>> {
    return this.http.get<PaginatedResponse<Review>>(`${this.API}/drivers/${driverId}/reviews`);
  }

  getDriverEarnings(): Observable<DriverEarnings> {
    return this.http.get<{ data: DriverEarnings } | DriverEarnings>(`${this.API}/driver/earnings`).pipe(
      map(res => this.unwrap(res))
    );
  }

  private unwrap<T>(res: T | { data: T }): T {
    return res && typeof res === 'object' && 'data' in res ? (res as { data: T }).data : res as T;
  }
}
