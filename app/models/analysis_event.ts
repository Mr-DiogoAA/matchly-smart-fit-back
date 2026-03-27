import { BaseModel, column, belongsTo } from '@adonisjs/lucid/orm'
import type { BelongsTo } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'
import AnalysisJob from './analysis_job.js'

export default class AnalysisEvent extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare analysisJobId: number

  @column()
  declare type: string

  @column()
  declare payload: Record<string, unknown> | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @belongsTo(() => AnalysisJob)
  declare job: BelongsTo<typeof AnalysisJob>
}
