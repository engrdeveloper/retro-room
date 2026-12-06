export class HttpError extends Error {
  status: 400 | 401 | 403 | 404 | 409 | 413 | 429 | 500;
  code: string;

  constructor(status: 400 | 401 | 403 | 404 | 409 | 413 | 429 | 500, message: string, code: string) {
    super(message);
    this.name = "HttpError";
    this.status = status;
    this.code = code;
  }
}
