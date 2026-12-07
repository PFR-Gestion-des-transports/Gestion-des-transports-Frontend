# Règles de développement du front (humains et agents IA)

Ce fichier s'impose à tout agent IA (Claude Code, Codex, Cursor, Copilot…) et à tout développeur
qui travaille sur ce dépôt. Lis-le en entier avant de modifier le code. En cas de doute sur une
règle métier ou sur un choix qui sort de ces règles, **pose la question avant de coder**.

## 1. Avant de commencer

- Lis `README.md` (démarrage, structure, routes) et ce fichier.
- Pars toujours d'un `main` à jour, sur une nouvelle branche (voir § 9).
- Une tâche = une branche = une PR, sur un seul sujet. Pas de modifications « au passage »
  dans des fichiers sans rapport (pas de reformatage massif, pas de renommage opportuniste).

## 2. Stack figée

- Angular 22, TypeScript strict, composants **standalone**, **sans zone.js** (zoneless),
  tests **Vitest**. Ne change pas ces choix.
- Pas de mise à jour d'Angular, pas de nouvelle dépendance npm, pas de librairie UI
  (Material, PrimeNG, Bootstrap, Tailwind…) sans accord explicite de l'équipe dans la PR.
- Ne modifie jamais `package-lock.json` à la main ; il ne change que si `package.json` change.

## 3. Architecture

```
src/app/
  core/       services uniques : api/, auth/, http/, layout/, models/, notification/, utils/
  shared/     composants, pipes, libellés réutilisables, sans logique métier ni appel HTTP
  features/   un dossier par écran ou groupe d'écrans, chargé à la demande
```

- `HttpClient` ne s'utilise **que** dans `core/api/*-api.service.ts` (et `core/auth/auth.service.ts`).
  Les composants appellent ces services, jamais le back directement.
- Une route du back = une méthode de service, avec sa doc : méthode HTTP, route, droits, erreurs
  notables. Construis les URL avec `apiUrl()` de `core/http/api-url.ts`, jamais d'URL en dur.
- Une `feature` n'importe jamais une autre `feature`. Ce qui est partagé va dans `shared/`
  (affichage) ou `core/` (service, modèle).
