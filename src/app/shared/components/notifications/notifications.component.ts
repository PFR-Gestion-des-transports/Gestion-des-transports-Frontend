import { Component, inject } from '@angular/core';
import { NotificationService } from '../../../core/notification/notification.service';

@Component({
  selector: 'app-notifications',
  template: `
    <div class="pile" aria-live="polite">
      @for (notification of service.notifications(); track notification.id) {
        <div class="notification" [class]="notification.type" role="status">
          <span>{{ notification.message }}</span>
          <button type="button" aria-label="Fermer" (click)="service.fermer(notification.id)">
            ×
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    .pile {
      position: fixed;
      top: 1rem;
      right: 1rem;
      display: grid;
      gap: 0.5rem;
      z-index: 1000;
      max-width: 24rem;
    }
    .notification {
      display: flex;
      gap: 0.75rem;
      align-items: start;
      justify-content: space-between;
      padding: 0.75rem 1rem;
      border-radius: var(--rayon);
      color: #fff;
      box-shadow: 0 2px 8px rgb(0 0 0 / 0.2);
    }
    .succes {
      background: var(--succes);
    }
    .erreur {
      background: var(--erreur);
    }
    .info {
      background: var(--primaire);
    }
    button {
      background: none;
      border: none;
      color: inherit;
      font-size: 1.25rem;
      cursor: pointer;
      padding: 0;
    }
  `,
})
export class NotificationsComponent {
  protected readonly service = inject(NotificationService);
}
