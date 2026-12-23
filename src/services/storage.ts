import { z } from 'zod'
import { emptyVault, vaultSchema, type Vault } from '../models/vault'

export const DRAFT_KEY = 'linkvault:draft:v1'

const envelope = z.object({
  vault: vaultSchema,
  dirty: z.boolean(),
})

export type Draft = z.infer<typeof envelope>
type Disk = Pick<Storage, 'getItem' | 'setItem'>

export function readDraft(disk: Disk, key: string = DRAFT_KEY): Draft {
  const raw = disk.getItem(key)
  if (raw === null) return { vault: emptyVault(), dirty: false }
  return envelope.parse(JSON.parse(raw))
}

export function saveLocal(disk: Disk, next: Vault, key: string = DRAFT_KEY): Draft {
  const draft = envelope.parse({ vault: next, dirty: true })
  disk.setItem(key, JSON.stringify(draft))
  return draft
}

export function downloadJson(raw: string, name: string): void {
  const url = URL.createObjectURL(new Blob([raw], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  document.body.append(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}