import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { estRequeteApi, estRouteAuthPublique } from '../http/api-url';
import { AuthService } from './auth.service';

/** Ajoute « Authorization: Bearer <token> » aux requêtes vers le back (sauf connexion et inscription). */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = inject(AuthService).token();
  if (!token || !estRequeteApi(req.url) || estRouteAuthPublique(req.url)) {
    return next(req);
  }
  return next(req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }));
};
