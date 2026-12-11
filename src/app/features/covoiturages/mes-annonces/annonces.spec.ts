import { covoiturage } from '../../../core/testing/fabriques';
import { annoncesDeCategorie, presenterAnnonce } from './annonces';

describe('annonces', () => {
  const maintenant = new Date(2030, 2, 10, 12, 0);

  it('présente une annonce à venir à plus de 24 h : modifiable et annulable', () => {
    const annonce = presenterAnnonce(
      covoiturage(1, '2030-03-15T17:45:00', { dureeMinutes: 70 }),
      maintenant,
    );
    expect(annonce).toMatchObject({
      depart: 'Montpellier',
      arrivee: 'Nîmes',
      duree: '1 h 10',
      categorie: 'a-venir',
      placesPrises: 1,
      placesInitiales: 3,
      sieges: [true, false, false],
      modifiable: true,
      modificationBloquee: false,
      annulable: true,
      supprimable: false,
    });
  });

  it('bloque la modification à moins de 24 h du départ', () => {
    const annonce = presenterAnnonce(covoiturage(1, '2030-03-11T08:00:00'), maintenant);
    expect(annonce.modifiable).toBe(false);
    expect(annonce.modificationBloquee).toBe(true);
    expect(annonce.annulable).toBe(true);
  });

  it('propose la suppression d’une annonce sans place prise ou annulée', () => {
    const sansPassager = covoiturage(1, '2030-03-15T08:00:00', { nbrPlaceRestante: 3 });
    const annulee = covoiturage(2, '2030-03-15T08:00:00', { statut: 'ANNULE' });
    expect(presenterAnnonce(sansPassager, maintenant).supprimable).toBe(true);
    expect(presenterAnnonce(annulee, maintenant)).toMatchObject({
      categorie: 'annulees',
      supprimable: true,
      sieges: [false, false, false],
      annulable: false,
      modifiable: false,
    });
  });

  it('range un trajet en cours dans « À venir », sans action possible', () => {
    const annonce = presenterAnnonce(
      covoiturage(1, '2030-03-10T11:30:00', { statut: 'EN_COURS' }),
      maintenant,
    );
    expect(annonce).toMatchObject({
      categorie: 'a-venir',
      modifiable: false,
      modificationBloquee: false,
      annulable: false,
      supprimable: false,
    });
  });

  it('trie les trajets à venir du plus proche et les autres du plus récent', () => {
    const annonces = [
      covoiturage(1, '2030-03-20T08:00:00'),
      covoiturage(2, '2030-03-12T08:00:00'),
      covoiturage(3, '2030-03-01T08:00:00', { statut: 'TERMINE' }),
      covoiturage(4, '2030-03-05T08:00:00', { statut: 'TERMINE' }),
    ].map((c) => presenterAnnonce(c, maintenant));
    expect(annoncesDeCategorie(annonces, 'a-venir').map((a) => a.id)).toEqual([2, 1]);
    expect(annoncesDeCategorie(annonces, 'passees').map((a) => a.id)).toEqual([4, 3]);
    expect(annoncesDeCategorie(annonces, 'annulees')).toEqual([]);
  });
});
