import { Component, inject, input, OnInit, output } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ModifierReservationVehiculeRequest } from '../../../core/models/api.models';
import { depuisChampDateHeure, versChampDateHeure } from '../../../core/utils/date-iso';
import { validerPeriodeReservation } from '../../../core/utils/periode-reservation.validator';

@Component({
  imports: [ReactiveFormsModule],
  selector: 'app-reservation-vehicule-form',
  styleUrl: './reservation-vehicule-form.component.css',
  templateUrl: './reservation-vehicule-form.component.html',
})
export class ReservationVehiculeFormComponent implements OnInit {
  readonly datesInitiales = input.required<ModifierReservationVehiculeRequest>();
  readonly enCours = input(false);
  readonly erreur = input<string | null>(null);
  readonly enregistrer = output<ModifierReservationVehiculeRequest>();
  readonly abandonner = output<void>();
  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      dateHeureDebut: ['', Validators.required],
      dateHeureFin: ['', Validators.required],
    },
    { validators: validerPeriodeReservation },
  );

  ngOnInit(): void {
    const dates = this.datesInitiales();
    this.form.setValue({
      dateHeureDebut: versChampDateHeure(dates.dateHeureDebut),
      dateHeureFin: versChampDateHeure(dates.dateHeureFin),
    });
  }

  protected soumettre(): void {
    if (this.enCours()) return;
    this.form.updateValueAndValidity();
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const dates = this.form.getRawValue();
    this.enregistrer.emit({
      dateHeureDebut: depuisChampDateHeure(dates.dateHeureDebut),
      dateHeureFin: depuisChampDateHeure(dates.dateHeureFin),
    });
  }
}
