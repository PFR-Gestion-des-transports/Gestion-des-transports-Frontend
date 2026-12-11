import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { CovoiturageApiService } from '../../../core/api/covoiturage-api.service';
import { ReservationVehiculeApiService } from '../../../core/api/reservation-vehicule-api.service';
import { VehiculeApiService } from '../../../core/api/vehicule-api.service';
import { Vehicule } from '../../../core/models/api.models';
import { covoiturage, reservationVehicule, vehicule } from '../../../core/testing/fabriques';
import { AnnonceCovoiturageFormComponent } from './annonce-covoiturage-form.component';

const maVoiture: Vehicule = {
  ...vehicule,
  id: 3,
  marque: 'Renault',
  modele: 'Clio',
  nombreDePlace: 3,
  estVehiculeService: false,
};

describe('AnnonceCovoiturageFormComponent', () => {
  const trajet = covoiturage(8, '2030-01-10T08:00:00', { vehiculeId: maVoiture.id });
  const covoiturageApi = {
    recuperer: vi.fn(() => of(trajet)),
    creer: vi.fn(() => of(trajet)),
    modifier: vi.fn(() => of(trajet)),
  };
  // Véhicule de service (id 7) réservé le 12/12/2026 de 08:00 à 18:00 (fabrique).
  const reservationApi = {
    mesReservations: vi.fn(() => of([reservationVehicule(1, '2026-12-12T08:00:00')])),
  };
  const vehiculeApi = { mesVehiculesDisponibles: vi.fn(() => of([maVoiture])) };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 1, 12, 0));
  });
  afterEach(() => vi.useRealTimers());

  async function creer(id?: string) {
    TestBed.configureTestingModule({
      imports: [AnnonceCovoiturageFormComponent],
      providers: [
        provideRouter([]),
        { provide: CovoiturageApiService, useValue: covoiturageApi },
        { provide: VehiculeApiService, useValue: vehiculeApi },
        { provide: ReservationVehiculeApiService, useValue: reservationApi },
      ],
    });
    const fixture = TestBed.createComponent(AnnonceCovoiturageFormComponent);
    if (id) {
      fixture.componentRef.setInput('id', id);
    }
    await fixture.whenStable();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    return { fixture, element: fixture.nativeElement as HTMLElement, navigate };
  }

  function saisir(element: HTMLElement, selecteur: string, valeur: string, rang = 0): void {
    const champ = element.querySelectorAll<HTMLInputElement>(selecteur)[rang];
    champ.value = valeur;
    champ.dispatchEvent(new Event('input'));
  }

  function vehiculesProposes(element: HTMLElement): string[] {
    return Array.from(element.querySelectorAll('label.option strong')).map(
      (e) => e.textContent?.trim() ?? '',
    );
  }

  function remplirTrajet(element: HTMLElement): void {
    for (const [rang, valeurs] of [
      ['12', 'rue de la République', 'Lyon'],
      ['3', 'avenue Jean Jaurès', 'Villeurbanne'],
    ].entries()) {
      saisir(element, '[formcontrolname="numeroRue"]', valeurs[0], rang);
      saisir(element, '[formcontrolname="rue"]', valeurs[1], rang);
      saisir(element, '[formcontrolname="ville"]', valeurs[2], rang);
    }
  }

  it('ne propose un véhicule de service que s’il est réservé sur tout le trajet', async () => {
    const { fixture, element } = await creer();
    expect(vehiculesProposes(element)).toEqual(['Renault Clio']);

    saisir(element, 'input[type="datetime-local"]', '2026-12-12T17:00');
    await fixture.whenStable();
    expect(vehiculesProposes(element)).toEqual(['Renault Clio', 'Peugeot 208']);

    saisir(element, 'input[type="datetime-local"]', '2026-12-12T17:30');
    await fixture.whenStable();
    expect(vehiculesProposes(element)).toEqual(['Renault Clio']);
  });

  it('publie l’annonce avec les places bornées par le véhicule', async () => {
    const { fixture, element, navigate } = await creer();
    remplirTrajet(element);
    saisir(element, 'input[type="datetime-local"]', '2026-12-15T08:00');
    await fixture.whenStable();
    element.querySelector<HTMLInputElement>('input[name="vehicule"]')?.click();
    element.querySelector<HTMLButtonElement>('[aria-label="Une place de plus"]')?.click();
    element.querySelector<HTMLButtonElement>('[aria-label="Une place de plus"]')?.click();
    element.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    await fixture.whenStable();

    expect(covoiturageApi.creer).toHaveBeenCalledWith({
      adresseDepart: { numeroRue: '12', rue: 'rue de la République', ville: 'Lyon' },
      adresseArrivee: { numeroRue: '3', rue: 'avenue Jean Jaurès', ville: 'Villeurbanne' },
      dateHeureDebut: '2026-12-15T08:00:00',
      dureeMinutes: 45,
      vehiculeId: maVoiture.id,
      nbrPlaceInitial: 2,
    });
    expect(navigate).toHaveBeenCalledWith('/covoiturages/mes-annonces');
  });

  it('n’envoie rien tant que le formulaire est incomplet', async () => {
    const { fixture, element } = await creer();
    element.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    await fixture.whenStable();
    expect(covoiturageApi.creer).not.toHaveBeenCalled();
    expect(element.textContent).toContain('Choisissez un véhicule.');
  });

  it('recopie l’annonce et envoie la modification', async () => {
    const { fixture, element } = await creer('8');
    expect(element.querySelector('h1')?.textContent).toBe('Modifier le covoiturage');
    expect(element.querySelector<HTMLInputElement>('input[type="datetime-local"]')?.value).toBe(
      '2030-01-10T08:00',
    );
    element.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    await fixture.whenStable();
    expect(covoiturageApi.modifier).toHaveBeenCalledWith(
      8,
      expect.objectContaining({ vehiculeId: maVoiture.id, nbrPlaceInitial: 3, dureeMinutes: 60 }),
    );
  });

  it('masque le formulaire à moins de 24 h du départ', async () => {
    covoiturageApi.recuperer.mockReturnValueOnce(of(covoiturage(8, '2026-12-02T08:00:00')));
    const { element } = await creer('8');
    expect(element.textContent).toContain('Ce covoiturage ne peut plus être modifié');
    expect(element.querySelector('form')).toBeNull();
  });
});
