import { Routes } from '@angular/router';

/**
 * Section « Administration », protégée par adminGuard dans app.routes.ts. Le bandeau et ses onglets
 * entourent les deux pages ; formulaires et réservations s'ouvrent en modale (routes enfants).
 */
export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./administration/administration.component').then((m) => m.AdministrationComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'vehicules-service' },
      {
        path: 'vehicules-service',
        title: 'Administration : véhicules de service',
        loadComponent: () =>
          import('./vehicules-service/vehicules-service.component').then(
            (m) => m.VehiculesServiceComponent,
          ),
        children: [
          {
            path: 'nouveau',
            title: 'Ajouter un véhicule de service',
            loadComponent: () =>
              import('./vehicule-service-form/vehicule-service-form.component').then(
                (m) => m.VehiculeServiceFormComponent,
              ),
          },
          {
            path: ':id/modifier',
            title: 'Modifier un véhicule de service',
            loadComponent: () =>
              import('./vehicule-service-form/vehicule-service-form.component').then(
                (m) => m.VehiculeServiceFormComponent,
              ),
          },
          {
            path: ':id/reservations',
            title: "Réservations d'un véhicule de service",
            loadComponent: () =>
              import('./reservations-vehicule/reservations-vehicule.component').then(
                (m) => m.ReservationsVehiculeComponent,
              ),
          },
        ],
      },
      {
        path: 'utilisateurs',
        title: 'Administration : utilisateurs',
        loadComponent: () =>
          import('./utilisateurs/utilisateurs.component').then((m) => m.UtilisateursComponent),
        children: [
          {
            path: ':id/modifier',
            title: 'Modifier un compte',
            loadComponent: () =>
              import('./utilisateur-form/utilisateur-form.component').then(
                (m) => m.UtilisateurFormComponent,
              ),
          },
        ],
      },
    ],
  },
];
