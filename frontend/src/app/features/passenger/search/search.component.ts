import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MapLocation, Trip } from '../../../core/models';
import { GeoService } from '../../../core/services/geo.service';
import { ThemeService } from '../../../core/services/theme.service';
import { ToastService } from '../../../core/services/toast.service';
import { TripService } from '../../../core/services/trip.service';
import { NavbarComponent } from '../../../shared/components/navbar/navbar.component';
import { SidebarComponent } from '../../../shared/components/sidebar/sidebar.component';

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, NavbarComponent, SidebarComponent],
  template: `
    <div class="page-layout">
      <app-sidebar />
      <app-navbar [collapsed]="theme.sidebarCollapsed()" pageTitle="Pesquisar viagens" />

      <main class="page-content" [class.page-content--sidebar-collapsed]="theme.sidebarCollapsed()">
        <div class="page-inner">
          <section class="passenger-hero">
            <div>
              <span class="badge badge--primary">Busca inteligente</span>
              <h1>Encontre uma carona confortável em segundos</h1>
              <p>Compare motoristas, preço, horário e lugares disponíveis com dados reais da plataforma.</p>
            </div>
            <div class="hero-metrics">
              <div><strong>{{ filteredTrips().length }}</strong><span>opções</span></div>
              <div><strong>{{ bestPrice() | number:'1.0-0' }}</strong><span>Kz melhor preço</span></div>
              <div><strong>{{ avgRating() }}</strong><span>avaliação média</span></div>
            </div>
          </section>

          <section class="search-panel glass-card">
            <div class="form-group location-field">
              <label class="form-label">Origem</label>
              <div class="location-input-row">
                <input class="form-input" [(ngModel)]="origin" placeholder="Ex: Luanda Centro" (input)="searchLocation('origin')" (focus)="activeField.set('origin')">
                <button type="button" class="btn btn--secondary btn--icon" title="Usar localização atual" (click)="locateMe(true)">⌖</button>
              </div>
              @if (activeField() === 'origin' && originSuggestions().length) {
                <div class="suggestions">
                  @for (place of originSuggestions(); track place.label + place.lat + place.lng) {
                    <button type="button" class="suggestion" (click)="selectLocation('origin', place)">
                      <strong>{{ place.label }}</strong><span>{{ place.address }}</span>
                    </button>
                  }
                </div>
              }
            </div>
            <div class="form-group location-field">
              <label class="form-label">Destino</label>
              <input class="form-input" [(ngModel)]="destination" placeholder="Ex: Viana" (input)="searchLocation('destination')" (focus)="activeField.set('destination')">
              @if (activeField() === 'destination' && destinationSuggestions().length) {
                <div class="suggestions">
                  @for (place of destinationSuggestions(); track place.label + place.lat + place.lng) {
                    <button type="button" class="suggestion" (click)="selectLocation('destination', place)">
                      <strong>{{ place.label }}</strong><span>{{ place.address }}</span>
                    </button>
                  }
                </div>
              }
            </div>
            <div class="form-group">
              <label class="form-label">Data</label>
              <input class="form-input" [(ngModel)]="date" type="date">
            </div>
            <div class="form-group">
              <label class="form-label">Preço máximo</label>
              <input class="form-input" [(ngModel)]="maxPrice" type="number" placeholder="Kz">
            </div>
            <button class="btn btn--primary search-button" (click)="searchTrips()">Pesquisar</button>
          </section>

          <div class="result-grid">
            <section>
              <div class="section__header">
                <div>
                  <h2 class="section__title">Resultados disponíveis</h2>
                  <p class="text-muted">Filtros em tempo real para escolher a melhor rota.</p>
                </div>
                <span class="badge badge--neutral">{{ filteredTrips().length }} viagens</span>
              </div>

              <div class="advanced-filters">
                <label class="custom-checkbox"><input type="checkbox" [(ngModel)]="onlyAvailable"><span>Somente com lugares</span></label>
                <div class="filter-control"><span>Lugares</span><input class="form-input" [(ngModel)]="minSeats" min="1" max="8" type="number"></div>
                <div class="filter-control"><span>Distância máx.</span><input class="form-input" [(ngModel)]="maxDistanceKm" min="1" type="number" placeholder="km"></div>
                <select class="form-select" [(ngModel)]="selectedSort">
                  <option value="departure_time">Mais cedo</option>
                  <option value="price">Menor preço</option>
                  <option value="rating">Melhor avaliação</option>
                </select>
              </div>

              @if (loading()) {
                <div class="cards-grid">
                  @for (i of [1,2,3]; track i) { <div class="skeleton skeleton--rounded" style="height:240px"></div> }
                </div>
              } @else if (filteredTrips().length === 0) {
                <div class="empty-state card">
                  <div class="empty-state__icon">TK</div>
                  <div class="empty-state__title">Nenhuma viagem encontrada</div>
                  <div class="empty-state__message">Ajuste origem, destino ou filtros. A página não mostra dados inventados.</div>
                </div>
              } @else {
                <div class="cards-grid">
                  @for (trip of filteredTrips(); track trip.id) {
                    <article class="trip-card" (mouseenter)="drawTrip(trip)">
                      <div class="trip-topline">
                        <div class="driver-mini">
                          <div class="avatar avatar--sm">{{ initials(trip.driver?.name || 'Motorista') }}</div>
                          <div><strong>{{ trip.driver?.name || 'Motorista verificado' }}</strong><span>{{ trip.driver?.rating || 0 }} estrela</span></div>
                        </div>
                        <span class="badge badge--success">Disponível</span>
                      </div>
                      <div class="trip-card__route">
                        <div class="trip-card__point"><span class="point-dot"></span><strong>{{ trip.origin }}</strong></div>
                        <div class="trip-card__point"><span class="point-dot destination"></span><strong>{{ trip.destination }}</strong></div>
                      </div>
                      <div class="trip-card__meta">
                        <span>{{ trip.departure_time | date:'dd/MM HH:mm' }}</span>
                        <span>{{ estimateDistance(trip) }} km</span>
                        <span>{{ trip.seats_available }} lugares</span>
                        @if (distanceFromUser(trip) !== null) { <span>{{ distanceFromUser(trip) }} km até à partida</span> }
                        <span class="ml-auto font-bold text-primary-color">{{ trip.price | number:'1.0-0' }} Kz</span>
                      </div>
                      <div class="trip-actions-row">
                        <a class="btn btn--secondary btn--full" [routerLink]="['/trips', trip.uuid || trip.id]">Detalhes</a>
                        <button class="btn btn--primary btn--full" type="button" (click)="$event.stopPropagation(); book(trip)">Reservar</button>
                      </div>
                    </article>
                  }
                </div>
              }
            </section>

            <aside class="card overflow-hidden map-card">
              <div class="map-header">
                <div><strong>Mapa da rota</strong><span>OpenStreetMap + Leaflet</span></div>
                <button class="btn btn--secondary btn--sm" (click)="locateMe()">Usar localização</button>
              </div>
              <div id="passenger-map"></div>
              <div class="map-footer"><span>{{ mapStatus() }}</span><span>{{ selectedTripLabel() }}</span></div>
            </aside>
          </div>
        </div>
      </main>
    </div>
  `,
  styles: [`
    .passenger-hero { display:flex; justify-content:space-between; gap:var(--space-8); padding:var(--space-8); margin-bottom:var(--space-6); border-radius:var(--radius-xl); background:linear-gradient(135deg, var(--bg-surface), rgba(255,213,0,.12)); border:1px solid var(--border-default); }
    .passenger-hero h1 { max-width:680px; margin:var(--space-3) 0; font-size:clamp(1.8rem, 4vw, 3rem); }
    .hero-metrics { display:grid; grid-template-columns:repeat(3, minmax(100px, 1fr)); gap:var(--space-3); align-self:end; }
    .hero-metrics div { padding:var(--space-4); border-radius:var(--radius-lg); background:var(--bg-glass); border:1px solid var(--border-glass); text-align:center; }
    .hero-metrics strong { display:block; font-family:var(--font-display); font-size:1.6rem; color:var(--brand-primary); }
    .hero-metrics span { color:var(--text-muted); font-size:.8rem; }
    .search-panel { display:grid; grid-template-columns:repeat(5,1fr); gap:var(--space-3); padding:var(--space-5); margin-bottom:var(--space-8); position:sticky; top:calc(var(--navbar-height) + 12px); z-index:20; }
    .search-button { align-self:end; min-height:46px; }
    .location-field { position:relative; }
    .location-input-row { display:grid; grid-template-columns:1fr 46px; gap:var(--space-2); }
    .btn--icon { padding:0; min-height:46px; font-size:1.15rem; }
    .suggestions { position:absolute; top:calc(100% + 6px); left:0; right:0; z-index:45; background:var(--bg-card); border:1px solid var(--border-default); border-radius:var(--radius-md); box-shadow:var(--shadow-lg); overflow:hidden; max-height:260px; overflow-y:auto; }
    .suggestion { display:grid; gap:2px; width:100%; border:0; background:transparent; color:var(--text-primary); padding:var(--space-3); text-align:left; cursor:pointer; }
    .suggestion:hover { background:var(--bg-input); }
    .suggestion span { color:var(--text-muted); font-size:.78rem; }
    .result-grid { display:grid; grid-template-columns:minmax(0, 1.15fr) minmax(340px, .85fr); gap:var(--space-6); align-items:start; }
    .advanced-filters { display:flex; align-items:center; gap:var(--space-3); flex-wrap:wrap; margin-bottom:var(--space-5); }
    .filter-control { display:flex; align-items:center; gap:var(--space-2); color:var(--text-secondary); font-size:.875rem; }
    .filter-control input { width:86px; }
    .trip-card { display:flex; flex-direction:column; min-height:360px; }
    .trip-topline { display:flex; justify-content:space-between; align-items:center; gap:var(--space-3); margin-bottom:var(--space-5); }
    .trip-card__route { flex:1; }
    .trip-card__meta { flex-wrap:wrap; gap:var(--space-3); }
    .trip-actions-row { display:grid; grid-template-columns:1fr 1fr; gap:var(--space-3); margin-top:var(--space-4); padding-top:var(--space-4); border-top:1px solid var(--border-default); }
    .driver-mini { display:flex; align-items:center; gap:var(--space-3); min-width:0; }
    .driver-mini strong { display:block; color:var(--text-primary); line-height:1.2; }
    .driver-mini span { color:var(--text-muted); font-size:.8rem; }
    .map-card { position:sticky; top:calc(var(--navbar-height) + 100px); }
    .map-header, .map-footer { display:flex; justify-content:space-between; align-items:center; gap:var(--space-3); padding:var(--space-4) var(--space-5); border-bottom:1px solid var(--border-default); }
    .map-header strong { display:block; }
    .map-header span, .map-footer { color:var(--text-muted); font-size:.82rem; }
    .map-footer { border-bottom:0; border-top:1px solid var(--border-default); }
    #passenger-map { height:520px; background:var(--bg-input); }
    @media (max-width:1100px) { .passenger-hero { flex-direction:column; } .search-panel,.result-grid { grid-template-columns:1fr; position:static; } .map-card { position:static; } }
    @media (max-width:640px) { .hero-metrics { grid-template-columns:1fr; } .passenger-hero, .search-panel { padding:var(--space-5); } }
  `]
})
export class SearchComponent implements OnInit, AfterViewInit, OnDestroy {
  theme = inject(ThemeService);
  private tripsApi = inject(TripService);
  private toast = inject(ToastService);
  private route = inject(ActivatedRoute);
  private geo = inject(GeoService);

