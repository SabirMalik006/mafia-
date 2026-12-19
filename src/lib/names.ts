const FIRST = [
  "Shadow",
  "Silent",
  "Dark",
  "Mystery",
  "Crimson",
  "Velvet",
  "Night",
  "Ghost",
  "Iron",
  "Rogue",
  "Swift",
  "Cold",
];

const SECOND = [
  "Wolf",
  "Fox",
  "Knight",
  "Raven",
  "Specter",
  "Viper",
  "Mask",
  "Crow",
  "Phantom",
  "Blade",
  "Fang",
  "Shadow",
];

export function randomDefaultName(): string {
  const a = FIRST[Math.floor(Math.random() * FIRST.length)];
  const b = SECOND[Math.floor(Math.random() * SECOND.length)];
  return `${a}${b}`;
}
