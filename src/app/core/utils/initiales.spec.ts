import { initiales, initialesDepuisEmail } from './initiales';

describe('initiales', () => {
  it('prend la première lettre de chaque mot, en majuscules', () => {
    expect(initiales('julien', 'Roux')).toBe('JR');
  });

  it('découpe les noms composés et garde deux lettres au plus', () => {
    expect(initiales('Jean-Pierre', 'Martin')).toBe('JP');
  });

  it('ignore les mots vides', () => {
    expect(initiales('', ' Amina ')).toBe('A');
  });
});

describe('initialesDepuisEmail', () => {
  it('utilise les parties du nom avant « @ »', () => {
    expect(initialesDepuisEmail('camille.martin@exemple.fr')).toBe('CM');
  });

  it("donne une seule lettre si l'adresse n'a pas de séparateur", () => {
    expect(initialesDepuisEmail('titouanbailly@outlook.fr')).toBe('T');
  });
});
