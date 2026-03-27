import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'candidates'

  async up() {
    this.schema.createTable(this.tableName, (table) => {
      table.increments('id').notNullable()
      table
        .integer('analysis_job_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('analysis_jobs')
        .onDelete('CASCADE')
      table
        .integer('analysis_file_id')
        .unsigned()
        .notNullable()
        .references('id')
        .inTable('analysis_files')
        .onDelete('CASCADE')
      table.string('name').notNullable()
      table.decimal('score', 4, 1).notNullable()
      table.text('summary').nullable()
      table.jsonb('raw_extraction').nullable()

      table.timestamp('created_at').notNullable()
      table.timestamp('updated_at').nullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
