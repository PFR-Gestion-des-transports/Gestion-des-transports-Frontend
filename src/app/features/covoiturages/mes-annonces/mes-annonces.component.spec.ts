import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { CovoiturageApiService } from '../../../core/api/covoiturage-api.service';
import { ApiError } from '../../../core/http/api-error';
import { Covoiturage } from '../../../core/models/api.models';
import { covoiturage } from '../../../core/testing/fabriques';
import { versIsoLocal } from '../../../core/utils/date-iso';
import { MesAnnoncesComponent } from './mes-annonces.component';

function dansJours(jours: number): string {
  const date = new Date();
  date.setDate(date.getDate() + jours);
  return versIsoLocal(date);
}

const aVenir = covoiturage(1, dansJours(4));
const sansPassager = covoiturage(2, dansJours(6), {
  adresseArrivee: { id: 12, ville: 'Sète', rue: 'quai', numeroRue: '3' },
  nbrPlaceRestante: 3,
});
const terminee = covoiturage(3, dansJours(-3), { statut: 'TERMINE' });

describe('MesAnnoncesComponent', () => {
  beforeEach(() => {
    HTMLDialogElement.prototype.showModal = vi.fn();
  });

  async function creer(annonces: Covoiturage[], api: Partial<CovoiturageApiService> = {}) {
    TestBed.configureTestingModule({
      imports: [MesAnnoncesComponent],
      providers: [
        provideRouter([]),
        {
          provide: CovoiturageApiService,
          useValue: { mesAnnonces: () => of(annonces), ...api },
        },
      ],
    });
    const fixture = TestBed.createComponent(MesAnnoncesComponent);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement };
  }

  function bouton(element: HTMLElement, texte: string, carte = 0): HTMLButtonElement | undefined {
    const conteneur = element.querySelectorAll('app-carte-annonce')[carte];
    return Array.from(conteneur?.querySelectorAll('button') ?? []).find(
      (b) => b.textContent?.trim() === texte,
    );
  }

  it('affiche les trajets à venir par défaut, avec le nombre de chaque catégorie', async () => {
    const { element } = await creer([terminee, sansPassager, aVenir]);
    const filtres = Array.from(element.querySelectorAll('.filtres button')).map((b) =>
      b.textContent?.trim(),
    );
    expect(filtres).toEqual(['À venir · 2', 'Passées · 1', 'Annulées · 0']);
    const cartes = element.querySelectorAll('app-carte-annonce');
    expect(cartes.length).toBe(2);
    expect(cartes[0].textContent).toContain('Montpellier → Nîmes');
    expect(cartes[0].textContent).toContain('1 place prise sur 3');
    expect(element.textContent).toContain('2 trajets à venir · 1 place prise');
  });

  it('change de catégorie', async () => {
    const { fixture, element } = await creer([aVenir, terminee]);
    element.querySelectorAll<HTMLButtonElement>('.filtres button')[1].click();
    await fixture.whenStable();
    const cartes = element.querySelectorAll('app-carte-annonce');
    expect(cartes.length).toBe(1);
    expect(cartes[0].textContent).toContain('Terminé');
    expect(cartes[0].querySelector('.pastille.grise')).not.toBeNull();
    expect(bouton(element, 'Annuler le trajet')).toBeUndefined();
  });

  it("affiche l'état vide avec un lien vers le formulaire", async () => {
    const { element } = await creer([]);
    expect(element.textContent).toContain('Vous n’avez proposé aucun trajet');
    expect(element.querySelector('.filtres')).toBeNull();
  });

  it('annule un trajet après confirmation, sans recharger la liste', async () => {
    const mesAnnonces = vi.fn(() => of([aVenir]));
    const annuler = vi.fn(() => of({ ...aVenir, statut: 'ANNULE' as const }));
    const { fixture, element } = await creer([], { mesAnnonces, annuler });
    bouton(element, 'Annuler le trajet')?.click();
    await fixture.whenStable();
    expect(element.querySelector('app-confirmation h2')?.textContent).toContain(
      'Annuler le trajet Montpellier → Nîmes ?',
    );
    expect(element.querySelector('app-confirmation button.secondaire')?.textContent).toContain(
      'Garder le trajet',
    );
    element.querySelector<HTMLButtonElement>('app-confirmation button.danger')?.click();
    await fixture.whenStable();
    expect(annuler).toHaveBeenCalledWith(1);
    expect(mesAnnonces).toHaveBeenCalledTimes(1);
    expect(element.querySelector('app-confirmation')).toBeNull();
    expect(element.querySelectorAll('app-carte-annonce').length).toBe(0);
    expect(element.textContent).toContain('Annulées · 1');
  });

  it('garde la confirmation ouverte avec le message du back si la suppression est refusée', async () => {
    const message = 'Ce covoiturage a des passagers : annulez-le au lieu de le supprimer';
    const supprimer = vi.fn(() => throwError(() => new ApiError(409, message)));
    const { fixture, element } = await creer([sansPassager], { supprimer });
    bouton(element, 'Supprimer')?.click();
    await fixture.whenStable();
    element.querySelector<HTMLButtonElement>('app-confirmation button.danger')?.click();
    await fixture.whenStable();
    expect(supprimer).toHaveBeenCalledWith(2);
    expect(element.querySelector('app-confirmation [role="alert"]')?.textContent).toContain(
      message,
    );
    expect(element.querySelectorAll('app-carte-annonce').length).toBe(1);
  });
});
