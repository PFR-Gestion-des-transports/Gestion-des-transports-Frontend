import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, map, Observable, of } from 'rxjs';
import { apiUrl } from '../http/api-url';
import {
  ConnexionRequest,
  ConnexionResponse,
  CreerCompteRequest,
  Role,
} from '../models/api.models';
import { decoderJwt, estExpire } from './jwt';
import { TokenStorageService } from './token-storage.service';

export type RaisonDeconnexion = 'volontaire' | 'expiree';

/**
 * Session de l'utilisateur, lue dans le JWT (sub = email, roles, exp).
 * Le token ne contient pas l'id de l'utilisateur : utiliser UtilisateurApiService.moi()
 * quand la route GET /utilisateurs/me existera (point C7 de l'audit).
 * Pas de refresh token : à l'expiration (1 h), retour à la page de connexion.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly stockage = inject(TokenStorageService);

  private readonly _token = signal<string | null>(null);
  private minuteurExpiration?: ReturnType<typeof setTimeout>;

  readonly token = this._token.asReadonly();
  readonly payload = computed(() => {
    const token = this._token();
    return token ? decoderJwt(token) : null;
  });
  readonly estConnecte = computed(() => this.payload() !== null);
  readonly email = computed(() => this.payload()?.sub ?? null);
  readonly roles = computed<Role[]>(() => this.payload()?.roles ?? []);
  readonly estAdmin = computed(() => this.roles().includes('ADMINISTRATEUR'));

  constructor() {
    const token = this.stockage.lire();
    if (token) {
      this.ouvrirSession(token);
    }
  }

  seConnecter(identifiants: ConnexionRequest): Observable<void> {
    return this.http
      .post<ConnexionResponse>(apiUrl('/auth/se-connecter'), identifiants)
      .pipe(map((reponse) => this.ouvrirSession(reponse.token)));
  }

  creerCompte(compte: CreerCompteRequest): Observable<void> {
    return this.http
      .post<ConnexionResponse>(apiUrl('/auth/creer-compte'), compte)
      .pipe(map((reponse) => this.ouvrirSession(reponse.token)));
  }

  /** Révoque le token côté back (blacklist), puis ferme la session même si l'appel échoue. */
  seDeconnecter(): Observable<void> {
    if (!this._token()) {
      this.fermerSession('volontaire');
      return of(undefined);
    }
    return this.http.post(apiUrl('/auth/se-deconnecter'), {}).pipe(
      catchError(() => of(null)),
      map(() => this.fermerSession('volontaire')),
    );
  }

  tokenExpire(): boolean {
    const payload = this.payload();
    return payload === null || estExpire(payload);
  }

  /** Vide la session locale et renvoie vers la connexion (en gardant la page demandée si expirée). */
  fermerSession(raison: RaisonDeconnexion): void {
    const etaitConnecte = this._token() !== null;
    clearTimeout(this.minuteurExpiration);
    this.stockage.effacer();
    this._token.set(null);
    if (!etaitConnecte && raison === 'expiree') {
      return;
    }
    const queryParams = raison === 'expiree' ? { raison, returnUrl: this.router.url } : undefined;
    void this.router.navigate(['/connexion'], { queryParams });
  }

  private ouvrirSession(token: string): void {
    const payload = decoderJwt(token);
    if (!payload || estExpire(payload)) {
      this.stockage.effacer();
      this._token.set(null);
      return;
    }
    this.stockage.enregistrer(token);
    this._token.set(token);
    clearTimeout(this.minuteurExpiration);
    this.minuteurExpiration = setTimeout(
      () => this.fermerSession('expiree'),
      payload.exp * 1000 - Date.now(),
    );
  }
}
