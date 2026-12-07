import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from '../http/api-url';
import { ModifierUtilisateurRequest, Utilisateur } from '../models/api.models';

@Injectable({ providedIn: 'root' })
export class UtilisateurApiService {
  private readonly http = inject(HttpClient);
  private readonly url = apiUrl('/utilisateurs');

  /** GET /utilisateurs (admin). */
  lister(): Observable<Utilisateur[]> {
    return this.http.get<Utilisateur[]>(this.url);
  }

  /** GET /utilisateurs/{id} (admin ou soi-même). */
  recuperer(id: number): Observable<Utilisateur> {
    return this.http.get<Utilisateur>(`${this.url}/${id}`);
  }

  /** PUT /utilisateurs/{id} (admin ou soi-même). */
  modifier(id: number, modification: ModifierUtilisateurRequest): Observable<Utilisateur> {
    return this.http.put<Utilisateur>(`${this.url}/${id}`, modification);
  }

  /** DELETE /utilisateurs/{id} (admin). Renvoie 500 si l'utilisateur a des véhicules (M8). */
  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  /**
   * GET /utilisateurs/me : profil de l'utilisateur connecté.
   * @todo back : route absente (point C7 de l'audit). Aujourd'hui « me » est lu comme un id : erreur.
   */
  moi(): Observable<Utilisateur> {
    return this.http.get<Utilisateur>(`${this.url}/me`);
  }
}
