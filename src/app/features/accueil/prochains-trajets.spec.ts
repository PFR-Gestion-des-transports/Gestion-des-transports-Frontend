import {
  covoiturage,
  reservationCovoiturage,
  reservationVehicule,
} from '../../core/testing/fabriques';
import { prochainsTrajets } from './prochains-trajets';

describe('prochainsTrajets', () => {
  it('fusionne les trois sources et trie par date de début', () => {
    const trajets = prochainsTrajets(
      [reservationCovoiturage(1, covoiturage(20, '2026-12-11T08:15:00'))],
      [covoiturage(30, '2026-12-09T17:45:00')],
      [reservationVehicule(4, '2026-12-10T07:30:00')],
      10,
    );

    expect(trajets.map((t) => t.cle)).toEqual([
      'conducteur-30',
      'vehicule-service-4',
      'passager-1',
    ]);
  });

  it('écarte les réservations et covoiturages terminés ou annulés', () => {
    const trajets = prochainsTrajets(
      [
        reservationCovoiturage(1, covoiturage(20, '2026-12-11T08:15:00'), 'ANNULEE'),
        reservationCovoiturage(2, covoiturage(21, '2026-12-11T08:15:00', { statut: 'ANNULE' })),
      ],
      [covoiturage(30, '2026-12-09T17:45:00', { statut: 'TERMINE' })],
      [reservationVehicule(4, '2026-12-10T07:30:00', 'TERMINEE')],
      10,
    );

    expect(trajets).toEqual([]);
  });

  it('garde les trajets en cours', () => {
    const trajets = prochainsTrajets(
      [],
      [covoiturage(30, '2026-12-09T17:45:00', { statut: 'EN_COURS' })],
      [reservationVehicule(4, '2026-12-10T07:30:00', 'COMMENCEE')],
      10,
    );

    expect(trajets).toHaveLength(2);
  });

  it('limite le nombre de trajets renvoyés', () => {
    const annonces = [
      covoiturage(1, '2026-12-09T08:00:00'),
      covoiturage(2, '2026-12-10T08:00:00'),
      covoiturage(3, '2026-12-11T08:00:00'),
    ];

    expect(prochainsTrajets([], annonces, [], 2).map((t) => t.cle)).toEqual([
      'conducteur-1',
      'conducteur-2',
    ]);
  });

  it('prépare les textes affichés pour chaque type de trajet', () => {
    const [passager, conducteur, service] = prochainsTrajets(
      [reservationCovoiturage(1, covoiturage(20, '2026-12-09T08:00:00'))],
      [covoiturage(30, '2026-12-10T08:00:00', { nbrPlaceRestante: 0 })],
      [reservationVehicule(4, '2026-12-11T08:00:00')],
      10,
    );

    expect(passager).toMatchObject({
      type: 'passager',
      depart: 'Montpellier',
      arrivee: 'Nîmes',
      avatar: 'JR',
      detail: 'Avec Julien R.',
      lien: '/covoiturages/20',
    });
    expect(conducteur).toMatchObject({
      type: 'conducteur',
      avatar: 'JR',
      detail: 'Vous conduisez · complet',
    });
    expect(service).toMatchObject({
      type: 'vehicule-service',
      depart: 'Peugeot 208',
      arrivee: null,
      avatar: '208',
      detail: 'FD-219-AB',
      lien: '/reservations',
    });
    expect(service.fin).toEqual(new Date(2026, 11, 12, 18, 0, 0));
  });
});
