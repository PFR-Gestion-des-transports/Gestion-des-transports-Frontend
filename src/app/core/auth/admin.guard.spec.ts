import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { NotificationService } from '../notification/notification.service';
import { adminGuard } from './admin.guard';
import { AuthService } from './auth.service';

describe('adminGuard', () => {
  function lancer(estAdmin: boolean) {
    const info = vi.fn();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: AuthService, useValue: { estAdmin: signal(estAdmin) } },
        { provide: NotificationService, useValue: { info } },
      ],
    });
    const resultat = TestBed.runInInjectionContext(() => adminGuard({} as never, {} as never));
    return { resultat, info };
  }

  it('laisse passer un administrateur sans message', () => {
    const { resultat, info } = lancer(true);
    expect(resultat).toBe(true);
    expect(info).not.toHaveBeenCalled();
  });

  it("renvoie un collaborateur à l'accueil en le prévenant", () => {
    const { resultat, info } = lancer(false);
    const router = TestBed.inject(Router);
    expect(router.serializeUrl(resultat as UrlTree)).toBe('/accueil');
    expect(info).toHaveBeenCalledWith('Cette page est réservée aux administrateurs.');
  });
});
