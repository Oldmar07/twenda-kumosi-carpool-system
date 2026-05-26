// ==========================================
// CORE MODELS - TWENDA KUMOSI
// ==========================================

export interface User {
  id: number;
  uuid?: string;
  name: string;
  email: string;
  phone?: string;
  date_of_birth?: string;
  avatar?: string;
  role: 'admin' | 'driver' | 'passenger';
  email_verified_at?: string;
  rating?: number;
  average_rating?: number;
  total_trips?: number;
  phone_verified?: boolean;
  identity_verified?: boolean;
  cancellation_rate?: number;
  terms_accepted_at?: string;
  created_at?: string;
  is_active?: boolean;
  is_blocked?: boolean;
  vehicle?: Vehicle;
  car_model?: string;
  car_plate?: string;
  car_color?: string;
  car_year?: number;
  language?: 'pt' | 'en';
  theme?: 'light' | 'dark';
  bio?: string;
  wallet_balance?: number;
}

export interface Vehicle {
  id: number;
  make?: string;
  model: string;
  year?: number;
  color: string;
  plate: string;
  seats: number;
  type?: string;
  photo?: string;
}

export interface Trip {
  id: number;
  uuid?: string;
  driver_id: number;
  driver?: User;
  origin: string;
  origin_address?: string;
  origin_city?: string;
  origin_lat?: number;
  origin_lng?: number;
  destination: string;
  dest_address?: string;
  dest_city?: string;
  destination_lat?: number;
  destination_lng?: number;
  dest_lat?: number;
  dest_lng?: number;
  departure_time: string;
  departure_date?: string;
  seats_available: number;
  available_seats?: number;
  seats_total: number;
  total_seats?: number;
  price: number;
  price_per_seat?: number;
  status: TripStatus;
  distance_km?: number;
  duration_min?: number;
  duration_minutes?: number;
  notes?: string;
  description?: string;
  passengers?: Booking[];
  created_at?: string;
  updated_at?: string;
  route_polyline?: string;
  booking_mode?: 'manual' | 'automatic';
  conversation_preference?: 'quiet' | 'chatty' | 'flexible';
  pickup_points?: string[];
  dropoff_points?: string[];
  stops?: string[];
  luggage_allowed?: boolean;
  pets_allowed?: boolean;
  smoking_allowed?: boolean;
  air_conditioning?: boolean;
  music_allowed?: boolean;
}

export type TripStatus = 'pending' | 'scheduled' | 'active' | 'ongoing' | 'in_progress' | 'completed' | 'cancelled';

export interface Booking {
  id: number;
  trip_id: number;
  trip?: Trip;
  passenger_id: number;
  passenger?: User;
  seats: number;
  total_price: number;
  status: BookingStatus;
  payment_method?: string;
  notes?: string;
  created_at?: string;
  updated_at?: string;
}

export type BookingStatus = 'pending' | 'confirmed' | 'rejected' | 'cancelled' | 'completed' | 'expired';

export interface Review {
  id: number;
  reviewer_id: number;
  reviewer?: User;
  reviewed_id: number;
  reviewed?: User;
  trip_id: number;
  rating: number;
  comment?: string;
  created_at?: string;
}

export interface AuthResponse {
  user: User;
  token?: string;
  access_token?: string;
  refresh_token?: string;
  token_type: string;
  expires_in: number;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  email: string;
  phone?: string;
  date_of_birth: string;
  password: string;
  password_confirmation: string;
  role: 'driver' | 'passenger';
  terms_accepted?: boolean;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  email: string;
  password: string;
  password_confirmation: string;
}

export interface TripSearchParams {
  origin?: string;
  destination?: string;
  date?: string;
  seats?: number;
  max_price?: number;
  sort_by?: 'price' | 'departure_time' | 'rating';
  sort_order?: 'asc' | 'desc';
  page?: number;
  per_page?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  links: {
    first: string;
    last: string;
    prev: string | null;
    next: string | null;
  };
}

export interface AdminStats {
  total_users: number;
  total_drivers: number;
  total_passengers: number;
  users_today: number;
  online_users: number;
  active_drivers: number;
  total_trips: number;
  trips_today: number;
  trips_month: number;
  active_trips: number;
  ongoing_trips: number;
  completed_trips: number;
  cancelled_trips: number;
  revenue_today: number;
  revenue_month: number;
  revenue_total: number;
  estimated_revenue: number;
  top_routes: TopRoute[];
  daily_stats: DailyStat[];
  monthly_stats: MonthlyStat[];
}

