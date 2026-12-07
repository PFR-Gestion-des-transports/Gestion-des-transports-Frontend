import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { apiUrl } from '../http/api-url';
import {
  Covoiturage,
  CreerCovoiturageRequest,
  ModifierCovoiturageRequest,
} from '../models/api.models';

export interface CriteresRechercheCovoiturage {
  villeDepart?: string;
  villeArrivee?: string;
  /** Jour du départ, format "2026-12-15". */
  date?: string;
}

/**
 * Annonces de covoiturage.
 * Règles du back : 1 place minimum et pas plus que le véhicule, pas de modification à moins de 24 h du départ.
 */
@Injectable({ providedIn: 'root' })
export class CovoiturageApiService {
  private readonly http = inject(HttpClient);
  private readonly url = apiUrl('/covoiturages');

  /** GET /covoiturages/findall : toutes les annonces. */
  lister(): Observable<Covoiturage[]> {
    return this.http.get<Covoiturage[]>(`${this.url}/findall`);
  }

  /**
   * Recherche par ville de départ, d'arrivée et date.
   * @todo back : pas de route de recherche (D6). Filtrage côté front en attendant, à remplacer
   * par un GET /covoiturages?villeDepart=&villeArrivee=&date= quand il existera.
   */
  rechercher(criteres: CriteresRechercheCovoiturage): Observable<Covoiturage[]> {
    const contient = (valeur: string, recherche?: string) =>
      !recherche || valeur.toLowerCase().includes(recherche.trim().toLowerCase());
    return this.lister().pipe(
      map((covoiturages) =>
        covoiturages.filter(
          (c) =>
            contient(c.adresseDepart.ville, criteres.villeDepart) &&
            contient(c.adresseArrivee.ville, criteres.villeArrivee) &&
            (!criteres.date || c.dateHeureDebut.startsWith(criteres.date)),
        ),
      ),
    );
  }

  /**
   * GET /covoiturages/mes-annonces : covoiturages dont je suis le conducteur.
   * @todo back : route absente (point C9 de l'audit).
   */
  mesAnnonces(): Observable<Covoiturage[]> {
    return this.http.get<Covoiturage[]>(`${this.url}/mes-annonces`);
  }

  /** GET /covoiturages/{id}. */
  recuperer(id: number): Observable<Covoiturage> {
    return this.http.get<Covoiturage>(`${this.url}/${id}`);
  }

  /** POST /covoiturages/create. */
  creer(covoiturage: CreerCovoiturageRequest): Observable<Covoiturage> {
    return this.http.post<Covoiturage>(`${this.url}/create`, covoiturage);
  }

  /** PUT /covoiturages/{id} (propriétaire). Cassé côté back tant que C2 n'est pas corrigé. */
  modifier(id: number, covoiturage: ModifierCovoiturageRequest): Observable<Covoiturage> {
    return this.http.put<Covoiturage>(`${this.url}/${id}`, covoiturage);
  }

  /** PATCH /covoiturages/{id}/places (propriétaire). */
  modifierPlaces(id: number, nbrPlaceRestante: number): Observable<Covoiturage> {
    return this.http.patch<Covoiturage>(`${this.url}/${id}/places`, { nbrPlaceRestante });
  }

  /** DELETE /covoiturages/{id} (propriétaire). 400 si en cours ou terminé. */
  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
