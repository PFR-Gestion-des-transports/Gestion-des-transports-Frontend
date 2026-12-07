import { registerLocaleData } from '@angular/common';
import { provideHttpClient, withFetch, withInterceptors } from '@angular/common/http';
import localeFr from '@angular/common/locales/fr';
import { ApplicationConfig, LOCALE_ID, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { environment } from '../environments/environment';
import { routes } from './app.routes';
import { authInterceptor } from './core/auth/auth.interceptor';
import { errorInterceptor } from './core/http/error.interceptor';

registerLocaleData(localeFr);

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    // withComponentInputBinding : les paramètres de route (:id) arrivent dans les input() des composants.
    provideRouter(routes, withComponentInputBinding()),
    // Ordre : authInterceptor ajoute le token, errorInterceptor normalise les erreurs, puis,
    // en mode mock seulement (npm run start:mock), mockInterceptor répond à la place du back.
    provideHttpClient(
      withFetch(),
      withInterceptors([authInterceptor, errorInterceptor, ...environment.intercepteursMock]),
    ),
    { provide: LOCALE_ID, useValue: 'fr-FR' },
  ],
};
