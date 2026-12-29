export class RequestValidationError extends Error {
  constructor(message: string, public readonly status = 400) {
    super(message);
    this.name = 'RequestValidationError';
  }

  toResponse() {
    return Response.json({ error: this.message }, { status: this.status });
  }
}

async function readBoundedBody(request: Request, maxBytes: number) {
  const declaredSize = Number(request.headers.get('content-length'));
  if (Number.isFinite(declaredSize) && declaredSize > maxBytes) {
    throw new RequestValidationError('Request body is too large.', 413);
  }

  const reader = request.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > maxBytes) {
        await reader.cancel().catch(() => {});
        throw new RequestValidationError('Request body is too large.', 413);
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const body = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    body.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return body;
}

export async function readJsonBody(request: Request, maxBytes = 256 * 1024) {
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new RequestValidationError('Content-Type must be application/json.', 415);
  }
  const bytes = await readBoundedBody(request, maxBytes);
  try {
    const body = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error();
    return body;
  } catch {
    throw new RequestValidationError('Request body must be a valid JSON object.');
  }
}

export async function readFormBody(request: Request) {
  const contentType = request.headers.get('content-type') || '';
  if (contentType.split(';')[0].trim().toLowerCase() !== 'multipart/form-data') {
    throw new RequestValidationError('Content-Type must be multipart/form-data.', 415);
  }
  const bytes = await readBoundedBody(request, 20 * 1024 * 1024);
  try {
    return await new Response(bytes, { headers: { 'Content-Type': contentType } }).formData();
  } catch {
    throw new RequestValidationError('Invalid multipart form data.');
  }
}
