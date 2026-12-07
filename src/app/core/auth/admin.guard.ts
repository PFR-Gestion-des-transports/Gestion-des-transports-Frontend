import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Pages d'administration : rôle ADMINISTRATEUR requis (à placer après authGuard). */
export const adminGuard: CanActivateFn = () =>
  inject(AuthService).estAdmin() ? true : inject(Router).createUrlTree(['/accueil']);
