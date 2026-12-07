import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from '../http/api-url';
import { ModifierUtilisateurRequest, Utilisateur } from '../models/api.models';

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

  /** GET /utilisateurs/{id} (admin ou soi-même). */
  recuperer(id: number): Observable<Utilisateur> {
    return this.http.get<Utilisateur>(`${this.url}/${id}`);
  }

  /** PUT /utilisateurs/{id} (admin ou soi-même). */
  modifier(id: number, modification: ModifierUtilisateurRequest): Observable<Utilisateur> {
    return this.http.put<Utilisateur>(`${this.url}/${id}`, modification);
  }

  /**
   * DELETE /utilisateurs/{id} (admin) : suppression logique, ses réservations à venir sont annulées.
   * 409 s'il possède encore des véhicules ou des covoiturages à venir ou en cours.
   */
  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
