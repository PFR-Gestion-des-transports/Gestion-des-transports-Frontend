import { Component, computed, inject, input, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { finalize } from 'rxjs';
import { UtilisateurApiService } from '../../../core/api/utilisateur-api.service';
import { ApiError } from '../../../core/http/api-error';
import { ModifierUtilisateurRequest } from '../../../core/models/api.models';
import { NotificationService } from '../../../core/notification/notification.service';
import { EtatChargementComponent } from '../../../shared/components/etat-chargement/etat-chargement.component';
import { FormulaireUtilisateurComponent } from '../../../shared/components/formulaire-utilisateur/formulaire-utilisateur.component';
import { ModaleComponent } from '../../../shared/components/modale/modale.component';
import { Annuaire } from '../annuaire';

/** Modification d'un utilisateur par un administrateur, en modale au-dessus de la liste. */
@Component({
  selector: 'app-utilisateur-form',
  imports: [EtatChargementComponent, FormulaireUtilisateurComponent, ModaleComponent],
  templateUrl: './utilisateur-form.component.html',
})
export class UtilisateurFormComponent {
  private readonly utilisateurApi = inject(UtilisateurApiService);
  private readonly notification = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  /** Liste de la page parente, mise à jour avec la réponse du back (absente hors de la page). */
  private readonly annuaire = inject(Annuaire, { optional: true });

  /** Paramètre :id de la route. */
  readonly id = input.required<string>();

  protected readonly utilisateur = rxResource({
    params: () => Number(this.id()),
    stream: ({ params: id }) => this.utilisateurApi.recuperer(id),
  });
  protected readonly utilisateurCharge = computed(() =>
    this.utilisateur.hasValue() ? this.utilisateur.value() : null,
  );
  protected readonly erreurChargement = computed(() => this.utilisateur.error()?.message ?? null);
  protected readonly titre = computed(() => {
    const u = this.utilisateurCharge();
    return u ? `Modifier ${u.prenom} ${u.nom}` : "Modifier l'utilisateur";
  });

  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);
  protected readonly libelleValider = computed(() =>
    this.enCours() ? 'Enregistrement…' : 'Enregistrer les modifications',
  );

  /** Retour à la liste, route parente (« .. » ne remonterait que d'un segment depuis `:id/modifier`). */
  protected fermer(): void {
    void this.router.navigate(['.'], { relativeTo: this.route.parent });
  }

  protected enregistrer(modification: ModifierUtilisateurRequest): void {
    this.enCours.set(true);
    this.erreur.set(null);
    this.utilisateurApi
      .modifier(Number(this.id()), modification)
      .pipe(finalize(() => this.enCours.set(false)))
      .subscribe({
        next: (utilisateur) => {
          this.annuaire?.enregistre(utilisateur);
          this.notification.succes('Utilisateur modifié.');
          this.fermer();
        },
        error: (err: ApiError) => {
          if (err.status === 400 || err.status === 404) {
            this.erreur.set(err.message);
          }
        },
      });
  }
}
