import { Component, computed, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import {
  AbstractControl,
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import { ModifierMotDePasseRequest } from '../../../core/models/api.models';

/** Contraintes du back (ModifierMotDePasseRequestDTO) : BCrypt ne lit que 72 octets. */
const MIN_MOT_DE_PASSE = 8;
const MAX_MOT_DE_PASSE = 72;

/** Erreur `differents` sur le groupe si la confirmation ne reprend pas le nouveau mot de passe. */
function confirmationIdentique(groupe: AbstractControl): ValidationErrors | null {
  const { nouveau, confirmation } = groupe.value as { nouveau: string; confirmation: string };
  return confirmation && nouveau !== confirmation ? { differents: true } : null;
}

/**
 * Formulaire de changement de mot de passe (actuel, nouveau, confirmation). Il ne fait aucun
 * appel : la page envoie la requête émise par `valider` et lui repasse `enCours` et l'`erreur`
 * du back (400 : mot de passe actuel incorrect).
 */
@Component({
  selector: 'app-formulaire-mot-de-passe',
  imports: [ReactiveFormsModule],
  templateUrl: './formulaire-mot-de-passe.component.html',
})
export class FormulaireMotDePasseComponent {
  readonly enCours = input(false);
  readonly erreur = input<string | null>(null);

  readonly valider = output<ModifierMotDePasseRequest>();
  readonly annuler = output<void>();

  protected readonly limites = { min: MIN_MOT_DE_PASSE, max: MAX_MOT_DE_PASSE };

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      actuel: ['', Validators.required],
      nouveau: [
        '',
        [
          Validators.required,
          Validators.minLength(MIN_MOT_DE_PASSE),
          Validators.maxLength(MAX_MOT_DE_PASSE),
        ],
      ],
      confirmation: ['', Validators.required],
    },
    { validators: confirmationIdentique },
  );

  private readonly statut = toSignal(this.form.statusChanges, { initialValue: this.form.status });
  protected readonly bloque = computed(() => this.enCours() || this.statut() !== 'VALID');
  protected readonly libelleValider = computed(() =>
    this.enCours() ? 'Changement…' : 'Changer le mot de passe',
  );

  protected envoyer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { actuel, nouveau } = this.form.getRawValue();
    this.valider.emit({ motDePasseActuel: actuel, nouveauMotDePasse: nouveau });
  }
}
