import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { NotificationService } from '../notification/notification.service';
import { AuthService } from './auth.service';

/**
 * Pages d'administration : rôle ADMINISTRATEUR requis (à placer après authGuard). Un collaborateur
 * qui y arrive par l'URL revient à l'accueil, avec un message qui dit pourquoi.
 */
export const adminGuard: CanActivateFn = () => {
  if (inject(AuthService).estAdmin()) {
    return true;
  }
  inject(NotificationService).info('Cette page est réservée aux administrateurs.');
  return inject(Router).createUrlTree(['/accueil']);
};
