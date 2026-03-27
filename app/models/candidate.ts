import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'
import AnalysisJob from './analysis_job.js'
import AnalysisFile from './analysis_file.js'

export default class Candidate extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare analysisJobId: number

  @column()
  declare analysisFileId: number

  @column()
  declare name: string

  @column()
  declare score: number

  @column()
  declare summary: string | null

  @column()
  declare rawExtraction: Record<string, unknown> | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null

  @belongsTo(() => AnalysisJob)
  declare job: BelongsTo<typeof AnalysisJob>

  @belongsTo(() => AnalysisFile)
  declare file: BelongsTo<typeof AnalysisFile>
}
