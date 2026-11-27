import type { EntityDefs } from '@x10/shared/data';
import { AppMarkerDef, PersonDef, type AppMarker, type Person } from '@x10/shared/identity';

export type GoalKind = 'race' | 'distance_total' | 'consistency';
export type GoalStatus = 'active' | 'done' | 'dropped';
export type Sport = 'run' | 'ride' | 'swim' | 'strength' | 'walk';
export type LoadZone = 'building' | 'sweet' | 'caution' | 'danger';

export const limits = {
  goalTitle: { min: 3, max: 100 },
  minutes: { min: 5, max: 600 },
  rpe: { min: 1, max: 10 },
  note: { max: 200 },
  niggleArea: { min: 2, max: 40 },
  severity: { min: 1, max: 3 },
} as const;

export interface Goal {
  id: string;
  ownerSub: string;
  ownerName: string;
  title: string;
  kind: GoalKind;
  eventOn: string | null;
  targetKm: number | null;
  startsOn: string;
  status: GoalStatus;
}

export interface Session {
  id: string;
  goalId: string;
  ownerSub: string;
  on: string;
  sport: Sport;
  minutes: number;
  rpe: number;
  distanceKm: number | null;
  note: string | null;
}

export interface Niggle {
  id: string;
  ownerSub: string;
  on: string;
  area: string;
  severity: number;
  resolvedOn: string | null;
}

export interface ZoneShare {
  id: string;
  ownerSub: string;
  ownerName: string;
  on: string;
  zone: LoadZone;
  acwr: number | null;
  shared: boolean;
}

export type Schema = {
  Person: Person;
  AppMarker: AppMarker;
  Goal: Goal;
  Session: Session;
  Niggle: Niggle;
  ZoneShare: ZoneShare;
};

export const defs: EntityDefs<Schema> = {
  Person: PersonDef,
  AppMarker: AppMarkerDef,
  Goal: {
    name: 'Goal',
    fields: {
      id: 'uuid',
      ownerSub: 'text',
      ownerName: 'text',
      title: 'text',
      kind: 'set',
      eventOn: 'date',
      targetKm: 'decimal',
      startsOn: 'date',
      status: 'set',
    },
  },
  Session: {
    name: 'Session',
    fields: {
      id: 'uuid',
      goalId: 'uuid',
      ownerSub: 'text',
      on: 'date',
      sport: 'set',
      minutes: 'int',
      rpe: 'int',
      distanceKm: 'decimal',
      note: 'text',
    },
  },
  Niggle: {
    name: 'Niggle',
    fields: {
      id: 'uuid',
      ownerSub: 'text',
      on: 'date',
      area: 'text',
      severity: 'int',
      resolvedOn: 'date',
    },
  },
  ZoneShare: {
    name: 'ZoneShare',
    fields: {
      id: 'uuid',
      ownerSub: 'text',
      ownerName: 'text',
      on: 'date',
      zone: 'set',
      acwr: 'decimal',
      shared: 'bool',
    },
  },
};
