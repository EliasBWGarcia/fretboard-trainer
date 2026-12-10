import express from 'express';
import { createHash, timingSafeEqual } from 'node:crypto';
import { ApiError } from '../services/runService.js';

const repository = 'https://github.com/EliasBWGarcia/fretboard-trainer';
const textFields = ['requestId', 'issueTitle', 'specification'];
const numberFields = ['issueNumber', 'specificationRevision', 'specificationCommentId'];
const allowed = new Set([...textFields, ...numberFields, 'issueUrl', 'branchName', 'status']);

function validate(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body) ||
      Object.keys(body).some(key => !allowed.has(key)) ||
      textFields.some(key => typeof body[key] !== 'string' || !body[key].trim()) ||
      numberFields.some(key => !Number.isSafeInteger(body[key]) || body[key] < 1) ||
      body.issueUrl !== `${repository}/issues/${body.issueNumber}` ||
      body.branchName !== `issue-${body.issueNumber}` ||
      ('status' in body && body.status !== 'Building')) {
    throw new ApiError(400, 'Invalid Start Task handoff');
  }
}

function digest(text) {
  return createHash('sha256').update(text).digest();
}

export function runsRouter(service, token) {
  const router = express.Router();
  const expected = digest(token);
  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    const match = /^Bearer ([^\s]+)$/i.exec(req.get('Authorization') ?? '');
    if (!match || !timingSafeEqual(expected, digest(match[1]))) {
      res.set('WWW-Authenticate', 'Bearer');
      throw new ApiError(401, 'Bearer authentication required');
    }
    next();
  });
  router.post('/', express.json({ limit: '128kb' }), (req, res) => {
    validate(req.body);
    const { run, created } = service.start(req.body);
    res.location('/runs/' + run.runId).status(created ? 202 : 200).json({
      runId: run.runId, issueNumber: run.input.issueNumber, status: run.status,
    });
  });
  router.get('/:runId', (req, res) => res.json(service.get(req.params.runId)));
  return router;
}
