import { afterNextRender, Component, ElementRef, input, output, viewChild } from '@angular/core';

let prochainId = 1;

/**
 * Fenêtre modale générique, basée sur `<dialog>` : titre, bouton « Fermer » et contenu projeté.
 * Elle s'ouvre dès son affichage ; c'est le parent qui la retire (`@if`) quand elle émet `fermer`
 * (bouton de fermeture ou touche Échap).
 *
 * ```html
 * @if (ouverte()) {
 *   <app-modale titre="Ajouter un véhicule" (fermer)="ouverte.set(false)">...</app-modale>
 * }
 * ```
 */
@Component({
  selector: 'app-modale',
  templateUrl: './modale.component.html',
  styleUrl: './modale.component.css',
})
export class ModaleComponent {
  readonly titre = input.required<string>();
  readonly fermer = output<void>();

  protected readonly idTitre = `modale-titre-${prochainId++}`;
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

  constructor() {
    afterNextRender(() => this.dialog().nativeElement.showModal());
  }

  /** Échap : on laisse le parent décider au lieu de fermer le `<dialog>` tout seul. */
  protected annuler(evenement: Event): void {
    evenement.preventDefault();
    this.fermer.emit();
  }
}
