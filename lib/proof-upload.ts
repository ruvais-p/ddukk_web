import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { hasPdfSignature } from '@/lib/file-security';
import { isAllowedImageType, saveImageAsWebp } from '@/lib/image';
import { RequestValidationError } from '@/lib/request-security';

export async function saveProofDocument(file: File): Promise<string> {
  if (file.size === 0 || file.size > 10 * 1024 * 1024) {
    throw new RequestValidationError('Proof documents must be between 1 byte and 10 MB.');
  }
  if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
    const buffer = Buffer.from(await file.arrayBuffer());
    if (!hasPdfSignature(buffer)) {
      throw new RequestValidationError('The uploaded proof is not a valid PDF.');
    }
    const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'alumni', 'proofs');
    await fs.mkdir(uploadDir, { recursive: true });
    const fileName = `proof_${randomUUID()}.pdf`;
    await fs.writeFile(path.join(uploadDir, fileName), buffer, { flag: 'wx' });
    return `/uploads/alumni/proofs/${fileName}`;
  }
  if (!isAllowedImageType(file.type || file.name)) {
    throw new RequestValidationError('Proof documents must be a PDF or a supported raster image.');
  }
  const saved = await saveImageAsWebp(file, 'public/uploads/alumni/proofs', 'proof_doc', {
    maxWidth: 1600, maxHeight: 1600, quality: 85,
  });
  return saved.relativePath;
}