- Les modèles TypeScript sont dans `core/models/api.models.ts` et suivent **exactement** les DTO
  du back (noms de champs et d'enums compris). Si le back change, mets-les à jour dans la même PR.
- Chaque nouvel écran : un composant dans `features/<domaine>/`, une route lazy
  (`loadComponent` / `loadChildren`) avec un `title`, et les guards adaptés
  (`authGuard` est déjà sur toute la partie connectée, `adminGuard` pour l'administration).

## 4. Le back

- Ce dépôt ne modifie pas le back (`Gestion-des-transports-Backend`). Si une route manque ou
  renvoie une erreur anormale : ajoute la méthode de service attendue, marque-la
  `@todo back : ...` dans sa JSDoc, et signale-le dans la PR. Ne contourne pas en silence.
- Dates : le back échange des `LocalDateTime` sans fuseau (`"2026-12-15T08:30:00"`). Utilise
  `versIsoLocal()` / `depuisIsoLocal()` et, pour les champs `datetime-local`,
  `depuisChampDateHeure()` / `versChampDateHeure()`. **Jamais** `toISOString()`.
- Erreurs : tout appel en échec renvoie une `ApiError { status, message }` dont le message est en
  français et s'affiche tel quel. L'intercepteur notifie déjà les erreurs 0 et 5xx et gère la
  session expirée : dans un composant, ne traite que les 400 / 404 / 409 (message près du
  formulaire), sans re-notifier les autres.
- Auth : le token n'est lu et écrit que par `AuthService` / `TokenStorageService`. Pour savoir qui
  est connecté, utilise les signaux de `AuthService` (`estConnecte`, `email`, `estAdmin`).
  Les règles de droits restent côté back ; masquer un bouton côté front n'est pas une sécurité.

## 5. Code Angular

- `inject()` plutôt que l'injection par constructeur ; `input()` / `output()` / `model()`
  plutôt que `@Input` / `@Output` ; état local en `signal()` / `computed()`.
- Templates : nouveau control flow (`@if`, `@for` avec `track`, `@switch`), pas de `*ngIf` /
  `*ngFor`. Pas d'appel de méthode coûteuse dans un template : passe par un `computed()`.
- Formulaires : Reactive Forms typés (`NonNullableFormBuilder`). Reprends dans les validateurs
  les contraintes du back (longueurs max, min/max, champs obligatoires) pour éviter les 400/500.
- Observables : un `subscribe()` dans un composant se termine seul (requête HTTP) ou utilise
  `takeUntilDestroyed()`. Préfère `toSignal()` pour afficher des données.
- Pas de `any`, pas de `// @ts-ignore`, pas de `!` non justifié. Pas de `console.log` laissé.
- Aucun secret, mot de passe ou token dans le code. L'URL du back est dans `src/environments/`.

## 6. Nommage et style

- Langue : **français** pour les noms métier, les méthodes, les commentaires, les textes
  affichés et les messages de commit (`covoiturage`, `reserver()`, `estAdmin`). Garde les termes
  techniques Angular en anglais (`component`, `service`, `guard`).
- Fichiers en kebab-case : `mes-annonces.component.ts`, `vehicule-api.service.ts`,
  `auth.guard.ts`. Classes en PascalCase avec suffixe : `MesAnnoncesComponent`,
  `VehiculeApiService`. Sélecteurs préfixés `app-`.
- Template et style dans des fichiers séparés dès qu'ils dépassent quelques lignes.
- CSS : styles de composant dans son `.css` ; réutilise les variables et classes globales de
  `src/styles.css` (`--primaire`, `.page`, `.alerte`…) au lieu de recréer des couleurs.
- Formatage : **Prettier** (`.prettierrc`). Lance `npm run format` avant de committer.
- Libellés des enums : `shared/libelles/libelles.ts`, jamais de valeur d'enum brute à l'écran.
- Accessibilité : un `<label>` par champ, `alt` sur les images, boutons en `<button>`,
  liens de navigation en `<a routerLink>`.

## 7. Tests

- Toute logique non triviale (utilitaire, service avec transformation, guard) a son `*.spec.ts`.
- Un bug corrigé = un test qui l'aurait détecté.
- Les tests ne font jamais d'appel réseau réel (utilise `provideHttpClientTesting()`).

## 8. Avant d'ouvrir une PR

Ces trois commandes doivent passer (la CI les relance sur chaque PR) :

```bash
npm run format:check
npm run build
npm test -- --watch=false
```

Vérifie aussi l'écran dans le navigateur (`npm start` ou `npm run start:render`).

## 9. Git

- Ne pousse jamais directement sur `main`. Passe par une PR relue par un autre membre.
- Branches : `feature/<sujet>`, `fix/<sujet>`, `docs/<sujet>`, `chore/<sujet>`
  (ex. `feature/recherche-covoiturages`).
- Commits en français, à l'impératif ou au présent, un sujet par commit :
  `Ajoute la recherche de covoiturages`, `Corrige l'affichage des dates`.
- La description de PR dit ce qui change, comment tester, et liste les `@todo back`.
- Ne committe ni `node_modules/`, ni `dist/`, ni `.angular/`, ni l'identifiant `analytics` que la CLI
  ajoute dans `angular.json` (désactive-le avec `npx ng analytics disable --global`).
- Ne réécris pas l'historique d'une branche partagée (`push --force` interdit sur `main`).

## 10. Spécifique aux agents IA

- Fais le plus petit changement qui répond à la demande ; ne refactore pas ce qu'on ne t'a pas demandé.
- Ne supprime pas et ne désactive pas un test pour faire passer la CI.
- N'invente pas de route, de champ ou de règle métier : vérifie dans le back
  (contrôleurs et DTO) ou demande.
- Si une règle de ce fichier t'empêche de faire ce qui est demandé, dis-le au lieu de la contourner.
- Si tu introduis une nouvelle convention validée par l'équipe, mets ce fichier à jour dans la même PR.
