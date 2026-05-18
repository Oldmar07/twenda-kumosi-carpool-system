import { Component, OnInit, OnDestroy, inject, signal, AfterViewInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { TranslateModule } from '@ngx-translate/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../environments/environment';
import { AuthService } from '../../core/services/auth.service';
import { TripService } from '../../core/services/trip.service';
import { Trip } from '../../core/models';
import { NavbarComponent } from '../../shared/components/navbar/navbar.component';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslateModule, NavbarComponent],
  styles: [`
    .home-page { background: var(--bg-base); min-height: 100vh; padding-top: var(--navbar-height); }
    :host ::ng-deep .navbar { left: 0 !important; }

    .hero {
      position: relative;
      min-height: calc(100vh - var(--navbar-height));
      display: flex;
      align-items: center;
      overflow: hidden;
      padding: clamp(48px, 6vw, 72px) var(--space-8);
      background:
        linear-gradient(105deg, rgba(0,0,0,.9) 0%, rgba(0,0,0,.68) 48%, rgba(0,0,0,.2) 100%),
        url('/assets/angola_ride_1.png') center/cover;
    }
    .hero::after {
      content: '';
      position: absolute;
      inset: 0;
      background: linear-gradient(180deg, transparent 75%, var(--bg-base) 100%);
      pointer-events: none;
    }
    .hero-content {
      position: relative;
      z-index: 1;
      width: 100%;
      max-width: 1180px;
      margin: 0 auto;
      display: grid;
      grid-template-columns: minmax(0, 1fr) 430px;
      gap: clamp(32px, 6vw, 72px);
      align-items: center;
    }
    .eyebrow {
      display: inline-flex;
      align-items: center;
      gap: var(--space-2);
      background: rgba(255, 213, 0, .16);
      border: 1px solid rgba(255, 213, 0, .34);
      border-radius: var(--radius-full);
      padding: 7px 14px;
      color: var(--brand-primary);
      font-size: .78rem;
      font-weight: 700;
      letter-spacing: .04em;
      text-transform: uppercase;
      margin-bottom: var(--space-5);
    }
    .hero h1 {
      color: white;
      font-size: clamp(2.5rem, 5vw, 4.8rem);
      line-height: 1.05;
      font-weight: 700;
      margin-bottom: var(--space-5);
    }
    .hero h1 span { color: var(--brand-primary); }
    .hero p {
      color: rgba(255,255,255,.72);
      font-size: 1.12rem;
      line-height: 1.8;
      max-width: 560px;
      margin-bottom: var(--space-8);
    }
    .hero-actions, .cta-actions { display: flex; gap: var(--space-4); flex-wrap: wrap; }

    .hero-search-card {
      background: rgba(9,9,10,.82);
      border: 1px solid rgba(255,255,255,.18);
      border-radius: 18px;
      padding: 28px;
      backdrop-filter: blur(20px);
      box-shadow: 0 24px 70px rgba(0,0,0,.35);
      width: 100%;
    }
    .hero-search-card h3 { color: white; font-size: 1.2rem; font-weight: 700; margin-bottom: var(--space-5); }
    .search-field { display: flex; flex-direction: column; gap: var(--space-2); margin-bottom: var(--space-5); }
    .field-label { font-size: .78rem; color: rgba(255,255,255,.58); font-weight: 700; text-transform: uppercase; letter-spacing: .05em; }
    .field-wrap { position: relative; }
    .field-wrap svg { position: absolute; left: 14px; top: 50%; transform: translateY(-50%); color: rgba(255,255,255,.46); }
    .field-input {
      width: 100%;
      background: rgba(255,255,255,.08);
      border: 1px solid rgba(255,255,255,.14);
      border-radius: 10px;
      color: white;
      min-height: 48px;
      padding: 13px 14px 13px 44px;
      outline: none;
      transition: border-color var(--transition-fast), background var(--transition-fast), box-shadow var(--transition-fast);
    }
    .field-input:hover { background: rgba(255,255,255,.105); }
    .field-input:focus { border-color: var(--brand-primary); background: rgba(255,255,255,.13); box-shadow: 0 0 0 3px rgba(255,213,0,.18); }
    .field-input::placeholder { color: rgba(255,255,255,.36); }
    .route-connector { display: flex; align-items: center; gap: var(--space-3); padding: 0 var(--space-5); margin-top: calc(var(--space-3) * -1); }
    .route-connector .line { flex: 1; height: 1px; background: rgba(255,255,255,.14); }
    .swap-btn {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      border: 1px solid rgba(255,213,0,.38);
      background: rgba(255,213,0,.18);
      color: var(--brand-primary);
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: transform var(--transition-fast), background var(--transition-fast);
    }
    .swap-btn:hover { transform: rotate(180deg); background: rgba(255,213,0,.28); }
    .search-meta { display: grid; grid-template-columns: 1fr 1fr; gap: var(--space-4); }

    .stats-bar { background: var(--bg-surface); border-bottom: 1px solid var(--border-default); padding: var(--space-5) var(--space-8); }
    .stats-inner { max-width: 1180px; margin: 0 auto; display: grid; grid-template-columns: repeat(4, 1fr); gap: var(--space-5); }
    .stat-item { text-align: center; }
    .stat-item .value { font-family: var(--font-display); font-size: 2rem; font-weight: 700; color: var(--text-primary); }
    .stat-item .label { color: var(--text-muted); font-size: .88rem; }

    .section-container { max-width: 1180px; margin: 0 auto; padding: clamp(42px, 6vw, 72px) var(--space-8); }
    .section-header { display: flex; align-items: flex-end; justify-content: space-between; gap: var(--space-4); margin-bottom: var(--space-6); }
    .section-tag { display: inline-block; background: rgba(255,213,0,.14); color: var(--brand-primary); border-radius: var(--radius-full); padding: 5px 11px; font-size: .75rem; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; margin-bottom: var(--space-2); }
    .section-header h2 { font-size: clamp(1.6rem, 3vw, 2.15rem); font-weight: 700; }
    .trips-grid, .drivers-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: var(--space-5); align-items: start; }
    .trip-card-home, .driver-card-home {
      display: block;
      background: var(--bg-card);
      border: 1px solid var(--border-default);
      border-radius: var(--radius-xl);
      padding: var(--space-5);
      text-decoration: none;
      transition: transform var(--transition-base), box-shadow var(--transition-base), border-color var(--transition-base);
    }
    .trip-card-home:hover, .driver-card-home:hover { transform: translateY(-3px); box-shadow: var(--shadow-lg); border-color: var(--border-strong); }
    .driver-row { display: flex; align-items: center; gap: var(--space-3); margin-bottom: var(--space-4); }
    .driver-meta { color: var(--text-muted); font-size: .82rem; display: flex; align-items: center; gap: 6px; }
    .route-section { position: relative; padding-left: 22px; margin-bottom: var(--space-4); }
    .route-section::before { content: ''; position: absolute; left: 6px; top: 14px; bottom: 14px; width: 2px; background: linear-gradient(to bottom, var(--brand-primary), var(--success)); }
    .loc { display: flex; align-items: flex-start; gap: var(--space-3); padding: 7px 0; }
    .dot { position: absolute; left: 0; width: 13px; height: 13px; border-radius: 50%; border: 2px solid var(--brand-primary); background: var(--bg-card); }
    .dot.dest { border-color: var(--success); background: var(--success); }
    .loc-text { color: var(--text-primary); font-weight: 500; line-height: 1.45; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
    .trip-footer { display: flex; align-items: center; justify-content: space-between; gap: var(--space-3); padding-top: var(--space-4); border-top: 1px solid var(--border-default); }
    .trip-meta { display: flex; flex-wrap: wrap; gap: var(--space-4); color: var(--text-muted); font-size: .86rem; }
    .trip-meta span { display: inline-flex; align-items: center; gap: 6px; }
    .trip-price { color: var(--brand-primary); font-family: var(--font-display); font-size: 1.25rem; font-weight: 700; }

    .map-section { background: var(--bg-surface); padding: clamp(42px, 6vw, 72px) var(--space-8); border-top: 1px solid var(--border-default); border-bottom: 1px solid var(--border-default); }
    .map-wrapper { max-width: 1180px; margin: 0 auto; }
    #home-map { height: 450px; border-radius: var(--radius-xl); border: 1px solid var(--border-default); box-shadow: var(--shadow-xl); overflow: hidden; }

    .driver-card-home { text-align: center; }
    .driver-avatar { width: 72px; height: 72px; border-radius: 50%; background: var(--brand-primary); color: #111; font-weight: 800; display: flex; align-items: center; justify-content: center; margin: 0 auto var(--space-4); position: relative; }
    .online-dot { position: absolute; right: 4px; bottom: 4px; width: 14px; height: 14px; border-radius: 50%; background: var(--success); border: 2px solid var(--bg-card); }
    .driver-name { color: var(--text-primary); font-weight: 700; }
    .driver-vehicle { color: var(--text-muted); font-size: .84rem; margin: 4px 0 var(--space-4); }
    .driver-stats { display: flex; justify-content: center; gap: var(--space-5); margin-bottom: var(--space-4); }
    .sv { color: var(--text-primary); font-weight: 700; }
    .sl { color: var(--text-muted); font-size: .75rem; }

    .cta-section {
      background:
        linear-gradient(95deg, rgba(0,0,0,.86), rgba(0,0,0,.48)),
        url('/assets/ride_share_1.png') center/cover;
      padding: 80px var(--space-8);
      text-align: center;
      border-top: 1px solid rgba(255,255,255,.08);
    }
    .cta-section h2 { color: white; font-size: clamp(1.8rem, 4vw, 2.7rem); font-weight: 700; margin-bottom: var(--space-4); }
    .cta-section p { color: rgba(255,255,255,.78); font-size: 1.1rem; margin-bottom: var(--space-8); }
    .cta-actions { justify-content: center; align-items: center; }
    .cta-actions .btn { width: auto; min-width: 190px; }
    .footer { background: var(--bg-sidebar); color: rgba(255,255,255,.58); padding: var(--space-8); text-align: center; font-size: .88rem; }
    .footer-logo { color: white; font-family: var(--font-display); font-size: 1.25rem; margin-bottom: var(--space-3); }
    .footer-logo span { color: var(--brand-primary); }

    @media (max-width: 900px) {
      .hero-content { grid-template-columns: 1fr; }
      .hero-search-card { max-width: 560px; }
    }
    @media (max-width: 700px) {
      .hero { min-height: auto; padding: 44px var(--space-5) 52px; align-items: flex-start; }
      .hero h1 { font-size: 2.35rem; }
      .hero p { font-size: 1rem; line-height: 1.65; margin-bottom: var(--space-6); }
      .hero-actions .btn { width: 100%; }
      .hero-search-card { padding: 20px; border-radius: 14px; }
      .stats-inner { grid-template-columns: repeat(2, 1fr); }
      .section-container, .map-section { padding-left: var(--space-5); padding-right: var(--space-5); }
      .search-meta { grid-template-columns: 1fr; }
      .section-header { align-items: flex-start; flex-direction: column; }
      .cta-section { padding: 56px var(--space-5); }
      .cta-section p { line-height: 1.6; }
      .cta-actions, .cta-actions .btn { width: 100%; }
      .footer { padding: var(--space-6) var(--space-5); }
    }
  `],
  template: `
    <div class="home-page">
      <app-navbar [noSidebar]="true" />

      <section class="hero">
        <div class="hero-content">
          <div>
            <div class="eyebrow">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M5 17h14M7 17l1-7h8l1 7M7 17v2M17 17v2M8 10l1.3-3.2A2 2 0 0111.15 5h1.7a2 2 0 011.85 1.24L16 10"/>
              </svg>
              {{ 'HOME.EYEBROW' | translate }}
            </div>
            <h1>{{ 'HOME.HERO_TITLE_1' | translate }}<br><span>{{ 'HOME.HERO_TITLE_2' | translate }}</span></h1>
            <p>{{ 'HOME.HERO_DESC' | translate }}</p>
            <div class="hero-actions">
              @if (auth.isAuthenticated()) {
                <a [routerLink]="auth.isDriver() ? '/driver/trips/create' : '/passenger/search'" class="btn btn--primary btn--lg">
                  {{ (auth.isDriver() ? 'HOME.CREATE_TRIP' : 'HOME.SEARCH_TRIP') | translate }}
                </a>
              } @else {
                <a routerLink="/auth/register" class="btn btn--primary btn--lg">{{ 'HOME.GET_STARTED' | translate }}</a>
                <a routerLink="/auth/login" class="btn btn--outline btn--lg" style="border-color:rgba(255,255,255,.35);color:white">
                  {{ 'HOME.HAVE_ACCOUNT' | translate }}
                </a>
              }
            </div>
          </div>

          <div class="hero-search-card">
            <h3>{{ 'HOME.FIND_RIDE' | translate }}</h3>
            <div class="search-field">
              <span class="field-label">{{ 'HOME.ORIGIN' | translate }}</span>
              <div class="field-wrap">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
                  <path d="M21 10c0 7-9 12-9 12s-9-5-9-12a9 9 0 0118 0z"/><circle cx="12" cy="10" r="3"/>
                </svg>
                <input class="field-input" [(ngModel)]="searchOrigin" [placeholder]="'HOME.ORIGIN_PLACEHOLDER' | translate" type="text">
              </div>
            </div>
            <div class="route-connector">
              <div class="line"></div>
              <button class="swap-btn" (click)="swapLocations()" [title]="'HOME.SWAP' | translate">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M7 16V4m0 0L3 8m4-4l4 4M17 8v12m0 0l4-4m-4 4l-4-4"/>
                </svg>
              </button>
              <div class="line"></div>
            </div>
            <div class="search-field">
              <span class="field-label">{{ 'HOME.DESTINATION' | translate }}</span>
              <div class="field-wrap">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
                  <circle cx="12" cy="12" r="10"/><path d="M12 8v8M8 12h8"/>
                </svg>
                <input class="field-input" [(ngModel)]="searchDestination" [placeholder]="'HOME.DESTINATION_PLACEHOLDER' | translate" type="text">
              </div>
            </div>
            <div class="search-meta">
              <div class="search-field">
                <span class="field-label">{{ 'HOME.DATE' | translate }}</span>
                <div class="field-wrap">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
                    <rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>
                  </svg>
                  <input class="field-input" [(ngModel)]="searchDate" type="date">
                </div>
              </div>
              <div class="search-field">
                <span class="field-label">{{ 'HOME.SEATS' | translate }}</span>
                <div class="field-wrap">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75">
                    <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/>
                  </svg>
                  <input class="field-input" [(ngModel)]="searchSeats" type="number" min="1" max="8" placeholder="1">
                </div>
              </div>
            </div>
            <a [routerLink]="auth.isAuthenticated() ? '/passenger/search' : '/auth/register'"
               [queryParams]="{origin: searchOrigin, destination: searchDestination, date: searchDate, seats: searchSeats}"
               class="btn btn--primary btn--full btn--lg">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
              </svg>
              {{ 'HOME.SEARCH_TRIPS' | translate }}
            </a>
          </div>
        </div>
      </section>

      <div class="stats-bar">
        <div class="stats-inner">
          @for (stat of systemStats; track stat.label) {
            <div class="stat-item">
              <div class="value">{{ stat.value }}</div>
              <div class="label">{{ stat.label | translate }}</div>
            </div>
          }
        </div>
      </div>

      <div class="section-container">
        <div class="section-header">
          <div>
            <div class="section-tag">{{ 'HOME.FEATURED' | translate }}</div>
            <h2>{{ 'HOME.POPULAR_TRIPS' | translate }}</h2>
          </div>
          <a routerLink="/passenger/search" class="btn btn--ghost btn--sm" style="color:var(--brand-primary)">{{ 'HOME.VIEW_ALL' | translate }}</a>
        </div>
        @if (loadingTrips()) {
          <div class="trips-grid">
            @for (i of [1,2,3]; track i) {
              <div class="skeleton skeleton--rounded" style="height:220px"></div>
            }
          </div>
        } @else {
          <div class="trips-grid stagger">
            @for (trip of popularTrips(); track trip.id) {
              <a class="trip-card-home" [routerLink]="['/trips', trip.uuid || trip.id]">
                <div class="driver-row">
                  <div class="avatar avatar--md">{{ getInitials(trip.driver?.name) }}</div>
                  <div>
                    <div style="font-weight:600;font-size:.94rem;color:var(--text-primary)">{{ trip.driver?.name }}</div>
                    <div class="driver-meta">{{ 'HOME.RATING' | translate }} {{ trip.driver?.rating?.toFixed(1) || '5.0' }} · {{ trip.driver?.vehicle?.make }} {{ trip.driver?.vehicle?.model }}</div>
                  </div>
                  <span class="badge" [class]="homeTripBadgeClass(trip)" style="margin-left:auto">{{ homeTripStatusLabel(trip) }}</span>
                </div>
                <div class="route-section">
                  <div class="loc"><div class="dot"></div><span class="loc-text">{{ trip.origin }}</span></div>
                  <div class="loc"><div class="dot dest"></div><span class="loc-text">{{ trip.destination }}</span></div>
                </div>
                <div class="trip-footer">
                  <div class="trip-meta">
                    <span>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
                      {{ formatTime(trip.departure_time) }}
                    </span>
                    <span>
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 00-8 0v2"/><circle cx="12" cy="7" r="4"/></svg>
                      {{ trip.seats_available }} {{ 'HOME.SEATS_AVAILABLE' | translate }}
                    </span>
                  </div>
                  <div class="trip-price">{{ trip.price | number:'1.0-0' }} Kz</div>
                </div>
              </a>
            }
          </div>
        }
      </div>

      <section class="map-section">
        <div class="map-wrapper">
          <div style="margin-bottom:var(--space-8)">
            <div class="section-tag">{{ 'HOME.COVERAGE' | translate }}</div>
            <h2 style="font-size:clamp(1.5rem,3vw,2rem);font-weight:700">{{ 'HOME.REAL_TIME_TRIPS' | translate }}</h2>
            <p style="color:var(--text-muted);margin-top:var(--space-2)">{{ 'HOME.MAP_DESC' | translate }}</p>
          </div>
          <div id="home-map"></div>
        </div>
      </section>

      <div class="section-container">
        <div class="section-header">
          <div>
            <div class="section-tag">{{ 'HOME.COMMUNITY' | translate }}</div>
            <h2>{{ 'HOME.TOP_DRIVERS' | translate }}</h2>
          </div>
        </div>
        <div class="drivers-grid stagger">
          @for (driver of featuredDrivers; track driver.name) {
            <a class="driver-card-home" [routerLink]="['/profiles', driver.id]">
              <div class="driver-avatar">{{ driver.initials }}<div class="online-dot"></div></div>
              <div class="driver-name">{{ driver.name }}</div>
              <div class="driver-vehicle">{{ driver.vehicle }}</div>
              <div class="driver-stats">
                <div class="driver-stat"><div class="sv">{{ driver.rating }}</div><div class="sl">{{ 'HOME.RATING' | translate }}</div></div>
                <div class="driver-stat"><div class="sv">{{ driver.trips }}</div><div class="sl">{{ 'HOME.TRIPS' | translate }}</div></div>
                <div class="driver-stat"><div class="sv">{{ driver.years }}</div><div class="sl">{{ 'HOME.YEARS' | translate }}</div></div>
              </div>
              <span class="btn btn--outline btn--sm btn--full">{{ 'HOME.VIEW_PROFILE' | translate }}</span>
            </a>
          }
        </div>
      </div>

      <section class="cta-section">
        <h2>{{ 'HOME.CTA_TITLE' | translate }}</h2>
        <p>{{ 'HOME.CTA_DESC' | translate }}</p>
        <div class="cta-actions">
          <a routerLink="/auth/register" class="btn btn--full btn--lg" style="background:white;color:var(--brand-primary);font-weight:700">
            {{ 'HOME.I_AM_DRIVER' | translate }}
          </a>
          <a routerLink="/auth/register" class="btn btn--lg" style="background:rgba(255,255,255,.15);color:white;border:1px solid rgba(255,255,255,.3)">
            {{ 'HOME.I_AM_PASSENGER' | translate }}
          </a>
        </div>
      </section>

      <footer class="footer">
        <div class="footer-logo">Twenda <span>Kumosi</span></div>
        <p>{{ 'HOME.FOOTER' | translate }}</p>
      </footer>
    </div>
  `
})
export class HomeComponent implements OnInit, AfterViewInit, OnDestroy {
  auth = inject(AuthService);
  private tripService = inject(TripService);
  private http = inject(HttpClient);

