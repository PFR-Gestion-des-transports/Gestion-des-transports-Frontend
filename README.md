# Gestion des transports : front Angular

Front Angular 22 (composants standalone, signals, sans zone.js) du projet Gestion des transports.
Le back Spring Boot est dans le dépôt `Gestion-des-transports-Backend` (branche `develop`).

## Démarrer

Prérequis : Node.js 22.22.3+, 24.15.0+ ou 26+ (exigé par Angular CLI 22). Vérifier avec `node -v`.

```bash
npm install
npm start          # http://localhost:59993
```

Le back doit tourner sur http://localhost:8080. En développement, les appels partent vers `/api/...`
et `proxy.conf.json` les renvoie vers le back : cela évite le problème de CORS (absent côté back
pour l'instant). Quand le back aura sa configuration CORS, on pourra mettre
`apiUrl: 'http://localhost:8080'` dans `src/environments/environment.development.ts`.

Autres commandes :

```bash
npm test           # tests unitaires (Vitest)
npm run build      # build de production dans dist/
npm run format     # formate le code (Prettier)
```

Sans back local, `npm run start:render` envoie les appels vers le back déployé
(https://gestion-des-transports-backend.onrender.com, via `proxy.render.conf.mjs`). Le premier
appel peut prendre une minute si le service Render est en veille.

Pour voir le rendu d'un écran sans aucun back, `npm run start:mock` (même port) répond à la place
du back avec les données fictives de `src/app/core/mock/donnees-mock.ts`. N'importe quel email et
mot de passe permettent de se connecter. Règles d'usage : [AGENTS.md § 5.6](AGENTS.md).

Le build de production (`npm run build`) appelle directement le back Render (URL dans
`src/environments/environment.ts`) : il faudra que le CORS du back autorise l'URL du front déployé.

## Règles de développement

Toutes les règles (architecture, conventions, Git, tests) sont dans [AGENTS.md](AGENTS.md).
La charte graphique (couleurs, typographie, composants visuels) est dans
[docs/direction-artistique.md](docs/direction-artistique.md).
Elles s'appliquent aux développeurs comme aux agents IA (Claude Code via `CLAUDE.md`, Copilot via
`.github/copilot-instructions.md`, Codex et Cursor lisent `AGENTS.md` directement).

## Structure

```
src/app/
  core/                 services uniques, chargés une fois
    api/                un service par domaine du back (covoiturages, véhicules, réservations, utilisateurs)
    auth/               AuthService (JWT), intercepteur, guards (authGuard, guestGuard, adminGuard)
    http/               URL de l'API, ApiError, intercepteur d'erreurs
    layout/shell/       en-tête et navigation des pages connectées
    models/             interfaces TypeScript des DTO du back
    notification/       messages éphémères
    utils/              dates au format du back
  shared/               éléments réutilisables (composants, libellés des enums)
  features/             un dossier par écran ou groupe d'écrans, chargés à la demande
```

## Conventions

- Les composants appellent les services de `core/api`, jamais `HttpClient` directement.
- Les dates s'échangent au format `"2026-12-15T08:30:00"` (heure locale, sans fuseau) :
  utiliser `versIsoLocal()` et jamais `toISOString()`.
- Toute erreur HTTP arrive sous forme d'`ApiError { status, message }`. Le message du back est en
  français et s'affiche tel quel. Les erreurs 0 et 5xx sont déjà notifiées par l'intercepteur ;
  une session expirée renvoie vers `/connexion`.
- Les méthodes marquées `@todo back` compensent une route qui n'existe pas encore côté back
  (aujourd'hui seulement la recherche de covoiturages, D6 de l'audit, filtrée côté front).

## Routes

| URL                                                                       | Écran                                                   |
| ------------------------------------------------------------------------- | ------------------------------------------------------- |
| `/connexion`, `/inscription`                                              | authentification (fonctionnelles)                       |
| `/accueil`                                                                | tableau de bord                                         |
| `/covoiturages`                                                           | recherche                                               |
| `/covoiturages/nouveau`, `/covoiturages/:id/modifier`                     | formulaire d'annonce                                    |
| `/covoiturages/:id`                                                       | détail et réservation                                   |
| `/covoiturages/mes-annonces`                                              | mes annonces                                            |
| `/reservations`                                                           | mes réservations (covoiturages et véhicules de service) |
| `/vehicules-service`, `/vehicules-service/:id/reserver`                   | véhicules de service                                    |
| `/mes-vehicules`, `/mes-vehicules/nouveau`, `/mes-vehicules/:id/modifier` | véhicules personnels                                    |
| `/profil`                                                                 | profil                                                  |
| `/admin/utilisateurs`, `/admin/vehicules-service`                         | administration (rôle ADMINISTRATEUR)                    |
