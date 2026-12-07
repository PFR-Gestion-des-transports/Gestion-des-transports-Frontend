import { Routes } from '@angular/router';
import { adminGuard } from './core/auth/admin.guard';
import { authGuard, guestGuard } from './core/auth/auth.guard';
import { ShellComponent } from './core/layout/shell/shell.component';

export const routes: Routes = [
  // Pages publiques, sans en-tête.
  {
    path: 'connexion',
    title: 'Connexion',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/connexion/connexion.component').then((m) => m.ConnexionComponent),
  },
  {
    path: 'inscription',
    title: 'Créer un compte',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/inscription/inscription.component').then(
        (m) => m.InscriptionComponent,
      ),
  },

  // Pages connectées, dans la mise en page avec en-tête.
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'accueil' },
      {
        path: 'accueil',
        title: 'Accueil',
        loadComponent: () =>
          import('./features/accueil/accueil.component').then((m) => m.AccueilComponent),
      },
      {
        path: 'covoiturages',
        loadChildren: () =>
          import('./features/covoiturages/covoiturages.routes').then((m) => m.COVOITURAGES_ROUTES),
      },
      {
        path: 'reservations',
        title: 'Mes réservations',
        loadComponent: () =>
          import('./features/reservations/mes-reservations/mes-reservations.component').then(
            (m) => m.MesReservationsComponent,
          ),
      },
      {
        path: 'vehicules-service',
        loadChildren: () =>
          import('./features/vehicules-service/vehicules-service.routes').then(
            (m) => m.VEHICULES_SERVICE_ROUTES,
          ),
      },
      {
        path: 'mes-vehicules',
        loadChildren: () =>
          import('./features/mes-vehicules/mes-vehicules.routes').then(
            (m) => m.MES_VEHICULES_ROUTES,
          ),
      },
      {
        path: 'profil',
        title: 'Mon profil',
        loadComponent: () =>
          import('./features/profil/profil.component').then((m) => m.ProfilComponent),
      },
      {
        path: 'admin',
        canActivate: [adminGuard],
        loadChildren: () => import('./features/admin/admin.routes').then((m) => m.ADMIN_ROUTES),
      },
    ],
  },

  {
    path: '**',
    title: 'Page introuvable',
    loadComponent: () =>
      import('./features/not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
];
