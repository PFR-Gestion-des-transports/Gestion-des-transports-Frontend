import { chevauche, periodeParDefaut } from './vehicules-disponibles';

describe('periodeParDefaut', () => {
  it('va de demain 8 h à après-demain 8 h', () => {
    const { debut, fin } = periodeParDefaut(new Date(2030, 11, 31, 22, 15));
    expect(debut).toEqual(new Date(2031, 0, 1, 8, 0));
    expect(fin).toEqual(new Date(2031, 0, 2, 8, 0));
  });
});

describe('chevauche', () => {
  const p = (debut: number, fin: number) => ({
    debut: new Date(2030, 0, debut, 8),
    fin: new Date(2030, 0, fin, 8),
  });

  it('repère deux périodes qui se recouvrent', () => {
    expect(chevauche(p(1, 3), p(2, 4))).toBe(true);
    expect(chevauche(p(2, 4), p(1, 3))).toBe(true);
    expect(chevauche(p(1, 5), p(2, 3))).toBe(true);
  });

  it('accepte deux périodes bout à bout', () => {
    expect(chevauche(p(1, 2), p(2, 3))).toBe(false);
    expect(chevauche(p(3, 4), p(1, 2))).toBe(false);
  });
});
