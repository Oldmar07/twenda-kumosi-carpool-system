import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Review, DriverEarnings, PaginatedResponse } from '../models';

@Injectable({ providedIn: 'root' })
export class ReviewService {
  private readonly API = environment.apiUrl;

  constructor(private http: HttpClient) {}

  createReview(data: { reviewed_id: number; trip_id: number; rating: number; comment?: string }): Observable<Review> {
    return this.http.post<Review>(`${this.API}/reviews`, data);
  }

  getMyReviews(): Observable<PaginatedResponse<Review>> {
    return this.http.get<PaginatedResponse<Review>>(`${this.API}/reviews/mine`);
  }

  getDriverReviews(driverId: number): Observable<PaginatedResponse<Review>> {
    return this.http.get<PaginatedResponse<Review>>(`${this.API}/drivers/${driverId}/reviews`);
  }

  getDriverEarnings(): Observable<DriverEarnings> {
    return this.http.get<DriverEarnings>(`${this.API}/driver/earnings`);
  }
}
