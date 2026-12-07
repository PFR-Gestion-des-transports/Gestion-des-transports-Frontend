import { Component, input, output } from '@angular/core';

/**
 * Affiche l'état d'un bloc qui charge des données : « Chargement… », ou le message d'erreur
 * avec un bouton « Réessayer », sinon le contenu projeté. L'état vide reste à la charge de
 * l'écran, qui seul sait quoi proposer.
 *
 * ```html
 * <app-etat-chargement [chargement]="x.isLoading()" [erreur]="erreurX()" (reessayer)="x.reload()">
 *   ...contenu chargé...
 * </app-etat-chargement>
 * ```
 */
@Component({
  selector: 'app-etat-chargement',
  templateUrl: './etat-chargement.component.html',
  styleUrl: './etat-chargement.component.css',
})
export class EtatChargementComponent {
  readonly chargement = input.required<boolean>();
  /** Message d'erreur à afficher, ou null si le chargement n'a pas échoué. */
  readonly erreur = input<string | null>(null);
  readonly reessayer = output<void>();
}
