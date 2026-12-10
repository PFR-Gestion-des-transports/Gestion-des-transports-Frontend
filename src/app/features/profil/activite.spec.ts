import { firstValueFrom, of, throwError } from 'rxjs';
import {
  covoiturage,
  reservationCovoiturage,
  reservationVehicule,
  vehicule,
} from '../../core/testing/fabriques';
import { chargerActivite, compterActivite } from './activite';

describe('compterActivite', () => {
  it('compte seulement ce qui est à venir ou en cours', () => {
    const [reservations, annonces, vehicules] = compterActivite(
      [
        reservationCovoiturage(1, covoiturage(20, '2026-12-11T08:15:00')),
        reservationCovoiturage(2, covoiturage(21, '2026-12-11T08:15:00'), 'ANNULEE'),
        reservationCovoiturage(3, covoiturage(22, '2026-12-01T08:15:00', { statut: 'TERMINE' })),
      ],
      [
        reservationVehicule(4, '2026-12-10T07:30:00', 'COMMENCEE'),
        reservationVehicule(5, '2026-12-01T07:30:00', 'TERMINEE'),
      ],
      [
        covoiturage(30, '2026-12-12T17:45:00'),
        covoiturage(31, '2026-12-12T17:45:00', { statut: 'ANNULE' }),
      ],
      [vehicule],
    );

    expect(reservations).toMatchObject({ nombre: 2, libelle: 'Réservations à venir' });
    expect(annonces).toMatchObject({ nombre: 1, libelle: 'Annonce de covoiturage à venir' });
    expect(vehicules).toMatchObject({ nombre: 1, lien: '/mes-vehicules' });
  });
});

describe('chargerActivite', () => {
  it('met à null le seul compteur dont la source échoue', async () => {
    const compteurs = await firstValueFrom(
      chargerActivite({
        reservationsCovoiturage: of([]),
        reservationsVehicule: of([]),
        annonces: throwError(() => new Error('500')),
        vehicules: of([vehicule]),
      }),
    );

    expect(compteurs.map((c) => c.nombre)).toEqual([0, null, 1]);
  });
});