  searchOrigin = '';
  searchDestination = '';
  searchDate = '';
  searchSeats = 1;

  popularTrips = signal<Trip[]>([]);
  loadingTrips = signal(true);

  private map: any;
  private mapLayer: any;
  private refreshTimer?: ReturnType<typeof setInterval>;

  systemStats = [
    { value: '0', label: 'HOME.STATS.USERS' },
    { value: '0', label: 'HOME.STATS.TRIPS' },
    { value: '0.0', label: 'HOME.STATS.RATING' },
    { value: '0', label: 'HOME.STATS.PROVINCES' }
  ];

  featuredDrivers: any[] = [];

  ngOnInit(): void {
    this.loadHomeData(true);
    this.refreshTimer = setInterval(() => this.loadHomeData(false), 30000);
  }

  ngAfterViewInit(): void {
    setTimeout(() => this.initMap(), 100);
  }

  ngOnDestroy(): void {
    if (this.refreshTimer) clearInterval(this.refreshTimer);
    if (this.map) { this.map.remove(); this.map = null; }
  }

  private loadHomeData(showLoading: boolean): void {
    if (showLoading) this.loadingTrips.set(true);
    this.http.get<{ data: any }>(`${environment.apiUrl}/home`, { params: { t: String(Date.now()) } }).subscribe({
      next: (res) => {
        const data = res.data || {};
        this.popularTrips.set((data.popular_trips || []).map((trip: any) => this.normalizeHomeTrip(trip)));
        this.featuredDrivers = (data.featured_drivers || []).map((driver: any) => this.normalizeHomeDriver(driver));
        this.updateSystemStats(data.stats);
        this.loadingTrips.set(false);
        this.renderMapMarkers();
      },
      error: () => {
        this.tripService.getPopularTrips().subscribe({
          next: (trips) => { this.popularTrips.set(trips); this.loadingTrips.set(false); this.renderMapMarkers(); },
          error: () => { this.popularTrips.set([]); this.loadingTrips.set(false); }
        });
        this.featuredDrivers = [];
      }
    });
  }

