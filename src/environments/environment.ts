import { HttpInterceptorFn } from '@angular/common/http';

/** Configuration de production (ng build). */
const AUCUN_INTERCEPTEUR_MOCK: HttpInterceptorFn[] = [];

export const environment = {
  production: true,
  /** URL du back déployé sur Render, sans slash final. */
  apiUrl: 'https://gestion-des-transports-backend.onrender.com',
  /** Rempli seulement par environment.mock.ts (npm run start:mock). */
  intercepteursMock: AUCUN_INTERCEPTEUR_MOCK,
};
