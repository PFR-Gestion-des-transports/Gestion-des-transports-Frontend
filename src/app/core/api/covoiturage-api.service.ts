import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import { apiUrl } from '../http/api-url';
import {
  Covoiturage,
  CreerCovoiturageRequest,
  ModifierCovoiturageRequest,
  ModifierPlacesCovoiturageRequest,
} from '../models/api.models';

export interface CriteresRechercheCovoiturage {
  villeDepart?: string;
  villeArrivee?: string;
  /** Jour du départ, format "2026-12-15". */
  date?: string;
}

/**
 * Annonces de covoiturage (toutes les routes demandent d'être connecté).
 * Règles du back : départ dans le futur, durée estimée obligatoire (1 à 1440 min), 1 place minimum
 * et pas plus que le véhicule moins le conducteur, pas de modification à moins de 24 h du départ.
 * Le véhicule est un véhicule personnel du conducteur, ou un véhicule de service qu'il a réservé
 * sur tout le trajet. Le statut passe seul à EN_COURS puis TERMINE (dateHeureDebut + dureeMinutes).
 */
@Injectable({ providedIn: 'root' })
export class CovoiturageApiService {
  private readonly http = inject(HttpClient);
  private readonly url = apiUrl('/covoiturages');

  /** GET /covoiturages/findall : toutes les annonces non supprimées, tous statuts confondus. */
  lister(): Observable<Covoiturage[]> {
    return this.http.get<Covoiturage[]>(`${this.url}/findall`);
  }

  /**
   * Recherche par ville de départ, d'arrivée et date.
   * @todo back : pas de route de recherche (D6). Filtrage côté front en attendant, à remplacer
   * par un GET /covoiturages?villeDepart=&villeArrivee=&date= quand il existera.
   */
  rechercher(criteres: CriteresRechercheCovoiturage): Observable<Covoiturage[]> {
    const contient = (valeur: string, recherche?: string): boolean =>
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

  /** GET /covoiturages/mes-annonces : covoiturages dont je suis le conducteur, du plus récent au plus ancien. */
  mesAnnonces(): Observable<Covoiturage[]> {
    return this.http.get<Covoiturage[]>(`${this.url}/mes-annonces`);
  }

  /** GET /covoiturages/{id}. 404 si introuvable ou supprimé. */
  recuperer(id: number): Observable<Covoiturage> {
    return this.http.get<Covoiturage>(`${this.url}/${id}`);
  }

  /** POST /covoiturages/create : annonce au statut PAS_COMMENCER. 400 si une règle est violée. */
  creer(covoiturage: CreerCovoiturageRequest): Observable<Covoiturage> {
    return this.http.post<Covoiturage>(`${this.url}/create`, covoiturage);
  }

  /**
   * PUT /covoiturages/{id} (admin ou conducteur). Ne change pas le statut : voir annuler().
   * 400 si commencé ou annulé, à moins de 24 h du départ (actuel ou nouveau), ou moins de places
   * que de passagers déjà inscrits ; 403 si ce n'est pas mon annonce.
   */
  modifier(id: number, covoiturage: ModifierCovoiturageRequest): Observable<Covoiturage> {
    return this.http.put<Covoiturage>(`${this.url}/${id}`, covoiturage);
  }

  /**
   * PATCH /covoiturages/{id}/places (admin ou conducteur) : places prises hors application.
   * 400 si déjà commencé ou si la valeur dépasse les places initiales moins les places réservées.
   */
  modifierPlaces(id: number, nbrPlaceRestante: number): Observable<Covoiturage> {
    const corps: ModifierPlacesCovoiturageRequest = { nbrPlaceRestante };
    return this.http.patch<Covoiturage>(`${this.url}/${id}/places`, corps);
  }

  /**
   * PATCH /covoiturages/{id}/annuler (admin ou conducteur) : annule l'annonce et les réservations
   * des passagers. 400 si le covoiturage n'est plus PAS_COMMENCER.
   */
  annuler(id: number): Observable<Covoiturage> {
    return this.http.patch<Covoiturage>(`${this.url}/${id}/annuler`, {});
  }

  /**
   * DELETE /covoiturages/{id} (admin ou conducteur) : suppression logique.
   * 400 si en cours ou terminé, 409 s'il a des passagers (il faut l'annuler).
   */
  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
