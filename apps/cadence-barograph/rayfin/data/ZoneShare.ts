import { boolean, date, decimal, entity, role, set, text, uuid } from '@microsoft/rayfin-core';

export type LoadZone = 'building' | 'sweet' | 'caution' | 'danger';

@entity()
@role('authenticated', 'read', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub).or(item.shared.eq(true)),
})
@role('authenticated', 'create', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
@role('authenticated', 'update', {
  policy: (claims, item) => claims.sub.eq(item.ownerSub),
  exclude: ['ownerSub'],
})
@role('authenticated', 'delete', { policy: (claims, item) => claims.sub.eq(item.ownerSub) })
export class ZoneShare {
  @uuid()
  id!: string;

  @text({ max: 60 })
  ownerSub!: string;

  @text({ max: 100 })
  ownerName!: string;

  @date()
  on!: Date;

  @set('building', 'sweet', 'caution', 'danger')
  zone!: LoadZone;

  @decimal({ optional: true })
  acwr?: number;

  @boolean()
  shared!: boolean;
}