  trips = signal<Trip[]>([]);
  loading = signal(false);
  activeField = signal<'origin' | 'destination' | null>(null);
  originSuggestions = signal<MapLocation[]>([]);
  destinationSuggestions = signal<MapLocation[]>([]);
  mapStatus = signal('Sem rota selecionada');
  selectedTripLabel = signal('Passe sobre uma viagem');

  selectedSort = 'departure_time';
  onlyAvailable = true;
  minSeats = 1;
  maxDistanceKm?: number;
  origin = '';
  destination = '';
  date = '';
  maxPrice?: number;
  userLocation: MapLocation | null = null;

  private map: any;
  private routeLayer: any;
  private markers: any[] = [];
  private timers: Record<'origin' | 'destination', any> = { origin: null, destination: null };

  filteredTrips(): Trip[] {
    const list = this.trips()
      .filter(trip => !this.onlyAvailable || trip.seats_available > 0)
      .filter(trip => trip.seats_available >= this.minSeats)
      .filter(trip => !this.maxDistanceKm || this.estimateDistance(trip) <= this.maxDistanceKm!);

    return [...list].sort((a, b) => {
      if (this.selectedSort === 'price') return a.price - b.price;
      if (this.selectedSort === 'rating') return (b.driver?.rating || 0) - (a.driver?.rating || 0);
      return new Date(a.departure_time).getTime() - new Date(b.departure_time).getTime();
    });
  }

