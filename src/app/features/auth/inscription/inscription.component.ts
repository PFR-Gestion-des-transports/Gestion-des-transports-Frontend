import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiError } from '../../../core/http/api-error';

@Component({
  selector: 'app-inscription',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './inscription.component.html',
  styleUrl: '../auth-page.css',
})
export class InscriptionComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);

  // Longueurs max reprises des colonnes du back (sinon 500, point D3 de l'audit).
  protected readonly form = inject(NonNullableFormBuilder).group({
    prenom: ['', [Validators.required, Validators.maxLength(50)]],
    nom: ['', [Validators.required, Validators.maxLength(50)]],
    email: ['', [Validators.required, Validators.email]],
    motDePasse: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    numeroRue: ['', [Validators.required, Validators.maxLength(10)]],
    rue: ['', [Validators.required, Validators.maxLength(150)]],
    ville: ['', [Validators.required, Validators.maxLength(100)]],
  });

  protected creerCompte(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enCours.set(true);
    this.erreur.set(null);
    this.auth
      .creerCompte(this.form.getRawValue())
      .pipe(finalize(() => this.enCours.set(false)))
      .subscribe({
        next: () => void this.router.navigateByUrl('/accueil'),
        error: (err: ApiError) => this.erreur.set(err.message),
      });
  }
}
