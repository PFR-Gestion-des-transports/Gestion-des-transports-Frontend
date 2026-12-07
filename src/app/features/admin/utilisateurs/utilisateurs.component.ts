import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink, RouterOutlet } from '@angular/router';
import { finalize } from 'rxjs';
import { UtilisateurApiService } from '../../../core/api/utilisateur-api.service';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiError } from '../../../core/http/api-error';
import { Utilisateur } from '../../../core/models/api.models';
import { NotificationService } from '../../../core/notification/notification.service';
import { initiales } from '../../../core/utils/initiales';
import { ConfirmationComponent } from '../../../shared/components/confirmation/confirmation.component';
import { EtatChargementComponent } from '../../../shared/components/etat-chargement/etat-chargement.component';
import { Annuaire } from '../annuaire';

type Filtre = 'TOUS' | 'ADMINISTRATEURS' | 'COLLABORATEURS';

function estAdministrateur(utilisateur: Utilisateur): boolean {
  return utilisateur.roles.includes('ADMINISTRATEUR');
}

/** Action sensible qui attend la confirmation de l'administrateur. */
interface ActionEnAttente {
  type: 'supprimer' | 'nommer' | 'retirer';
  utilisateur: Utilisateur;
}

/**
 * Page « Administration › Utilisateurs » : comptes actifs, recherche, nomination ou retrait d'un
 * administrateur et suppression. L'administrateur connecté ne peut ni se supprimer ni retirer ses
 * propres droits (le back le refuse aussi). La modification s'ouvre en modale (route enfant).
 */
@Component({
  selector: 'app-utilisateurs',
  imports: [RouterLink, RouterOutlet, ConfirmationComponent, EtatChargementComponent],
  templateUrl: './utilisateurs.component.html',
  styleUrl: './utilisateurs.component.css',
  providers: [{ provide: Annuaire, useExisting: UtilisateursComponent }],
})
export class UtilisateursComponent implements Annuaire {
  private readonly utilisateurApi = inject(UtilisateurApiService);
  private readonly notification = inject(NotificationService);
  private readonly auth = inject(AuthService);

  protected readonly utilisateurs = rxResource({ stream: () => this.utilisateurApi.lister() });

  // Le contenu projeté dans <app-etat-chargement> est évalué même en erreur, où value() lève.
  protected readonly liste = computed(() =>
    this.utilisateurs.hasValue() ? this.utilisateurs.value() : [],
  );
  protected readonly erreur = computed(() => this.utilisateurs.error()?.message ?? null);

  protected readonly filtre = signal<Filtre>('TOUS');
  protected readonly recherche = signal('');

  protected readonly filtres = computed(() => {
    const admins = this.liste().filter(estAdministrateur).length;
    return [
      { valeur: 'TOUS' as Filtre, libelle: 'Tous', nombre: this.liste().length },
      { valeur: 'ADMINISTRATEURS' as Filtre, libelle: 'Administrateurs', nombre: admins },
      {
        valeur: 'COLLABORATEURS' as Filtre,
        libelle: 'Collaborateurs',
        nombre: this.liste().length - admins,
      },
    ];
  });

  protected readonly visibles = computed(() => {
    const filtre = this.filtre();
    const texte = this.recherche().trim().toLowerCase();
    const moi = this.auth.email();
    return this.liste()
      .filter((u) => filtre === 'TOUS' || (filtre === 'ADMINISTRATEURS') === estAdministrateur(u))
      .filter((u) => !texte || `${u.prenom} ${u.nom} ${u.email}`.toLowerCase().includes(texte))
      .map((u) => ({
        utilisateur: u,
        initiales: initiales(u.prenom, u.nom),
        admin: estAdministrateur(u),
        moi: u.email === moi,
      }));
  });

  protected readonly resume = computed(() => {
    const total = this.liste().length;
    const admins = this.liste().filter(estAdministrateur).length;
    return (
      `${total} ${total > 1 ? 'utilisateurs' : 'utilisateur'} · ` +
      `${admins} ${admins > 1 ? 'administrateurs' : 'administrateur'}`
    );
  });

  protected readonly action = signal<ActionEnAttente | null>(null);
  protected readonly actionEnCours = signal(false);
  protected readonly erreurAction = signal<string | null>(null);
  protected readonly confirmation = computed(() => {
    const a = this.action();
    if (!a) {
      return null;
    }
    const nom = `${a.utilisateur.prenom} ${a.utilisateur.nom}`;
    switch (a.type) {
      case 'supprimer':
        return {
          titre: `Supprimer le compte de ${nom} ?`,
          message:
            "Il ne pourra plus se connecter et ses réservations à venir sont annulées ; son historique est conservé. Impossible tant qu'il possède des véhicules ou des covoiturages en cours ou à venir.",
          libelle: 'Supprimer le compte',
          danger: true,
        };
      case 'nommer':
        return {
          titre: `Nommer ${nom} administrateur ?`,
          message:
            'Il pourra gérer la flotte de service et les comptes des collaborateurs, dès sa prochaine connexion.',
          libelle: 'Nommer administrateur',
          danger: false,
        };
      case 'retirer':
        return {
          titre: `Retirer les droits d'administrateur de ${nom} ?`,
          message: 'Il reste collaborateur. Le changement prend effet à sa prochaine connexion.',
          libelle: 'Retirer les droits',
          danger: true,
        };
    }
  });

  enregistre(utilisateur: Utilisateur): void {
    this.utilisateurs.update((liste = []) =>
      liste.map((u) => (u.id === utilisateur.id ? utilisateur : u)),
    );
  }

  protected rechercher(texte: string): void {
    this.recherche.set(texte);
  }

  protected demander(type: ActionEnAttente['type'], utilisateur: Utilisateur): void {
    this.erreurAction.set(null);
    this.action.set({ type, utilisateur });
  }

  protected abandonner(): void {
    this.action.set(null);
  }

  protected confirmer(): void {
    const action = this.action();
    if (!action) {
      return;
    }
    const { id } = action.utilisateur;
    this.actionEnCours.set(true);
    this.erreurAction.set(null);
    const echec = (err: ApiError) => {
      if (err.status === 404 || err.status === 409) {
        this.erreurAction.set(err.message);
      }
    };
    if (action.type === 'supprimer') {
      this.utilisateurApi
        .supprimer(id)
        .pipe(finalize(() => this.actionEnCours.set(false)))
        .subscribe({
          next: () => {
            this.action.set(null);
            this.utilisateurs.update((liste = []) => liste.filter((u) => u.id !== id));
            this.notification.succes('Compte supprimé.');
          },
          error: echec,
        });
      return;
    }
    const nommer = action.type === 'nommer';
    this.utilisateurApi
      .modifierRoles(id, { estAdministrateur: nommer })
      .pipe(finalize(() => this.actionEnCours.set(false)))
      .subscribe({
        next: (utilisateur) => {
          this.action.set(null);
          this.enregistre(utilisateur);
          this.notification.succes(
            nommer ? 'Administrateur nommé.' : "Droits d'administrateur retirés.",
          );
        },
        error: echec,
      });
  }
}
