import app from '@adonisjs/core/services/app'
import { MultipartFile } from '@adonisjs/core/bodyparser'
import * as crypto from 'node:crypto'
import * as fs from 'node:fs'
import * as path from 'node:path'

export default class FileStorageService {
  private uploadsDir: string

  constructor() {
    this.uploadsDir = app.makePath('storage/uploads')
  }

  async ensureUploadsDir(): Promise<void> {
    await fs.promises.mkdir(this.uploadsDir, { recursive: true })
  }

  async store(file: MultipartFile): Promise<{ storagePath: string; size: number }> {
    await this.ensureUploadsDir()

    const fileName = `${crypto.randomUUID()}.pdf`
    const storagePath = path.join(this.uploadsDir, fileName)

    await file.move(this.uploadsDir, { name: fileName })

    return {
      storagePath,
      size: file.size || 0,
    }
  }

  async read(storagePath: string): Promise<Buffer> {
    return fs.promises.readFile(storagePath)
  }

  async delete(storagePath: string): Promise<void> {
    try {
      await fs.promises.unlink(storagePath)
    } catch {
      // file already removed, ignore
    }
  }
}
