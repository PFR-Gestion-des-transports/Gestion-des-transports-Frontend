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
 * - 401, ou 403 avec un token expiré ou absent : le back renvoie aujourd'hui 403 au lieu de 401
 *   pour un token invalide (point M12 de l'audit), d'où ce test. On ferme la session.
 * - 0 (serveur injoignable ou CORS) et 5xx : notification. Attention, certaines erreurs métier
 *   sortent encore en 500 côté back (C5, C6).
 * Les 400, 404 et 409 sont laissées aux composants, qui affichent err.message près du formulaire.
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
      const sessionInvalide =
        err.status === 401 || (err.status === 403 && (!auth.estConnecte() || auth.tokenExpire()));

      if (sessionInvalide) {
        auth.fermerSession('expiree');
      } else if (err.status === 0 || err.status >= 500) {
        notifications.erreur(erreur.message);
      }
      return throwError(() => erreur);
    }),
  );
};
