import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { of } from 'rxjs';
import { VehiculeApiService } from '../../core/api/vehicule-api.service';
import { Vehicule } from '../../core/models/api.models';
import { MES_VEHICULES_ROUTES } from './mes-vehicules.routes';

const peugeot: Vehicule = {
  id: 200,
  immatriculation: 'GL-482-KD',
  marque: 'Peugeot',
  modele: '308 SW',
  urlPhoto: 'https://photos.exemple.fr/308.jpg',
  co2Km: 98,
  nombreDePlace: 5,
  categorie: 'COMPACTES',
  motorisation: 'HYBRIDE',
  estVehiculeService: false,
  statutVehicule: 'EN_SERVICE',
  utilisateurId: 1,
};

@Component({ imports: [RouterOutlet], template: '<router-outlet />' })
class RacineComponent {}

describe('Routes de Mes véhicules', () => {
  const api = {
    mesVehiculesDisponibles: vi.fn(() => of([peugeot])),
    recuperer: vi.fn(() => of(peugeot)),
    modifier: vi.fn(() => of({ ...peugeot, statutVehicule: 'EN_REPARATION' as const })),
    creer: vi.fn(() => of({ ...peugeot, id: 201, modele: '208' })),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    HTMLDialogElement.prototype.showModal = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [
            {
              path: '',
              component: RacineComponent,
              children: [{ path: 'mes-vehicules', children: MES_VEHICULES_ROUTES }],
            },
          ],
          withComponentInputBinding(),
        ),
        { provide: VehiculeApiService, useValue: api },
      ],
    });
  });

  for (const url of ['/mes-vehicules/200/modifier', '/mes-vehicules/nouveau']) {
    it(`revient à la liste quand on ferme la modale ouverte sur ${url}`, async () => {
      const harness = await RouterTestingHarness.create(url);
      const element: HTMLElement = harness.routeNativeElement as HTMLElement;
      const annuler = Array.from(element.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === 'Annuler',
      );
      annuler?.click();
      await harness.fixture.whenStable();
      expect(TestBed.inject(Router).url).toBe('/mes-vehicules');
    });
  }

  function bouton(element: HTMLElement, texte: string): HTMLButtonElement | undefined {
    return Array.from(element.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === texte,
    );
  }

  it('met à jour la carte modifiée sans recharger la liste', async () => {
    const harness = await RouterTestingHarness.create('/mes-vehicules/200/modifier');
    const element = harness.routeNativeElement as HTMLElement;
    bouton(element, 'Enregistrer les modifications')?.click();
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/mes-vehicules');
    expect(element.querySelectorAll('app-carte-vehicule').length).toBe(1);
    expect(element.querySelector('app-carte-vehicule')?.textContent).toContain('En réparation');
    expect(api.mesVehiculesDisponibles).toHaveBeenCalledTimes(1);
  });

  it('ajoute le véhicule créé à la liste sans la recharger', async () => {
    api.recuperer.mockClear();
    const harness = await RouterTestingHarness.create('/mes-vehicules/nouveau');
    const element = harness.routeNativeElement as HTMLElement;
    const form = element.querySelector('form');
    const champs: Record<string, string> = {
      immatriculation: 'HB-512-QS',
      marque: 'Peugeot',
      modele: '208',
      categorie: 'COMPACTES',
      urlPhoto: 'https://photos.exemple.fr/208.jpg',
    };
    for (const [nom, valeur] of Object.entries(champs)) {
      const champ = form?.querySelector<HTMLInputElement | HTMLSelectElement>(
        `[formcontrolname="${nom}"]`,
      );
      if (champ) {
        champ.value = valeur;
        champ.dispatchEvent(new Event(champ instanceof HTMLSelectElement ? 'change' : 'input'));
      }
    }
    Array.from(element.querySelectorAll<HTMLLabelElement>('label.pilule'))
      .find((l) => l.textContent?.trim() === 'Essence')
      ?.querySelector('input')
      ?.click();
    bouton(element, 'Ajouter le véhicule')?.click();
    await harness.fixture.whenStable();
    expect(api.creer).toHaveBeenCalled();
    expect(element.querySelectorAll('app-carte-vehicule').length).toBe(2);
    expect(api.mesVehiculesDisponibles).toHaveBeenCalledTimes(1);
  });
});
