import AnalysisJob from '#models/analysis_job'
import AnalysisFile from '#models/analysis_file'
import Candidate from '#models/candidate'
import N8nWebhookService from '#services/n8n_webhook_service'
import logger from '@adonisjs/core/services/logger'

interface AnalysisResult {
  candidateName: string
  score: number
  summary: string
}

export default class ResumeAnalysisService {
  private n8n: N8nWebhookService

  constructor() {
    this.n8n = new N8nWebhookService()
  }

  async processJob(job: AnalysisJob): Promise<void> {
    await job.merge({ status: 'processing' }).save()

    try {
      await job.load('files')

      const results: AnalysisResult[] = this.n8n.isConfigured
        ? await this.processViaN8n(job)
        : await this.processWithMock(job)

      const scores = results.map((r) => r.score)
      const bestScore = Math.max(...scores)
      const averageScore = scores.reduce((a, b) => a + b, 0) / scores.length

      await job
        .merge({
          status: 'completed',
          bestScore: Math.round(bestScore * 10) / 10,
          averageScore: Math.round(averageScore * 10) / 10,
        })
        .save()
    } catch (error) {
      await job
        .merge({
          status: 'failed',
          errorMessage: error instanceof Error ? error.message : 'Unknown error',
        })
        .save()
      throw error
    }
  }

  /**
   * Process via n8n webhook — sends all files in a single request.
   */
  private async processViaN8n(job: AnalysisJob): Promise<AnalysisResult[]> {
    const filePayloads = job.files.map((f) => ({
      originalName: f.originalName,
      storagePath: f.storagePath,
    }))

    const n8nResults = await this.n8n.analyze(job.jobText, filePayloads)

    logger.info(
      { filesCount: job.files.length, n8nResultsCount: n8nResults.length, n8nResults },
      'n8n response received'
    )

    // Limit results to the number of files actually sent
    const trimmedResults = n8nResults.slice(0, job.files.length)
    const results: AnalysisResult[] = []

    for (const n8nResult of trimmedResults) {
      // Match n8n result to file by candidate_id (name or filename)
      const matchedFile = this.matchFileToResult(job.files, n8nResult.candidate_id)

      const result: AnalysisResult = {
        candidateName: n8nResult.candidate_id,
        score: n8nResult.fit_score,
        summary: n8nResult.summary || `Nota de fit: ${n8nResult.fit_score}`,
      }
      results.push(result)

      await Candidate.create({
        analysisJobId: job.id,
        analysisFileId: matchedFile?.id || job.files[0].id,
        name: result.candidateName,
        score: result.score,
        summary: result.summary,
      })
    }

    return results
  }

  /**
   * Mock fallback — used when N8N_WEBHOOK_URL is not configured.
   */
  private async processWithMock(job: AnalysisJob): Promise<AnalysisResult[]> {
    const results: AnalysisResult[] = []

    for (const file of job.files) {
      const candidateName = file.originalName.replace(/\.pdf$/i, '').replace(/[-_]/g, ' ')
      const score = Math.round((Math.random() * 6.5 + 3.0) * 10) / 10

      const result: AnalysisResult = {
        candidateName,
        score,
        summary: `Análise mockada para ${candidateName}. Score baseado em avaliação simulada.`,
      }
      results.push(result)

      await Candidate.create({
        analysisJobId: job.id,
        analysisFileId: file.id,
        name: result.candidateName,
        score: result.score,
        summary: result.summary,
      })
    }

    return results
  }

  /**
   * Try to match an n8n result to an uploaded file by name similarity.
   */
  private matchFileToResult(files: AnalysisFile[], candidateId: string): AnalysisFile | undefined {
    // Exact filename match
    const exactMatch = files.find((f) => f.originalName === candidateId)
    if (exactMatch) return exactMatch

    // Filename without extension match
    const nameMatch = files.find(
      (f) => f.originalName.replace(/\.pdf$/i, '').toLowerCase() === candidateId.toLowerCase()
    )
    if (nameMatch) return nameMatch

    // Partial match
    return files.find(
      (f) =>
        candidateId.toLowerCase().includes(f.originalName.replace(/\.pdf$/i, '').toLowerCase()) ||
        f.originalName.replace(/\.pdf$/i, '').toLowerCase().includes(candidateId.toLowerCase())
    )
  }
}
