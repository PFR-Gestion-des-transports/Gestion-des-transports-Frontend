import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from '../http/api-url';
import {
  CreerVehiculeRequest,
  ModifierVehiculeRequest,
  StatutVehicule,
  Vehicule,
} from '../models/api.models';
import { versIsoLocal } from '../utils/date-iso';

@Injectable({ providedIn: 'root' })
export class VehiculeApiService {
  private readonly http = inject(HttpClient);
  private readonly url = apiUrl('/vehicules');

  /** GET /vehicules/disponibles : mes véhicules personnels EN_SERVICE (pour proposer un covoiturage). */
  mesVehiculesDisponibles(): Observable<Vehicule[]> {
    return this.http.get<Vehicule[]>(`${this.url}/disponibles`);
  }

  /** GET /vehicules/service/mes-reservations : véhicules de service que j'ai réservés sur la période. */
  vehiculesServiceReservesParMoi(debut: Date, fin: Date): Observable<Vehicule[]> {
    const params = new HttpParams()
      .set('dateDebut', versIsoLocal(debut))
      .set('dateFin', versIsoLocal(fin));
    return this.http.get<Vehicule[]>(`${this.url}/service/mes-reservations`, { params });
  }

  /**
   * GET /vehicules/service : véhicules de service réservables, filtrés sur une période.
   * @todo back : route absente (point C8 de l'audit). Paramètres à confirmer avec l'équipe back.
   */
  listerVehiculesService(periode?: { debut: Date; fin: Date }): Observable<Vehicule[]> {
    let params = new HttpParams();
    if (periode) {
      params = params
        .set('dateDebut', versIsoLocal(periode.debut))
        .set('dateFin', versIsoLocal(periode.fin));
    }
    return this.http.get<Vehicule[]>(`${this.url}/service`, { params });
  }

  /** GET /vehicules/{id} (admin ou propriétaire ; 403 sur un véhicule de service, C8). */
  recuperer(id: number): Observable<Vehicule> {
    return this.http.get<Vehicule>(`${this.url}/${id}`);
  }

  /** POST /vehicules : véhicule personnel. 409 si immatriculation déjà prise. */
  creer(vehicule: CreerVehiculeRequest): Observable<Vehicule> {
    return this.http.post<Vehicule>(this.url, vehicule);
  }

  /** POST /vehicules/service (admin). */
  creerVehiculeService(vehicule: CreerVehiculeRequest): Observable<Vehicule> {
    return this.http.post<Vehicule>(`${this.url}/service`, vehicule);
  }

  /** PUT /vehicules/{id} (admin ou propriétaire). */
  modifier(id: number, vehicule: ModifierVehiculeRequest): Observable<Vehicule> {
    return this.http.put<Vehicule>(`${this.url}/${id}`, vehicule);
  }

  /** PATCH /vehicules/{id}/statut (admin ou propriétaire). */
  modifierStatut(id: number, statutVehicule: StatutVehicule): Observable<Vehicule> {
    return this.http.patch<Vehicule>(`${this.url}/${id}/statut`, { statutVehicule });
  }

  /** DELETE /vehicules/{id}. 409 si réservations actives. */
  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
