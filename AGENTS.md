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
  core/       services uniques : api/, auth/, http/, layout/, mock/, models/, notification/, utils/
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

## 5. Code Angular : rigueur attendue

### 5.1 Pas de duplication

- **Cherche avant de créer.** Avant tout nouveau composant, service, pipe ou classe CSS, regarde
  dans `shared/`, `core/` et `src/styles.css` si l'équivalent existe. Si oui, réutilise-le ou
  étends-le (nouvel `input()`, nouvelle variante), ne le recopie pas.
- **Un concept = un composant.** Une seule modale générique (`shared/components/`, basée sur
  `<dialog>` et `<ng-content>`), pas une modale par écran ; un seul composant de confirmation ;
  un seul formulaire pour créer et modifier une même entité (l'`id` de route décide du mode,
  comme `annonce-covoiturage-form` et `vehicule-form`). Les variations passent par des
  `input()` et la projection de contenu, pas par des copies.
- **Deuxième usage = factorisation.** Dès qu'un bloc (template, logique, style) sert à deux
  endroits, il part dans `shared/` (affichage) ou `core/` (logique), dans la même PR.
- Pas de code mort : ni code commenté, ni import, méthode, fichier ou style inutilisé.
- Pas de valeurs magiques répétées : constantes nommées, libellés dans `shared/libelles/`.

### 5.2 Composants

- Composants **standalone** uniquement, jamais de `NgModule`. Génère-les avec la CLI
  (`npx ng g c features/<domaine>/<nom>`), qui applique la configuration du projet.
- Détection de changements **OnPush** : c'est le comportement par défaut d'Angular 22, ne
  mets jamais `ChangeDetectionStrategy.Eager`. Tout état affiché est donc un signal ou passe
  par un `input()`.
- **Une responsabilité par composant.** Repère : moins de ~200 lignes de TypeScript et ~100
  lignes de template ; au-delà, découpe.
- **Page / présentation** : le composant routé (la page) charge les données via les services
  et gère l'état ; les sous-composants d'affichage ne reçoivent que des `input()`, émettent des
  `output()` et n'injectent aucun service d'API.
- `inject()` plutôt que l'injection par constructeur ; `input()` / `output()` / `model()`
  plutôt que `@Input` / `@Output` ; `viewChild()` plutôt que `@ViewChild` ;
  `host: { ... }` plutôt que `@HostBinding` / `@HostListener`.
- Membres utilisés seulement par le template en `protected`, champs injectés et signaux en
  `readonly`.
- Pas d'accès direct au DOM (`document.querySelector`, `innerHTML`) : bindings, `viewChild()`.
- Images : `NgOptimizedImage` (`ngSrc`) avec `alt`.

### 5.3 Templates

- Nouveau control flow (`@if`, `@for` avec `track` sur un identifiant, `@switch`, `@let`), pas
  de `*ngIf` / `*ngFor` / `ngClass` / `ngStyle` : utilise `[class.x]` et `[style.x]`.
- Aucune logique dans le template : pas d'appel de méthode qui calcule, pas d'expression
  longue. Passe par un `computed()` ou un pipe pur (`DatePipe`, `CurrencyPipe`… déjà en `fr-FR`).
- Tout écran qui charge des données gère ses trois états : **chargement**, **vide**,
  **erreur**.
- `@defer` pour les blocs lourds qui ne sont pas visibles au premier affichage.

### 5.4 État, RxJS et signaux

- État local en `signal()` / `computed()`, mis à jour de façon **immuable** (`set`, `update`
  avec un nouvel objet ou tableau), jamais de mutation en place. `effect()` seulement pour
  synchroniser avec l'extérieur (stockage, DOM), jamais pour recalculer un état.
- Pas de `subscribe()` imbriqué : enchaîne avec les opérateurs (`switchMap`, `forkJoin`…).
  Un `subscribe()` dans un composant se termine seul (requête HTTP) ou utilise
  `takeUntilDestroyed()`. Pour afficher des données, préfère `toSignal()` ou `resource()`.
- Services `providedIn: 'root'` pour ce qui est global ; un état propre à un écran reste dans
  le composant de la page.

### 5.5 Formulaires et typage

- Reactive Forms typés (`NonNullableFormBuilder`). Reprends dans les validateurs les
  contraintes du back (longueurs max, min/max, champs obligatoires) pour éviter les 400/500.
  Bouton désactivé pendant l'envoi, message d'erreur près du champ.
