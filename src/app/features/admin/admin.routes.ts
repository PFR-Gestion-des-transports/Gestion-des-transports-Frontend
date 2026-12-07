import { Routes } from '@angular/router';

/** Protégées par adminGuard dans app.routes.ts. */
export const ADMIN_ROUTES: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'utilisateurs' },
  {
    path: 'utilisateurs',
    title: 'Administration : utilisateurs',
    loadComponent: () =>
      import('./gestion-utilisateurs/gestion-utilisateurs.component').then(
        (m) => m.GestionUtilisateursComponent,
      ),
  },
  {
    path: 'vehicules-service',
    title: 'Administration : véhicules de service',
    loadComponent: () =>
      import('./gestion-vehicules-service/gestion-vehicules-service.component').then(
        (m) => m.GestionVehiculesServiceComponent,
      ),
  },
];
