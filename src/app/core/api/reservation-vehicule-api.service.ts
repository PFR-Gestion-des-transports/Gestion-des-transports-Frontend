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
 * Règles du back : véhicule de service EN_SERVICE, début dans le futur, durée entre 1 jour et
 * 7 jours, pas de chevauchement avec une autre réservation du véhicule.
 */
@Injectable({ providedIn: 'root' })
export class ReservationVehiculeApiService {
  private readonly http = inject(HttpClient);
  private readonly url = apiUrl('/reservations-vehicules');

  /**
   * GET /reservations-vehicules/vehicule/{vehiculeId} : réservations actives (planning du véhicule),
   * ouvert à tous ; l'auteur de chaque réservation n'y figure que par son prénom et son nom.
   */
  listerActivesParVehicule(vehiculeId: number): Observable<ReservationVehicule[]> {
    return this.http.get<ReservationVehicule[]>(`${this.url}/vehicule/${vehiculeId}`);
  }

  /**
   * GET /reservations-vehicules/vehicule/{vehiculeId}/historique (admin) : toutes les réservations du
   * véhicule, terminées et annulées comprises, de la plus récente à la plus ancienne.
   */
  historiqueParVehicule(vehiculeId: number): Observable<ReservationVehicule[]> {
    return this.http.get<ReservationVehicule[]>(`${this.url}/vehicule/${vehiculeId}/historique`);
  }

  /** GET /reservations-vehicules/mes-reservations : toutes mes réservations, de la plus récente à la plus ancienne. */
  mesReservations(): Observable<ReservationVehicule[]> {
    return this.http.get<ReservationVehicule[]>(`${this.url}/mes-reservations`);
  }

  /** POST /reservations-vehicules. 400 si une règle est violée. */
  reserver(reservation: ReserverVehiculeServiceRequest): Observable<ReservationVehicule> {
    return this.http.post<ReservationVehicule>(this.url, reservation);
  }

  /**
   * PUT /reservations-vehicules/{id} (admin ou propriétaire). 400 si déjà commencée ou si une règle
   * est violée ; 409 si un de mes covoiturages utilise ce véhicule hors des nouvelles dates.
   */
  modifier(
    id: number,
    modification: ModifierReservationVehiculeRequest,
  ): Observable<ReservationVehicule> {
    return this.http.put<ReservationVehicule>(`${this.url}/${id}`, modification);
  }

  /**
   * PATCH /reservations-vehicules/{id}/annuler (admin ou propriétaire). 400 si en cours, terminée
   * ou déjà annulée. Les covoiturages qui utilisaient ce véhicule sont annulés par le back.
   */
  annuler(id: number): Observable<void> {
    return this.http.patch<void>(`${this.url}/${id}/annuler`, {});
  }
}
