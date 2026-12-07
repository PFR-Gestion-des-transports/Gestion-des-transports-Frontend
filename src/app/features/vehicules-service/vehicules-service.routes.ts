import { Routes } from '@angular/router';

export const VEHICULES_SERVICE_ROUTES: Routes = [
  {
    path: '',
    title: 'Véhicules de service',
    loadComponent: () =>
      import('./liste-vehicules-service/liste-vehicules-service.component').then(
        (m) => m.ListeVehiculesServiceComponent,
      ),
  },
  {
    path: ':id/reserver',
    title: 'Réserver un véhicule',
    loadComponent: () =>
      import('./reserver-vehicule-service/reserver-vehicule-service.component').then(
        (m) => m.ReserverVehiculeServiceComponent,
      ),
  },
];
