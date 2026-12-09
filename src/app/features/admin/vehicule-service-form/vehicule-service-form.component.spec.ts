import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { VehiculeApiService } from '../../../core/api/vehicule-api.service';
import { Vehicule } from '../../../core/models/api.models';
import { Flotte } from '../flotte';
import { VehiculeServiceFormComponent } from './vehicule-service-form.component';

const clio: Vehicule = {
  id: 100,
  immatriculation: 'FD-219-AB',
  marque: 'Renault',
  modele: 'Clio',
  urlPhoto: 'https://photos.exemple.fr/clio.jpg',
  co2Km: 110,
  nombreDePlace: 5,
  categorie: 'COMPACTES',
  motorisation: 'ESSENCE',
  estVehiculeService: true,
  statutVehicule: 'EN_SERVICE',
  utilisateurId: 99,
};

describe('VehiculeServiceFormComponent', () => {
  const api = {
    recuperer: vi.fn(() => of(clio)),
    creerVehiculeService: vi.fn(() => of(clio)),
    modifier: vi.fn(() => of(clio)),
  };
  const flotte = { vehicule: vi.fn(), enregistre: vi.fn(), reservationAnnulee: vi.fn() };

  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    vi.clearAllMocks();
  });

  async function creer(id?: string) {
    TestBed.configureTestingModule({
      imports: [VehiculeServiceFormComponent],
      providers: [
        provideRouter([]),
        { provide: VehiculeApiService, useValue: api },
        { provide: Flotte, useValue: flotte },
      ],
    });
    const fixture = TestBed.createComponent(VehiculeServiceFormComponent);
    if (id) {
      fixture.componentRef.setInput('id', id);
    }
    await fixture.whenStable();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    return { fixture, element: fixture.nativeElement as HTMLElement, navigate };
  }

  it('affiche le formulaire de création d’un véhicule de service', async () => {
    const { element } = await creer();
    expect(element.querySelector('h2')?.textContent).toBe('Ajouter un véhicule de service');
    expect(element.querySelector('app-formulaire-vehicule')).not.toBeNull();
  });

  it('prévient des annulations quand le véhicule sort du service, puis met la flotte à jour', async () => {
    const { fixture, element, navigate } = await creer('100');
    expect(element.querySelector('h2')?.textContent).toBe('Modifier la Renault Clio');
    Array.from(element.querySelectorAll<HTMLLabelElement>('label.pilule'))
      .find((l) => l.textContent?.trim() === 'Hors service')
      ?.querySelector('input')
      ?.click();
    await fixture.whenStable();
    expect(element.textContent).toContain('Ses réservations en cours ou à venir seront annulées');

    element.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    await fixture.whenStable();
    expect(api.modifier).toHaveBeenCalledWith(
      100,
      expect.objectContaining({ statutVehicule: 'HORS_SERVICE' }),
    );
    expect(api.creerVehiculeService).not.toHaveBeenCalled();
    expect(flotte.enregistre).toHaveBeenCalledWith(clio);
    expect(navigate).toHaveBeenCalled();
  });
});
