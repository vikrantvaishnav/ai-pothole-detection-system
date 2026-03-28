import { randomUUID } from 'crypto'
import {
  countDocuments,
  deleteDocument,
  deleteDocuments,
  findDocument,
  findDocuments,
  insertDocument,
  updateDocument,
  updateDocuments,
} from '@/lib/atlas/data-api'

export const atlasCollections = {
  adminLogs: 'admin_logs',
  adminUsers: 'admin_users',
  complaints: 'complaints',
  potholes: 'potholes',
  potholeUpdates: 'pothole_updates',
  users: 'users',
} as const

export interface AtlasUserRecord extends Record<string, unknown> {
  id: string
  email: string
  full_name?: string | null
  password_hash: string
  created_at: string
  updated_at: string
  last_login_at?: string | null
}

export interface AtlasAdminUserRecord extends Record<string, unknown> {
  id: string
  email: string
  full_name?: string | null
  is_active?: boolean | null
  password_hash: string
  created_at?: string | null
  updated_at?: string | null
  last_login_at?: string | null
}

type PlainDocument = Record<string, unknown>

function normalizeDocument(document: PlainDocument | null) {
  if (!document) {
    return null
  }

  const explicitId =
    typeof document.id === 'string' && document.id.trim()
      ? document.id.trim()
      : typeof document._id === 'string' && document._id.trim()
        ? document._id.trim()
        : randomUUID()

  return {
    ...document,
    id: explicitId,
  }
}

export function normalizeEmail(email: string) {
  return email.trim().toLowerCase()
}

export function createDocumentId() {
  return randomUUID()
}

export function createTimestamp() {
  return new Date().toISOString()
}

export async function findUserByEmail(email: string) {
  return normalizeDocument(
    await findDocument<AtlasUserRecord>(atlasCollections.users, {
      filter: {
        email: normalizeEmail(email),
      },
    }),
  ) as AtlasUserRecord | null
}

export async function findUserById(id: string) {
  return normalizeDocument(
    await findDocument<AtlasUserRecord>(atlasCollections.users, {
      filter: { id },
    }),
  ) as AtlasUserRecord | null
}

export async function createUser(input: {
  email: string
  full_name?: string | null
  password_hash: string
}) {
  const timestamp = createTimestamp()
  const user: AtlasUserRecord = {
    id: createDocumentId(),
    email: normalizeEmail(input.email),
    full_name: input.full_name?.trim() || null,
    password_hash: input.password_hash,
    created_at: timestamp,
    updated_at: timestamp,
    last_login_at: timestamp,
  }

  await insertDocument(atlasCollections.users, user)
  return user
}

export async function updateUserById(
  id: string,
  update: Record<string, unknown>,
) {
  return updateDocument(atlasCollections.users, { id }, { $set: update })
}

export async function findAdminByEmail(email: string) {
  return normalizeDocument(
    await findDocument<AtlasAdminUserRecord>(atlasCollections.adminUsers, {
      filter: {
        email: normalizeEmail(email),
      },
    }),
  ) as AtlasAdminUserRecord | null
}

export async function countAdminUsers() {
  return countDocuments(atlasCollections.adminUsers)
}

export async function createAdminUser(input: {
  email: string
  full_name?: string | null
  is_active?: boolean | null
  password_hash: string
}) {
  const timestamp = createTimestamp()
  const adminUser: AtlasAdminUserRecord = {
    id: createDocumentId(),
    email: normalizeEmail(input.email),
    full_name: input.full_name?.trim() || null,
    is_active: input.is_active ?? true,
    password_hash: input.password_hash,
    created_at: timestamp,
    updated_at: timestamp,
    last_login_at: null,
  }

  await insertDocument(atlasCollections.adminUsers, adminUser)
  return adminUser
}

export async function findActiveAdmin(input: {
  email?: string | null
  id?: string | null
}) {
  const filter: Record<string, unknown> = {
    is_active: true,
  }

  if (input.id) {
    filter.id = input.id
  }

  if (input.email) {
    filter.email = normalizeEmail(input.email)
  }

  return normalizeDocument(
    await findDocument<AtlasAdminUserRecord>(atlasCollections.adminUsers, {
      filter,
    }),
  ) as AtlasAdminUserRecord | null
}

export async function updateAdminById(
  id: string,
  update: Record<string, unknown>,
) {
  return updateDocument(atlasCollections.adminUsers, { id }, { $set: update })
}