  ngOnInit(): void {
    const q = this.route.snapshot.queryParamMap;
    this.origin = q.get('origin') || '';
    this.destination = q.get('destination') || '';
    this.date = q.get('date') || '';
    this.searchTrips();
  }

  ngAfterViewInit(): void { setTimeout(() => this.initMap(), 100); }
  ngOnDestroy(): void {
    Object.values(this.timers).forEach(timer => timer && clearTimeout(timer));
    if (this.map) this.map.remove();
  }

  searchTrips(): void {
    this.loading.set(true);
    this.tripsApi.searchTrips({
      origin: this.origin,
      destination: this.destination,
      date: this.date,
      max_price: this.maxPrice,
      seats: this.minSeats,
      sort_by: this.selectedSort as any,
      per_page: 20
    }).subscribe({
      next: res => {
        this.trips.set(res.data);
        this.loading.set(false);
        this.drawMap();
      },
      error: () => {
        this.trips.set([]);
        this.loading.set(false);
        this.drawMap();
        this.toast.error('Erro na pesquisa', 'Não foi possível carregar viagens reais da API.');
      }
    });
  }

  searchLocation(field: 'origin' | 'destination'): void {
    this.activeField.set(field);
    const query = field === 'origin' ? this.origin : this.destination;
    if (this.timers[field]) clearTimeout(this.timers[field]);
    this.timers[field] = setTimeout(() => {
      this.geo.searchLocations(query).subscribe(results => {
        const values = field === 'origin'
          ? [{ lat: 0, lng: 0, label: 'Minha localização atual', address: 'Detectar pelo navegador' }, ...results]
          : results;
        field === 'origin' ? this.originSuggestions.set(values) : this.destinationSuggestions.set(values);
      });
    }, 350);
  }

