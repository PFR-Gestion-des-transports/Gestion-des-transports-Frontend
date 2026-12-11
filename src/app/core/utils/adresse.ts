import { FormControl, FormGroup, NonNullableFormBuilder, Validators } from '@angular/forms';

/** Longueurs maximales des colonnes de la table Adresse du back (au-delà : erreur 500). */
export const LIMITES_ADRESSE = { numeroRue: 10, rue: 150, ville: 100 } as const;

export type GroupeAdresse = FormGroup<{
  numeroRue: FormControl<string>;
  rue: FormControl<string>;
  ville: FormControl<string>;
}>;

/** Groupe de formulaire d'une adresse, avec les contraintes du back (AdresseInputDTO). */
export function groupeAdresse(fb: NonNullableFormBuilder): GroupeAdresse {
  return fb.group({
    numeroRue: ['', [Validators.required, Validators.maxLength(LIMITES_ADRESSE.numeroRue)]],
    rue: ['', [Validators.required, Validators.maxLength(LIMITES_ADRESSE.rue)]],
    ville: ['', [Validators.required, Validators.maxLength(LIMITES_ADRESSE.ville)]],
  });
}