export interface TopRoute {
  origin: string;
  destination: string;
  count: number;
  revenue: number;
}

export interface DailyStat {
  date: string;
  trips: number;
  revenue: number;
  new_users: number;
}

export interface MonthlyStat {
  month: string;
  trips: number;
  revenue: number;
  new_users: number;
}

export interface Notification {
  id: number;
  type: string;
  title: string;
  message: string;
  read_at?: string;
  created_at: string;
  data?: Record<string, unknown>;
}

export interface ChatConversation {
  id: number;
  uuid: string;
  trip_id: number;
  booking_id: number;
  driver_id: number;
  passenger_id: number;
  driver?: Partial<User>;
  passenger?: Partial<User>;
  trip?: Partial<Trip>;
  last_message?: string | null;
  last_message_type?: 'text' | 'location' | 'trip_status' | null;
  last_message_at?: string | null;
  created_at?: string;
}

export interface ChatMessage {
  id: number;
  uuid: string;
  conversation_id: number;
  sender_id: number;
  sender_name?: string;
  sender_avatar?: string | null;
  type: 'text' | 'location' | 'trip_status';
  body?: string;
  latitude?: number | null;
  longitude?: number | null;
  created_at?: string;
}

export interface ApiError {
  message: string;
  errors?: Record<string, string[]>;
  status?: number;
}

export interface DriverEarnings {
  today: number;
  this_week: number;
  this_month: number;
  total: number;
  trips_completed: number;
  average_per_trip: number;
  chart_data: { date: string; amount: number; trips: number }[];
}

export interface SystemLog {
  id: number;
  action: string;
  description: string;
  user_id?: number;
  user?: User;
  ip_address?: string;
  user_agent?: string;
  created_at: string;
}

export interface MapLocation {
  lat: number;
  lng: number;
  label?: string;
  address?: string;
}

export interface PassengerDashboardStats {
  total_bookings: number;
  completed_trips: number;
  cancelled_trips: number;
  pending_trips: number;
  monthly_spent: number;
  total_spent: number;
  reviews_made: number;
  favorite_drivers: number;
  updated_at: string;
}

export interface PassengerDashboardCharts {
  monthly_spending: { label: string; amount: number }[];
  trips_by_month: { label: string; count: number }[];
  weekly_bookings: { label: string; count: number }[];
  monthly_activity: { label: string; pending: number; accepted: number; completed: number; cancelled: number }[];
}

export interface PassengerDashboardTrip {
  booking_id: number;
  booking_uuid: string;
  seats_booked: number;
  total_price: number;
  booking_status: string;
  booked_at?: string;
  booking_updated_at?: string;
  trip_id: number;
  trip_uuid: string;
  origin_address: string;
  dest_address: string;
  origin_city?: string;
  dest_city?: string;
  origin_lat?: number | string | null;
  origin_lng?: number | string | null;
  dest_lat?: number | string | null;
  dest_lng?: number | string | null;
  departure_date: string;
  departure_time: string;
  price_per_seat: number;
  distance_km?: number;
  duration_minutes?: number;
  trip_status: string;
  driver_uuid: string;
  driver_name: string;
  driver_avatar?: string;
  driver_rating?: number;
  car_model?: string;
  car_plate?: string;
  car_color?: string;
  rating_score?: number;
  rating_comment?: string;
}

export interface PassengerDashboardTrips {
  upcoming: PassengerDashboardTrip[];
  history: PassengerDashboardTrip[];
  recent: PassengerDashboardTrip[];
  routes: Array<{
    id: number;
    uuid: string;
    origin_address: string;
    dest_address: string;
    origin_city?: string;
    dest_city?: string;
    origin_lat?: number | string | null;
    origin_lng?: number | string | null;
    dest_lat?: number | string | null;
    dest_lng?: number | string | null;
    departure_date: string;
    departure_time: string;
    trip_status: string;
    booking_status: string;
  }>;
}

export interface PassengerDashboardBookings {
  recent: Array<Record<string, any>>;
  payments: Array<Record<string, any>>;
}
