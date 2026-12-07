import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { decoderJwt } from '../auth/jwt';
import { ConnexionResponse, Utilisateur } from '../models/api.models';
import { creerMockInterceptor } from './mock.interceptor';

describe('creerMockInterceptor', () => {
  let http: HttpClient;
  let controleur: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([creerMockInterceptor('/api')])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    controleur = TestBed.inject(HttpTestingController);
  });

  afterEach(() => controleur.verify());

  it('répond avec les données mock sans appeler le réseau', async () => {
    const moi = await firstValueFrom(http.get<Utilisateur>('/api/utilisateurs/me'));
    expect(moi.prenom).toBe('Camille');
  });

  it('ignore les paramètres de requête', async () => {
    const vehicules = await firstValueFrom(
      http.get<unknown[]>('/api/vehicules/service', { params: { dateDebut: 'x' } }),
    );
    expect(vehicules.length).toBeGreaterThan(0);
  });

  it('renvoie un token lisible par decoderJwt à la connexion', async () => {
    const { token } = await firstValueFrom(
      http.post<ConnexionResponse>('/api/auth/se-connecter', {}),
    );
    expect(decoderJwt(token)?.sub).toBe('camille.martin@exemple.fr');
  });

  it('répond 404 pour une route sans donnée mock', async () => {
    await expect(firstValueFrom(http.get('/api/inconnue'))).rejects.toMatchObject({
      status: 404,
    });
  });

  it("laisse passer les requêtes qui ne vont pas vers l'API", () => {
    http.get('/assets/x.json').subscribe();
    controleur.expectOne('/assets/x.json').flush({});
  });
});
