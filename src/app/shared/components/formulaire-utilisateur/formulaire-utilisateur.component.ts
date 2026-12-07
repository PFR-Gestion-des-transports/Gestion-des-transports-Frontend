import { Component, inject, input, OnInit, output } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ModifierUtilisateurRequest, Utilisateur } from '../../../core/models/api.models';

/** Contraintes du back (ModifierUtilisateurRequestDTO et colonnes Utilisateur et Adresse). */
const MAX_NOM = 50;
const MAX_NUMERO_RUE = 10;
const MAX_RUE = 150;
const MAX_VILLE = 100;

/**
 * Formulaire d'identité et d'adresse d'un utilisateur (l'email ne se modifie pas). Il ne fait
 * aucun appel : la page qui l'affiche envoie la requête émise par `valider` et lui repasse
 * `enCours` et l'`erreur` du back. Prévu pour l'administration comme pour « Mon profil ».
 */
@Component({
  selector: 'app-formulaire-utilisateur',
  imports: [ReactiveFormsModule],
  templateUrl: './formulaire-utilisateur.component.html',
  styleUrl: './formulaire-utilisateur.component.css',
})
export class FormulaireUtilisateurComponent implements OnInit {
  /** Utilisateur recopié dans le formulaire à l'ouverture. */
  readonly utilisateur = input.required<Utilisateur>();
  readonly libelleValider = input.required<string>();
  readonly enCours = input(false);
  /** Message d'erreur du back (400, 404), affiché en tête du formulaire. */
  readonly erreur = input<string | null>(null);

  readonly valider = output<ModifierUtilisateurRequest>();
  readonly annuler = output<void>();

  protected readonly limites = {
    nom: MAX_NOM,
    numeroRue: MAX_NUMERO_RUE,
    rue: MAX_RUE,
    ville: MAX_VILLE,
  };

  protected readonly form = inject(NonNullableFormBuilder).group({
    prenom: ['', [Validators.required, Validators.maxLength(MAX_NOM)]],
    nom: ['', [Validators.required, Validators.maxLength(MAX_NOM)]],
    numeroRue: ['', [Validators.required, Validators.maxLength(MAX_NUMERO_RUE)]],
    rue: ['', [Validators.required, Validators.maxLength(MAX_RUE)]],
    ville: ['', [Validators.required, Validators.maxLength(MAX_VILLE)]],
  });

  ngOnInit(): void {
    const { prenom, nom, adresse } = this.utilisateur();
    this.form.setValue({
      prenom,
      nom,
      numeroRue: adresse.numeroRue,
      rue: adresse.rue,
      ville: adresse.ville,
    });
  }

  protected envoyer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { prenom, nom, numeroRue, rue, ville } = this.form.getRawValue();
    this.valider.emit({ prenom, nom, adresse: { numeroRue, rue, ville } });
  }
}
