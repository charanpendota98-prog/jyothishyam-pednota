import { AYANAMSA_METADATA, birthInputToUTCDate, type BirthInput, type ZodiacTradition } from '../engine/ephemeris.ts';
import { WORKFLOWS, type WorkflowId } from './catalog.ts';

export type PrashnaCategoryKey =
  | 'lost_item' | 'work_delay' | 'job_career' | 'marriage' | 'health_disease'
  | 'travel_foreign' | 'legal_dispute' | 'property_vehicle' | 'progeny' | 'general_wish';

export interface AgentRequest {
  input: BirthInput;
  partner?: BirthInput;
  workflow: WorkflowId;
  tradition: ZodiacTradition;
  lang: 'te' | 'en';
  asOf: string;
  topic: string;
  /** Only what the user actually supplied. Skills must never fill these in. */
  prashna?: { question: string; category?: PrashnaCategoryKey; number?: number };
  naming?: { name?: string; gender?: 'male' | 'female' };
  vastu?: { placeName: string; lat: number; lng: number };
  /** Share text excludes birth details unless this is explicitly true. */
  share?: { includeBirthDetails: boolean };
}
export class AgentValidationError extends Error {}
const invalid = (message: string): never => { throw new AgentValidationError(message); };
function record(value: unknown): Record<string, unknown> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) invalid('Expected a JSON object.');
  return value as Record<string, unknown>;
}
function text(value: unknown, field: string, max: number, fallback?: string): string {
  if (value === undefined && fallback !== undefined) return fallback;
  if (typeof value !== 'string' || !value.trim() || value.length > max) invalid(`${field} must be a non-empty string (max ${max} characters).`);
  return (value as string).trim();
}
function choice<T extends string>(value: unknown, field: string, allowed: readonly T[], fallback: T): T {
  if (value === undefined) return fallback;
  if (typeof value !== 'string' || !allowed.includes(value as T)) invalid(`Unsupported ${field}.`);
  return value as T;
}
function number(value: unknown, field: string, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) invalid(`${field} must be a finite number between ${min} and ${max}.`);
  return value as number;
}
function date(value: unknown, field: string): string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) invalid(`${field} must be YYYY-MM-DD.`);
  const str = value as string;
  const ms = Date.parse(`${str}T00:00:00Z`);
  if (!Number.isFinite(ms) || new Date(ms).toISOString().slice(0, 10) !== str || +str.slice(0, 4) < 1800 || +str.slice(0, 4) > 2200) invalid(`${field} must be a valid date in 1800–2200.`);
  return str;
}
function birth(value: unknown, field: string): BirthInput {
  const p = record(value);
  const input: BirthInput = {
    name: text(p.name, `${field}.name`, 120),
    date: date(p.date, `${field}.date`),
    time: text(p.time, `${field}.time`, 8),
    lat: number(p.lat, `${field}.lat`, -90, 90),
    lng: number(p.lng, `${field}.lng`, -180, 180),
    tzOffsetHours: number(p.tzOffsetHours, `${field}.tzOffsetHours`, -14, 14),
    city: text(p.city, `${field}.city`, 160, '—'),
    country: text(p.country, `${field}.country`, 160, '—'),
    ayanamsa: choice(p.ayanamsa, 'ayanamsa', Object.keys(AYANAMSA_METADATA) as BirthInput['ayanamsa'][], 'lahiri'),
    houseSystem: choice(p.houseSystem, 'houseSystem', ['placidus', 'whole_sign', 'equal', 'porphyry', 'koch', 'sripati'], 'whole_sign'),
    calculationMethod: choice(p.calculationMethod, 'calculationMethod', ['geocentric', 'topocentric'] as const, 'geocentric'),
    nodeConvention: choice(p.nodeConvention, 'nodeConvention', ['mean', 'true'] as const, 'mean'),
  };
  if (p.gender !== undefined) input.gender = choice(p.gender, 'gender', ['male', 'female'] as const, 'male');
  if (!/^([01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/.test(input.time)) invalid(`${field}.time must be HH:mm[:ss].`);
  if (p.timezone !== undefined) {
    input.timezone = text(p.timezone, `${field}.timezone`, 80);
    try { new Intl.DateTimeFormat('en', { timeZone: input.timezone }); }
    catch { invalid(`${field}.timezone must be a valid IANA time zone.`); }
  }
  try { birthInputToUTCDate(input); }
  catch { invalid(`${field} has a nonexistent or ambiguous local time; verify timezone and recorded UTC offset.`); }
  return input;
}

/** Allowlist and normalize before any expensive calculations. Unknown fields (including notes) are discarded. */
export function parseAgentRequest(value: unknown, now = new Date()): AgentRequest {
  const p = record(value);
  const request: AgentRequest = {
    input: birth(p.input, 'input'),
    workflow: choice(p.workflow, 'workflow', WORKFLOWS.map((w) => w.id), 'complete'),
    tradition: choice(p.tradition, 'tradition', ['vedic', 'western', 'hybrid'], 'vedic'),
    lang: choice(p.lang, 'lang', ['te', 'en'], 'te'),
    asOf: date(p.asOf ?? now.toISOString().slice(0, 10), 'asOf'),
    topic: p.topic === undefined || p.topic === '' ? '' : text(p.topic, 'topic', 400),
  };
  if (p.partner !== undefined && p.partner !== null) request.partner = birth(p.partner, 'partner');
  if (p.prashna !== undefined) {
    const pr = record(p.prashna);
    request.prashna = {
      question: text(pr.question, 'prashna.question', 240),
      category: pr.category === undefined ? undefined : choice(pr.category, 'prashna.category',
        ['lost_item', 'work_delay', 'job_career', 'marriage', 'health_disease', 'travel_foreign', 'legal_dispute', 'property_vehicle', 'progeny', 'general_wish'] as const,
        'general_wish'),
      number: pr.number === undefined ? undefined : Math.round(number(pr.number, 'prashna.number', 1, 249)),
    };
  }
  if (p.naming !== undefined) {
    const n = record(p.naming);
    request.naming = {
      name: n.name === undefined ? undefined : text(n.name, 'naming.name', 60),
      gender: n.gender === undefined ? undefined : choice(n.gender, 'naming.gender', ['male', 'female'] as const, 'male'),
    };
  }
  if (p.vastu !== undefined) {
    const v = record(p.vastu);
    request.vastu = { placeName: text(v.placeName, 'vastu.placeName', 120), lat: number(v.lat, 'vastu.lat', -90, 90), lng: number(v.lng, 'vastu.lng', -180, 180) };
  }
  if (p.share !== undefined) {
    const sh = record(p.share);
    request.share = { includeBirthDetails: sh.includeBirthDetails === true };
  }
  if (request.workflow === 'relationship' && !request.partner) invalid('The relationship workflow requires an explicit partner profile.');
  if (request.workflow === 'relationship' && request.tradition !== 'vedic') invalid('Traditional Ashta Koota comparison requires the Vedic tradition.');
  return request;
}
