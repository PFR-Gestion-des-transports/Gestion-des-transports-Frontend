import { FormControl } from '@angular/forms';
import { covoiturage, reservationVehicule } from '../testing/fabriques';
import {
  departApres,
  estModifiable,
  finEstimee,
  limiteModification,
  reservationCouvre,
} from './covoiturage';

describe('règles de covoiturage', () => {
  it('calcule l’arrivée estimée', () => {
    expect(finEstimee(new Date(2030, 0, 1, 8, 0), 135)).toEqual(new Date(2030, 0, 1, 10, 15));
  });

  describe('estModifiable', () => {
    const trajet = covoiturage(1, '2030-01-10T08:00:00');

    it('fixe la limite 24 h avant le départ', () => {
      expect(limiteModification(new Date(2030, 0, 10, 8, 0))).toEqual(new Date(2030, 0, 9, 8, 0));
    });
    it('accepte jusqu’à la limite, refuse après', () => {
      expect(estModifiable(trajet, new Date(2030, 0, 9, 8, 0))).toBe(true);
      expect(estModifiable(trajet, new Date(2030, 0, 9, 8, 1))).toBe(false);
    });
    it('refuse un covoiturage qui n’est plus à venir', () => {
      const annule = covoiturage(1, '2030-01-10T08:00:00', { statut: 'ANNULE' });
      expect(estModifiable(annule, new Date(2030, 0, 1))).toBe(false);
    });
  });

  describe('reservationCouvre', () => {
    // Réservation du 12/12 08:00 au 12/12 18:00 (fabrique).
    const reservation = reservationVehicule(1, '2026-12-12T08:00:00');
    const le12 = (h: number, m = 0) => new Date(2026, 11, 12, h, m);

    it('accepte un trajet compris dans la réservation, bornes incluses', () => {
      expect(reservationCouvre(reservation, le12(8), le12(18))).toBe(true);
      expect(reservationCouvre(reservation, le12(9), le12(10))).toBe(true);
    });
    it('refuse un trajet qui dépasse', () => {
      expect(reservationCouvre(reservation, le12(7, 59), le12(9))).toBe(false);
      expect(reservationCouvre(reservation, le12(17), le12(18, 1))).toBe(false);
    });
    it('ignore une réservation annulée ou terminée', () => {
      const annulee = reservationVehicule(1, '2026-12-12T08:00:00', 'ANNULEE');
      expect(reservationCouvre(annulee, le12(9), le12(10))).toBe(false);
    });
  });

  describe('departApres', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.setSystemTime(new Date(2030, 0, 1, 12, 0));
    });
    afterEach(() => vi.useRealTimers());

    const erreurs = (valeur: string, delai: number) =>
      new FormControl(valeur, departApres(delai)).errors;

    it('exige un départ futur en création', () => {
      expect(erreurs('2030-01-01T12:01', 0)).toBeNull();
      expect(erreurs('2030-01-01T12:00', 0)).toEqual({ departTropTot: true });
    });
    it('exige au moins 24 h en modification', () => {
      expect(erreurs('2030-01-02T12:00', 24)).toBeNull();
      expect(erreurs('2030-01-02T11:59', 24)).toEqual({ departTropTot: true });
    });
    it('laisse le champ vide au validateur required', () => {
      expect(erreurs('', 0)).toBeNull();
    });
  });
});
