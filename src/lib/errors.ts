export class CliError extends Error {
  code: string;
  constructor(message: string, code = 'CLI_ERROR') {
    super(message);
    this.name = this.constructor.name;
    this.code = code;
  }
}

export class ValidationError extends CliError {
  constructor(message: string, code = 'VALIDATION_ERROR') {
    super(message, code);
  }
}

export class NotFoundError extends CliError {
  constructor(message: string, code = 'NOT_FOUND') {
    super(message, code);
  }
}

export class DbError extends CliError {
  constructor(message: string, code = 'DB_ERROR') {
    super(message, code);
  }
}

export function toExitCode(err: unknown): number {
  if (err instanceof ValidationError) return 2;
  if (err instanceof NotFoundError) return 3;
  if (err instanceof DbError) return 4;
  if (err instanceof CliError) return 4;
  return 4;
}

export function toErrorObject(err: unknown): { error: { message: string; code: string } } {
  if (err instanceof CliError) {
    return { error: { message: err.message, code: err.code } };
  }
  const message = err instanceof Error ? err.message : String(err);
  return { error: { message, code: 'UNEXPECTED' } };
}
