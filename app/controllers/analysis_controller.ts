import type { HttpContext } from '@adonisjs/core/http'
import { createAnalysisValidator } from '#validators/analysis'
import AnalysisJob from '#models/analysis_job'
import AnalysisFile from '#models/analysis_file'
import FileStorageService from '#services/file_storage_service'
import ResumeAnalysisService from '#services/resume_analysis_service'
import ApiResponse from '#helpers/api_response'

export default class AnalysisController {
  /**
   * POST /api/v1/analysis
   */
  async store({ request, response }: HttpContext) {
    const payload = await request.validateUsing(createAnalysisValidator)
    const files = request.files('files', { extnames: ['pdf'], size: '10mb' })

    if (!files || files.length === 0) {
      return ApiResponse.validationError(response, 'Pelo menos um arquivo PDF é obrigatório.')
    }

    const invalidFiles = files.filter((f) => !f.isValid)
    if (invalidFiles.length > 0) {
      return ApiResponse.validationError(
        response,
        'Alguns arquivos são inválidos.',
        invalidFiles.map((f) => ({ name: f.clientName, errors: f.errors }))
      )
    }

    const job = await AnalysisJob.create({
      jobText: payload.job_text,
      status: 'pending',
      totalFiles: files.length,
    })

    const fileStorage = new FileStorageService()
    for (const file of files) {
      const stored = await fileStorage.store(file)
      await AnalysisFile.create({
        analysisJobId: job.id,
        originalName: file.clientName,
        storagePath: stored.storagePath,
        mimeType: file.extname ? `application/${file.extname}` : 'application/pdf',
        size: stored.size,
      })
    }

    const analysisService = new ResumeAnalysisService()
    await analysisService.processJob(job)

    await job.load('candidates')
    const sortedCandidates = job.candidates.sort((a, b) => Number(b.score) - Number(a.score))

    return ApiResponse.created(response, {
      analysis_id: job.id,
      status: job.status,
      total: job.totalFiles,
      best_score: Number(job.bestScore),
      average_score: Number(job.averageScore),
      candidates: sortedCandidates.map((c) => ({
        candidate_id: c.name,
        fit_score: Number(c.score),
        summary: c.summary,
      })),
    })
  }

  /**
   * GET /api/v1/analysis/:id
   */
  async show({ params, response }: HttpContext) {
    const job = await AnalysisJob.find(params.id)

    if (!job) {
      return ApiResponse.notFound(response, 'Análise não encontrada.')
    }

    await job.load('candidates')
    const sortedCandidates = job.candidates.sort((a, b) => Number(b.score) - Number(a.score))

    return ApiResponse.success(response, {
      data: {
        analysis_id: job.id,
        status: job.status,
        job_text: job.jobText,
        total: job.totalFiles,
        best_score: job.bestScore,
        average_score: job.averageScore,
        error_message: job.errorMessage,
        candidates: sortedCandidates.map((c) => ({
          candidate_id: c.name,
          fit_score: Number(c.score),
          summary: c.summary,
        })),
        created_at: job.createdAt,
      },
    })
  }
}
