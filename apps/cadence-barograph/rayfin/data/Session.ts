import { date, decimal, entity, int, role, set, text, uuid } from '@microsoft/rayfin-core';

export type Sport = 'run' | 'ride' | 'swim' | 'strength' | 'walk';

@entity()
@role('authenticated', 'read', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['ownerSub', 'goalId'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
export class Session {
  @uuid()
  id!: string;

  @uuid()
  goalId!: string;

  @text({ max: 60 })
  ownerSub!: string;

  @date()
  on!: Date;

  @set('run', 'ride', 'swim', 'strength', 'walk')
  sport!: Sport;

  @int()
  minutes!: number;

  @int()
  rpe!: number;

  @decimal({ optional: true })
  distanceKm?: number;

  @text({ max: 200, optional: true })
  note?: string;
}
