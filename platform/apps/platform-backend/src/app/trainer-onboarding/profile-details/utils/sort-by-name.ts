// Dropdown order, the same on every database: Postgres ORDER BY follows the DB's
// collation (e.g. en_US puts "Uttarakhand" before "Uttar Pradesh" - it ignores
// spaces), so names are sorted here. Case-insensitive, so a city a trainer typed
// in lowercase doesn't sink to the end.
const collator = new Intl.Collator("en", { sensitivity: "base" });

export const sortByName = <T extends { name: string }>(items: T[]): T[] => [...items].sort((a, b) => collator.compare(a.name, b.name));
