import { Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { VehiculeApiService } from '../../../core/api/vehicule-api.service';
import { ApiError } from '../../../core/http/api-error';
import { CreerVehiculeRequest } from '../../../core/models/api.models';
import { NotificationService } from '../../../core/notification/notification.service';
import { EtatChargementComponent } from '../../../shared/components/etat-chargement/etat-chargement.component';
import { FormulaireVehiculeComponent } from '../../../shared/components/formulaire-vehicule/formulaire-vehicule.component';
import { ModaleComponent } from '../../../shared/components/modale/modale.component';
import { ListeVehicules } from '../liste-vehicules';

/**
 * Ajout et modification d'un véhicule personnel, en modale au-dessus de « Mes véhicules ».
 * Le paramètre de route `:id` décide du mode ; le formulaire lui-même est partagé.
 */
@Component({
  selector: 'app-vehicule-form',
  imports: [EtatChargementComponent, FormulaireVehiculeComponent, ModaleComponent],
  templateUrl: './vehicule-form.component.html',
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

  /** Véhicule à modifier ; en création, la ressource reste au repos (pas d'`id`). */
  protected readonly vehicule = rxResource({
    params: () => this.id(),
    stream: ({ params: id }) => this.vehiculeApi.recuperer(Number(id)),
  });
  protected readonly vehiculeCharge = computed(() =>
    this.vehicule.hasValue() ? this.vehicule.value() : null,
  );
  /** Le formulaire s'affiche tout de suite en création, après le chargement en modification. */
  protected readonly pret = computed(() => !this.id() || this.vehiculeCharge() !== null);

  protected readonly titre = computed(() => {
    if (!this.id()) {
      return 'Ajouter un véhicule';
    }
    const v = this.vehiculeCharge();
    return v ? `Modifier la ${v.marque} ${v.modele}` : 'Modifier le véhicule';
  });
  protected readonly erreurChargement = computed(() => this.vehicule.error()?.message ?? null);

  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly libelleValider = computed(() => {
    if (this.enCours()) {
      return 'Enregistrement…';
    }
    return this.id() ? 'Enregistrer les modifications' : 'Ajouter le véhicule';
  });

  /** Retour à la liste, route parente (« .. » ne remonterait que d'un segment depuis `:id/modifier`). */
  protected fermer(): void {
    void this.router.navigate(['.'], { relativeTo: this.route.parent });
  }

  protected enregistrer(requete: CreerVehiculeRequest): void {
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
}
