import type { Results } from "./results";

export type AdminPhoto = {
  id: number;
  folio: string;
  participantId: number;
  url: string;
  thumbUrl: string;
  finalist: boolean;
  tiebreak: number | null;
  createdAt: string;
  nScores: number;
};

export type AdminData = {
  admin: true;
  now: string;
  deadline: string;
  open: boolean;
  judgingLocked: boolean;
  participants: { id: number; name: string; tipo: string; createdAt: string; photos: number[] }[];
  photos: AdminPhoto[];
  judges: { id: string; name: string; scored: number; total: number }[];
  results: Results;
};