  selectLocation(field: 'origin' | 'destination', place: MapLocation): void {
    if (place.label === 'Minha localização atual' && place.lat === 0 && place.lng === 0) {
      this.locateMe(true);
      return;
    }
    if (field === 'origin') {
      this.origin = place.address || place.label || '';
      this.originSuggestions.set([]);
    } else {
      this.destination = place.address || place.label || '';
      this.destinationSuggestions.set([]);
    }
    this.activeField.set(null);
  }

  book(trip: Trip): void {
    this.tripsApi.bookTrip(trip.id, 1).subscribe({
      next: () => this.toast.success('Reserva criada', 'Aguarde confirmação do motorista.'),
      error: err => this.toast.error('Reserva não criada', err.error?.message || 'A API recusou o pedido.')
    });
  }

  drawTrip(trip: Trip): void {
    const L = (window as any).L;
    if (!L || !this.map) return;
    const origin = this.tripOrigin(trip);
    const destination = this.tripDestination(trip);
    if (!origin || !destination) {
      this.mapStatus.set('Esta viagem não tem coordenadas');
      return;
    }
    this.clearMap();
    const originIcon = L.divIcon({ html: '<div class="map-pin map-pin--origin"></div>', iconSize: [20, 20], className: '' });
    const destIcon = L.divIcon({ html: '<div class="map-pin map-pin--dest"></div>', iconSize: [20, 20], className: '' });
    this.markers.push(L.marker([origin.lat, origin.lng], { icon: originIcon }).addTo(this.map).bindPopup(trip.origin));
    this.markers.push(L.marker([destination.lat, destination.lng], { icon: destIcon }).addTo(this.map).bindPopup(trip.destination));
    this.routeLayer = L.polyline([[origin.lat, origin.lng], [destination.lat, destination.lng]], { color: '#FFD500', weight: 4, opacity: .85 }).addTo(this.map);
    this.map.fitBounds(L.latLngBounds([[origin.lat, origin.lng], [destination.lat, destination.lng]]), { padding: [34, 34] });
    this.mapStatus.set(`${this.estimateDistance(trip)} km estimados`);
    this.selectedTripLabel.set(`${trip.origin} -> ${trip.destination}`);
  }

