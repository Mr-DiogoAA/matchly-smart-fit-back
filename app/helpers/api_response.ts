import type { HttpContext } from '@adonisjs/core/http'

type Res = HttpContext['response']

interface SuccessOptions {
  data?: Record<string, unknown>
  meta?: Record<string, unknown>
  statusCode?: number
}

interface ErrorOptions {
  error: string
  details?: unknown
  statusCode?: number
  code?: string
}

export default class ApiResponse {
  static success(response: Res, options: SuccessOptions = {}) {
    const { data = {}, meta, statusCode = 200 } = options
    const body: Record<string, unknown> = { success: true, ...data }

    if (meta) {
      body.meta = meta
    }

    return response.status(statusCode).json(body)
  }

  static created(response: Res, data: Record<string, unknown> = {}) {
    return this.success(response, { data, statusCode: 201 })
  }

  static error(response: Res, options: ErrorOptions) {
    const { error, details, statusCode = 400, code } = options
    const body: Record<string, unknown> = { success: false, error }

    if (code) {
      body.code = code
    }

    if (details) {
      body.details = details
    }

    return response.status(statusCode).json(body)
  }

  static notFound(response: Res, error = 'Recurso não encontrado.') {
    return this.error(response, { error, statusCode: 404, code: 'E_NOT_FOUND' })
  }

  static validationError(response: Res, error: string, details?: unknown) {
    return this.error(response, { error, details, statusCode: 422, code: 'E_VALIDATION' })
  }

  static unauthorized(response: Res, error = 'Não autorizado.') {
    return this.error(response, { error, statusCode: 401, code: 'E_UNAUTHORIZED' })
  }

  static forbidden(response: Res, error = 'Acesso negado.') {
    return this.error(response, { error, statusCode: 403, code: 'E_FORBIDDEN' })
  }

  static serverError(response: Res, error = 'Erro interno do servidor.') {
    return this.error(response, { error, statusCode: 500, code: 'E_SERVER_ERROR' })
  }
}
