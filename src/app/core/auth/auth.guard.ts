import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from './auth.service';

/** Pages réservées aux utilisateurs connectés : sinon, connexion puis retour à la page demandée. */
export const authGuard: CanActivateFn = (_route, state) => {
  const auth = inject(AuthService);
  if (auth.estConnecte() && !auth.tokenExpire()) {
    return true;
  }
  return inject(Router).createUrlTree(['/connexion'], { queryParams: { returnUrl: state.url } });
};

/** Pages de connexion et d'inscription : un utilisateur déjà connecté va à l'accueil. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.estConnecte() && !auth.tokenExpire()
    ? inject(Router).createUrlTree(['/accueil'])
    : true;
};
