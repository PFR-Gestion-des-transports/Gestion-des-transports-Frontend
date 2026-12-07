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

  /** GET /reservations-covoiturage/findall : aujourd'hui TOUTES les réservations de tous (C4). */
  lister(): Observable<ReservationCovoiturage[]> {
    return this.http.get<ReservationCovoiturage[]>(`${this.url}/findall`);
  }

  /**
   * GET /reservations-covoiturage/mes-reservations
   * @todo back : route absente (point C9 de l'audit).
   */
  mesReservations(): Observable<ReservationCovoiturage[]> {
    return this.http.get<ReservationCovoiturage[]>(`${this.url}/mes-reservations`);
  }

  /** GET /reservations-covoiturage/{id}. */
  recuperer(id: number): Observable<ReservationCovoiturage> {
    return this.http.get<ReservationCovoiturage>(`${this.url}/${id}`);
  }

  /** POST /reservations-covoiturage/create. Covoiturage complet : 500 aujourd'hui (C6). */
  reserver(covoiturageId: number): Observable<ReservationCovoiturage> {
    const corps: CreerReservationCovoiturageRequest = { covoiturageId };
    return this.http.post<ReservationCovoiturage>(`${this.url}/create`, corps);
  }

  /** PUT /reservations-covoiturage/annuler (id dans le corps, D1). */
  annuler(reservationId: number): Observable<ReservationCovoiturage> {
    const corps: AnnulerReservationCovoiturageRequest = { reservationId };
    return this.http.put<ReservationCovoiturage>(`${this.url}/annuler`, corps);
  }

  /** DELETE /reservations-covoiturage/{id}. */
  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}
