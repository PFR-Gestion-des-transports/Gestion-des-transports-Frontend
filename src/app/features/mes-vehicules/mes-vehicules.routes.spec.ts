import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterOutlet } from '@angular/router';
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
  urlPhoto: '',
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
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          {
            path: '',
            component: RacineComponent,
            children: [{ path: 'mes-vehicules', children: MES_VEHICULES_ROUTES }],
          },
        ]),
        {
          provide: VehiculeApiService,
          useValue: {
            mesVehiculesDisponibles: () => of([peugeot]),
            recuperer: () => of(peugeot),
          },
        },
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
});
