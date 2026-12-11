import { Component, inject, input, OnInit, output } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ModifierUtilisateurRequest, Utilisateur } from '../../../core/models/api.models';
import { groupeAdresse } from '../../../core/utils/adresse';
import { ChampsAdresseComponent } from '../champs-adresse/champs-adresse.component';

/** Contrainte du back (colonnes de la table Utilisateur) ; celles de l'adresse sont dans groupeAdresse(). */
const MAX_NOM = 50;

/**
 * Formulaire d'identité et d'adresse d'un utilisateur (l'email ne se modifie pas). Il ne fait
 * aucun appel : la page qui l'affiche envoie la requête émise par `valider` et lui repasse
 * `enCours` et l'`erreur` du back. Prévu pour l'administration comme pour « Mon profil ».
 */
@Component({
  selector: 'app-formulaire-utilisateur',
  imports: [ReactiveFormsModule, ChampsAdresseComponent],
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

  protected readonly limites = { nom: MAX_NOM };

  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly form = this.fb.group({
    prenom: ['', [Validators.required, Validators.maxLength(MAX_NOM)]],
    nom: ['', [Validators.required, Validators.maxLength(MAX_NOM)]],
    adresse: groupeAdresse(this.fb),
  });

  ngOnInit(): void {
    const { prenom, nom, adresse } = this.utilisateur();
    this.form.setValue({
      prenom,
      nom,
      adresse: { numeroRue: adresse.numeroRue, rue: adresse.rue, ville: adresse.ville },
    });
  }

  protected envoyer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.valider.emit(this.form.getRawValue());
  }
}
