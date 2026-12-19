import { City, State } from "country-state-city";

const INDIA = "IN";

export type IndiaStateOption = {
  isoCode: string;
  name: string;
};

export type IndiaCityOption = {
  name: string;
};

export function listIndianStates(): IndiaStateOption[] {
  return State.getStatesOfCountry(INDIA)
    .map((row) => ({ isoCode: row.isoCode, name: row.name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export function searchIndianStates(query: string, limit = 60): IndiaStateOption[] {
  const all = listIndianStates();
  const q = query.trim().toLowerCase();
  if (!q) return all.slice(0, limit);
  return all.filter((s) => s.name.toLowerCase().includes(q)).slice(0, limit);
}

export function listIndianCities(stateIsoCode: string): IndiaCityOption[] {
  if (!stateIsoCode) return [];
  return City.getCitiesOfState(INDIA, stateIsoCode).map((c) => ({ name: c.name }));
}