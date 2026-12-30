/**
 * PocketBase types for Archie.
 * This file mirrors the collections created in backend/migrations.
 * Regenerate with `pnpm typegen` while the backend is running.
 */

export type RecordModel = {
  id: string
  created: string
  updated: string
  [key: string]: any
}

export interface LinksRecord extends RecordModel {
  title: string
  url: string
  /** '' (legacy) and 'web' are websites; 'ssh' opens in a terminal via ssh://. */
  type: string
  icon: string
  monitor_enabled: boolean
  is_up: boolean
  last_checked: string
  order: number
  group: string
  user: string
}

export interface UsersRecord extends RecordModel {
  email: string
  name: string
  avatar: string
  verified: boolean
}

export interface CollectionRecords {
  links: LinksRecord
  users: UsersRecord
}

export type TypedPocketBase = import('pocketbase').default & {
  collection(nameOrId: 'links'): import('pocketbase').RecordService<LinksRecord>
  collection(nameOrId: 'users'): import('pocketbase').RecordService<UsersRecord>
}