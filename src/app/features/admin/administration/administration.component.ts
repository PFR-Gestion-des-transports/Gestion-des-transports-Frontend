import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

/** Cadre de la section « Administration » : bandeau, onglets des deux pages et page active. */
@Component({
  selector: 'app-administration',
  imports: [RouterLink, RouterLinkActive, RouterOutlet],
  templateUrl: './administration.component.html',
  styleUrl: './administration.component.css',
})
export class AdministrationComponent {}
