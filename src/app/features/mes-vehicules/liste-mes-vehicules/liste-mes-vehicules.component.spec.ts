import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { VehiculeApiService } from '../../../core/api/vehicule-api.service';
import { ApiError } from '../../../core/http/api-error';
import { Vehicule } from '../../../core/models/api.models';
import { ListeMesVehiculesComponent } from './liste-mes-vehicules.component';

const zoe: Vehicule = {
  id: 201,
  immatriculation: 'FT-117-RS',
  marque: 'Renault',
  modele: 'Zoé',
  urlPhoto: '',
  co2Km: 0,
  nombreDePlace: 5,
  categorie: 'CITADINES_POLYVALENTES',
  motorisation: 'ELECTRIQUE',
  estVehiculeService: false,
  statutVehicule: 'EN_SERVICE',
  utilisateurId: 1,
};

describe('ListeMesVehiculesComponent', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
  });

  async function creer(vehicules: Vehicule[], supprimer = vi.fn(() => of(undefined))) {
    TestBed.configureTestingModule({
      imports: [ListeMesVehiculesComponent],
      providers: [
        provideRouter([]),
        {
          provide: VehiculeApiService,
          useValue: { mesVehicules: () => of(vehicules), supprimer },
        },
      ],
    });
    const fixture = TestBed.createComponent(ListeMesVehiculesComponent);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, supprimer };
  }

  it('affiche les véhicules avec leurs libellés et le bouton d’ajout', async () => {
    const { element } = await creer([zoe]);
    expect(element.querySelectorAll('app-carte-vehicule').length).toBe(1);
    expect(element.textContent).toContain('1 véhicule · 1 disponible pour un covoiturage');
    expect(element.textContent).toContain('Citadine polyvalente');
    expect(element.textContent).toContain('Électrique');
    expect(element.textContent).toContain('En service');
    expect(element.querySelector('a.bouton.accent')?.textContent).toContain('Ajouter un véhicule');
  });

  it('affiche aussi les véhicules qui ne sont pas en service, sans proposer de trajet', async () => {
    const c3: Vehicule = {
      ...zoe,
      id: 202,
      marque: 'Citroën',
      modele: 'C3',
      statutVehicule: 'EN_REPARATION',
    };
    const { element } = await creer([zoe, c3]);
    expect(element.textContent).toContain('2 véhicules · 1 disponible pour un covoiturage');
    const cartes = element.querySelectorAll('app-carte-vehicule');
    expect(cartes[1].textContent).toContain('En réparation');
    expect(cartes[1].textContent).toContain('Indisponible pour un covoiturage');
    expect(cartes[1].querySelector('.pastille.jaune')).not.toBeNull();
  });

  it("affiche l'état vide avec une seule action d'ajout", async () => {
    const { element } = await creer([]);
    expect(element.textContent).toContain("Aucun véhicule pour l'instant");
    const actions = element.querySelectorAll('a.bouton.accent');
    expect(actions.length).toBe(1);
    expect(actions[0].textContent).toContain('Ajouter mon premier véhicule');
  });

  it('supprime un véhicule après confirmation', async () => {
    const { fixture, element, supprimer } = await creer([zoe]);
    element
      .querySelector<HTMLButtonElement>('button[aria-label="Supprimer la Renault Zoé"]')
      ?.click();
    await fixture.whenStable();
    expect(element.querySelector('h2')?.textContent).toBe('Supprimer la Renault Zoé ?');
    element.querySelector<HTMLButtonElement>('button.danger')?.click();
    await fixture.whenStable();
    expect(supprimer).toHaveBeenCalledWith(201);
    expect(element.querySelector('app-confirmation')).toBeNull();
  });

  it('garde la confirmation ouverte avec le message du back en cas de conflit', async () => {
    const message = 'Impossible de supprimer un véhicule utilisé par des covoiturages à venir.';
    const { fixture, element } = await creer(
      [zoe],
      vi.fn(() => throwError(() => new ApiError(409, message))),
    );
    element
      .querySelector<HTMLButtonElement>('button[aria-label="Supprimer la Renault Zoé"]')
      ?.click();
    await fixture.whenStable();
    element.querySelector<HTMLButtonElement>('button.danger')?.click();
    await fixture.whenStable();
    expect(element.querySelector('app-confirmation [role="alert"]')?.textContent).toContain(
      message,
    );
  });
});
