import AnalysisJob from '#models/analysis_job'
import AnalysisFile from '#models/analysis_file'
import Candidate from '#models/candidate'

interface AnalysisResult {
  candidateName: string
  score: number
  summary: string
}

export default class ResumeAnalysisService {
  /**
   * Process all files for a given analysis job.
   * Currently uses mock scoring — will be replaced by real PDF parsing + AI evaluation.
   */
  async processJob(job: AnalysisJob): Promise<void> {
    await job.merge({ status: 'processing' }).save()

    try {
      await job.load('files')
      const results: AnalysisResult[] = []

      for (const file of job.files) {
        const result = await this.analyzeFile(file, job.jobText)
        results.push(result)

        await Candidate.create({
          analysisJobId: job.id,
          analysisFileId: file.id,
          name: result.candidateName,
          score: result.score,
          summary: result.summary,
        })
      }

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
   * Analyze a single resume file against the job description.
   * MOCK implementation — returns random score based on filename.
   * TODO: Replace with real PDF text extraction + AI-powered comparison.
   */
  private async analyzeFile(file: AnalysisFile, _jobText: string): Promise<AnalysisResult> {
    // Mock: extract candidate name from filename (remove extension)
    const candidateName = file.originalName.replace(/\.pdf$/i, '').replace(/[-_]/g, ' ')

    // Mock: generate a random score between 3.0 and 9.5
    const score = Math.round((Math.random() * 6.5 + 3.0) * 10) / 10

    return {
      candidateName,
      score,
      summary: `Análise mockada para ${candidateName}. Score baseado em avaliação simulada.`,
    }
  }
}
