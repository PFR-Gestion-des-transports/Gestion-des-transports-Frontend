import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { AuthService } from '../auth/auth.service';
import { NotificationService } from '../notification/notification.service';
import { ApiError } from './api-error';
import { apiUrl } from './api-url';
import { errorInterceptor } from './error.interceptor';

describe('errorInterceptor', () => {
  let http: HttpClient;
  let backend: HttpTestingController;
  const fermerSession = vi.fn();
  const notifierErreur = vi.fn();

  beforeEach(() => {
    fermerSession.mockReset();
    notifierErreur.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: AuthService, useValue: { fermerSession } },
        { provide: NotificationService, useValue: { erreur: notifierErreur } },
      ],
    });
    http = TestBed.inject(HttpClient);
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => backend.verify());

  function appelerEtRepondre(status: number, message: string): ApiError | undefined {
    let erreur: ApiError | undefined;
    http.get(apiUrl('/covoiturages/findall')).subscribe({ error: (e: ApiError) => (erreur = e) });
    backend
      .expectOne(apiUrl('/covoiturages/findall'))
      .flush({ status, message }, { status, statusText: '' });
    return erreur;
  }

  it('ferme la session sur un 401', () => {
    const erreur = appelerEtRepondre(401, 'Authentification requise');
    expect(fermerSession).toHaveBeenCalledWith('expiree');
    expect(erreur?.status).toBe(401);
  });

  it('garde la session sur un 403 (droits insuffisants) et laisse le message au composant', () => {
    const erreur = appelerEtRepondre(403, 'Accès interdit');
    expect(fermerSession).not.toHaveBeenCalled();
    expect(notifierErreur).not.toHaveBeenCalled();
    expect(erreur?.message).toBe('Accès interdit');
  });

  it('notifie les erreurs 5xx', () => {
    appelerEtRepondre(500, 'Une erreur interne est survenue');
    expect(notifierErreur).toHaveBeenCalledWith('Une erreur interne est survenue');
  });
});
