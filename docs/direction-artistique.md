# Direction artistique « Covoit' »

Direction choisie par l'équipe le 07/12/2026 : **vert sapin et jaune, formes très arrondies,
ton chaleureux**. Elle met en avant le partage de trajets entre collègues tout en restant lisible
pour un outil interne.

Ce document s'impose à tout écran du front, développé par un humain ou par un agent IA.
Les valeurs sont des variables CSS définies dans [`src/styles.css`](../src/styles.css) :
**n'écris jamais une couleur, une police ou un rayon en dur dans un composant**, utilise la
variable. S'il manque une valeur, ajoute-la dans `src/styles.css` et dans ce document, dans la
même PR.

## 1. Couleurs

Utilise les variables de **rôle** (colonne de gauche) dans les composants ; les variables de
palette (`--vert-700`, `--jaune`…) ne servent qu'à définir les rôles.

| Rôle              | Variable            | Valeur    | Usage                                             |
| ----------------- | ------------------- | --------- | ------------------------------------------------- |
| Fond de page      | `--fond`            | `#F3F6F1` | Fond de toutes les pages                          |
| Surface           | `--surface`         | `#FFFFFF` | Cartes, formulaires, listes                       |
| Texte             | `--texte`           | `#14261C` | Texte courant, titres, onglet de navigation actif |
| Texte secondaire  | `--texte-doux`      | `#3B5245` | Sous-titres, métadonnées, libellés de champ       |
| Primaire          | `--primaire`        | `#1A5C3B` | Boutons principaux, liens, grand bandeau          |
| Primaire (survol) | `--primaire-survol` | `#0F3F27` | Survol des boutons et liens                       |
| Primaire clair    | `--primaire-clair`  | `#E3F2E9` | Fonds légers, pastilles, alertes d'info           |
| Accent            | `--accent`          | `#F4B740` | **Une seule** action phare par écran, avatar      |
| Accent clair      | `--accent-clair`    | `#FDEBC4` | Pastille « véhicule de service »                  |
| Info clair        | `--info-clair`      | `#DCE9F5` | Pastille « conducteur »                           |
| Bordure           | `--bordure`         | `#DDE6DF` | Séparateurs, contours de cartes secondaires       |
| Bordure de champ  | `--bordure-champ`   | `#7E9686` | Contour des `input`, `select`, `textarea`         |
| Focus             | `--focus`           | `#2A8159` | Contour `:focus-visible` (jaune sur le bandeau)   |
| Succès            | `--succes`          | `#1E7B45` | Notification de succès                            |
| Erreur            | `--erreur`          | `#B42318` | Messages d'erreur, champ invalide                 |
| Erreur (survol)   | `--erreur-survol`   | `#8E1B13` | Survol du bouton de suppression                   |
| Erreur clair      | `--erreur-clair`    | `#FDECEA` | Fond des alertes d'erreur, pastille `.rouge`      |

Contrastes vérifiés (WCAG AA, 4,5:1 pour le texte, 3:1 pour les contours) :
texte sur fond 14,6:1, texte secondaire sur blanc 8,5:1, blanc sur primaire 8,0:1,
texte sur accent 8,8:1, erreur sur erreur clair 5,7:1, bordure de champ sur blanc 3,2:1.

Règles :

- **Texte foncé sur le jaune**, jamais de blanc (contraste insuffisant).
- Le jaune est rare : un bouton d'action phare, un avatar, un détail décoratif. Pas de grands
  aplats jaunes hors d'une carte d'appel à l'action.
- Une information ne passe jamais par la couleur seule : la pastille a toujours un texte.
- Pas de dégradés, pas d'emoji dans l'interface.

## 2. Typographie

- Police unique : **Plus Jakarta Sans** (Google Fonts, chargée dans `src/index.html`,
  graisses 400 à 800), repli `system-ui`. Variable : `--police`.
- Texte courant : 15 px (`--taille-texte`), interligne 1,5. Petit texte : 13 px (`--taille-petit`).
- Titres en graisse 800, interlettrage légèrement resserré :

| Élément                | Variable                 | Taille |
| ---------------------- | ------------------------ | ------ |
| Grand titre du bandeau | `--taille-titre-accueil` | 44 px  |
| `h1` titre de page     | `--taille-titre-1`       | 32 px  |
| `h2` titre de section  | `--taille-titre-2`       | 24 px  |
| `h3` titre de carte    | `--taille-titre-3`       | 18 px  |

- Libellés de champ : 13 px, graisse 700, couleur `--texte-doux` (déjà appliqué à `label`).

## 3. Formes et espacements

- Rayons : champs `--rayon` (12 px), cartes `--rayon-carte` (20 px), bandeau
  `--rayon-bandeau` (28 px), boutons, onglets et pastilles `--rayon-pilule` (arrondi complet).
- Espacements en multiples de 4 px : `--espace-1` (4 px) à `--espace-12` (48 px).
  Entre deux sections d'une page : `--espace-10` ; entre cartes : `--espace-5`.
