import { date, entity, int, role, text, uuid } from '@microsoft/rayfin-core';

@entity()
@role('authenticated', 'read', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['ownerSub'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
export class Niggle {
  @uuid()
  id!: string;

  @text({ max: 60 })
  ownerSub!: string;

  @date()
  on!: Date;

  @text({ max: 40 })
  area!: string;

  @int()
  severity!: number;

  @date({ optional: true })
  resolvedOn?: Date;
}