export async function insertAdminLog(input: {
  admin_id?: string | null
  action: string
  changes?: Record<string, unknown> | null
}) {
  await insertDocument(atlasCollections.adminLogs, {
    id: createDocumentId(),
    admin_id: input.admin_id ?? null,
    action: input.action,
    changes: input.changes ?? null,
    created_at: createTimestamp(),
  })
}

export async function listPotholeDocuments(options: {
  limit?: number
  severityAliases?: string[]
  statusAliases?: string[]
} = {}) {
  const filter: Record<string, unknown> = {}

  if (options.statusAliases?.length) {
    filter.status = { $in: options.statusAliases }
  }

  if (options.severityAliases?.length) {
    filter.severity = { $in: options.severityAliases }
  }

  const documents = await findDocuments<PlainDocument>(atlasCollections.potholes, {
    filter,
    limit: options.limit,
    sort: { created_at: -1 },
  })

  return documents
    .map((document) => normalizeDocument(document))
    .filter(Boolean) as PlainDocument[]
}

export async function findPotholeDocumentById(id: string) {
  return normalizeDocument(
    await findDocument<PlainDocument>(atlasCollections.potholes, {
      filter: { id },
    }),
  )
}

export async function findPotholeDocumentByField(
  field: 'complaint_id' | 'ticket_id',
  value: string,
) {
  return normalizeDocument(
    await findDocument<PlainDocument>(atlasCollections.potholes, {
      filter: {
        [field]: value,
      },
    }),
  )
}

export async function createPotholeDocument(document: PlainDocument) {
  const normalizedDocument = {
    id: createDocumentId(),
    created_at: createTimestamp(),
    updated_at: createTimestamp(),
    ...document,
  }

  await insertDocument(atlasCollections.potholes, normalizedDocument)
  return normalizedDocument
}

export async function updatePotholeDocumentById(
  id: string,
  update: Record<string, unknown>,
) {
  return updateDocument(atlasCollections.potholes, { id }, { $set: update })
}

export async function deletePotholeDocumentById(id: string) {
  return deleteDocument(atlasCollections.potholes, { id })
}

export async function listPotholeUpdates(potholeId: string) {
  const documents = await findDocuments<PlainDocument>(
    atlasCollections.potholeUpdates,
    {
      filter: { pothole_id: potholeId },
      sort: { created_at: -1 },
    },
  )

  return documents
    .map((document) => normalizeDocument(document))
    .filter(Boolean) as PlainDocument[]
}

export async function listRecentPotholeUpdates(limit = 6) {
  const documents = await findDocuments<PlainDocument>(
    atlasCollections.potholeUpdates,
    {
      limit,
      sort: { created_at: -1 },
    },
  )

  return documents
    .map((document) => normalizeDocument(document))
    .filter(Boolean) as PlainDocument[]
}

export async function createPotholeUpdate(document: PlainDocument) {
  const normalizedDocument = {
    id: createDocumentId(),
    created_at: createTimestamp(),
    ...document,
  }

  await insertDocument(atlasCollections.potholeUpdates, normalizedDocument)
  return normalizedDocument
}

export async function deletePotholeUpdatesByPotholeId(potholeId: string) {
  return deleteDocuments(atlasCollections.potholeUpdates, {
    pothole_id: potholeId,
  })
}

export async function findComplaintByComplaintId(complaintId: string) {
  return normalizeDocument(
    await findDocument<PlainDocument>(atlasCollections.complaints, {
      filter: {
        complaint_id: complaintId,
      },
    }),
  )
}

export async function findLatestComplaintByPotholeId(potholeId: string) {
  const documents = await findDocuments<PlainDocument>(atlasCollections.complaints, {
    filter: {
      pothole_id: potholeId,
    },
    limit: 1,
    sort: { created_at: -1 },
  })

  return normalizeDocument(documents[0] ?? null)
}

export async function createComplaint(document: PlainDocument) {
  const timestamp = createTimestamp()
  const normalizedDocument = {
    id: createDocumentId(),
    created_at: timestamp,
    updated_at: timestamp,
    ...document,
  }

  await insertDocument(atlasCollections.complaints, normalizedDocument)
  return normalizedDocument
}

export async function updateComplaintsByPotholeId(
  potholeId: string,
  update: Record<string, unknown>,
) {
  return updateDocuments(
    atlasCollections.complaints,
    { pothole_id: potholeId },
    { $set: update },
  )
}

export async function deleteComplaintsByPotholeId(potholeId: string) {
  return deleteDocuments(atlasCollections.complaints, {
    pothole_id: potholeId,
  })
}

export async function countPotholeUpdates() {
  return countDocuments(atlasCollections.potholeUpdates)
}
