import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of } from 'rxjs';
import { VehiculeApiService } from '../../../core/api/vehicule-api.service';
import { Vehicule } from '../../../core/models/api.models';
import { VehiculeFormComponent } from './vehicule-form.component';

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

describe('VehiculeFormComponent', () => {
  const api = {
    recuperer: vi.fn(() => of(peugeot)),
    creer: vi.fn(() => of(peugeot)),
    modifier: vi.fn(() => of(peugeot)),
  };

  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    vi.clearAllMocks();
  });

  async function creer(id?: string) {
    TestBed.configureTestingModule({
      imports: [VehiculeFormComponent],
      providers: [provideRouter([]), { provide: VehiculeApiService, useValue: api }],
    });
    const fixture = TestBed.createComponent(VehiculeFormComponent);
    if (id) {
      fixture.componentRef.setInput('id', id);
    }
    await fixture.whenStable();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    return { fixture, element: fixture.nativeElement as HTMLElement, navigate };
  }

  function saisir(element: HTMLElement, selecteur: string, valeur: string): void {
    const champ = element.querySelector<HTMLInputElement | HTMLSelectElement>(selecteur);
    if (!champ) {
      throw new Error(`Champ ${selecteur} introuvable`);
    }
    champ.value = valeur;
    champ.dispatchEvent(new Event(champ instanceof HTMLSelectElement ? 'change' : 'input'));
  }

  /** Clique sur la pilule (bouton radio) dont le libellé est `libelle`. */
  function choisir(element: HTMLElement, libelle: string): void {
    const pilule = Array.from(element.querySelectorAll<HTMLLabelElement>('label.pilule')).find(
      (l) => l.textContent?.trim() === libelle,
    );
    pilule?.querySelector('input')?.click();
  }

  it('crée un véhicule et bloque le CO₂ à 0 pour un électrique', async () => {
    const { fixture, element, navigate } = await creer();
    expect(element.querySelector('h2')?.textContent).toBe('Ajouter un véhicule');

    saisir(element, '[formcontrolname="immatriculation"]', 'FT-117-RS');
    saisir(element, '[formcontrolname="marque"]', 'Renault');
    saisir(element, '[formcontrolname="modele"]', 'Zoé');
    saisir(element, '[formcontrolname="categorie"]', 'CITADINES_POLYVALENTES');
    saisir(element, '[formcontrolname="co2Km"]', '120');
    saisir(element, '[formcontrolname="urlPhoto"]', 'https://photos.exemple.fr/zoe.jpg');
    choisir(element, 'Électrique');
    await fixture.whenStable();

    const co2 = element.querySelector<HTMLInputElement>('[formcontrolname="co2Km"]');
    expect(co2?.disabled).toBe(true);
    expect(co2?.value).toBe('0');

    element.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    await fixture.whenStable();
    expect(api.creer).toHaveBeenCalledWith({
      immatriculation: 'FT-117-RS',
      marque: 'Renault',
      modele: 'Zoé',
      categorie: 'CITADINES_POLYVALENTES',
      nombreDePlace: 5,
      co2Km: 0,
      motorisation: 'ELECTRIQUE',
      statutVehicule: 'EN_SERVICE',
      urlPhoto: 'https://photos.exemple.fr/zoe.jpg',
    });
    expect(navigate).toHaveBeenCalled();
  });

  it("n'envoie rien tant que le formulaire est invalide", async () => {
    const { fixture, element } = await creer();
    element.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    await fixture.whenStable();
    expect(api.creer).not.toHaveBeenCalled();
    expect(element.querySelectorAll('.erreur-champ').length).toBeGreaterThan(0);
  });

  it('charge le véhicule et enregistre ses modifications', async () => {
    const { fixture, element } = await creer('200');
    expect(api.recuperer).toHaveBeenCalledWith(200);
    expect(element.querySelector('h2')?.textContent).toBe('Modifier la Peugeot 308 SW');
    expect(element.querySelector<HTMLInputElement>('[formcontrolname="marque"]')?.value).toBe(
      'Peugeot',
    );

    choisir(element, 'En réparation');
    await fixture.whenStable();
    expect(element.textContent).toContain('ne peut pas servir à un covoiturage');

    element.querySelector<HTMLButtonElement>('button[type="submit"]')?.click();
    await fixture.whenStable();
    expect(api.modifier).toHaveBeenCalledWith(
      200,
      expect.objectContaining({ statutVehicule: 'EN_REPARATION', co2Km: 98 }),
    );
  });
});