  initMap(): void {
    const L = (window as any).L;
    if (!L) return;

    this.map = L.map('home-map', { zoomControl: true, scrollWheelZoom: false }).setView([-8.836, 13.234], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: 'OpenStreetMap',
      maxZoom: 19
    }).addTo(this.map);

    this.renderMapMarkers();
  }

  private renderMapMarkers(): void {
    const L = (window as any).L;
    if (!L || !this.map) return;
    if (this.mapLayer) {
      this.map.removeLayer(this.mapLayer);
    }
    this.mapLayer = L.layerGroup().addTo(this.map);

    const locations = this.popularTrips()
      .filter(trip => trip.origin_lat && trip.origin_lng)
      .map(trip => ({ lat: Number(trip.origin_lat), lng: Number(trip.origin_lng), label: trip.origin }));

    const icon = L.divIcon({
      html: '<div style="background:var(--brand-primary,#FFD500);width:14px;height:14px;border-radius:50%;border:3px solid white;box-shadow:0 2px 8px rgba(0,0,0,.3)"></div>',
      iconSize: [14, 14],
      className: ''
    });

    locations.forEach(loc => {
      L.marker([loc.lat, loc.lng], { icon }).addTo(this.mapLayer).bindPopup(`<strong>${loc.label}</strong>`);
    });

    if (locations.length > 1) {
      L.polyline(locations.map(l => [l.lat, l.lng]), { color: '#FFD500', weight: 3, opacity: .8, dashArray: '8 4' }).addTo(this.mapLayer);
    }
  }

  swapLocations(): void {
    const tmp = this.searchOrigin;
    this.searchOrigin = this.searchDestination;
    this.searchDestination = tmp;
  }

  getInitials(name?: string): string {
    if (!name) return '?';
    return name.split(' ').slice(0, 2).map(n => n[0]).join('').toUpperCase();
  }

  formatTime(dt?: string): string {
    if (!dt) return '--:--';
    return new Date(dt).toLocaleTimeString('pt-AO', { hour: '2-digit', minute: '2-digit' });
  }

  homeTripStatusLabel(trip: Trip): string {
    if (trip.status === 'completed') return 'Concluida';
    if (trip.status === 'cancelled') return 'Cancelada';
    if (this.isPastTrip(trip)) return 'Data expirada';
    return 'Disponivel';
  }

  homeTripBadgeClass(trip: Trip): string {
    if (trip.status === 'completed') return 'badge--neutral';
    if (trip.status === 'cancelled') return 'badge--error';
    if (this.isPastTrip(trip)) return 'badge--warning';
    return 'badge--success';
  }

  private normalizeHomeTrip(raw: any): Trip {
    const departure = raw.departure_time?.includes('T')
      ? raw.departure_time
      : `${raw.departure_date || ''}T${raw.departure_time || '00:00:00'}`;

    return {
      ...raw,
      origin: raw.origin_address || raw.origin_city || '',
      destination: raw.dest_address || raw.dest_city || '',
      departure_time: departure,
      seats_available: Number(raw.available_seats || 0),
      seats_total: Number(raw.total_seats || raw.available_seats || 0),
      price: Number(raw.price_per_seat || 0),
      origin_lat: raw.origin_lat !== null && raw.origin_lat !== undefined ? Number(raw.origin_lat) : undefined,
      origin_lng: raw.origin_lng !== null && raw.origin_lng !== undefined ? Number(raw.origin_lng) : undefined,
      status: raw.status,
      driver: {
        id: Number(raw.driver_id || 0),
        uuid: raw.driver_uuid,
        name: raw.driver_name || 'Motorista',
        email: '',
        role: 'driver',
        avatar: raw.driver_avatar,
        rating: Number(raw.driver_rating || 0),
        vehicle: raw.car_model ? {
          id: 0,
          make: '',
          model: raw.car_model,
          plate: raw.car_plate || '',
          color: raw.car_color || ''
        } : undefined
      }
    } as Trip;
  }

  private isPastTrip(trip: Trip): boolean {
    if (trip.status === 'completed' || trip.status === 'cancelled') return false;
    const departure = new Date(trip.departure_time || '');
    return !Number.isNaN(departure.getTime()) && departure.getTime() < Date.now();
  }

  private normalizeHomeDriver(raw: any): any {
    return {
      id: raw.uuid || raw.id,
      initials: this.getInitials(raw.name),
      name: raw.name || 'Motorista',
      vehicle: raw.car_model || 'Viatura por definir',
      rating: Number(raw.average_rating || 0).toFixed(1),
      trips: Number(raw.published_trips || raw.total_trips || 0),
      years: Number(raw.years_on_platform || 0)
    };
  }

  private updateSystemStats(stats?: any): void {
    if (!stats) return;
    this.systemStats = [
      { value: Number(stats.users || 0).toLocaleString('pt-AO'), label: 'HOME.STATS.USERS' },
      { value: Number(stats.trips || 0).toLocaleString('pt-AO'), label: 'HOME.STATS.TRIPS' },
      { value: Number(stats.rating || 0).toLocaleString('pt-AO', { minimumFractionDigits: 1, maximumFractionDigits: 1 }), label: 'HOME.STATS.RATING' },
      { value: Number(stats.provinces || 0).toLocaleString('pt-AO'), label: 'HOME.STATS.PROVINCES' }
    ];
  }
}
