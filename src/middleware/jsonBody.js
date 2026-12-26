import express from 'express';
import { HttpError } from '../utils/HttpError.js';

// Parses the body and guarantees that req.body is a plain object.
export const jsonBody = (options) => [
  express.json(options),
  (req, res, next) => {
    req.body ??= {};
    if (Array.isArray(req.body)) throw new HttpError(400, 'Invalid JSON');
    next();
  },
];
