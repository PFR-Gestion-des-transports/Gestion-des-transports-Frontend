import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from '../http/api-url';
import {
  CreerVehiculeRequest,
  ModifierVehiculeRequest,
  StatutVehicule,
  Vehicule,
  VehiculeFlotte,
} from '../models/api.models';
import { versIsoLocal } from '../utils/date-iso';

@Injectable({ providedIn: 'root' })
export class VehiculeApiService {
  private readonly http = inject(HttpClient);
  private readonly url = apiUrl('/vehicules');

  /**
   * GET /vehicules/mes-vehicules : tous mes véhicules personnels, quel que soit leur statut
   * (en service, en réparation, hors service), sans les véhicules supprimés.
   */
  mesVehicules(): Observable<Vehicule[]> {
    return this.http.get<Vehicule[]>(`${this.url}/mes-vehicules`);
  }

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
   * GET /vehicules/service : véhicules de service EN_SERVICE. Avec une période, seulement ceux
   * qui n'ont aucune réservation active dessus. 400 si la fin n'est pas après le début.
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

  /**
   * GET /vehicules/service/flotte (admin) : toute la flotte de service, quel que soit le statut,
   * avec le nombre de réservations en cours ou à venir de chaque véhicule.
   */
  flotteService(): Observable<VehiculeFlotte[]> {
    return this.http.get<VehiculeFlotte[]>(`${this.url}/service/flotte`);
  }

  /** GET /vehicules/{id} : véhicule de service pour tous, véhicule personnel pour l'admin ou le propriétaire (403 sinon). */
  recuperer(id: number): Observable<Vehicule> {
    return this.http.get<Vehicule>(`${this.url}/${id}`);
  }

  /** POST /vehicules : véhicule personnel. 409 si immatriculation déjà prise. */
  creer(vehicule: CreerVehiculeRequest): Observable<Vehicule> {
    return this.http.post<Vehicule>(this.url, vehicule);
  }

  /** POST /vehicules/service (admin). 409 si immatriculation déjà prise. */
  creerVehiculeService(vehicule: CreerVehiculeRequest): Observable<Vehicule> {
    return this.http.post<Vehicule>(`${this.url}/service`, vehicule);
  }

  /** PUT /vehicules/{id} (admin ou propriétaire). 409 si immatriculation déjà prise. */
  modifier(id: number, vehicule: ModifierVehiculeRequest): Observable<Vehicule> {
    return this.http.put<Vehicule>(`${this.url}/${id}`, vehicule);
  }

  /** PATCH /vehicules/{id}/statut (admin ou propriétaire). */
  modifierStatut(id: number, statutVehicule: StatutVehicule): Observable<Vehicule> {
    return this.http.patch<Vehicule>(`${this.url}/${id}/statut`, { statutVehicule });
  }

  /**
   * DELETE /vehicules/{id} (admin ou propriétaire) : suppression logique.
   * 409 si réservations actives ou covoiturages à venir ou en cours (le passer hors service d'abord).
   */
  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
