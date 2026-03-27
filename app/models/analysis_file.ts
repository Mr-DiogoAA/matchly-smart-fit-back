import { BaseModel, column, belongsTo, hasOne } from '@adonisjs/lucid/orm'
import type { BelongsTo, HasOne } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'
import AnalysisJob from './analysis_job.js'
import Candidate from './candidate.js'

export default class AnalysisFile extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare analysisJobId: number

  @column()
  declare originalName: string

  @column()
  declare storagePath: string

  @column()
  declare mimeType: string

  @column()
  declare size: number

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @belongsTo(() => AnalysisJob)
  declare job: BelongsTo<typeof AnalysisJob>

  @hasOne(() => Candidate)
  declare candidate: HasOne<typeof Candidate>
}
