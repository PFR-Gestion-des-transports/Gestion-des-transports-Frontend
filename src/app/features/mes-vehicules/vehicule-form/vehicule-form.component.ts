import { Component, computed, inject, input, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize, of, tap } from 'rxjs';
import { VehiculeApiService } from '../../../core/api/vehicule-api.service';
import { ApiError } from '../../../core/http/api-error';
import {
  Categorie,
  CreerVehiculeRequest,
  Motorisation,
  StatutVehicule,
  Vehicule,
} from '../../../core/models/api.models';
import { NotificationService } from '../../../core/notification/notification.service';
import { EtatChargementComponent } from '../../../shared/components/etat-chargement/etat-chargement.component';
import { ModaleComponent } from '../../../shared/components/modale/modale.component';
import { ListeVehicules } from '../liste-vehicules';
import {
  LIBELLES_CATEGORIE,
  LIBELLES_MOTORISATION,
  LIBELLES_STATUT_VEHICULE,
  options,
} from '../../../shared/libelles/libelles';

/** Contraintes du back (CreerVehiculeRequestDTO et colonnes de la table Vehicule). */
const MAX_IMMATRICULATION = 20;
const MAX_MARQUE_MODELE = 50;
const MAX_URL_PHOTO = 500;
const MIN_PLACES = 2;

/**
 * Formulaire unique d'ajout et de modification d'un véhicule personnel, affiché en modale
 * au-dessus de « Mes véhicules ». Le paramètre de route `:id` décide du mode.
 */
@Component({
  selector: 'app-vehicule-form',
  imports: [ReactiveFormsModule, EtatChargementComponent, ModaleComponent],
  templateUrl: './vehicule-form.component.html',
  styleUrl: './vehicule-form.component.css',
})
export class VehiculeFormComponent {
  private readonly vehiculeApi = inject(VehiculeApiService);
  private readonly notification = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  /** Liste de la page parente, mise à jour avec le véhicule enregistré (absente hors de la page). */
  private readonly liste = inject(ListeVehicules, { optional: true });

  /** Paramètre :id de la route : absent en création, présent en modification. */
  readonly id = input<string>();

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

  /** Véhicule à modifier, chargé puis recopié dans le formulaire (rien à charger en création). */
  protected readonly vehicule = rxResource({
    params: () => this.id(),
    stream: ({ params: id }) =>
      id ? this.vehiculeApi.recuperer(Number(id)).pipe(tap((v) => this.remplir(v))) : of(null),
  });

  protected readonly titre = computed(() => {
    if (!this.id()) {
      return 'Ajouter un véhicule';
    }
    const v = this.vehicule.hasValue() ? this.vehicule.value() : null;
    return v ? `Modifier la ${v.marque} ${v.modele}` : 'Modifier le véhicule';
  });
  protected readonly erreurChargement = computed(() => this.vehicule.error()?.message ?? null);

  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly estElectrique = signal(false);
  protected readonly horsListe = signal(false);
  protected readonly libelleValider = computed(() => {
    if (this.enCours()) {
      return 'Enregistrement…';
    }
    return this.id() ? 'Enregistrer les modifications' : 'Ajouter le véhicule';
  });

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
      .subscribe((statut) => this.horsListe.set(statut !== 'EN_SERVICE'));
  }

  /** Retour à la liste, route parente (« .. » ne remonterait que d'un segment depuis `:id/modifier`). */
  protected fermer(): void {
    void this.router.navigate(['.'], { relativeTo: this.route.parent });
  }

  protected enregistrer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { categorie, motorisation, ...valeurs } = this.form.getRawValue();
    if (!categorie || !motorisation) {
      return;
    }
    const requete: CreerVehiculeRequest = { ...valeurs, categorie, motorisation };
    const id = this.id();
    this.enCours.set(true);
    this.erreur.set(null);
    (id ? this.vehiculeApi.modifier(Number(id), requete) : this.vehiculeApi.creer(requete))
      .pipe(finalize(() => this.enCours.set(false)))
      .subscribe({
        next: (vehicule) => {
          this.liste?.enregistre(vehicule);
          this.notification.succes(id ? 'Véhicule modifié.' : 'Véhicule ajouté.');
          this.fermer();
        },
        error: (err: ApiError) => {
          if (err.status === 400 || err.status === 404 || err.status === 409) {
            this.erreur.set(err.message);
          }
        },
      });
  }

  private remplir(vehicule: Vehicule): void {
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
