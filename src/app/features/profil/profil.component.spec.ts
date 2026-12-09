import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CovoiturageApiService } from '../../core/api/covoiturage-api.service';
import { ReservationCovoiturageApiService } from '../../core/api/reservation-covoiturage-api.service';
import { ReservationVehiculeApiService } from '../../core/api/reservation-vehicule-api.service';
import { UtilisateurApiService } from '../../core/api/utilisateur-api.service';
import { VehiculeApiService } from '../../core/api/vehicule-api.service';
import { ApiError } from '../../core/http/api-error';
import { moi } from '../../core/testing/fabriques';
import { ProfilComponent } from './profil.component';

describe('ProfilComponent', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
  });

  async function creer(api: Partial<Record<'modifier' | 'changerMotDePasse', unknown>> = {}) {
    const modifier = vi.fn(() => of({ ...moi, adresse: { ...moi.adresse, ville: 'Sète' } }));
    const changerMotDePasse = vi.fn(() => of(undefined));
    TestBed.configureTestingModule({
      imports: [ProfilComponent],
      providers: [
        provideRouter([]),
        {
          provide: UtilisateurApiService,
          useValue: { moi: () => of(moi), modifier, changerMotDePasse, ...api },
        },
        { provide: CovoiturageApiService, useValue: { mesAnnonces: () => of([]) } },
        { provide: ReservationCovoiturageApiService, useValue: { mesReservations: () => of([]) } },
        { provide: ReservationVehiculeApiService, useValue: { mesReservations: () => of([]) } },
        { provide: VehiculeApiService, useValue: { mesVehicules: () => of([]) } },
      ],
    });
    const fixture = TestBed.createComponent(ProfilComponent);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    return { fixture, element, modifier, changerMotDePasse };
  }

  function bouton(element: HTMLElement, texte: string): HTMLButtonElement | undefined {
    return [...element.querySelectorAll('button')].find((b) => b.textContent?.trim() === texte);
  }

  function saisir(element: HTMLElement, nom: string, valeur: string): void {
    const champ = element.querySelector<HTMLInputElement>(`[formcontrolname="${nom}"]`);
    if (champ) {
      champ.value = valeur;
      champ.dispatchEvent(new Event('input'));
      champ.dispatchEvent(new Event('blur'));
    }
  }

  it("affiche l'identité, les rôles et les compteurs", async () => {
    const { element } = await creer();
    expect(element.querySelector('h1')?.textContent).toBe('Camille Martin');
    expect(element.querySelector('.avatar')?.textContent).toBe('CM');
    expect(element.querySelector('.roles')?.textContent).toContain('Collaborateur');
    expect(element.querySelectorAll('.compteur').length).toBe(3);
  });

  it('enregistre les informations et affiche le profil renvoyé par le back', async () => {
    const { fixture, element, modifier } = await creer();
    bouton(element, 'Modifier mes informations')?.click();
    await fixture.whenStable();
    saisir(element, 'ville', 'Sète');
    element.querySelector<HTMLFormElement>('dialog form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(modifier).toHaveBeenCalledWith(1, {
      prenom: 'Camille',
      nom: 'Martin',
      adresse: { numeroRue: '1', rue: 'rue de la Loge', ville: 'Sète' },
    });
    expect(element.querySelector('dialog')).toBeNull();
    expect(element.textContent).toContain('Sète');
  });

  it('change le mot de passe une fois la confirmation identique', async () => {
    const { fixture, element, changerMotDePasse } = await creer();
    bouton(element, 'Changer le mot de passe')?.click();
    await fixture.whenStable();
    saisir(element, 'actuel', 'ancienMotDePasse');
    saisir(element, 'nouveau', 'nouveauMotDePasse');
    saisir(element, 'confirmation', 'nouveauMotDePass');
    await fixture.whenStable();
    expect(element.querySelector('dialog')?.textContent).toContain('ne sont pas identiques');
    expect(element.querySelector<HTMLButtonElement>('dialog [type="submit"]')?.disabled).toBe(true);

    saisir(element, 'confirmation', 'nouveauMotDePasse');
    element.querySelector<HTMLFormElement>('dialog form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(changerMotDePasse).toHaveBeenCalledWith({
      motDePasseActuel: 'ancienMotDePasse',
      nouveauMotDePasse: 'nouveauMotDePasse',
    });
    expect(element.querySelector('dialog')).toBeNull();
  });

  it('affiche le 400 du back dans la modale du mot de passe', async () => {
    const erreur = new ApiError(400, 'Le mot de passe actuel est incorrect');
    const { fixture, element } = await creer({ changerMotDePasse: () => throwError(() => erreur) });
    bouton(element, 'Changer le mot de passe')?.click();
    await fixture.whenStable();
    saisir(element, 'actuel', 'mauvais');
    saisir(element, 'nouveau', 'nouveauMotDePasse');
    saisir(element, 'confirmation', 'nouveauMotDePasse');
    element.querySelector<HTMLFormElement>('dialog form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(element.querySelector('dialog [role="alert"]')?.textContent).toContain(
      'Le mot de passe actuel est incorrect',
    );
  });
});
