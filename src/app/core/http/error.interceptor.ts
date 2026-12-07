import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { NotificationService } from '../notification/notification.service';
import { ApiError } from './api-error';
import { estRequeteApi, estRouteAuthPublique } from './api-url';

/**
 * Transforme toute erreur HTTP du back en ApiError { status, message }.
 *
 * Gestion globale :
 * - 401 (token absent, invalide, expiré ou révoqué) : on ferme la session.
 * - 0 (serveur injoignable ou CORS) et 5xx : notification.
 * Les 400, 403, 404 et 409 sont laissées aux composants, qui affichent err.message près du
 * formulaire (403 = droits insuffisants, la session reste valide).
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const notifications = inject(NotificationService);

  return next(req).pipe(
    catchError((err: unknown) => {
      if (!(err instanceof HttpErrorResponse) || !estRequeteApi(req.url)) {
        return throwError(() => err);
      }
      const erreur = ApiError.depuisHttp(err);

      if (estRouteAuthPublique(req.url)) {
        return throwError(() => erreur);
      }
      if (err.status === 401) {
        auth.fermerSession('expiree');
      } else if (err.status === 0 || err.status >= 500) {
        notifications.erreur(erreur.message);
      }
      return throwError(() => erreur);
    }),
  );
};
