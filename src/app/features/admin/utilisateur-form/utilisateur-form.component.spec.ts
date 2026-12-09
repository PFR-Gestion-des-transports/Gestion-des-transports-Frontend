import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { UtilisateurApiService } from '../../../core/api/utilisateur-api.service';
import { ApiError } from '../../../core/http/api-error';
import { Utilisateur } from '../../../core/models/api.models';
import { Annuaire } from '../annuaire';
import { UtilisateurFormComponent } from './utilisateur-form.component';

const julien: Utilisateur = {
  id: 2,
  prenom: 'Julien',
  nom: 'Roux',
  email: 'julien.roux@exemple.fr',
  adresse: { id: 2, ville: 'Nîmes', rue: 'rue de la Gare', numeroRue: '4' },
  roles: ['COLLABORATEUR'],
};

describe('UtilisateurFormComponent', () => {
  const annuaire = { enregistre: vi.fn() };

  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
    vi.clearAllMocks();
  });

  async function creer(modifier = vi.fn((_id: number, _m: unknown) => of(julien))) {
    TestBed.configureTestingModule({
      imports: [UtilisateurFormComponent],
      providers: [
        provideRouter([]),
        {
          provide: UtilisateurApiService,
          useValue: { recuperer: () => of(julien), modifier },
        },
        { provide: Annuaire, useValue: annuaire },
      ],
    });
    const fixture = TestBed.createComponent(UtilisateurFormComponent);
    fixture.componentRef.setInput('id', '2');
    await fixture.whenStable();
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    return { fixture, element: fixture.nativeElement as HTMLElement, navigate, modifier };
  }

  function saisir(element: HTMLElement, nom: string, valeur: string): void {
    const champ = element.querySelector<HTMLInputElement>(`[formcontrolname="${nom}"]`);
    if (champ) {
      champ.value = valeur;
      champ.dispatchEvent(new Event('input'));
    }
  }

  it("préremplit le formulaire, l'email en lecture seule", async () => {
    const { element } = await creer();
    expect(element.querySelector('h2')?.textContent).toBe('Modifier Julien Roux');
    expect(element.querySelector<HTMLInputElement>('[formcontrolname="ville"]')?.value).toBe(
      'Nîmes',
    );
    const email = element.querySelector<HTMLInputElement>('input[type="email"]');
    expect(email?.value).toBe('julien.roux@exemple.fr');
    expect(email?.readOnly).toBe(true);
  });

  it('enregistre, met la liste à jour et ferme la modale', async () => {
    const { fixture, element, navigate, modifier } = await creer();
    saisir(element, 'ville', 'Sète');
    element.querySelector<HTMLFormElement>('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(modifier).toHaveBeenCalledWith(2, {
      prenom: 'Julien',
      nom: 'Roux',
      adresse: { numeroRue: '4', rue: 'rue de la Gare', ville: 'Sète' },
    });
    expect(annuaire.enregistre).toHaveBeenCalledWith(julien);
    expect(navigate).toHaveBeenCalled();
  });

  it("n'envoie rien si un champ obligatoire est vide", async () => {
    const { fixture, element, modifier } = await creer();
    saisir(element, 'nom', '');
    element.querySelector<HTMLFormElement>('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(modifier).not.toHaveBeenCalled();
    expect(element.querySelector('.erreur-champ')).not.toBeNull();
  });

  it('affiche le message du back en cas de refus', async () => {
    const { fixture, element } = await creer(
      vi.fn(() => throwError(() => new ApiError(400, 'La ville est obligatoire.'))),
    );
    element.querySelector<HTMLFormElement>('form')?.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'La ville est obligatoire.',
    );
  });
});
