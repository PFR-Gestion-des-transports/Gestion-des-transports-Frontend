import { IsoLocalDateTime } from '../models/api.models';

/**
 * Le back attend des LocalDateTime sans fuseau : "2026-12-15T08:30:00".
 * Ne jamais envoyer date.toISOString(), qui convertit en UTC et ajoute « Z ».
 */
export function versIsoLocal(date: Date): IsoLocalDateTime {
  const deux = (n: number) => String(n).padStart(2, '0');
  return (
    `${date.getFullYear()}-${deux(date.getMonth() + 1)}-${deux(date.getDate())}` +
    `T${deux(date.getHours())}:${deux(date.getMinutes())}:${deux(date.getSeconds())}`
  );
}

/** "2026-12-15T08:30:00" vers Date, en heure locale (sans « Z », le navigateur lit l'heure locale). */
export function depuisIsoLocal(valeur: IsoLocalDateTime): Date {
  return new Date(valeur);
}

/** Valeur d'un <input type="datetime-local"> ("2026-12-15T08:30") vers le format du back. */
export function depuisChampDateHeure(valeur: string): IsoLocalDateTime {
  return valeur.length === 16 ? `${valeur}:00` : valeur;
}

/** Format du back vers la valeur d'un <input type="datetime-local">. */
export function versChampDateHeure(valeur: IsoLocalDateTime): string {
  return valeur.slice(0, 16);
}
