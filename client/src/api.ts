export type CreateUrlInput = { longUrl: string; customAlias?: string; expiresAt?: string };
export type Field = keyof CreateUrlInput;

type ErrorCode = 'ALIAS_TAKEN' | 'INVALID_REQUEST' | 'INTERNAL_ERROR' | 'NETWORK_ERROR';

export class ApiError extends Error {
  readonly code: ErrorCode;
  /** The invalid field, if the server named one. */
  readonly field?: Field;

  constructor(code: ErrorCode, message: string, field?: Field) {
    super(message);
    this.code = code;
    this.field = field;
  }
}

/** Returns the short URL. Throws `ApiError`. */
export async function createUrl(input: CreateUrlInput): Promise<string> {
  let response: Response;
  try {
    response = await fetch('/urls', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    });
  } catch {
    throw new ApiError('NETWORK_ERROR', 'The server did not respond');
  }
  if (!response.ok) throw await toApiError(response);

  const { shortUrl } = (await response.json()) as { shortUrl: string };
  return shortUrl;
}

async function toApiError(response: Response): Promise<ApiError> {
  try {
    const { error, message } = (await response.json()) as { error: ErrorCode; message: string };
    // Validation messages start with the field name: "customAlias: This alias is reserved".
    const field = /^(longUrl|customAlias|expiresAt): /.exec(message)?.[1] as Field | undefined;
    return new ApiError(error, message, error === 'ALIAS_TAKEN' ? 'customAlias' : field);
  } catch {
    // Not our server's JSON: the proxy answers like this when the server is down.
    return new ApiError('INTERNAL_ERROR', `Unexpected response ${response.status}`);
  }
}
