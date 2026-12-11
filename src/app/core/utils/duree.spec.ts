import { libelleDuree, libelleMinutes } from './duree';

describe('libelleDuree', () => {
  const debut = new Date(2030, 2, 30, 8, 0);
  const apres = (heures: number) => new Date(debut.getTime() + heures * 3_600_000);

  it.each([
    [24, '1 jour'],
    [34, '1 jour et 10 h'],
    [72, '3 jours'],
    [6, '6 h'],
    [24 * 7, '7 jours'],
  ])('%i h donnent « %s »', (heures, attendu) => {
    expect(libelleDuree(debut, apres(heures))).toBe(attendu);
  });

  it('renvoie une chaîne vide si la fin ne suit pas le début', () => {
    expect(libelleDuree(debut, debut)).toBe('');
    expect(libelleDuree(debut, apres(-2))).toBe('');
  });
});

describe('libelleMinutes', () => {
  it.each([
    [45, '45 min'],
    [60, '1 h'],
    [90, '1 h 30'],
    [125, '2 h 05'],
  ])('%i min donnent « %s »', (minutes, attendu) => {
    expect(libelleMinutes(minutes)).toBe(attendu);
  });
});
