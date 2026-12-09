import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { UtilisateurApiService } from '../../../core/api/utilisateur-api.service';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiError } from '../../../core/http/api-error';
import { Utilisateur } from '../../../core/models/api.models';
import { UtilisateursComponent } from './utilisateurs.component';

function utilisateur(id: number, prenom: string, nom: string, admin = false): Utilisateur {
  return {
    id,
    prenom,
    nom,
    email: `${prenom}.${nom}@exemple.fr`.toLowerCase(),
    adresse: { id, ville: 'Montpellier', rue: 'rue de la Loge', numeroRue: '1' },
    roles: admin ? ['ADMINISTRATEUR', 'COLLABORATEUR'] : ['COLLABORATEUR'],
  };
}

const moi = utilisateur(1, 'Camille', 'Martin', true);
const julien = utilisateur(2, 'Julien', 'Roux');
const sophie = utilisateur(3, 'Sophie', 'Bernard', true);

describe('UtilisateursComponent', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
  });

  async function creer(api: Partial<Record<keyof UtilisateurApiService, unknown>> = {}) {
    const modifierRoles = vi.fn(() =>
      of({ ...julien, roles: ['ADMINISTRATEUR', 'COLLABORATEUR'] }),
    );
    const supprimer = vi.fn(() => of(undefined));
    TestBed.configureTestingModule({
      imports: [UtilisateursComponent],
      providers: [
        provideRouter([]),
        {
          provide: UtilisateurApiService,
          useValue: { lister: () => of([moi, julien, sophie]), modifierRoles, supprimer, ...api },
        },
        { provide: AuthService, useValue: { email: signal(moi.email) } },
      ],
    });
    const fixture = TestBed.createComponent(UtilisateursComponent);
    await fixture.whenStable();
    return {
      fixture,
      element: fixture.nativeElement as HTMLElement,
      modifierRoles,
      supprimer,
    };
  }

  function ligne(element: HTMLElement, nom: string): HTMLElement {
    const li = Array.from(element.querySelectorAll<HTMLElement>('.utilisateurs li')).find((l) =>
      l.textContent?.includes(nom),
    );
    if (!li) {
      throw new Error(`Ligne ${nom} introuvable`);
    }
    return li;
  }

  function bouton(conteneur: HTMLElement, libelle: string): HTMLButtonElement | undefined {
    return Array.from(conteneur.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
      b.textContent?.includes(libelle),
    );
  }

  it('liste les comptes ; le sien est marqué « Vous », sans suppression ni changement de rôle', async () => {
    const { element } = await creer();
    expect(element.textContent).toContain('3 utilisateurs · 2 administrateurs');
    const miens = ligne(element, 'Camille Martin');
    expect(miens.textContent).toContain('Vous');
    expect(miens.querySelectorAll('button').length).toBe(0);
    expect(miens.querySelector('a')?.textContent).toContain('Modifier');
    expect(bouton(ligne(element, 'Julien Roux'), 'Nommer administrateur')).toBeDefined();
    expect(bouton(ligne(element, 'Sophie Bernard'), 'Retirer les droits')).toBeDefined();
  });

  it('filtre par rôle et recherche par email', async () => {
    const { fixture, element } = await creer();
    bouton(element.querySelector<HTMLElement>('.filtres')!, 'Collaborateurs')?.click();
    await fixture.whenStable();
    expect(element.querySelectorAll('.utilisateurs li').length).toBe(1);

    bouton(element.querySelector<HTMLElement>('.filtres')!, 'Tous')?.click();
    const champ = element.querySelector<HTMLInputElement>('input[type="search"]');
    if (champ) {
      champ.value = 'sophie.bern';
      champ.dispatchEvent(new Event('input'));
    }
    await fixture.whenStable();
    expect(element.querySelectorAll('.utilisateurs li').length).toBe(1);
    expect(element.textContent).toContain('Sophie Bernard');
  });

  it('nomme un administrateur après confirmation', async () => {
    const { fixture, element, modifierRoles } = await creer();
    bouton(ligne(element, 'Julien Roux'), 'Nommer administrateur')?.click();
    await fixture.whenStable();
    expect(element.textContent).toContain('Nommer Julien Roux administrateur ?');
    bouton(
      element.querySelector<HTMLElement>('app-confirmation')!,
      'Nommer administrateur',
    )?.click();
    await fixture.whenStable();
    expect(modifierRoles).toHaveBeenCalledWith(2, { estAdministrateur: true });
    expect(element.textContent).toContain('3 utilisateurs · 3 administrateurs');
  });

  it('garde la confirmation de suppression ouverte avec le message du back', async () => {
    const message = 'Impossible : cet utilisateur possède encore des véhicules.';
    const { fixture, element } = await creer({
      supprimer: vi.fn(() => throwError(() => new ApiError(409, message))),
    });
    bouton(ligne(element, 'Julien Roux'), 'Supprimer')?.click();
    await fixture.whenStable();
    element.querySelector<HTMLButtonElement>('app-confirmation button.danger')?.click();
    await fixture.whenStable();
    expect(element.querySelector('app-confirmation [role="alert"]')?.textContent).toContain(
      message,
    );
    expect(element.querySelectorAll('.utilisateurs li').length).toBe(3);
  });
});
