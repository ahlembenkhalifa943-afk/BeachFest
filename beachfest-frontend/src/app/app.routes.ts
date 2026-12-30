
import { Routes } from '@angular/router';

import { Dashboard } from './pages/dashboard/dashboard';
import { Stock } from './pages/stock/stock';
import { Restaurant } from './pages/restaurant/restaurant';
import { Bar } from './pages/bar/bar';
import { Activities } from './pages/activities/activities';
import { MovieNight } from './pages/movie-night/movie-night';
import { Participants } from './pages/participants/participants';
import { Staff } from './pages/staff/staff';
import { Reports } from './pages/reports/reports';
import { Inscription } from './pages/inscription/inscription';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full'
  },
  {
    path: 'inscription',
    component: Inscription
  },
  {
    path: 'dashboard',
    component: Dashboard
  },
  {
    path: 'stock',
    component: Stock
  },
  {
    path: 'restaurant',
    component: Restaurant
  },
  {
    path: 'bar',
    component: Bar
  },
  {
    path: 'activities',
    component: Activities
  },
  {
    path: 'movie-night',
    component: MovieNight
  },
  {
    path: 'participants',
    component: Participants
  },
  {
    path: 'staff',
    component: Staff
  },
  {
    path: 'reports',
    component: Reports
  }
];
