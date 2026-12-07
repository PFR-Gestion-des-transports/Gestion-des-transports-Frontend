import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ConfirmationComponent } from './confirmation.component';

@Component({
  imports: [ConfirmationComponent],
  template: `
    <app-confirmation
      titre="Supprimer la Zoé ?"
      message="Elle disparaîtra de votre liste."
      libelleConfirmer="Supprimer"
      [danger]="true"
      [erreur]="erreur()"
      (confirmer)="confirmations = confirmations + 1"
      (annuler)="annulations = annulations + 1"
    />
  `,
})
class HoteComponent {
  readonly erreur = signal<string | null>(null);
  confirmations = 0;
  annulations = 0;
}

describe('ConfirmationComponent', () => {
  beforeEach(() => {
    // jsdom n'implémente pas showModal().
    HTMLDialogElement.prototype.showModal = vi.fn();
  });

  async function creer() {
    const fixture = TestBed.createComponent(HoteComponent);
    await fixture.whenStable();
    return fixture;
  }

  function bouton(element: HTMLElement, texte: string): HTMLButtonElement {
    const trouve = Array.from(element.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === texte,
    );
    if (!trouve) {
      throw new Error(`Bouton « ${texte} » introuvable`);
    }
    return trouve;
  }

  it('affiche le titre et le message dans une modale ouverte', async () => {
    const fixture = await creer();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('h2')?.textContent).toBe('Supprimer la Zoé ?');
    expect(element.textContent).toContain('Elle disparaîtra de votre liste.');
    expect(HTMLDialogElement.prototype.showModal).toHaveBeenCalled();
  });

  it('émet confirmer et annuler', async () => {
    const fixture = await creer();
    const element: HTMLElement = fixture.nativeElement;
    bouton(element, 'Supprimer').click();
    bouton(element, 'Annuler').click();
    expect(fixture.componentInstance.confirmations).toBe(1);
    expect(fixture.componentInstance.annulations).toBe(1);
    expect(bouton(element, 'Supprimer').classList).toContain('danger');
  });

  it("affiche l'erreur de l'action", async () => {
    const fixture = await creer();
    fixture.componentInstance.erreur.set('Véhicule utilisé par un covoiturage à venir.');
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role="alert"]')?.textContent).toContain(
      'Véhicule utilisé par un covoiturage à venir.',
    );
  });
});
