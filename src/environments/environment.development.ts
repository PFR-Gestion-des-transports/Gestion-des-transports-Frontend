import { HttpInterceptorFn } from '@angular/common/http';

/**
 * Configuration de développement (ng serve).
 * '/api' passe par proxy.conf.json, qui renvoie vers http://localhost:8080 :
 * cela contourne l'absence de CORS côté back (point C1 de l'audit).
 * Une fois le CORS ajouté au back, on peut mettre directement 'http://localhost:8080'.
 */
const AUCUN_INTERCEPTEUR_MOCK: HttpInterceptorFn[] = [];

export const environment = {
  production: false,
  apiUrl: '/api',
  /** Rempli seulement par environment.mock.ts (npm run start:mock). */
  intercepteursMock: AUCUN_INTERCEPTEUR_MOCK,
};
