import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink, RouterOutlet } from '@angular/router';
import { finalize } from 'rxjs';
import { VehiculeApiService } from '../../../core/api/vehicule-api.service';
import { ApiError } from '../../../core/http/api-error';
import { Vehicule } from '../../../core/models/api.models';
import { NotificationService } from '../../../core/notification/notification.service';
import { ConfirmationComponent } from '../../../shared/components/confirmation/confirmation.component';
import { EtatChargementComponent } from '../../../shared/components/etat-chargement/etat-chargement.component';
import { CarteVehiculeComponent } from '../carte-vehicule/carte-vehicule.component';
import { ListeVehicules } from '../liste-vehicules';

/**
 * Page « Mes véhicules » : véhicules personnels de l'utilisateur, ceux qu'il peut choisir pour
 * proposer un covoiturage. L'ajout et la modification s'ouvrent en modale par les routes
 * enfants (`nouveau`, `:id/modifier`). Après un enregistrement ou une suppression, la liste est
 * mise à jour avec la réponse du back, sans être rechargée.
 */
@Component({
  selector: 'app-liste-mes-vehicules',
  imports: [
    RouterLink,
    RouterOutlet,
    CarteVehiculeComponent,
    ConfirmationComponent,
    EtatChargementComponent,
  ],
  templateUrl: './liste-mes-vehicules.component.html',
  styleUrl: './liste-mes-vehicules.component.css',
  providers: [{ provide: ListeVehicules, useExisting: ListeMesVehiculesComponent }],
})
export class ListeMesVehiculesComponent implements ListeVehicules {
  private readonly vehiculeApi = inject(VehiculeApiService);
  private readonly notification = inject(NotificationService);

  // Ne renvoie pour l'instant que les véhicules EN_SERVICE (voir le @todo back du service).
  protected readonly vehicules = rxResource({
    stream: () => this.vehiculeApi.mesVehiculesDisponibles(),
  });

  // Le contenu projeté dans <app-etat-chargement> est évalué même en erreur, où value() lève.
  protected readonly liste = computed(() =>
    this.vehicules.hasValue() ? this.vehicules.value() : [],
  );
  protected readonly erreur = computed(() => this.vehicules.error()?.message ?? null);
  protected readonly resume = computed(() => {
    const total = this.liste().length;
    const disponibles = this.liste().filter((v) => v.statutVehicule === 'EN_SERVICE').length;
    return `${total} ${total > 1 ? 'véhicules' : 'véhicule'} · ${disponibles} ${
      disponibles > 1 ? 'disponibles' : 'disponible'
    } pour un covoiturage`;
  });

  /** Véhicule dont la suppression attend confirmation. */
  protected readonly aSupprimer = signal<Vehicule | null>(null);
  protected readonly titreSuppression = computed(() => {
    const v = this.aSupprimer();
    return v ? `Supprimer la ${v.marque} ${v.modele} ?` : '';
  });
  protected readonly suppressionEnCours = signal(false);
  protected readonly erreurSuppression = signal<string | null>(null);

  enregistre(vehicule: Vehicule): void {
    this.vehicules.update((liste = []) =>
      liste.some((v) => v.id === vehicule.id)
        ? liste.map((v) => (v.id === vehicule.id ? vehicule : v))
        : [...liste, vehicule],
    );
  }

  protected demanderSuppression(vehicule: Vehicule): void {
    this.erreurSuppression.set(null);
    this.aSupprimer.set(vehicule);
  }

  protected annulerSuppression(): void {
    this.aSupprimer.set(null);
  }

  protected confirmerSuppression(): void {
    const vehicule = this.aSupprimer();
    if (!vehicule) {
      return;
    }
    this.suppressionEnCours.set(true);
    this.erreurSuppression.set(null);
    this.vehiculeApi
      .supprimer(vehicule.id)
      .pipe(finalize(() => this.suppressionEnCours.set(false)))
      .subscribe({
        next: () => {
          this.aSupprimer.set(null);
          this.notification.succes('Véhicule supprimé.');
          this.vehicules.update((liste = []) => liste.filter((v) => v.id !== vehicule.id));
        },
        error: (err: ApiError) => {
          if (err.status === 404 || err.status === 409) {
            this.erreurSuppression.set(err.message);
          }
        },
      });
  }
}
