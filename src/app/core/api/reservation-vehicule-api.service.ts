import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from '../http/api-url';
import {
  ModifierReservationVehiculeRequest,
  ReservationVehicule,
  ReserverVehiculeServiceRequest,
} from '../models/api.models';

/**
 * Réservations de véhicules de service.
 * Règles du back : début dans le futur, durée entre 1 jour et 7 jours, pas de chevauchement.
 */
@Injectable({ providedIn: 'root' })
export class ReservationVehiculeApiService {
  private readonly http = inject(HttpClient);
  private readonly url = apiUrl('/reservations-vehicules');

  /** GET /reservations-vehicules/vehicule/{vehiculeId} : réservations actives (planning du véhicule). */
  listerActivesParVehicule(vehiculeId: number): Observable<ReservationVehicule[]> {
    return this.http.get<ReservationVehicule[]>(`${this.url}/vehicule/${vehiculeId}`);
  }

  /**
   * GET /reservations-vehicules/mes-reservations
   * @todo back : route absente (point C9 de l'audit).
   */
  mesReservations(): Observable<ReservationVehicule[]> {
    return this.http.get<ReservationVehicule[]>(`${this.url}/mes-reservations`);
  }

  /** POST /reservations-vehicules. 400 si une règle est violée. */
  reserver(reservation: ReserverVehiculeServiceRequest): Observable<ReservationVehicule> {
    return this.http.post<ReservationVehicule>(this.url, reservation);
  }

  /** PUT /reservations-vehicules/{id} (admin ou propriétaire). */
  modifier(
    id: number,
    modification: ModifierReservationVehiculeRequest,
  ): Observable<ReservationVehicule> {
    return this.http.put<ReservationVehicule>(`${this.url}/${id}`, modification);
  }

  /** PATCH /reservations-vehicules/{id}/annuler (admin ou propriétaire). */
  annuler(id: number): Observable<void> {
    return this.http.patch<void>(`${this.url}/${id}/annuler`, {});
  }
}
