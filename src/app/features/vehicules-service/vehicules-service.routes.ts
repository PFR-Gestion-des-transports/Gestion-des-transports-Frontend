import { Routes } from '@angular/router';

/**
 * La période recherchée est dans l'URL (`?debut=…&fin=…`). La réservation est une route enfant :
 * elle s'ouvre en modale sur la liste.
 */
export const VEHICULES_SERVICE_ROUTES: Routes = [
  {
    path: '',
    title: 'Véhicules de service',
    loadComponent: () =>
      import('./liste-vehicules-service/liste-vehicules-service.component').then(
        (m) => m.ListeVehiculesServiceComponent,
      ),
    children: [
      {
        path: ':id/reserver',
        title: 'Réserver un véhicule de service',
        loadComponent: () =>
          import('./reserver-vehicule-service/reserver-vehicule-service.component').then(
            (m) => m.ReserverVehiculeServiceComponent,
          ),
      },
    ],
  },
];
