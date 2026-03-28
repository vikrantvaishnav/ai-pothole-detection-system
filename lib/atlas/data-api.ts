import { MongoClient, ObjectId, type Document } from 'mongodb'

type AtlasAction =
  | 'find'
  | 'findOne'
  | 'insertOne'
  | 'insertMany'
  | 'updateOne'
  | 'updateMany'
  | 'deleteOne'
  | 'deleteMany'
  | 'countDocuments'

interface DirectMongoConfig {
  database: string
  mode: 'mongodb'
  uri: string
}

interface AtlasDataApiConfig {
  apiKey: string
  dataSource: string
  database: string
  mode: 'data-api'
  url: string
}

type AtlasConfig = DirectMongoConfig | AtlasDataApiConfig

interface AtlasFindOptions {
  filter?: Record<string, unknown>
  limit?: number
  projection?: Record<string, unknown>
  sort?: Record<string, 1 | -1>
}

interface AtlasFindResponse<TDocument> {
  documents?: TDocument[]
}

interface AtlasFindOneResponse<TDocument> {
  document?: TDocument | null
}

interface AtlasInsertOneResponse {
  insertedId?: unknown
}

interface AtlasInsertManyResponse {
  insertedIds?: unknown[]
}

interface AtlasWriteResponse {
  deletedCount?: number
  matchedCount?: number
  modifiedCount?: number
}

interface AtlasCountResponse {
  count?: number
}

interface MongoClientCache {
  clientPromise: Promise<MongoClient>
  uri: string
}

declare global {
  var __potholeFixMongoClientCache: MongoClientCache | undefined
}

function firstDefinedEnv(names: string[]) {
  for (const name of names) {
    const value = process.env[name]?.trim()
    if (value) {
      return value
    }
  }

  return ''
}

function getDatabaseNameFromUri(uri: string) {
  const match = uri.match(/^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]+)/i)
  const databaseName = match?.[1]?.trim()
  return databaseName ? decodeURIComponent(databaseName) : ''
}

function getAtlasConfig(): AtlasConfig {
  const uri = firstDefinedEnv(['MONGODB_URI'])
  const database = firstDefinedEnv([
    'MONGODB_DATABASE_NAME',
    'MONGODB_DATABASE',
    'MONGODB_DB_NAME',
    'MONGODB_ATLAS_DATABASE',
  ])

  if (uri) {
    const resolvedDatabase = database || getDatabaseNameFromUri(uri)

    if (!resolvedDatabase) {
      throw new Error(
        'Missing MongoDB database name. Set MONGODB_DATABASE_NAME or include the database in MONGODB_URI.',
      )
    }

    return {
      database: resolvedDatabase,
      mode: 'mongodb',
      uri,
    }
  }

  const url = firstDefinedEnv([
    'MONGODB_DATA_API_URL',
    'MONGODB_ATLAS_DATA_API_URL',
  ])
  const apiKey = firstDefinedEnv([
    'MONGODB_DATA_API_KEY',
    'MONGODB_ATLAS_DATA_API_KEY',
    'MONGODB_ATLAS_API_KEY',
  ])
  const dataSource = firstDefinedEnv([
    'MONGODB_DATA_SOURCE',
    'MONGODB_ATLAS_DATA_SOURCE',
    'MONGODB_ATLAS_CLUSTER_NAME',
  ])

  if (!url || !apiKey || !dataSource || !database) {
    throw new Error(
      'Missing MongoDB configuration. Set MONGODB_URI and MONGODB_DATABASE_NAME, or set the Atlas Data API variables.',
    )
  }

  return {
    apiKey,
    dataSource,
    database,
    mode: 'data-api',
    url: url.replace(/\/+$/, ''),
  }
}

function normalizeMongoValue(value: unknown): unknown {
  if (value instanceof ObjectId) {
    return value.toHexString()
  }

  if (Array.isArray(value)) {
    return value.map((item) => normalizeMongoValue(item))
  }

  if (!value || typeof value !== 'object') {
    return value
  }

  return Object.fromEntries(
    Object.entries(value).map(([key, nestedValue]) => [
      key,
      normalizeMongoValue(nestedValue),
    ]),
  )
}

function getMongoClientPromise(uri: string) {
  const globalCache = globalThis as typeof globalThis & {
    __potholeFixMongoClientCache?: MongoClientCache
  }

  if (globalCache.__potholeFixMongoClientCache?.uri === uri) {
    return globalCache.__potholeFixMongoClientCache.clientPromise
  }

  const client = new MongoClient(uri)
  const clientPromise = client.connect().catch((error) => {
    if (globalCache.__potholeFixMongoClientCache?.clientPromise === clientPromise) {
      delete globalCache.__potholeFixMongoClientCache
    }

    throw error
  })

  globalCache.__potholeFixMongoClientCache = {
    clientPromise,
    uri,
  }

  return clientPromise
}

async function getMongoCollection(collectionName: string, config: DirectMongoConfig) {
  const client = await getMongoClientPromise(config.uri)
  return client.db(config.database).collection<Document>(collectionName)
}

