import { Routes } from '@angular/router';

export const COVOITURAGES_ROUTES: Routes = [
  {
    path: '',
    title: 'Rechercher un covoiturage',
    loadComponent: () =>
      import('./recherche-covoiturages/recherche-covoiturages.component').then(
        (m) => m.RechercheCovoituragesComponent,
      ),
  },
  {
    path: 'nouveau',
    title: 'Proposer un covoiturage',
    loadComponent: () =>
      import('./annonce-covoiturage-form/annonce-covoiturage-form.component').then(
        (m) => m.AnnonceCovoiturageFormComponent,
      ),
  },
  {
    path: 'mes-annonces',
    title: 'Mes annonces',
    loadComponent: () =>
      import('./mes-annonces/mes-annonces.component').then((m) => m.MesAnnoncesComponent),
  },
  {
    path: ':id',
    title: 'Covoiturage',
    loadComponent: () =>
      import('./detail-covoiturage/detail-covoiturage.component').then(
        (m) => m.DetailCovoiturageComponent,
      ),
  },
  {
    path: ':id/modifier',
    title: 'Modifier le covoiturage',
    loadComponent: () =>
      import('./annonce-covoiturage-form/annonce-covoiturage-form.component').then(
        (m) => m.AnnonceCovoiturageFormComponent,
      ),
  },
];
