import { BaseSchema } from '@adonisjs/lucid/schema'

export default class extends BaseSchema {
  protected tableName = 'analysis_files'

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
      table.string('original_name').notNullable()
      table.string('storage_path').notNullable()
      table.string('mime_type').notNullable()
      table.bigInteger('size').notNullable()

      table.timestamp('created_at').notNullable()
    })
  }

  async down() {
    this.schema.dropTable(this.tableName)
  }
}
