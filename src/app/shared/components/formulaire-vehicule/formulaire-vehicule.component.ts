import { Component, inject, input, OnInit, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  Categorie,
  CreerVehiculeRequest,
  Motorisation,
  StatutVehicule,
  Vehicule,
} from '../../../core/models/api.models';
import {
  LIBELLES_CATEGORIE,
  LIBELLES_MOTORISATION,
  LIBELLES_STATUT_VEHICULE,
  options,
} from '../../libelles/libelles';

/** Contraintes du back (CreerVehiculeRequestDTO et colonnes de la table Vehicule). */
const MAX_IMMATRICULATION = 20;
const MAX_MARQUE_MODELE = 50;
const MAX_URL_PHOTO = 500;
const MIN_PLACES = 2;

/**
 * Formulaire unique d'un véhicule, personnel ou de service, en création comme en modification.
 * Il ne fait aucun appel : la page qui l'affiche (dans une modale) envoie la requête émise par
 * `valider` au bon service et lui repasse `enCours` et l'`erreur` du back.
 */
@Component({
  selector: 'app-formulaire-vehicule',
  imports: [ReactiveFormsModule],
  templateUrl: './formulaire-vehicule.component.html',
  styleUrl: './formulaire-vehicule.component.css',
})
export class FormulaireVehiculeComponent implements OnInit {
  /** Véhicule à modifier, recopié dans le formulaire à l'ouverture ; null en création. */
  readonly vehicule = input<Vehicule | null>(null);
  readonly libelleValider = input.required<string>();
  readonly enCours = input(false);
  /** Message d'erreur du back (400, 404, 409), affiché en tête du formulaire. */
  readonly erreur = input<string | null>(null);
  /** Précision affichée quand le statut choisi n'est pas « En service ». */
  readonly messageHorsService = input.required<string>();

  readonly valider = output<CreerVehiculeRequest>();
  readonly annuler = output<void>();

  protected readonly categories = options(LIBELLES_CATEGORIE);
  protected readonly motorisations = options(LIBELLES_MOTORISATION);
  protected readonly statuts = options(LIBELLES_STATUT_VEHICULE);
  protected readonly limites = {
    immatriculation: MAX_IMMATRICULATION,
    marqueModele: MAX_MARQUE_MODELE,
    urlPhoto: MAX_URL_PHOTO,
    places: MIN_PLACES,
  };

  protected readonly form = inject(NonNullableFormBuilder).group({
    immatriculation: ['', [Validators.required, Validators.maxLength(MAX_IMMATRICULATION)]],
    marque: ['', [Validators.required, Validators.maxLength(MAX_MARQUE_MODELE)]],
    modele: ['', [Validators.required, Validators.maxLength(MAX_MARQUE_MODELE)]],
    categorie: ['' as Categorie | '', Validators.required],
    nombreDePlace: [5, [Validators.required, Validators.min(MIN_PLACES)]],
    co2Km: [0, [Validators.required, Validators.min(0)]],
    motorisation: ['' as Motorisation | '', Validators.required],
    statutVehicule: ['EN_SERVICE' as StatutVehicule, Validators.required],
    urlPhoto: ['', [Validators.required, Validators.maxLength(MAX_URL_PHOTO)]],
  });

  protected readonly estElectrique = signal(false);
  protected readonly horsService = signal(false);

  constructor() {
    // Électrique : le back force les émissions à 0, le champ est donc bloqué à 0.
    this.form.controls.motorisation.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((motorisation) => {
        const co2 = this.form.controls.co2Km;
        this.estElectrique.set(motorisation === 'ELECTRIQUE');
        if (motorisation === 'ELECTRIQUE') {
          co2.setValue(0);
          co2.disable();
        } else {
          co2.enable();
        }
      });
    this.form.controls.statutVehicule.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((statut) => this.horsService.set(statut !== 'EN_SERVICE'));
  }

  ngOnInit(): void {
    const vehicule = this.vehicule();
    if (vehicule) {
      this.form.setValue({
        immatriculation: vehicule.immatriculation,
        marque: vehicule.marque,
        modele: vehicule.modele,
        categorie: vehicule.categorie,
        nombreDePlace: vehicule.nombreDePlace,
        co2Km: vehicule.co2Km,
        motorisation: vehicule.motorisation,
        statutVehicule: vehicule.statutVehicule,
        urlPhoto: vehicule.urlPhoto,
      });
    }
  }

  protected envoyer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { categorie, motorisation, ...valeurs } = this.form.getRawValue();
    if (!categorie || !motorisation) {
      return;
    }
    this.valider.emit({ ...valeurs, categorie, motorisation });
  }
}
