import { Component, computed, inject, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { CovoiturageApiService } from '../../core/api/covoiturage-api.service';
import { ReservationCovoiturageApiService } from '../../core/api/reservation-covoiturage-api.service';
import { ReservationVehiculeApiService } from '../../core/api/reservation-vehicule-api.service';
import { UtilisateurApiService } from '../../core/api/utilisateur-api.service';
import { VehiculeApiService } from '../../core/api/vehicule-api.service';
import { AuthService } from '../../core/auth/auth.service';
import { ApiError } from '../../core/http/api-error';
import {
  ModifierMotDePasseRequest,
  ModifierUtilisateurRequest,
} from '../../core/models/api.models';
import { NotificationService } from '../../core/notification/notification.service';
import { initiales } from '../../core/utils/initiales';
import { EtatChargementComponent } from '../../shared/components/etat-chargement/etat-chargement.component';
import { FormulaireUtilisateurComponent } from '../../shared/components/formulaire-utilisateur/formulaire-utilisateur.component';
import { ModaleComponent } from '../../shared/components/modale/modale.component';
import { LIBELLES_ROLE } from '../../shared/libelles/libelles';
import { chargerActivite } from './activite';
import { FormulaireMotDePasseComponent } from './formulaire-mot-de-passe/formulaire-mot-de-passe.component';

/** Modale ouverte sur la page. */
type Modale = 'informations' | 'mot-de-passe';

/**
 * Page « Mon profil » : identité, adresse et rôles de l'utilisateur connecté, compteurs de son
 * activité, modification de ses informations et de son mot de passe (en modales). Après une
 * modification, le profil affiché est celui renvoyé par le back, sans rechargement.
 */
@Component({
  selector: 'app-profil',
  imports: [
    RouterLink,
    EtatChargementComponent,
    FormulaireMotDePasseComponent,
    FormulaireUtilisateurComponent,
    ModaleComponent,
  ],
  templateUrl: './profil.component.html',
  styleUrl: './profil.component.css',
})
export class ProfilComponent {
  private readonly utilisateurApi = inject(UtilisateurApiService);
  private readonly covoiturageApi = inject(CovoiturageApiService);
  private readonly reservationCovoiturageApi = inject(ReservationCovoiturageApiService);
  private readonly reservationVehiculeApi = inject(ReservationVehiculeApiService);
  private readonly vehiculeApi = inject(VehiculeApiService);
  private readonly auth = inject(AuthService);
  private readonly notification = inject(NotificationService);

  protected readonly profil = rxResource({ stream: () => this.utilisateurApi.moi() });
  // Le contenu projeté dans <app-etat-chargement> est évalué même en erreur, où value() lève.
  protected readonly utilisateur = computed(() =>
    this.profil.hasValue() ? this.profil.value() : null,
  );
  protected readonly erreur = computed(() => this.profil.error()?.message ?? null);
  protected readonly initiales = computed(() => {
    const u = this.utilisateur();
    return u ? initiales(u.prenom, u.nom) : '';
  });
  protected readonly roles = computed(() =>
    (this.utilisateur()?.roles ?? []).map((role) => ({
      role,
      libelle: LIBELLES_ROLE[role],
      admin: role === 'ADMINISTRATEUR',
    })),
  );

  protected readonly activite = rxResource({
    stream: () =>
      chargerActivite({
        reservationsCovoiturage: this.reservationCovoiturageApi.mesReservations(),
        reservationsVehicule: this.reservationVehiculeApi.mesReservations(),
        annonces: this.covoiturageApi.mesAnnonces(),
        vehicules: this.vehiculeApi.mesVehicules(),
      }),
  });
  protected readonly compteurs = computed(() =>
    this.activite.hasValue() ? this.activite.value() : [],
  );

  protected readonly modale = signal<Modale | null>(null);
  protected readonly enCours = signal(false);
  protected readonly erreurModale = signal<string | null>(null);
  protected readonly libelleEnregistrer = computed(() =>
    this.enCours() ? 'Enregistrement…' : 'Enregistrer',
  );

  protected ouvrir(modale: Modale): void {
    this.erreurModale.set(null);
    this.modale.set(modale);
  }

  protected fermer(): void {
    this.modale.set(null);
  }

  protected seDeconnecter(): void {
    this.auth.seDeconnecter().subscribe();
  }

  protected enregistrer(modification: ModifierUtilisateurRequest): void {
    const u = this.utilisateur();
    if (!u) {
      return;
    }
    this.envoyer();
    this.utilisateurApi
      .modifier(u.id, modification)
      .pipe(finalize(() => this.enCours.set(false)))
      .subscribe({
        next: (utilisateur) => {
          this.profil.set(utilisateur);
          this.terminer('Vos informations sont enregistrées.');
        },
        error: (err: ApiError) => this.erreurFormulaire(err),
      });
  }

  protected changerMotDePasse(modification: ModifierMotDePasseRequest): void {
    this.envoyer();
    this.utilisateurApi
      .changerMotDePasse(modification)
      .pipe(finalize(() => this.enCours.set(false)))
      .subscribe({
        next: () => this.terminer('Votre mot de passe est changé.'),
        error: (err: ApiError) => this.erreurFormulaire(err),
      });
  }

  private envoyer(): void {
    this.enCours.set(true);
    this.erreurModale.set(null);
  }

  private terminer(message: string): void {
    this.notification.succes(message);
    this.fermer();
  }

  /** 400 / 404 près du formulaire ; l'intercepteur notifie déjà les autres erreurs. */
  private erreurFormulaire(err: ApiError): void {
    if (err.status === 400 || err.status === 404) {
      this.erreurModale.set(err.message);
    }
  }
}
