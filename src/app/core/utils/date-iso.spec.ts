import { depuisChampDateHeure, depuisIsoLocal, versChampDateHeure, versIsoLocal } from './date-iso';

describe('date-iso', () => {
  it('formate une date en heure locale, sans fuseau', () => {
    expect(versIsoLocal(new Date(2026, 11, 15, 8, 30, 5))).toBe('2026-12-15T08:30:05');
  });

  it('relit la même heure locale', () => {
    const date = depuisIsoLocal('2026-12-15T08:30:00');
    expect(date.getHours()).toBe(8);
    expect(versIsoLocal(date)).toBe('2026-12-15T08:30:00');
  });

  it('convertit les champs datetime-local', () => {
    expect(depuisChampDateHeure('2026-12-15T08:30')).toBe('2026-12-15T08:30:00');
    expect(versChampDateHeure('2026-12-15T08:30:00')).toBe('2026-12-15T08:30');
  });
});
