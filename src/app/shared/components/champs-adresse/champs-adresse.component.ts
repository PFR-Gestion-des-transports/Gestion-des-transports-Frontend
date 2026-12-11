import { Component, input } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { GroupeAdresse, LIMITES_ADRESSE } from '../../../core/utils/adresse';

/**
 * Champs numéro, rue et ville d'une adresse, avec leurs messages d'erreur. Le groupe vient du
 * formulaire parent (`groupeAdresse()`), qui garde la validation et l'envoi.
 */
@Component({
  selector: 'app-champs-adresse',
  imports: [ReactiveFormsModule],
  templateUrl: './champs-adresse.component.html',
  styleUrl: './champs-adresse.component.css',
})
export class ChampsAdresseComponent {
  readonly groupe = input.required<GroupeAdresse>();

  protected readonly limites = LIMITES_ADRESSE;
}
