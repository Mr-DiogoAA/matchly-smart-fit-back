import vine from '@vinejs/vine'

export const createAnalysisValidator = vine.create({
  job_text: vine.string().minLength(10),
})
