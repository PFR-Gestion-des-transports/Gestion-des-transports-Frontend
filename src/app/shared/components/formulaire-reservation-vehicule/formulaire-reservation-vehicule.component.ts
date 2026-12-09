import { Component, computed, inject, input, OnInit, output } from '@angular/core';
import { outputFromObservable, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { distinctUntilChanged, map } from 'rxjs';
import { ModifierReservationVehiculeRequest } from '../../../core/models/api.models';
import {
  depuisChampDateHeure,
  depuisIsoLocal,
  versChampDateHeure,
} from '../../../core/utils/date-iso';
import { libelleDuree } from '../../../core/utils/duree';
import { validerPeriodeReservation } from '../../../core/utils/periode-reservation.validator';

/** Dates saisies, au format du back. */
export type DatesReservationVehicule = ModifierReservationVehiculeRequest;

/**
 * Formulaire des dates d'une réservation de véhicule de service, pour la créer (« Véhicules de
 * service ») comme pour la modifier (« Réservations ») : mêmes contrôles que le back (début dans le
 * futur, 1 à 7 jours). Le contenu projeté s'affiche entre les champs et les boutons (planning…).
 */
@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-formulaire-reservation-vehicule',
  styleUrl: './formulaire-reservation-vehicule.component.css',
  templateUrl: './formulaire-reservation-vehicule.component.html',
})
export class FormulaireReservationVehiculeComponent implements OnInit {
  readonly datesInitiales = input.required<DatesReservationVehicule>();
  readonly enCours = input(false);
  readonly erreur = input<string | null>(null);
  readonly libelleValider = input('Enregistrer les modifications');
  /** Empêche l'envoi alors que les dates sont valides (ex. chevauchement repéré par la page). */
  readonly bloque = input(false);
  readonly enregistrer = output<DatesReservationVehicule>();
  readonly abandonner = output<void>();

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      dateHeureDebut: ['', Validators.required],
      dateHeureFin: ['', Validators.required],
    },
    { validators: validerPeriodeReservation },
  );

  private readonly datesValides$ = this.form.valueChanges.pipe(
    map(() => (this.form.valid ? this.dates() : null)),
    distinctUntilChanged(
      (a, b) => a?.dateHeureDebut === b?.dateHeureDebut && a?.dateHeureFin === b?.dateHeureFin,
    ),
  );
  /** Dates en cours de saisie quand elles respectent les règles, sinon null. */
  readonly datesSaisies = outputFromObservable(this.datesValides$);

  private readonly datesValides = toSignal(this.datesValides$, { initialValue: null });
  protected readonly duree = computed(() => {
    const dates = this.datesValides();
    return dates
      ? libelleDuree(depuisIsoLocal(dates.dateHeureDebut), depuisIsoLocal(dates.dateHeureFin))
      : '';
  });

  ngOnInit(): void {
    const dates = this.datesInitiales();
    this.form.setValue({
      dateHeureDebut: versChampDateHeure(dates.dateHeureDebut),
      dateHeureFin: versChampDateHeure(dates.dateHeureFin),
    });
  }

  protected soumettre(): void {
    if (this.enCours() || this.bloque()) return;
    this.form.updateValueAndValidity();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enregistrer.emit(this.dates());
  }

  private dates(): DatesReservationVehicule {
    const valeur = this.form.getRawValue();
    return {
      dateHeureDebut: depuisChampDateHeure(valeur.dateHeureDebut),
      dateHeureFin: depuisChampDateHeure(valeur.dateHeureFin),
    };
  }
}