- TypeScript strict : pas de `any`, pas de `// @ts-ignore`, pas de `!` non justifié, pas de
  `as` pour faire taire le compilateur. Types de retour explicites sur les méthodes publiques.
- Pas de `console.log` laissé. Aucun secret, mot de passe ou token dans le code ; l'URL du
  back est dans `src/environments/`.

### 5.6 Données fictives (mode mock)

Le mock est **autorisé pour voir le rendu d'un écran** sans back, ou avant qu'une route soit
déployée. Il passe par un seul mécanisme, `npm run start:mock`, et suit ces règles :

- **Un seul endroit pour les données** : `core/mock/donnees-mock.ts` (table `REPONSES_MOCK`,
  clé « `MÉTHODE /route` »). Jamais de données fictives dans un composant, un service d'API ou
  un template : pas de `of([...])` « en attendant le back », pas de `if (environment.mock)`.
  Les composants et services ne savent pas que le mock existe.
- **Fidèle au back** : données typées avec `core/models/api.models.ts`, routes qui existent
  vraiment dans le back (même méthode, même chemin). Pas de réponse mock pour une route absente :
  elle garde son `@todo back` (§ 4). Pas de règle métier simulée (les écritures `POST`/`PUT`
  n'ont pas à modifier les données mock).
- **Réaliste** : dates relatives à aujourd'hui, textes plausibles, assez de cas pour voir les
  états de l'écran (plusieurs éléments, un élément terminé ou annulé…). Pas de lorem ipsum.
- **Jamais en production** : le mock n'est importé que par `src/environments/environment.mock.ts`
  (configuration `mock` d'`angular.json`). N'importe jamais `core/mock/` ailleurs : le build de
  prod ne doit pas le contenir.
- **Ne remplace ni les tests ni le vrai back** : les tests gardent leurs propres données
  (`provideHttpClientTesting()` ou services remplacés dans le `TestBed`), et un écran se vérifie
  aussi contre le back (`npm start` ou `npm run start:render`) dès que ses routes existent.
- **Facile à retirer** : supprimer `src/app/core/mock/`, `src/environments/environment.mock.ts`,
  la configuration `mock` d'`angular.json`, le script `start:mock` et `intercepteursMock` dans
  les environnements et `app.config.ts`.

## 6. Nommage et style

- Langue : **français** pour les noms métier, les méthodes, les commentaires, les textes
  affichés et les messages de commit (`covoiturage`, `reserver()`, `estAdmin`). Garde les termes
  techniques Angular en anglais (`component`, `service`, `guard`).
- Fichiers en kebab-case : `mes-annonces.component.ts`, `vehicule-api.service.ts`,
  `auth.guard.ts`. Classes en PascalCase avec suffixe : `MesAnnoncesComponent`,
  `VehiculeApiService`. Sélecteurs préfixés `app-`.
- Template et style dans des fichiers séparés dès qu'ils dépassent quelques lignes.
- Direction artistique : tout écran suit [`docs/direction-artistique.md`](docs/direction-artistique.md)
  (couleurs, typographie, rayons, classes globales). Aucune couleur, police ou rayon en dur :
  uniquement les variables de `src/styles.css`.
- CSS : styles de composant dans son `.css` ; réutilise les variables et classes globales de
  `src/styles.css` (`--primaire`, `.page`, `.alerte`…) au lieu de recréer des couleurs. Un style
  utilisé par plusieurs composants va dans `src/styles.css`, pas en copie. Pas de `style="..."`
  dans les templates, pas de `!important`, pas de `::ng-deep`.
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

Vérifie aussi l'écran dans le navigateur (`npm start`, `npm run start:render`, ou
`npm run start:mock` pour le seul rendu, voir § 5.6).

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
- Avant d'écrire un composant ou un service, liste ce qui existe déjà (§ 5.1) et dis dans la PR
  ce que tu as réutilisé ou factorisé.
- Ne supprime pas et ne désactive pas un test pour faire passer la CI.
- N'invente pas de route, de champ ou de règle métier : vérifie dans le back
  (contrôleurs et DTO) ou demande.
- Si une règle de ce fichier t'empêche de faire ce qui est demandé, dis-le au lieu de la contourner.
- Si tu introduis une nouvelle convention validée par l'équipe, mets ce fichier à jour dans la même PR.
