import env from '#start/env'
import * as fs from 'node:fs'

interface N8nCandidate {
  candidate_id: string
  fit_score: number
  summary?: string
}

interface FilePayload {
  originalName: string
  storagePath: string
}

export default class N8nWebhookService {
  private webhookUrl: string | undefined

  constructor() {
    this.webhookUrl = env.get('N8N_WEBHOOK_URL') || undefined
  }

  get isConfigured(): boolean {
    return !!this.webhookUrl
  }

  async analyze(jobText: string, files: FilePayload[]): Promise<N8nCandidate[]> {
    if (!this.webhookUrl) {
      throw new Error('N8N_WEBHOOK_URL is not configured.')
    }

    const formData = new FormData()
    formData.append('job_text', jobText)

    for (const file of files) {
      const buffer = await fs.promises.readFile(file.storagePath)
      const blob = new Blob([buffer], { type: 'application/pdf' })
      formData.append('files', blob, file.originalName)
    }

    const response = await fetch(this.webhookUrl, {
      method: 'POST',
      body: formData,
    })

    const responseText = await response.text()

    if (!response.ok) {
      throw new Error(`n8n webhook returned ${response.status}: ${responseText}`)
    }

    if (!responseText || responseText.trim() === '') {
      throw new Error('n8n webhook returned empty response.')
    }

    // Try to parse the response — n8n may return the LLM text output wrapped in JSON
    return this.parseResponse(responseText)
  }

  private parseResponse(responseText: string): N8nCandidate[] {
    // Try direct JSON parse first
    try {
      const data = JSON.parse(responseText)

      // n8n Basic LLM Chain returns { text: "..." } or { output: "..." }
      if (data.text) {
        return this.extractCandidatesFromText(data.text)
      }
      if (data.output) {
        return this.extractCandidatesFromText(data.output)
      }

      // Direct format: { success: true, results: [...] }
      if (data.success && Array.isArray(data.results)) {
        return data.results
      }

      // Array of results directly
      if (Array.isArray(data)) {
        return data
      }

      // Wrapped in array (n8n often returns [{ text: "..." }])
      if (Array.isArray(data) && data[0]?.text) {
        return this.extractCandidatesFromText(data[0].text)
      }
    } catch {
      // Not valid JSON at top level — try to extract JSON from text
      return this.extractCandidatesFromText(responseText)
    }

    throw new Error('Could not parse n8n response.')
  }

  private extractCandidatesFromText(text: string): N8nCandidate[] {
    // Find JSON in the text (LLM might wrap it in markdown or extra text)
    const jsonMatch = text.match(/\{[\s\S]*"results"\s*:\s*\[[\s\S]*\][\s\S]*\}/)
    if (jsonMatch) {
      const parsed = JSON.parse(jsonMatch[0])
      if (Array.isArray(parsed.results)) {
        return parsed.results
      }
    }

    // Try to find a JSON array directly
    const arrayMatch = text.match(/\[[\s\S]*\]/)
    if (arrayMatch) {
      const parsed = JSON.parse(arrayMatch[0])
      if (Array.isArray(parsed)) {
        return parsed
      }
    }

    throw new Error(`Could not extract candidates from n8n response: ${text.substring(0, 200)}`)
  }
}
