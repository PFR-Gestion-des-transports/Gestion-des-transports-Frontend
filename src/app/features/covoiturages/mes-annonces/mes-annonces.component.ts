import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { rxResource, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize, Observable } from 'rxjs';
import { CovoiturageApiService } from '../../../core/api/covoiturage-api.service';
import { ApiError } from '../../../core/http/api-error';
import { Covoiturage } from '../../../core/models/api.models';
import { NotificationService } from '../../../core/notification/notification.service';
import { ConfirmationComponent } from '../../../shared/components/confirmation/confirmation.component';
import { EtatChargementComponent } from '../../../shared/components/etat-chargement/etat-chargement.component';
import {
  AnnonceAffichee,
  annoncesDeCategorie,
  CATEGORIES_ANNONCE,
  CategorieAnnonce,
  presenterAnnonce,
} from './annonces';
import { CarteAnnonceComponent } from './carte-annonce/carte-annonce.component';

/** Action qui attend confirmation sur une annonce. */
interface ActionEnAttente {
  type: 'annuler' | 'supprimer';
  annonce: AnnonceAffichee;
}

/**
 * Page « Mes annonces » : les covoiturages dont je suis le conducteur, par catégorie (à venir,
 * passées, annulées). L'annulation et la suppression passent par une confirmation, puis la liste
 * est mise à jour avec la réponse du back, sans être rechargée.
 */
@Component({
  selector: 'app-mes-annonces',
  imports: [RouterLink, CarteAnnonceComponent, ConfirmationComponent, EtatChargementComponent],
  templateUrl: './mes-annonces.component.html',
  styleUrl: './mes-annonces.component.css',
})
export class MesAnnoncesComponent {
  private readonly covoiturageApi = inject(CovoiturageApiService);
  private readonly notification = inject(NotificationService);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly covoiturages = rxResource({
    stream: () => this.covoiturageApi.mesAnnonces(),
  });

  // Le contenu projeté dans <app-etat-chargement> est évalué même en erreur, où value() lève.
  protected readonly annonces = computed(() => {
    const maintenant = new Date();
    return this.covoiturages.hasValue()
      ? this.covoiturages.value().map((c) => presenterAnnonce(c, maintenant))
      : [];
  });
  protected readonly erreur = computed(() => this.covoiturages.error()?.message ?? null);

  protected readonly categorie = signal<CategorieAnnonce>('a-venir');
  protected readonly filtres = computed(() =>
    CATEGORIES_ANNONCE.map((c) => ({
      ...c,
      nombre: this.annonces().filter((a) => a.categorie === c.valeur).length,
    })),
  );
  protected readonly visibles = computed(() =>
    annoncesDeCategorie(this.annonces(), this.categorie()),
  );
  protected readonly resume = computed(() => {
    const aVenir = this.annonces().filter((a) => a.categorie === 'a-venir');
    if (aVenir.length === 0) {
      return 'Aucun trajet à venir pour le moment.';
    }
    const places = aVenir.reduce((total, a) => total + a.placesPrises, 0);
    return `${aVenir.length} ${aVenir.length > 1 ? 'trajets' : 'trajet'} à venir · ${places} ${
      places > 1 ? 'places prises' : 'place prise'
    }`;
  });

  protected readonly enAttente = signal<ActionEnAttente | null>(null);
  protected readonly enCours = signal(false);
  protected readonly erreurAction = signal<string | null>(null);
  protected readonly confirmation = computed(() => {
    const action = this.enAttente();
    if (!action) {
      return null;
    }
    const trajet = `${action.annonce.depart} → ${action.annonce.arrivee}`;
    const prises = action.annonce.placesPrises;
    return action.type === 'annuler'
      ? {
          titre: `Annuler le trajet ${trajet} ?`,
          message:
            (prises > 0
              ? `Les réservations de vos passagers seront annulées (${prises} ${prises > 1 ? 'places prises' : 'place prise'}). `
              : '') + 'L’annonce restera visible dans « Annulées ».',
          libelle: 'Annuler le trajet',
          renoncer: 'Garder le trajet',
        }
      : {
          titre: `Supprimer l’annonce ${trajet} ?`,
          message: 'Elle disparaîtra de vos annonces. Cette action est définitive.',
          libelle: 'Supprimer',
          renoncer: 'Garder l’annonce',
        };
  });

  protected demander(type: ActionEnAttente['type'], annonce: AnnonceAffichee): void {
    if (this.enCours()) return;
    this.erreurAction.set(null);
    this.enAttente.set({ type, annonce });
  }

  protected fermer(): void {
    if (this.enCours()) return;
    this.enAttente.set(null);
  }

  protected confirmer(): void {
    const action = this.enAttente();
    if (!action || this.enCours()) return;
    const id = action.annonce.id;
    if (action.type === 'annuler') {
      this.executer(this.covoiturageApi.annuler(id), 'Trajet annulé.', (liste, annule) =>
        liste.map((c) => (c.id === id ? annule : c)),
      );
    } else {
      this.executer(this.covoiturageApi.supprimer(id), 'Annonce supprimée.', (liste) =>
        liste.filter((c) => c.id !== id),
      );
    }
  }

  private executer<T>(
    requete: Observable<T>,
    message: string,
    majListe: (liste: Covoiturage[], reponse: T) => Covoiturage[],
  ): void {
    this.enCours.set(true);
    this.erreurAction.set(null);
    requete
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.enCours.set(false)),
      )
      .subscribe({
        next: (reponse) => {
          this.enAttente.set(null);
          this.notification.succes(message);
          this.covoiturages.update((liste = []) => majListe(liste, reponse));
        },
        error: (erreur: unknown) => {
          if (erreur instanceof ApiError && [400, 404, 409].includes(erreur.status)) {
            this.erreurAction.set(erreur.message);
          }
        },
      });
  }
}