async function atlasDataApiAction<TResponse>(
  config: AtlasDataApiConfig,
  action: AtlasAction,
  payload: Record<string, unknown>,
): Promise<TResponse> {
  const response = await fetch(`${config.url}/action/${action}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': config.apiKey,
    },
    cache: 'no-store',
    body: JSON.stringify({
      dataSource: config.dataSource,
      database: config.database,
      ...payload,
    }),
  })

  const responsePayload = (await response.json().catch(() => null)) as
    | Record<string, unknown>
    | null

  if (!response.ok) {
    const errorMessage =
      typeof responsePayload?.error === 'string'
        ? responsePayload.error
        : typeof responsePayload?.detail === 'string'
          ? responsePayload.detail
          : `MongoDB Atlas Data API ${action} request failed.`

    throw new Error(errorMessage)
  }

  return normalizeMongoValue(responsePayload) as TResponse
}

async function atlasMongoAction<TResponse>(
  config: DirectMongoConfig,
  action: AtlasAction,
  payload: Record<string, unknown>,
): Promise<TResponse> {
  const collectionName = payload.collection

  if (typeof collectionName !== 'string' || !collectionName.trim()) {
    throw new Error('MongoDB collection name is required.')
  }

  const collection = await getMongoCollection(collectionName, config)
  const filter = (payload.filter ?? {}) as Document
  const projection = payload.projection as Document | undefined
  const sort = payload.sort as Document | undefined
  const limit =
    typeof payload.limit === 'number' && Number.isFinite(payload.limit)
      ? payload.limit
      : undefined

  switch (action) {
    case 'find': {
      const cursor = collection.find(filter, {
        projection,
        sort,
      })

      if (typeof limit === 'number') {
        cursor.limit(limit)
      }

      const documents = await cursor.toArray()
      return {
        documents: normalizeMongoValue(documents),
      } as TResponse
    }

    case 'findOne': {
      const document = await collection.findOne(filter, {
        projection,
        sort,
      })

      return {
        document: normalizeMongoValue(document),
      } as TResponse
    }

    case 'insertOne': {
      const result = await collection.insertOne(
        (payload.document ?? {}) as Document,
      )

      return {
        insertedId: normalizeMongoValue(result.insertedId),
      } as TResponse
    }

    case 'insertMany': {
      const result = await collection.insertMany(
        (payload.documents ?? []) as Document[],
      )

      return {
        insertedIds: normalizeMongoValue(Object.values(result.insertedIds)),
      } as TResponse
    }

    case 'updateOne': {
      const result = await collection.updateOne(
        filter,
        (payload.update ?? {}) as Document,
      )

      return {
        matchedCount: result.matchedCount,
        modifiedCount: result.modifiedCount,
      } as TResponse
    }

    case 'updateMany': {
      const result = await collection.updateMany(
        filter,
        (payload.update ?? {}) as Document,
      )

      return {
        matchedCount: result.matchedCount,
        modifiedCount: result.modifiedCount,
      } as TResponse
    }

    case 'deleteOne': {
      const result = await collection.deleteOne(filter)
      return {
        deletedCount: result.deletedCount,
      } as TResponse
    }

    case 'deleteMany': {
      const result = await collection.deleteMany(filter)
      return {
        deletedCount: result.deletedCount,
      } as TResponse
    }

    case 'countDocuments': {
      const count = await collection.countDocuments(filter)
      return {
        count,
      } as TResponse
    }
  }
}

async function atlasAction<TResponse>(
  action: AtlasAction,
  payload: Record<string, unknown>,
): Promise<TResponse> {
  const config = getAtlasConfig()

  if (config.mode === 'mongodb') {
    return atlasMongoAction<TResponse>(config, action, payload)
  }

  return atlasDataApiAction<TResponse>(config, action, payload)
}

export async function findDocuments<TDocument extends Record<string, unknown>>(
  collection: string,
  options: AtlasFindOptions = {},
) {
  const payload = await atlasAction<AtlasFindResponse<TDocument>>('find', {
    collection,
    ...options,
  })

  return (payload.documents ?? []) as TDocument[]
}

export async function findDocument<TDocument extends Record<string, unknown>>(
  collection: string,
  options: AtlasFindOptions = {},
) {
  const payload = await atlasAction<AtlasFindOneResponse<TDocument>>('findOne', {
    collection,
    ...options,
  })

  return (payload.document ?? null) as TDocument | null
}

export async function insertDocument<TDocument extends Record<string, unknown>>(
  collection: string,
  document: TDocument,
) {
  const payload = await atlasAction<AtlasInsertOneResponse>('insertOne', {
    collection,
    document,
  })

  return payload.insertedId ?? null
}

export async function insertDocuments<
  TDocument extends Record<string, unknown>,
>(collection: string, documents: TDocument[]) {
  const payload = await atlasAction<AtlasInsertManyResponse>('insertMany', {
    collection,
    documents,
  })

  return payload.insertedIds ?? []
}

export async function updateDocument(
  collection: string,
  filter: Record<string, unknown>,
  update: Record<string, unknown>,
) {
  return atlasAction<AtlasWriteResponse>('updateOne', {
    collection,
    filter,
    update,
  })
}

export async function updateDocuments(
  collection: string,
  filter: Record<string, unknown>,
  update: Record<string, unknown>,
) {
  return atlasAction<AtlasWriteResponse>('updateMany', {
    collection,
    filter,
    update,
  })
}

export async function deleteDocument(
  collection: string,
  filter: Record<string, unknown>,
) {
  return atlasAction<AtlasWriteResponse>('deleteOne', {
    collection,
    filter,
  })
}

export async function deleteDocuments(
  collection: string,
  filter: Record<string, unknown>,
) {
  return atlasAction<AtlasWriteResponse>('deleteMany', {
    collection,
    filter,
  })
}

export async function countDocuments(
  collection: string,
  filter: Record<string, unknown> = {},
) {
  const payload = await atlasAction<AtlasCountResponse>('countDocuments', {
    collection,
    filter,
  })

  return payload.count ?? 0
}
