import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { apiUrl } from '../http/api-url';
import { Covoiturage } from '../models/api.models';
import { CovoiturageApiService } from './covoiturage-api.service';

function covoiturage(id: number, depart: string, arrivee: string, date: string): Covoiturage {
  const adresse = (ville: string) => ({ id, ville, rue: 'rue', numeroRue: '1' });
  return {
    id,
    nbrPlaceInitial: 3,
    nbrPlaceRestante: 2,
    dateHeureDebut: date,
    dureeMinutes: 60,
    adresseDepart: adresse(depart),
    adresseArrivee: adresse(arrivee),
    statut: 'PAS_COMMENCER',
    vehiculeId: 1,
    conducteur: { id: 1, prenom: 'Ada', nom: 'Lovelace' },
  };
}

describe('CovoiturageApiService', () => {
  let service: CovoiturageApiService;
  let backend: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CovoiturageApiService);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  it('annule par PATCH /covoiturages/{id}/annuler', () => {
    service.annuler(7).subscribe();
    const requete = backend.expectOne(apiUrl('/covoiturages/7/annuler'));
    expect(requete.request.method).toBe('PATCH');
    requete.flush(covoiturage(7, 'Nantes', 'Rennes', '2026-12-15T08:30:00'));
  });

  it('filtre la recherche par villes (sans casse) et par jour', () => {
    let resultat: Covoiturage[] = [];
    service
      .rechercher({ villeDepart: ' nantes', villeArrivee: 'REN', date: '2026-12-15' })
      .subscribe((liste) => (resultat = liste));
    backend
      .expectOne(apiUrl('/covoiturages/findall'))
      .flush([
        covoiturage(1, 'Nantes', 'Rennes', '2026-12-15T08:30:00'),
        covoiturage(2, 'Nantes', 'Rennes', '2026-12-16T08:30:00'),
        covoiturage(3, 'Angers', 'Rennes', '2026-12-15T08:30:00'),
      ]);
    expect(resultat.map((c) => c.id)).toEqual([1]);
  });
});
