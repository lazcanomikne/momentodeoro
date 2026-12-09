export const EVENT = {
  name: "Momento de Oro 2026",
  company: "Inovatech",
  theme: "Posada Norteña",
  awardsTime: "18:50",
  // Viernes 11 de diciembre de 2026, 17:00 hora de Monterrey (UTC-6)
  defaultDeadline: "2026-12-11T17:00:00-06:00",
  timeZone: "America/Monterrey",
  maxPhotos: 3,
};

export const JUDGES = [
  { id: "leonardo", name: "Leonardo Lazcano", envVar: "JUDGE_CODE_LEONARDO", devCode: "1111" },
  { id: "carolina", name: "Carolina Guajardo", envVar: "JUDGE_CODE_CAROLINA", devCode: "2222" },
  { id: "carlos", name: "Carlos Espinosa", envVar: "JUDGE_CODE_CARLOS", devCode: "3333" },
] as const;

export type JudgeId = (typeof JUDGES)[number]["id"];

export const CRITERIA = [
  { key: "c1", name: "Originalidad y creatividad", short: "Originalidad", max: 25 },
  { key: "c2", name: "Captura de un momento divertido o emotivo", short: "Momento", max: 25 },
  { key: "c3", name: "Espíritu de convivencia e integración", short: "Convivencia", max: 25 },
  { key: "c4", name: "Espontaneidad de la fotografía", short: "Espontaneidad", max: 25 },
] as const;

export type CriterionKey = (typeof CRITERIA)[number]["key"];

export const MAX_PER_JUDGE = 100;
export const MAX_TOTAL = MAX_PER_JUDGE * JUDGES.length;

export const PRIZES = [
  { place: 1, label: "Primer lugar", amount: 2000 },
  { place: 2, label: "Segundo lugar", amount: 1000 },
  { place: 3, label: "Tercer lugar", amount: 500 },
];

export function folio(id: number) {
  return `MO-${String(id).padStart(3, "0")}`;
}

export function money(n: number) {
  return n.toLocaleString("es-MX", { style: "currency", currency: "MXN", maximumFractionDigits: 0 });
}
