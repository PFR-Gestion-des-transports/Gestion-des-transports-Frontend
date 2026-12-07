import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { initialesDepuisEmail } from '../../utils/initiales';

/**
 * Mise en page des pages connectées : logo, onglets principaux, avatar qui ouvre le menu du compte
 * (profil, annonces, véhicules, administration, déconnexion), puis le contenu.
 */
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.css',
})
export class ShellComponent {
  protected readonly auth = inject(AuthService);

  protected readonly menuOuvert = signal(false);
  protected readonly initiales = computed(() => initialesDepuisEmail(this.auth.email() ?? ''));

  protected basculerMenu(): void {
    this.menuOuvert.update((ouvert) => !ouvert);
  }

  protected fermerMenu(): void {
    this.menuOuvert.set(false);
  }

  /** Ferme le menu quand le focus quitte le bloc du compte (clic ou tabulation ailleurs). */
  protected fermerSiFocusSort(evenement: FocusEvent): void {
    const bloc = evenement.currentTarget;
    const cible = evenement.relatedTarget;
    if (bloc instanceof HTMLElement && !(cible instanceof Node && bloc.contains(cible))) {
      this.fermerMenu();
    }
  }

  protected seDeconnecter(): void {
    this.fermerMenu();
    this.auth.seDeconnecter().subscribe();
  }
}
