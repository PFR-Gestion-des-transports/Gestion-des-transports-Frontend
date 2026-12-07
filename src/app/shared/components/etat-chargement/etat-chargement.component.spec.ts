import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { EtatChargementComponent } from './etat-chargement.component';

@Component({
  imports: [EtatChargementComponent],
  template: `
    <app-etat-chargement
      [chargement]="chargement()"
      [erreur]="erreur()"
      (reessayer)="essais = essais + 1"
    >
      <p class="contenu">Données</p>
    </app-etat-chargement>
  `,
})
class HoteComponent {
  readonly chargement = signal(false);
  readonly erreur = signal<string | null>(null);
  essais = 0;
}

describe('EtatChargementComponent', () => {
  function creer() {
    const fixture = TestBed.createComponent(HoteComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('affiche le contenu une fois chargé sans erreur', () => {
    const fixture = creer();
    expect(fixture.nativeElement.querySelector('.contenu')).not.toBeNull();
  });

  it('affiche « Chargement… » pendant le chargement', () => {
    const fixture = creer();
    fixture.componentInstance.chargement.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Chargement…');
    expect(fixture.nativeElement.querySelector('.contenu')).toBeNull();
  });

  it("affiche l'erreur et relance au clic sur « Réessayer »", () => {
    const fixture = creer();
    fixture.componentInstance.erreur.set('Erreur interne du serveur.');
    fixture.detectChanges();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'Erreur interne du serveur.',
    );
    element.querySelector('button')?.click();
    expect(fixture.componentInstance.essais).toBe(1);
  });
});
