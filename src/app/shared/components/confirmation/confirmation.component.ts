import { Component, input, output } from '@angular/core';
import { ModaleComponent } from '../modale/modale.component';

/**
 * Demande de confirmation avant une action (suppression, annulation…), dans la modale générique.
 * Le parent l'affiche avec `@if`, lance l'action sur `confirmer` et la retire sur `annuler`.
 */
@Component({
  selector: 'app-confirmation',
  imports: [ModaleComponent],
  templateUrl: './confirmation.component.html',
  styleUrl: './confirmation.component.css',
})
export class ConfirmationComponent {
  readonly titre = input.required<string>();
  readonly message = input.required<string>();
  readonly libelleConfirmer = input('Confirmer');
  /** Libellé du bouton qui renonce à l'action (« Garder le trajet » quand l'action est déjà une annulation). */
  readonly libelleAnnuler = input('Annuler');
  /** Action irréversible : bouton de confirmation en rouge. */
  readonly danger = input(false);
  /** Action en cours : boutons désactivés. */
  readonly enCours = input(false);
  /** Message d'erreur de l'action (ex. 409 du back), affiché dans la fenêtre. */
  readonly erreur = input<string | null>(null);

  readonly confirmer = output<void>();
  readonly annuler = output<void>();
}
