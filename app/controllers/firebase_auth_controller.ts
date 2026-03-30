import type { HttpContext } from '@adonisjs/core/http'
import User from '#models/user'
import FirebaseAuthService from '#services/firebase_auth_service'
import ApiResponse from '#helpers/api_response'

export default class FirebaseAuthController {
  async store({ request, response }: HttpContext) {
    const { id_token: idToken } = request.only(['id_token'])

    if (!idToken) {
      return ApiResponse.validationError(response, 'id_token é obrigatório.')
    }

    const firebaseAuth = new FirebaseAuthService()
    let firebaseUser

    try {
      firebaseUser = await firebaseAuth.verifyIdToken(idToken)
    } catch {
      return ApiResponse.unauthorized(response, 'Token Firebase inválido ou expirado.')
    }

    if (!firebaseUser.email) {
      return ApiResponse.validationError(response, 'Conta Google sem email associado.')
    }

    // Find or create user
    const user = await User.firstOrCreate(
      { email: firebaseUser.email },
      {
        email: firebaseUser.email,
        fullName: firebaseUser.name || null,
        password: `firebase_${firebaseUser.uid}`,
      }
    )

    // Generate access token
    const token = await User.accessTokens.create(user)

    return ApiResponse.success(response, {
      data: {
        user: {
          id: user.id,
          email: user.email,
          full_name: user.fullName,
        },
        token: token.value!.release(),
      },
    })
  }
}
