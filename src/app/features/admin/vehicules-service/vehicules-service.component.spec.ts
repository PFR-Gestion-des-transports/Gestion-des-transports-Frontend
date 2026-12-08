import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { VehiculeApiService } from '../../../core/api/vehicule-api.service';
import { ApiError } from '../../../core/http/api-error';
import { VehiculeFlotte } from '../../../core/models/api.models';
import { VehiculesServiceComponent } from './vehicules-service.component';

function vehicule(id: number, modif: Partial<VehiculeFlotte> = {}): VehiculeFlotte {
  return {
    id,
    immatriculation: `AA-${id}-BB`,
    marque: 'Renault',
    modele: 'Clio',
    urlPhoto: '',
    co2Km: 110,
    nombreDePlace: 5,
    categorie: 'COMPACTES',
    motorisation: 'ESSENCE',
    estVehiculeService: true,
    statutVehicule: 'EN_SERVICE',
    utilisateurId: 99,
    nombreReservationsActives: 0,
    ...modif,
  };
}

const clio = vehicule(100, { nombreReservationsActives: 2 });
const kangoo = vehicule(101, { modele: 'Kangoo', statutVehicule: 'EN_REPARATION' });
const duster = vehicule(102, {
  marque: 'Dacia',
  modele: 'Duster',
  immatriculation: 'DM-641-VC',
  statutVehicule: 'HORS_SERVICE',
});

describe('VehiculesServiceComponent', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
  });

  async function creer(flotte: VehiculeFlotte[], supprimer = vi.fn(() => of(undefined))) {
    const flotteService = vi.fn(() => of(flotte));
    TestBed.configureTestingModule({
      imports: [VehiculesServiceComponent],
      providers: [
        provideRouter([]),
        { provide: VehiculeApiService, useValue: { flotteService, supprimer } },
      ],
    });
    const fixture = TestBed.createComponent(VehiculesServiceComponent);
    await fixture.whenStable();
    return {
      fixture,
      composant: fixture.componentInstance,
      element: fixture.nativeElement as HTMLElement,
      supprimer,
      flotteService,
    };
  }

  function cliquerFiltre(element: HTMLElement, libelle: string): void {
    Array.from(element.querySelectorAll<HTMLButtonElement>('.filtres button'))
      .find((b) => b.textContent?.includes(libelle))
      ?.click();
  }

  it('affiche toute la flotte, quel que soit le statut, avec les compteurs', async () => {
    const { element } = await creer([clio, kangoo, duster]);
    expect(element.querySelectorAll('app-carte-vehicule').length).toBe(3);
    expect(element.textContent).toContain('3 véhicules · 1 en service');
    expect(element.textContent).toContain('2 réservations en cours ou à venir');
    expect(element.textContent).toContain('Historique des réservations');
    expect(element.textContent).toContain('Hors service · 1');
  });

  it('filtre par statut et par recherche', async () => {
    const { fixture, element } = await creer([clio, kangoo, duster]);
    cliquerFiltre(element, 'En réparation');
    await fixture.whenStable();
    expect(element.querySelectorAll('app-carte-vehicule').length).toBe(1);
    expect(element.textContent).toContain('Kangoo');

    cliquerFiltre(element, 'Tous');
    const champ = element.querySelector<HTMLInputElement>('input[type="search"]');
    if (champ) {
      champ.value = 'dm-641';
      champ.dispatchEvent(new Event('input'));
    }
    await fixture.whenStable();
    expect(element.querySelectorAll('app-carte-vehicule').length).toBe(1);
    expect(element.textContent).toContain('Duster');
  });

  it("affiche l'état vide avec une seule action d'ajout", async () => {
    const { element } = await creer([]);
    expect(element.textContent).toContain('Aucun véhicule de service');
    const actions = element.querySelectorAll('a.bouton.accent');
    expect(actions.length).toBe(1);
    expect(actions[0].textContent).toContain('Ajouter le premier véhicule de service');
  });

  it('met la flotte à jour sans la recharger, sauf si un véhicule réservé quitte le service', async () => {
    const { fixture, composant, element, flotteService } = await creer([clio, kangoo]);
    composant.enregistre({ ...kangoo, modele: 'Kangoo Van' });
    composant.enregistre(vehicule(103, { modele: 'Mégane' }));
    await fixture.whenStable();
    expect(element.textContent).toContain('Kangoo Van');
    expect(element.textContent).toContain('Mégane');
    expect(flotteService).toHaveBeenCalledTimes(1);

    composant.reservationAnnulee(100);
    await fixture.whenStable();
    expect(element.textContent).toContain('1 réservation en cours ou à venir');

    composant.enregistre({ ...clio, statutVehicule: 'HORS_SERVICE' });
    await fixture.whenStable();
    expect(flotteService).toHaveBeenCalledTimes(2);
  });

  it('garde la confirmation de suppression ouverte avec le message du back', async () => {
    const message = 'Impossible : ce véhicule a des réservations à venir.';
    const { fixture, element } = await creer(
      [clio],
      vi.fn(() => throwError(() => new ApiError(409, message))),
    );
    element
      .querySelector<HTMLButtonElement>('button[aria-label="Supprimer la Renault Clio"]')
      ?.click();
    await fixture.whenStable();
    element.querySelector<HTMLButtonElement>('button.danger')?.click();
    await fixture.whenStable();
    expect(element.querySelector('app-confirmation [role="alert"]')?.textContent).toContain(
      message,
    );
  });
});
