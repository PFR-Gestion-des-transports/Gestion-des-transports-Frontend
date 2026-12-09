import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from '../http/api-url';
import {
  ModifierMotDePasseRequest,
  ModifierRolesRequest,
  ModifierUtilisateurRequest,
  Utilisateur,
} from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class UtilisateurApiService {
  private readonly http = inject(HttpClient);
  private readonly url = apiUrl('/utilisateurs');

  /** GET /utilisateurs (admin) : utilisateurs non supprimés. */
  lister(): Observable<Utilisateur[]> {
    return this.http.get<Utilisateur[]>(this.url);
  }

  /** GET /utilisateurs/me : profil de l'utilisateur connecté, avec son id et ses rôles. */
  moi(): Observable<Utilisateur> {
    return this.http.get<Utilisateur>(`${this.url}/me`);
  }

  /**
   * PATCH /utilisateurs/me/mot-de-passe : change le mot de passe de l'utilisateur connecté, qui
   * reste connecté. 400 si le mot de passe actuel est incorrect ou le nouveau hors 8 à 72 caractères.
   */
  changerMotDePasse(modification: ModifierMotDePasseRequest): Observable<void> {
    return this.http.patch<void>(`${this.url}/me/mot-de-passe`, modification);
  }

  /** GET /utilisateurs/{id} (admin ou soi-même). */
  recuperer(id: number): Observable<Utilisateur> {
    return this.http.get<Utilisateur>(`${this.url}/${id}`);
  }

  /** PUT /utilisateurs/{id} (admin ou soi-même). */
  modifier(id: number, modification: ModifierUtilisateurRequest): Observable<Utilisateur> {
    return this.http.put<Utilisateur>(`${this.url}/${id}`, modification);
  }

  /**
   * PATCH /utilisateurs/{id}/roles (admin) : nomme ou retire un administrateur (COLLABORATEUR est
   * toujours conservé). 409 si l'administrateur connecté retire ses propres droits.
   */
  modifierRoles(id: number, roles: ModifierRolesRequest): Observable<Utilisateur> {
    return this.http.patch<Utilisateur>(`${this.url}/${id}/roles`, roles);
  }

  /**
   * DELETE /utilisateurs/{id} (admin) : suppression logique, ses réservations à venir sont annulées.
   * 409 s'il possède encore des véhicules ou des covoiturages à venir ou en cours.
   */
  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
