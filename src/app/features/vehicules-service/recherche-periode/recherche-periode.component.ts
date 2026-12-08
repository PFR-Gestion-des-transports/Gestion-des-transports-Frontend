import { Component, computed, effect, inject, input, output } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { map } from 'rxjs';
import {
  depuisChampDateHeure,
  depuisIsoLocal,
  versChampDateHeure,
  versIsoLocal,
} from '../../../core/utils/date-iso';
import { libelleDuree } from '../../../core/utils/duree';
import { validerPeriodeReservation } from '../../../core/utils/periode-reservation.validator';
import { Periode } from '../vehicules-disponibles';

/**
 * Choix de la période dans le bandeau de « Véhicules de service ». Mêmes règles qu'une
 * réservation (début dans le futur, 1 à 7 jours) : une période qui ne pourrait pas être réservée
 * n'est pas recherchée.
 */
@Component({
  selector: 'app-recherche-periode',
  imports: [ReactiveFormsModule],
  templateUrl: './recherche-periode.component.html',
  styleUrl: './recherche-periode.component.css',
})
export class RecherchePeriodeComponent {
  /** Période affichée par la page (celle de l'URL). */
  readonly periode = input.required<Periode>();
  readonly rechercher = output<Periode>();

  protected readonly form = inject(NonNullableFormBuilder).group(
    {
      dateHeureDebut: ['', Validators.required],
      dateHeureFin: ['', Validators.required],
    },
    { validators: validerPeriodeReservation },
  );

  private readonly saisie = toSignal(
    this.form.valueChanges.pipe(map(() => (this.form.valid ? this.lire() : null))),
    { initialValue: null },
  );
  protected readonly duree = computed(() => {
    const p = this.saisie();
    return p ? libelleDuree(p.debut, p.fin) : '';
  });

  constructor() {
    // Synchronise les champs avec l'URL (arrivée sur la page, bouton « Précédent »).
    effect(() => {
      const { debut, fin } = this.periode();
      this.form.setValue({
        dateHeureDebut: versChampDateHeure(versIsoLocal(debut)),
        dateHeureFin: versChampDateHeure(versIsoLocal(fin)),
      });
    });
  }

  protected soumettre(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.rechercher.emit(this.lire());
  }

  private lire(): Periode {
    const { dateHeureDebut, dateHeureFin } = this.form.getRawValue();
    return {
      debut: depuisIsoLocal(depuisChampDateHeure(dateHeureDebut)),
      fin: depuisIsoLocal(depuisChampDateHeure(dateHeureFin)),
    };
  }
}
