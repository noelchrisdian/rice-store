import { MongoMemoryReplSet } from 'mongodb-memory-server-core'
import type { TestProject } from 'vitest/node'

declare module 'vitest' {
  interface ProvidedContext {
    mongoUri: string
  }
}

export default async (project: TestProject) => {
  const replicaSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, args: ['--wiredTigerCacheSizeGB', '0.25'] }
  })
  project.provide('mongoUri', replicaSet.getUri())

  return async () => {
    await replicaSet.stop()
  }
}
