/** Nombre maximal de lettres d'une pastille d'initiales. */
const NB_INITIALES = 2;

/** Initiales en majuscules de mots ou de noms : initiales('Julien', 'Roux') donne "JR". */
export function initiales(...mots: string[]): string {
  return mots
    .flatMap((mot) => mot.trim().split(/[\s.\-_]+/))
    .filter((partie) => partie.length > 0)
    .slice(0, NB_INITIALES)
    .map((partie) => partie.charAt(0).toUpperCase())
    .join('');
}

/** Initiales tirées de la partie avant « @ » : "camille.martin@exemple.fr" donne "CM". */
export function initialesDepuisEmail(email: string): string {
  return initiales(email.split('@')[0]);
}
