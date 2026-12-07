import { Routes } from '@angular/router';

export const MES_VEHICULES_ROUTES: Routes = [
  {
    path: '',
    title: 'Mes véhicules',
    loadComponent: () =>
      import('./liste-mes-vehicules/liste-mes-vehicules.component').then(
        (m) => m.ListeMesVehiculesComponent,
      ),
  },
  {
    path: 'nouveau',
    title: 'Ajouter un véhicule',
    loadComponent: () =>
      import('./vehicule-form/vehicule-form.component').then((m) => m.VehiculeFormComponent),
  },
  {
    path: ':id/modifier',
    title: 'Modifier le véhicule',
    loadComponent: () =>
      import('./vehicule-form/vehicule-form.component').then((m) => m.VehiculeFormComponent),
  },
];
