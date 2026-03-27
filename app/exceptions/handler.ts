import app from '@adonisjs/core/services/app'
import { type HttpContext, ExceptionHandler } from '@adonisjs/core/http'
import { errors as validationErrors } from '@vinejs/vine'
import ApiResponse from '#helpers/api_response'

export default class HttpExceptionHandler extends ExceptionHandler {
  protected debug = !app.inProduction

  async handle(error: unknown, ctx: HttpContext) {
    const err = error as Record<string, unknown>

    // VineJS validation errors
    if (error instanceof validationErrors.E_VALIDATION_ERROR) {
      return ApiResponse.validationError(ctx.response, 'Dados inválidos.', err.messages)
    }

    // Route not found
    if (err.code === 'E_ROUTE_NOT_FOUND') {
      return ApiResponse.notFound(ctx.response, 'Rota não encontrada.')
    }

    // Auth errors
    if (err.code === 'E_UNAUTHORIZED_ACCESS') {
      return ApiResponse.unauthorized(ctx.response)
    }

    // Body parser errors (file too large, etc.)
    if (err.code === 'E_REQUEST_ENTITY_TOO_LARGE') {
      return ApiResponse.error(ctx.response, {
        error: 'O tamanho da requisição excede o limite permitido.',
        statusCode: 413,
        code: 'E_REQUEST_TOO_LARGE',
      })
    }

    // Generic handled errors with status code
    const statusCode = typeof err.status === 'number' ? err.status : 500
    const message =
      typeof err.message === 'string' ? err.message : 'Erro interno do servidor.'

    if (statusCode >= 500) {
      return ApiResponse.serverError(
        ctx.response,
        this.debug ? message : 'Erro interno do servidor.'
      )
    }

    return ApiResponse.error(ctx.response, {
      error: message,
      statusCode,
    })
  }

  async report(error: unknown, ctx: HttpContext) {
    return super.report(error, ctx)
  }
}
