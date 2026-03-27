import { BaseModel, column, hasMany } from '@adonisjs/lucid/orm'
import type { HasMany } from '@adonisjs/lucid/types/relations'
import { DateTime } from 'luxon'
import AnalysisFile from './analysis_file.js'
import Candidate from './candidate.js'
import AnalysisEvent from './analysis_event.js'

export default class AnalysisJob extends BaseModel {
  @column({ isPrimary: true })
  declare id: number

  @column()
  declare jobText: string

  @column()
  declare status: 'pending' | 'processing' | 'completed' | 'failed'

  @column()
  declare totalFiles: number

  @column()
  declare bestScore: number | null

  @column()
  declare averageScore: number | null

  @column()
  declare errorMessage: string | null

  @column.dateTime({ autoCreate: true })
  declare createdAt: DateTime

  @column.dateTime({ autoCreate: true, autoUpdate: true })
  declare updatedAt: DateTime | null

  @hasMany(() => AnalysisFile)
  declare files: HasMany<typeof AnalysisFile>

  @hasMany(() => Candidate)
  declare candidates: HasMany<typeof Candidate>

  @hasMany(() => AnalysisEvent)
  declare events: HasMany<typeof AnalysisEvent>
}
