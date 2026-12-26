export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export const invalid = (field, message) =>
  new HttpError(400, 'Validation failed', { [field]: message });

export const notFound = (message = 'Not found') => new HttpError(404, message);