  locateMe(setOrigin = false): void {
    this.geo.currentPosition().then(position => {
      this.userLocation = position;
      if (setOrigin) {
        this.geo.reverseGeocode(position.lat, position.lng).subscribe(place => {
          this.origin = place?.address || 'Minha localização atual';
          this.originSuggestions.set([]);
          this.activeField.set(null);
          this.searchTrips();
        });
      }
      const L = (window as any).L;
      if (L && this.map) {
        const icon = L.divIcon({ html: '<div class="map-pin map-pin--user"></div>', iconSize: [20, 20], className: '' });
        this.markers.push(L.marker([position.lat, position.lng], { icon }).addTo(this.map).bindPopup('Você está aqui').openPopup());
        this.map.setView([position.lat, position.lng], 13);
      }
    }).catch(() => this.toast.error('Sem permissão', 'Não foi possível obter a sua localização.'));
  }

  bestPrice(): number {
    const prices = this.filteredTrips().map(trip => trip.price);
    return prices.length ? Math.min(...prices) : 0;
  }

  avgRating(): string {
    const ratings = this.filteredTrips().map(trip => trip.driver?.rating || 0).filter(Boolean);
    return ratings.length ? (ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length).toFixed(1) : '0.0';
  }

  initials(name: string): string {
    return name.split(' ').slice(0, 2).map(part => part[0]).join('').toUpperCase();
  }

  estimateDistance(trip: Trip): number {
    const origin = this.tripOrigin(trip);
    const destination = this.tripDestination(trip);
    if (trip.distance_km) return Number(trip.distance_km);
    if (origin && destination) return Number(this.geo.distanceKm(origin, destination).toFixed(1));
    return 0;
  }

  distanceFromUser(trip: Trip): number | null {
    const origin = this.tripOrigin(trip);
    if (!this.userLocation || !origin) return null;
    return Number(this.geo.distanceKm(this.userLocation, origin).toFixed(1));
  }

  private initMap(): void {
    const L = (window as any).L;
    if (!L) return;
    this.map = L.map('passenger-map').setView([-8.836, 13.234], 11);
    const url = this.theme.isDark()
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    L.tileLayer(url, { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(this.map);
    this.drawMap();
  }

  private drawMap(): void {
    const first = this.filteredTrips().find(trip => this.tripOrigin(trip) && this.tripDestination(trip));
    if (first) this.drawTrip(first);
    else this.clearMap();
  }

  private clearMap(): void {
    this.markers.forEach(marker => marker.remove());
    this.markers = [];
    if (this.routeLayer) {
      this.routeLayer.remove();
      this.routeLayer = null;
    }
  }

  private tripOrigin(trip: Trip): MapLocation | null {
    return trip.origin_lat && trip.origin_lng ? { lat: Number(trip.origin_lat), lng: Number(trip.origin_lng), label: trip.origin } : null;
  }

  private tripDestination(trip: Trip): MapLocation | null {
    const lat = trip.destination_lat ?? trip.dest_lat;
    const lng = trip.destination_lng ?? trip.dest_lng;
    return lat && lng ? { lat: Number(lat), lng: Number(lng), label: trip.destination } : null;
  }
}
