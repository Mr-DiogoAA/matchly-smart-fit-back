import admin from 'firebase-admin'
import env from '#start/env'

if (!admin.apps.length) {
  const credentialsJson = env.get('FIREBASE_CREDENTIALS_JSON')
  if (credentialsJson) {
    const serviceAccount = JSON.parse(credentialsJson)
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
    })
  } else {
    admin.initializeApp({
      projectId: 'nextmatch-662d3',
    })
  }
}

interface FirebaseUser {
  uid: string
  email: string | undefined
  name: string | undefined
  picture: string | undefined
}

export default class FirebaseAuthService {
  async verifyIdToken(idToken: string): Promise<FirebaseUser> {
    const decoded = await admin.auth().verifyIdToken(idToken)

    return {
      uid: decoded.uid,
      email: decoded.email,
      name: decoded.name,
      picture: decoded.picture,
    }
  }
}