- Les cartes n'ont **ni bordure ni ombre** : c'est le blanc sur le fond vert pâle qui les
  détache. Seuls les éléments flottants (notifications, menus) ont `--ombre-flottante`.
- Largeur de contenu : 75 rem (1200 px) maximum, centrée (déjà fait par le shell).
- Cibles cliquables d'au moins 44 px de haut (déjà le cas des boutons et champs).

## 4. Classes globales disponibles

Réutilise-les avant d'écrire du CSS (voir `AGENTS.md` § 5.1) :

| Classe                                              | Rendu                                                                                                      |
| --------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| `button` (par défaut)                               | Bouton pilule vert, texte blanc                                                                            |
| `button.accent`                                     | Bouton pilule jaune, texte foncé : l'action phare de l'écran                                               |
| `button.secondaire`                                 | Bouton pilule à contour                                                                                    |
| `a.bouton` (`.accent`, `.secondaire`)               | Lien de navigation avec l'apparence d'un bouton (« Ajouter… »)                                             |
| `button.danger`                                     | Bouton pilule rouge : confirmer une suppression                                                            |
| `.page`, `.carte`                                   | Bloc blanc arrondi (20 px), 24 px de marge intérieure                                                      |
| `.bandeau`                                          | Grand bloc vert d'en-tête de page, texte blanc, cercles `.decor`                                           |
| `.bandeau.entete`, `.accroche`                      | En-tête de page standard : contenu empilé, titre et explication dans `.accroche` (40 rem max)              |
| `.grille-cartes`                                    | Rangée de cartes qui passent à la ligne (18 rem minimum chacune)                                           |
| `.pastille` (`.jaune`, `.bleu`, `.rouge`, `.grise`) | Étiquette arrondie : type de trajet, statut                                                                |
| `.alerte.erreur`, `.alerte.info`                    | Message dans un formulaire                                                                                 |
| `.ligne`                                            | Champs côte à côte, qui passent à la ligne sur mobile                                                      |
| `.pile`                                             | Empile ses enfants, espacés de `--espace-5`                                                                |
| `.grille`                                           | Grille de cartes de même largeur (21 rem minimum)                                                          |
| `.outils`, `.filtres`, `.recherche`                 | Barre au-dessus d'une liste : pilules de filtre (choix courant `.actif`, plein vert) et champ de recherche |
| `.etat-vide`                                        | Sur une `.carte` : état vide centré (illustration ronde, titre, texte, action)                             |
| `.modale .actions`                                  | Boutons d'une modale, alignés à droite                                                                     |
| `.pilules`, `.pilule`                               | Choix unique en pilules (bouton radio dans un `label.pilule`) : choix courant en vert plein                |
| `.point-trajet` (`.depart`, `.arrivee`)             | Point d'étape d'un trajet : départ vert, arrivée jaune cerclée                                             |
| `.texte-doux`                                       | Texte secondaire                                                                                           |

Convention des pastilles de trajet : **passager** = `.pastille` (vert),
**véhicule de service** = `.pastille.jaune`, **conducteur** = `.pastille.bleu`.
Statut d'un véhicule : **en service** = `.pastille`, **en réparation** = `.pastille.jaune`,
**hors service** = `.pastille.rouge`.
Statut d'une réservation : **à venir** = `.pastille.bleu`, **en cours** = `.pastille`,
**terminée** = `.pastille.grise`, **annulée** = `.pastille.rouge`. Statut d'un covoiturage : mêmes
couleurs (`CLASSE_PASTILLE_STATUT_COVOITURAGE`).

Fenêtres : une seule modale générique (`app-modale`) et une seule confirmation
(`app-confirmation`), dans `src/app/shared/components/`.

## 5. Navigation et mise en page

- En-tête sur le fond de page (pas de barre colorée) : logo à gauche, onglets pilules au
  centre, utilisateur à droite. L'onglet actif est en `--texte` (presque noir) avec texte blanc.
- Une page commence par son `h1` ; une page principale (accueil, recherche, « Mes véhicules »…)
  peut le placer dans un `.bandeau`, avec au plus l'action phare et un résumé.
- Tout est utilisable sur mobile : rangées en `flex-wrap`, pas de largeur fixe en pixels.

## 6. Icônes et illustrations

- Icônes au trait (SVG inline, trait 2 px, bouts arrondis), en `currentColor`. Pas de
  librairie d'icônes sans accord de l'équipe (`AGENTS.md` § 2).
- Décor : cercles pleins vert moyen (`--vert-600`) et jaune, uniquement dans le `.bandeau`
  (`<span class="decor vert">` et `<span class="decor jaune">`, styles globaux).

## 7. Maquette de référence

La maquette de la page d'accueil (direction B) est sur le canevas de design du projet :
<https://claude.ai/artifact/1ro8RVVfNLn6PwcKJQkHwK> (à partager à l'équipe depuis le canevas).
En cas d'écart entre la maquette et ce document, **ce document fait foi**.
