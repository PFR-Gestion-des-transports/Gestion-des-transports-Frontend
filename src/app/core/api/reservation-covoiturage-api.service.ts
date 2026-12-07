import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { apiUrl } from '../http/api-url';
import {
  AnnulerReservationCovoiturageRequest,
  CreerReservationCovoiturageRequest,
  ReservationCovoiturage,
} from '../models/api.models';

/** Réservations de places dans un covoiturage (côté passager). */
@Injectable({ providedIn: 'root' })
export class ReservationCovoiturageApiService {
  private readonly http = inject(HttpClient);
  private readonly url = apiUrl('/reservations-covoiturage');

  /** GET /reservations-covoiturage/findall : toutes les réservations pour un admin, les miennes sinon. */
  lister(): Observable<ReservationCovoiturage[]> {
    return this.http.get<ReservationCovoiturage[]>(`${this.url}/findall`);
  }

  /** GET /reservations-covoiturage/mes-reservations : mes réservations de passager. */
  mesReservations(): Observable<ReservationCovoiturage[]> {
    return this.http.get<ReservationCovoiturage[]>(`${this.url}/mes-reservations`);
  }

  /** GET /reservations-covoiturage/{id} (admin ou passager). 403 si ce n'est pas ma réservation. */
  recuperer(id: number): Observable<ReservationCovoiturage> {
    return this.http.get<ReservationCovoiturage>(`${this.url}/${id}`);
  }

  /**
   * POST /reservations-covoiturage/create : réserve une place pour moi.
   * 400 si le covoiturage est commencé, terminé ou annulé, ou si j'en suis le conducteur ;
   * 409 si j'y ai déjà une réservation ou s'il est complet.
   */
  reserver(covoiturageId: number): Observable<ReservationCovoiturage> {
    const corps: CreerReservationCovoiturageRequest = { covoiturageId };
    return this.http.post<ReservationCovoiturage>(`${this.url}/create`, corps);
  }

  /**
   * PUT /reservations-covoiturage/annuler (admin ou passager, id dans le corps, D1) : rend la place.
   * 400 si la réservation n'est plus PAS_COMMENCEE.
   */
  annuler(reservationId: number): Observable<ReservationCovoiturage> {
    const corps: AnnulerReservationCovoiturageRequest = { reservationId };
    return this.http.put<ReservationCovoiturage>(`${this.url}/annuler`, corps);
  }

  /**
   * DELETE /reservations-covoiturage/{id} (admin ou passager) : suppression logique, la réservation
   * est annulée si elle était active. 400 si le trajet est en cours.
   */
  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
