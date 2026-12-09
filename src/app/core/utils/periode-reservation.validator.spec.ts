import { FormControl, FormGroup } from '@angular/forms';
import { validerPeriodeReservation } from './periode-reservation.validator';

describe('validerPeriodeReservation', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2030, 0, 1, 12));
  });
  afterEach(() => vi.useRealTimers());

  function valider(debut: string, fin: string) {
    return new FormGroup(
      {
        dateHeureDebut: new FormControl(debut),
        dateHeureFin: new FormControl(fin),
      },
      { validators: validerPeriodeReservation },
    ).errors;
  }

  it('accepte les bornes de 1 et 7 jours calendaires', () => {
    expect(valider('2030-03-30T08:30', '2030-03-31T08:30')).toBeNull();
    expect(valider('2030-03-30T08:30', '2030-04-06T08:30')).toBeNull();
  });
  it.each(['2030-03-31T08:29', '2030-04-06T08:31', '2030-03-29T08:30'])(
    'refuse une fin hors des bornes : %s',
    (fin) => {
      expect(valider('2030-03-30T08:30', fin)).toEqual({ dureeInvalide: true });
    },
  );
  it('refuse une date passée ou illisible', () => {
    expect(valider('2029-12-01T08:30', '2029-12-02T08:30')).toEqual({ debutPasse: true });
    expect(valider('invalide', '2030-03-31T08:30')).toEqual({ datesInvalides: true });
  });
  it('laisse les champs vides au validateur required', () => {
    expect(valider('', '')).toBeNull();
  });
});
