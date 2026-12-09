import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { JUDGES, type JudgeId } from "./config";

const COOKIE = {
  participant: "mo_p",
  judge: "mo_j",
  admin: "mo_a",
} as const;

const prod = process.env.NODE_ENV === "production";

function secret() {
  const s = process.env.SESSION_SECRET || process.env.ADMIN_PASSWORD;
  if (s) return s;
  if (!prod) return "dev-secret-momento-de-oro";
  throw new Error("Falta SESSION_SECRET");
}

function sign(value: string) {
  const mac = createHmac("sha256", secret()).update(value).digest("base64url");
  return `${value}.${mac}`;
}

function unsign(token: string | undefined) {
  if (!token) return null;
  const i = token.lastIndexOf(".");
  if (i < 0) return null;
  const value = token.slice(0, i);
  const expected = sign(value);
  const a = Buffer.from(token);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  return value;
}

function safeEqual(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

async function setCookie(name: string, value: string, days: number) {
  const jar = await cookies();
  jar.set(name, sign(value), {
    httpOnly: true,
    sameSite: "lax",
    secure: prod,
    path: "/",
    maxAge: days * 24 * 3600,
  });
}

async function readCookie(name: string) {
  const jar = await cookies();
  return unsign(jar.get(name)?.value);
}

async function clearCookie(name: string) {
  const jar = await cookies();
  jar.delete(name);
}

// ---------- PIN de participantes ----------
export function hashPin(pin: string) {
  const salt = randomBytes(12).toString("base64url");
  const h = scryptSync(pin, salt, 32).toString("base64url");
  return `${salt}:${h}`;
}

export function checkPin(pin: string, stored: string) {
  const [salt, h] = stored.split(":");
  if (!salt || !h) return false;
  return safeEqual(scryptSync(pin, salt, 32).toString("base64url"), h);
}

// ---------- Participante ----------
export async function loginParticipant(id: number) {
  await setCookie(COOKIE.participant, `p:${id}`, 60);
}
export async function participantId() {
  const v = await readCookie(COOKIE.participant);
  if (!v?.startsWith("p:")) return null;
  const n = Number(v.slice(2));
  return Number.isInteger(n) ? n : null;
}
export const logoutParticipant = () => clearCookie(COOKIE.participant);

// ---------- Jurado ----------
export function judgeCode(id: JudgeId) {
  const j = JUDGES.find((x) => x.id === id)!;
  return process.env[j.envVar] || (prod ? null : j.devCode);
}
export function verifyJudge(id: string, code: string) {
  const j = JUDGES.find((x) => x.id === id);
  if (!j) return false;
  const expected = judgeCode(j.id);
  return !!expected && safeEqual(code.trim(), expected);
}
export async function loginJudge(id: JudgeId) {
  await setCookie(COOKIE.judge, `j:${id}`, 7);
}
export async function currentJudge() {
  const v = await readCookie(COOKIE.judge);
  if (!v?.startsWith("j:")) return null;
  return JUDGES.find((j) => j.id === v.slice(2)) ?? null;
}
export const logoutJudge = () => clearCookie(COOKIE.judge);

// ---------- Administración ----------
export function verifyAdmin(password: string) {
  const expected = process.env.ADMIN_PASSWORD || (prod ? null : "admin");
  return !!expected && safeEqual(password.trim(), expected);
}
export async function loginAdmin() {
  await setCookie(COOKIE.admin, "admin", 7);
}
export async function isAdmin() {
  return (await readCookie(COOKIE.admin)) === "admin";
}
export const logoutAdmin = () => clearCookie(COOKIE.admin);
