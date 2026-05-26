import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { MapLocation } from '../../../core/models';
import { GeoService } from '../../../core/services/geo.service';
import { ThemeService } from '../../../core/services/theme.service';
import { ToastService } from '../../../core/services/toast.service';
import { TripService } from '../../../core/services/trip.service';
import { NavbarComponent } from '../../../shared/components/navbar/navbar.component';
import { SidebarComponent } from '../../../shared/components/sidebar/sidebar.component';

@Component({
  selector: 'app-create-trip',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink, NavbarComponent, SidebarComponent],
  styles: [`
    .layout { display:flex; min-height:100vh; }
    .content { flex:1; margin-left:var(--sidebar-width); padding-top:var(--navbar-height); transition:margin-left var(--transition-base); }
    .content.collapsed { margin-left:var(--sidebar-collapsed); }
    .inner { max-width:1280px; margin:0 auto; padding:var(--space-8); }
    .page-header { display:flex; align-items:center; gap:var(--space-4); margin-bottom:var(--space-8); }
    .page-header h1 { font-size:1.65rem; font-weight:700; }
    .create-grid { display:grid; grid-template-columns:minmax(0, 1fr) minmax(360px, .82fr); gap:var(--space-6); align-items:start; }
    .form-card, .map-preview { background:var(--bg-card); border:1px solid var(--border-default); border-radius:var(--radius-xl); box-shadow:var(--shadow-card); overflow:hidden; }
    .form-section { padding:var(--space-6); border-bottom:1px solid var(--border-default); }
    .form-section:last-child { border-bottom:0; }
    .section-title { font-weight:700; font-size:.95rem; color:var(--text-primary); margin-bottom:var(--space-4); }
    .route-input-group { display:flex; flex-direction:column; gap:var(--space-5); position:relative; }
    .route-input-group::before { content:''; position:absolute; left:7px; top:40px; bottom:40px; width:2px; background:linear-gradient(to bottom, var(--brand-primary), var(--success)); }
    .route-field { display:flex; align-items:flex-start; gap:var(--space-3); position:relative; }
    .route-dot { width:16px; height:16px; border-radius:50%; border:3px solid var(--brand-primary); background:var(--bg-card); margin-top:36px; z-index:1; flex:0 0 auto; }
    .route-dot.dest { border-color:var(--success); background:var(--success); }
    .suggestions { position:absolute; z-index:40; top:calc(100% + 6px); left:0; right:0; background:var(--bg-card); border:1px solid var(--border-default); border-radius:var(--radius-md); box-shadow:var(--shadow-lg); max-height:260px; overflow:auto; }
    .suggestion { width:100%; border:0; background:transparent; color:var(--text-primary); display:flex; gap:var(--space-3); padding:var(--space-3) var(--space-4); text-align:left; cursor:pointer; font-family:var(--font-body); }
    .suggestion:hover { background:var(--bg-input); }
    .suggestion strong { display:block; font-size:.9rem; }
    .suggestion span span { display:block; color:var(--text-muted); font-size:.78rem; line-height:1.35; }
    .location-actions { display:flex; gap:var(--space-2); flex-wrap:wrap; margin-top:var(--space-3); }
    .meta-grid { display:grid; grid-template-columns:1fr 1fr; gap:var(--space-4); }
    .price-input-wrap { position:relative; }
    .currency { position:absolute; right:16px; top:50%; transform:translateY(-50%); color:var(--text-muted); font-size:.875rem; pointer-events:none; }
    .price-input-wrap input { padding-right:50px; }
    .amenities-grid { display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:var(--space-3); }
    .prefs-grid { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:var(--space-4); margin-top:var(--space-4); }
    .notes-field { min-height:110px; resize:vertical; }
    .form-actions { display:flex; justify-content:flex-end; gap:var(--space-3); }
    .map-preview { position:sticky; top:calc(var(--navbar-height) + var(--space-6)); }
    .map-preview__header, .map-preview__footer { padding:var(--space-5) var(--space-6); display:flex; align-items:center; justify-content:space-between; gap:var(--space-3); border-bottom:1px solid var(--border-default); }
    .map-preview__header { font-weight:700; }
    .map-preview__footer { border-top:1px solid var(--border-default); border-bottom:0; color:var(--text-muted); font-size:.875rem; }
    .distance { color:var(--text-primary); font-weight:700; }
    #trip-map { height:430px; background:var(--bg-input); }
    .route-metrics { display:grid; grid-template-columns:repeat(2, 1fr); gap:var(--space-3); padding:var(--space-5) var(--space-6); border-top:1px solid var(--border-default); }
    .route-metrics div { padding:var(--space-3); background:var(--bg-input); border-radius:var(--radius-md); }
    .route-metrics span { display:block; color:var(--text-muted); font-size:.75rem; }
    .route-metrics strong { color:var(--text-primary); }
    @media (max-width:1024px) { .create-grid { grid-template-columns:1fr; } .map-preview { position:static; } }
    @media (max-width:768px) { .content { margin-left:0 !important; } .inner { padding:var(--space-5); } .meta-grid, .amenities-grid, .prefs-grid { grid-template-columns:1fr; } }
  `],
  template: `
    <div class="layout">
      <app-sidebar />
      <app-navbar [collapsed]="themeService.sidebarCollapsed()" pageTitle="Criar viagem" />

      <main class="content" [class.collapsed]="themeService.sidebarCollapsed()">
        <div class="inner">
          <div class="page-header">
            <a routerLink="/driver/dashboard" class="btn btn--ghost btn--icon" aria-label="Voltar">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
            </a>
            <div>
              <h1>Criar nova viagem</h1>
              <p class="text-muted">Defina rota, horário, lugares e preço com dados reais do mapa.</p>
            </div>
          </div>

          <form [formGroup]="tripForm" (ngSubmit)="onSubmit()">
            <div class="create-grid">
              <div class="form-card animate-fade-up">
                <div class="form-section">
                  <div class="section-title">Rota</div>
                  <div class="route-input-group">
                    <div class="route-field">
                      <div class="route-dot"></div>
                      <div class="form-group" style="flex:1">
                        <label class="form-label">Origem</label>
                        <div style="position:relative">
                          <input type="text" formControlName="origin" class="form-input" placeholder="Cidade, bairro ou ponto de partida" [class.error]="f['origin'].invalid && f['origin'].touched" (input)="onLocationInput('origin')" (focus)="activeField.set('origin')">
                          @if (activeField() === 'origin' && originSuggestions().length) {
                            <div class="suggestions">
                              @for (place of originSuggestions(); track place.label + place.lat + place.lng) {
                                <button type="button" class="suggestion" (click)="selectLocation('origin', place)">
                                  <span class="status-dot status-dot--online"></span>
                                  <span><strong>{{ place.label }}</strong><span>{{ place.address }}</span></span>
                                </button>
                              }
                            </div>
                          }
                        </div>
                        @if (f['origin'].invalid && f['origin'].touched) { <span class="form-error">Origem obrigatória</span> }
                        <div class="location-actions">
                          <button type="button" class="btn btn--secondary btn--sm" (click)="useCurrentLocation('origin')" [disabled]="locating()">{{ locating() ? 'A localizar...' : 'Usar minha localização' }}</button>
                        </div>
                      </div>
                    </div>

                    <div class="route-field">
                      <div class="route-dot dest"></div>
                      <div class="form-group" style="flex:1">
                        <label class="form-label">Destino</label>
                        <div style="position:relative">
                          <input type="text" formControlName="destination" class="form-input" placeholder="Cidade, bairro ou ponto de chegada" [class.error]="f['destination'].invalid && f['destination'].touched" (input)="onLocationInput('destination')" (focus)="activeField.set('destination')">
                          @if (activeField() === 'destination' && destinationSuggestions().length) {
                            <div class="suggestions">
                              @for (place of destinationSuggestions(); track place.label + place.lat + place.lng) {
                                <button type="button" class="suggestion" (click)="selectLocation('destination', place)">
                                  <span class="status-dot status-dot--busy"></span>
                                  <span><strong>{{ place.label }}</strong><span>{{ place.address }}</span></span>
                                </button>
                              }
                            </div>
                          }
                        </div>
                        @if (f['destination'].invalid && f['destination'].touched) { <span class="form-error">Destino obrigatório</span> }
                      </div>
                    </div>
                  </div>
                </div>

                <div class="form-section">
                  <div class="section-title">Horário e lugares</div>
                  <div class="meta-grid">
                    <div class="form-group">
                      <label class="form-label">Data e hora</label>
                      <input type="datetime-local" formControlName="departure_time" class="form-input" [class.error]="f['departure_time'].invalid && f['departure_time'].touched">
                      @if (f['departure_time'].invalid && f['departure_time'].touched) { <span class="form-error">Escolha uma data futura</span> }
                    </div>
                    <div class="form-group">
                      <label class="form-label">Lugares disponíveis</label>
                      <select formControlName="seats_available" class="form-select">
                        @for (n of [1,2,3,4,5,6,7,8]; track n) { <option [value]="n">{{ n }} {{ n === 1 ? 'lugar' : 'lugares' }}</option> }
                      </select>
                    </div>
                  </div>
                </div>

                <div class="form-section">
                  <div class="section-title">Preço</div>
                  <div class="meta-grid">
                    <div class="form-group">
                      <label class="form-label">Preço por lugar</label>
                      <div class="price-input-wrap">
                        <input type="number" formControlName="price" class="form-input" placeholder="0" [class.error]="f['price'].invalid && f['price'].touched">
                        <span class="currency">Kz</span>
                      </div>
                      @if (f['price'].invalid && f['price'].touched) { <span class="form-error">Preço inválido</span> }
                    </div>
                    <div class="form-group">
                      <label class="form-label">Total potencial</label>
                      <input class="form-input" readonly [value]="(f['price'].value * f['seats_available'].value | number:'1.0-0') + ' Kz'">
                    </div>
                  </div>
                </div>

                <div class="form-section">
                  <div class="section-title">Comodidades</div>
                  <div class="amenities-grid">
                    @for (amenity of amenities; track amenity.key) {
                      <label class="custom-checkbox"><input type="checkbox" [formControlName]="amenity.key"><span>{{ amenity.label }}</span></label>
                    }
                  </div>
                  <div class="prefs-grid">
                    <div class="form-group">
                      <label class="form-label">Reserva</label>
                      <select formControlName="booking_mode" class="form-select">
                        <option value="manual">Manual</option>
                        <option value="automatic">Automática</option>
                      </select>
                    </div>
                    <div class="form-group">
                      <label class="form-label">Conversa</label>
                      <select formControlName="conversation_preference" class="form-select">
                        <option value="flexible">Flexível</option>
                        <option value="chatty">Gosto de conversar</option>
                        <option value="quiet">Viagem tranquila</option>
                      </select>
                    </div>
                    <div class="form-group">
                      <label class="form-label">Pontos de parada</label>
                      <input type="text" formControlName="stops" class="form-input" placeholder="Ex.: Benfica, Cacuaco">
                    </div>
                  </div>
                </div>

                <div class="form-section">
                  <div class="section-title">Observações</div>
                  <textarea formControlName="notes" class="form-input notes-field" placeholder="Informações adicionais para os passageiros..."></textarea>
                </div>

                <div class="form-section">
                  <div class="form-actions">
                    <a routerLink="/driver/dashboard" class="btn btn--secondary">Cancelar</a>
                    <button type="submit" class="btn btn--primary" [disabled]="loading()">
                      @if (loading()) { <div class="spinner spinner--white spinner--sm"></div> A publicar... } @else { Publicar viagem }
                    </button>
                  </div>
                </div>
              </div>

              <aside class="map-preview animate-slide-right">
                <div class="map-preview__header">Pré-visualização da rota</div>
                <div id="trip-map"></div>
                <div class="map-preview__footer"><span>Distância estimada</span><span class="distance">{{ estimatedDistance() }}</span></div>
                <div class="route-metrics">
                  <div><span>Tempo estimado</span><strong>{{ estimatedDuration() }}</strong></div>
                  <div><span>Estado</span><strong>{{ routeStatus() }}</strong></div>
                </div>
              </aside>
            </div>
          </form>
        </div>
      </main>
    </div>
  `
})
export class CreateTripComponent implements OnInit, AfterViewInit, OnDestroy {
  themeService = inject(ThemeService);
  private fb = inject(FormBuilder);
  private tripService = inject(TripService);
  private geo = inject(GeoService);
  private toast = inject(ToastService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  loading = signal(false);
  locating = signal(false);
  estimatedDistance = signal('Defina a rota');
  estimatedDuration = signal('Defina a rota');
  routeStatus = signal('Aguardando origem e destino');
  activeField = signal<'origin' | 'destination' | null>(null);
  originSuggestions = signal<MapLocation[]>([]);
  destinationSuggestions = signal<MapLocation[]>([]);

  private map: any;
  private markers: any[] = [];
  private polyline: any;
  private selectedOrigin: MapLocation | null = null;
  private selectedDestination: MapLocation | null = null;
  private searchTimers: Record<'origin' | 'destination', any> = { origin: null, destination: null };

  amenities = [
    { key: 'ac', label: 'Ar condicionado' },
    { key: 'music', label: 'Música' },
    { key: 'luggage', label: 'Bagagem' },
    { key: 'wifi', label: 'Wi-Fi' },
    { key: 'pets', label: 'Animais' },
    { key: 'smoking', label: 'Fumar proibido' },
  ];

  tripForm = this.fb.group({
    origin: ['', Validators.required],
    destination: ['', Validators.required],
    departure_time: ['', Validators.required],
    seats_available: [2, [Validators.required, Validators.min(1), Validators.max(8)]],
    price: [0, [Validators.required, Validators.min(1)]],
    notes: [''],
    booking_mode: ['manual'],
    conversation_preference: ['flexible'],
    stops: [''],
    ac: [false], music: [false], luggage: [true], wifi: [false], pets: [false], smoking: [true]
  });

  get f() { return this.tripForm.controls; }

  ngOnInit(): void {
    const now = new Date();
    now.setMinutes(now.getMinutes() + 30);
    this.tripForm.patchValue({ departure_time: now.toISOString().slice(0, 16) });
    const q = this.route.snapshot.queryParamMap;
    const origin = q.get('origin') || '';
    const destination = q.get('destination') || '';
    const date = q.get('date') || '';
    const seats = Number(q.get('seats') || 0);
    const price = Number(q.get('price') || 0);

    this.tripForm.patchValue({
      origin,
      destination,
      seats_available: seats || this.tripForm.value.seats_available,
      price: price || this.tripForm.value.price
    });
    if (date) {
      this.tripForm.patchValue({ departure_time: `${date}T${now.toTimeString().slice(0, 5)}` });
    }
    this.selectedOrigin = this.locationFromQuery('origin');
    this.selectedDestination = this.locationFromQuery('destination');
    if (this.selectedOrigin && this.selectedDestination) {
      setTimeout(() => this.updateMapRoute(), 150);
    }

    const reuseId = this.route.snapshot.queryParamMap.get('reuse');
    if (reuseId) {
      this.loadReusableTrip(reuseId);
    }
  }

  ngAfterViewInit(): void { setTimeout(() => this.initMap(), 100); }

  ngOnDestroy(): void {
    Object.values(this.searchTimers).forEach(timer => timer && clearTimeout(timer));
    if (this.map) this.map.remove();
  }

  onLocationInput(field: 'origin' | 'destination'): void {
    this.activeField.set(field);
    const query = String(this.f[field].value || '').trim();
    if (this.searchTimers[field]) clearTimeout(this.searchTimers[field]);
    if (field === 'origin') this.selectedOrigin = null;
    if (field === 'destination') this.selectedDestination = null;
    this.searchTimers[field] = setTimeout(() => {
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
      this.useCurrentLocation(field);
      return;
    }
    this.tripForm.patchValue({ [field]: place.address || place.label });
    if (field === 'origin') {
      this.selectedOrigin = place;
      this.originSuggestions.set([]);
    } else {
      this.selectedDestination = place;
      this.destinationSuggestions.set([]);
    }
    this.activeField.set(null);
    this.updateMapRoute();
  }

  async useCurrentLocation(field: 'origin' | 'destination'): Promise<void> {
    this.locating.set(true);
    try {
      const current = await this.geo.currentPosition();
      this.geo.reverseGeocode(current.lat, current.lng).subscribe(place => {
        this.locating.set(false);
        this.selectLocation(field, place || current);
      });
    } catch {
      this.locating.set(false);
      this.toast.warning('Localização indisponível', 'Ative a permissão de localização ou escolha um endereço.');
    }
  }

  onSubmit(): void {
    if (this.tripForm.invalid) {
      this.tripForm.markAllAsTouched();
      return;
    }
    this.loading.set(true);
    const { ac, music, luggage, wifi, pets, smoking, stops, ...data } = this.tripForm.value;
    const payload: any = {
      ...data,
      seats_total: data.seats_available,
      stops: stops ? String(stops).split(',').map(stop => stop.trim()).filter(Boolean) : [],
      amenities: { ac, music, luggage, wifi, pets, smoking }
    };
    if (this.selectedOrigin) {
      payload.origin_lat = this.selectedOrigin.lat;
      payload.origin_lng = this.selectedOrigin.lng;
    }
    if (this.selectedDestination) {
      payload.destination_lat = this.selectedDestination.lat;
      payload.destination_lng = this.selectedDestination.lng;
    }
    const distance = Number.parseFloat(this.estimatedDistance());
    const duration = Number.parseInt(this.estimatedDuration(), 10);
    if (Number.isFinite(distance)) payload.distance_km = distance;
    if (Number.isFinite(duration)) payload.duration_minutes = duration;

    this.tripService.createTrip(payload).subscribe({
      next: () => {
        this.toast.success('Viagem publicada', 'A sua viagem está agora disponível.');
        this.router.navigate(['/driver/dashboard']);
      },
      error: err => {
        console.error('[CreateTrip] API error', err);
        this.loading.set(false);
        this.toast.error('Erro', this.apiErrorMessage(err));
      }
    });
  }

  private apiErrorMessage(err: any): string {
    const errors = err?.error?.errors;
    if (errors && typeof errors === 'object') {
      const first = Object.values(errors)[0];
      return Array.isArray(first) ? String(first[0]) : String(first);
    }
    return err?.error?.message || err?.error?.error || 'Não foi possível criar a viagem.';
  }

  private loadReusableTrip(id: string): void {
    this.tripService.getTripById(id).subscribe({
      next: trip => {
        this.tripForm.patchValue({
          origin: trip.origin,
          destination: trip.destination,
          seats_available: trip.seats_total || trip.seats_available || 2,
          price: trip.price || 0,
          notes: trip.description || '',
          booking_mode: (trip as any).booking_mode || 'manual',
          conversation_preference: (trip as any).conversation_preference || 'flexible',
          stops: Array.isArray((trip as any).stops) ? (trip as any).stops.join(', ') : ((trip as any).stops || '')
        });
        if (trip.origin_lat && trip.origin_lng) {
          this.selectedOrigin = {
            lat: Number(trip.origin_lat),
            lng: Number(trip.origin_lng),
            label: trip.origin,
            address: trip.origin
          };
        }
        const destLat = Number((trip as any).destination_lat ?? (trip as any).dest_lat);
        const destLng = Number((trip as any).destination_lng ?? (trip as any).dest_lng);
        if (Number.isFinite(destLat) && Number.isFinite(destLng)) {
          this.selectedDestination = {
            lat: destLat,
            lng: destLng,
            label: trip.destination,
            address: trip.destination
          };
        }
        setTimeout(() => this.updateMapRoute(), 150);
        this.toast.success('Viagem reutilizada', 'Ajuste a nova data e publique novamente.');
      },
      error: () => this.toast.error('Erro', 'Nao foi possivel carregar a viagem para reutilizar.')
    });
  }

  private locationFromQuery(field: 'origin' | 'destination'): MapLocation | null {
    const q = this.route.snapshot.queryParamMap;
    const label = q.get(field) || '';
    const lat = Number(q.get(`${field}_lat`));
    const lng = Number(q.get(`${field}_lng`));
    if (!label || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
    return { lat, lng, label, address: label };
  }

  private initMap(): void {
    const L = (window as any).L;
    if (!L) return;
    this.map = L.map('trip-map', { zoomControl: true }).setView([-8.836, 13.234], 11);
    const url = this.themeService.isDark()
      ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
    L.tileLayer(url, { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(this.map);
  }

  private updateMapRoute(): void {
    const L = (window as any).L;
    if (!L || !this.map || !this.selectedOrigin || !this.selectedDestination) return;

    this.markers.forEach(marker => marker.remove());
    this.markers = [];
    if (this.polyline) this.polyline.remove();

    const origin: [number, number] = [this.selectedOrigin.lat, this.selectedOrigin.lng];
    const destination: [number, number] = [this.selectedDestination.lat, this.selectedDestination.lng];
    const originIcon = L.divIcon({ html: '<div class="map-pin map-pin--origin"></div>', iconSize: [20, 20], className: '' });
    const destIcon = L.divIcon({ html: '<div class="map-pin map-pin--dest"></div>', iconSize: [20, 20], className: '' });
    this.markers = [
      L.marker(origin, { icon: originIcon }).addTo(this.map).bindPopup(this.tripForm.value.origin),
      L.marker(destination, { icon: destIcon }).addTo(this.map).bindPopup(this.tripForm.value.destination)
    ];

    this.routeStatus.set('A calcular rota...');
    this.geo.route(this.selectedOrigin, this.selectedDestination).subscribe(route => {
      const points = route.coordinates?.length ? route.coordinates : [origin, destination];
      this.polyline = L.polyline(points, { color: '#FFD500', weight: 4, opacity: .9 }).addTo(this.map);
      this.map.fitBounds(L.latLngBounds(points), { padding: [42, 42] });
      this.estimatedDistance.set(`${route.distance_km.toFixed(1)} km`);
      this.estimatedDuration.set(`${route.duration_minutes} min`);
      this.routeStatus.set('Rota pronta');
    });
  }
}
