import { date, decimal, entity, role, set, text, uuid } from '@microsoft/rayfin-core';

export type GoalKind = 'race' | 'distance_total' | 'consistency';
export type GoalStatus = 'active' | 'done' | 'dropped';

@entity()
@role('authenticated', 'read', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['ownerSub'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
export class Goal {
  @uuid()
  id!: string;

  @text({ max: 60 })
  ownerSub!: string;

  @text({ max: 100 })
  ownerName!: string;

  @text({ min: 3, max: 100 })
  title!: string;

  @set('race', 'distance_total', 'consistency')
  kind!: GoalKind;

  @date({ optional: true })
  eventOn?: Date;

  @decimal({ optional: true })
  targetKm?: number;

  @date()
  startsOn!: Date;

  @set('active', 'done', 'dropped')
  status!: GoalStatus;
}
