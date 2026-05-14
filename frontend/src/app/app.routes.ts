import { Routes } from '@angular/router';
import { authGuard, adminGuard, driverGuard, passengerGuard, guestGuard, verifiedGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  // Root redirect
  { path: '', redirectTo: '/home', pathMatch: 'full' },

  // Auth routes (guest only)
  {
    path: 'auth',
    canActivate: [guestGuard],
    children: [
      {
        path: 'login',
        loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
      },
      {
        path: 'register',
        loadComponent: () => import('./features/auth/register/register.component').then(m => m.RegisterComponent)
      },
      {
        path: 'forgot-password',
        loadComponent: () => import('./features/auth/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent)
      },
      { path: '', redirectTo: 'login', pathMatch: 'full' }
    ]
  },

  // Email verification (authenticated but unverified)
  {
    path: 'auth/verify-email',
    loadComponent: () => import('./features/auth/verify-email/verify-email.component').then(m => m.VerifyEmailComponent)
  },
  {
    path: 'auth/confirm-email',
    loadComponent: () => import('./features/auth/confirm-email/confirm-email.component').then(m => m.ConfirmEmailComponent)
  },

  // Home (public)
  {
    path: 'home',
    loadComponent: () => import('./features/home/home.component').then(m => m.HomeComponent)
  },
  {
    path: 'profiles/:id',
    loadComponent: () => import('./features/profile/profile-detail.component').then(m => m.ProfileDetailComponent)
  },
  {
    path: 'trips/:id',
    loadComponent: () => import('./features/trips/trip-detail.component').then(m => m.TripDetailComponent)
  },
  {
    path: 'notifications',
    canActivate: [authGuard],
    loadComponent: () => import('./features/notifications/notifications.component').then(m => m.NotificationsComponent)
  },
  {
    path: 'chat',
    canActivate: [verifiedGuard],
    loadComponent: () => import('./features/chat/chat.component').then(m => m.ChatComponent)
  },
  {
    path: 'chat/:id',
    canActivate: [verifiedGuard],
    loadComponent: () => import('./features/chat/chat.component').then(m => m.ChatComponent)
  },

  // Driver routes
  {
    path: 'driver',
    canActivate: [verifiedGuard, driverGuard],
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./features/driver/dashboard/driver-dashboard.component').then(m => m.DriverDashboardComponent)
      },
      {
        path: 'trips/create',
        loadComponent: () => import('./features/driver/create-trip/create-trip.component').then(m => m.CreateTripComponent)
      },
      {
        path: 'trips/:id/edit',
        loadComponent: () => import('./features/driver/create-trip/create-trip.component').then(m => m.CreateTripComponent)
      },
      {
        path: 'trips/:id/passengers',
        loadComponent: () => import('./features/driver/passengers/passengers.component').then(m => m.PassengersComponent)
      },
      {
        path: 'history',
        loadComponent: () => import('./features/driver/history/driver-history.component').then(m => m.DriverHistoryComponent)
      },
      {
        path: 'earnings',
        loadComponent: () => import('./features/driver/earnings/earnings.component').then(m => m.EarningsComponent)
      },
      {
        path: 'ratings',
        loadComponent: () => import('./features/driver/ratings/ratings.component').then(m => m.RatingsComponent)
      },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
    ]
  },

  // Passenger routes
  {
    path: 'passenger',
    canActivate: [verifiedGuard, passengerGuard],
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./features/passenger/dashboard/passenger-dashboard.component').then(m => m.PassengerDashboardComponent)
      },
      {
        path: 'search',
        loadComponent: () => import('./features/passenger/search/search.component').then(m => m.SearchComponent)
      },
      {
        path: 'bookings',
        loadComponent: () => import('./features/passenger/bookings/bookings.component').then(m => m.BookingsComponent)
      },
      {
        path: 'history',
        loadComponent: () => import('./features/passenger/history/passenger-history.component').then(m => m.PassengerHistoryComponent)
      },
      {
        path: 'ratings',
        loadComponent: () => import('./features/passenger/ratings/passenger-ratings.component').then(m => m.PassengerRatingsComponent)
      },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
    ]
  },

  // Admin routes
  {
    path: 'admin',
    canActivate: [verifiedGuard, adminGuard],
    children: [
      {
        path: 'dashboard',
        loadComponent: () => import('./features/admin/dashboard/admin-dashboard.component').then(m => m.AdminDashboardComponent)
      },
      {
        path: 'users',
        loadComponent: () => import('./features/admin/users/admin-users.component').then(m => m.AdminUsersComponent)
      },
      {
        path: 'trips',
        loadComponent: () => import('./features/admin/trips/admin-trips.component').then(m => m.AdminTripsComponent)
      },
      {
        path: 'logs',
        loadComponent: () => import('./features/admin/logs/admin-logs.component').then(m => m.AdminLogsComponent)
      },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' }
    ]
  },

  // Wildcard
  { path: '**', redirectTo: '/home' }
];
