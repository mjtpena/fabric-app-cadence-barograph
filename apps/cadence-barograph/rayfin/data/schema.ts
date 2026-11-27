import { AppMarker } from './AppMarker.js';
import { Goal } from './Goal.js';
import { Niggle } from './Niggle.js';
import { Person } from './Person.js';
import { Session } from './Session.js';
import { ZoneShare } from './ZoneShare.js';

export type AppSchema = {
  Person: Person;
  AppMarker: AppMarker;
  Goal: Goal;
  Session: Session;
  Niggle: Niggle;
  ZoneShare: ZoneShare;
};

export const schema = [Person, AppMarker, Goal, Session, Niggle, ZoneShare];
