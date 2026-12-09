import { CRITERIA, JUDGES, PRIZES, folio } from "./config";
import { q } from "./db";

export type JudgeScore = { judge: string; c: number[]; total: number };

export type PhotoResult = {
  id: number;
  folio: string;
  participantId: number;
  participantName: string;
  tipo: string;
  url: string;
  thumbUrl: string;
  tiebreak: number | null;
  scores: JudgeScore[];
  byCriterion: number[]; // suma de los 3 jueces por criterio
  total: number;
  judgesCount: number;
  complete: boolean;
  rank: number; // posición con empates (1,2,2,4…)
  place: number | null; // lugar premiado 1..3
  prize: number | null;
  excludedReason: string | null; // p. ej. autor ya premiado
};

export type TieGroup = {
  total: number;
  ids: number[];
  folios: string[];
  places: number[]; // lugares en disputa
  resolved: boolean;
};

export type Results = {
  ranking: PhotoResult[];
  winners: PhotoResult[];
  ties: TieGroup[];
  finalists: number;
  pendingScores: number; // calificaciones faltantes
  complete: boolean;
};

type Row = {
  id: number;
  participant_id: number;
  name: string;
  tipo: string;
  url: string;
  thumb_url: string;
  tiebreak: number | null;
};

type ScoreRow = { photo_id: number; judge: string; c1: number; c2: number; c3: number; c4: number };

export async function computeResults(): Promise<Results> {
  const photos = await q<Row>(
    `select ph.id, ph.participant_id, pa.name, pa.tipo, ph.url, ph.thumb_url, ph.tiebreak
       from photos ph join participants pa on pa.id = ph.participant_id
      where ph.finalist order by ph.id`,
  );
  const scores = await q<ScoreRow>(
    `select s.photo_id, s.judge, s.c1, s.c2, s.c3, s.c4 from scores s
       join photos ph on ph.id = s.photo_id where ph.finalist`,
  );

  const list: PhotoResult[] = photos.map((p) => {
    const mine = scores.filter((s) => s.photo_id === p.id);
    const js: JudgeScore[] = JUDGES.flatMap((j) => {
      const s = mine.find((x) => x.judge === j.id);
      if (!s) return [];
      const c = [s.c1, s.c2, s.c3, s.c4];
      return [{ judge: j.id, c, total: c.reduce((a, b) => a + b, 0) }];
    });
    const byCriterion = CRITERIA.map((_, i) => js.reduce((a, s) => a + s.c[i], 0));
    return {
      id: p.id,
      folio: folio(p.id),
      participantId: p.participant_id,
      participantName: p.name,
      tipo: p.tipo,
      url: p.url,
      thumbUrl: p.thumb_url,
      tiebreak: p.tiebreak,
      scores: js,
      byCriterion,
      total: js.reduce((a, s) => a + s.total, 0),
      judgesCount: js.length,
      complete: js.length === JUDGES.length,
      rank: 0,
      place: null,
      prize: null,
      excludedReason: null,
    };
  });

  list.sort(
    (a, b) =>
      b.total - a.total ||
      (a.tiebreak ?? Number.MAX_SAFE_INTEGER) - (b.tiebreak ?? Number.MAX_SAFE_INTEGER) ||
      a.id - b.id,
  );
  list.forEach((p, i) => {
    p.rank = i > 0 && list[i - 1].total === p.total ? list[i - 1].rank : i + 1;
  });

  // Premios: una persona no puede recibir más de un premio.
  const awarded = new Set<number>();
  const eligible: PhotoResult[] = [];
  for (const p of list) {
    if (p.total <= 0) continue;
    if (awarded.has(p.participantId)) continue;
    awarded.add(p.participantId);
    eligible.push(p);
  }
  const winners = eligible.slice(0, PRIZES.length);
  winners.forEach((w, i) => {
    w.place = i + 1;
    w.prize = PRIZES[i].amount;
  });
  const winnerAuthors = new Set(winners.map((w) => w.participantId));
  for (const p of list) {
    if (p.place == null && winnerAuthors.has(p.participantId))
      p.excludedReason = "Autor ya premiado con otra foto (una persona = un premio)";
  }

  // Empates que afectan algún lugar premiado (entre fotos elegibles de autores distintos).
  const ties: TieGroup[] = [];
  let i = 0;
  while (i < eligible.length) {
    let j = i;
    while (j + 1 < eligible.length && eligible[j + 1].total === eligible[i].total) j++;
    if (j > i && i < PRIZES.length) {
      const group = eligible.slice(i, j + 1);
      const tbs = group.map((g) => g.tiebreak);
      const resolved = tbs.every((t) => t != null) && new Set(tbs).size === tbs.length;
      ties.push({
        total: eligible[i].total,
        ids: group.map((g) => g.id),
        folios: group.map((g) => g.folio),
        places: Array.from({ length: Math.min(j, PRIZES.length - 1) - i + 1 }, (_, k) => i + k + 1),
        resolved,
      });
    }
    i = j + 1;
  }

  const pendingScores = list.reduce((a, p) => a + (JUDGES.length - p.judgesCount), 0);
  return {
    ranking: list,
    winners,
    ties,
    finalists: list.length,
    pendingScores,
    complete: list.length > 0 && pendingScores === 0,
  };
}
