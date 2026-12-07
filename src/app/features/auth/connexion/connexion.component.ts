import { Component, inject, input, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { ApiError } from '../../../core/http/api-error';

@Component({
  selector: 'app-connexion',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './connexion.component.html',
  styleUrl: '../auth-page.css',
})
export class ConnexionComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  /** Query params (?returnUrl=...&raison=expiree), liés grâce à withComponentInputBinding. */
  readonly returnUrl = input<string>();
  readonly raison = input<string>();

  protected readonly enCours = signal(false);
  protected readonly erreur = signal<string | null>(null);

  protected readonly form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    motDePasse: ['', Validators.required],
  });

  protected seConnecter(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.enCours.set(true);
    this.erreur.set(null);
    this.auth
      .seConnecter(this.form.getRawValue())
      .pipe(finalize(() => this.enCours.set(false)))
      .subscribe({
        next: () => void this.router.navigateByUrl(this.returnUrl() || '/accueil'),
        error: (err: ApiError) =>
          this.erreur.set(err.status === 401 ? 'Email ou mot de passe incorrect.' : err.message),
      });
  }
}
