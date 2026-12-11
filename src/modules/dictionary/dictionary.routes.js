import { Router } from 'express';
import { env } from '../../config/env.js';
import { validateBody } from '../../middleware/validate.middleware.js';
import { aiRateLimiter } from '../../middleware/rateLimit.middleware.js';
import { DictionaryRepository } from './dictionary.repository.js';
import { DictionaryService } from './dictionary.service.js';
import { DictionaryController, lookupWordSchema } from './dictionary.controller.js';

export function createDictionaryRouter({ db, aiProvider }) {
  const router = Router();
  const dictionaryRepository = new DictionaryRepository(db);
  const dictionaryService = new DictionaryService({ dictionaryRepository, aiProvider });
  const controller = new DictionaryController({ dictionaryService });

  router.get('/', controller.showPage);

  if (env.NODE_ENV !== 'test') {
    router.post('/lookup', aiRateLimiter, validateBody(lookupWordSchema, 'pages/dictionary'), controller.lookup);
  } else {
    router.post('/lookup', validateBody(lookupWordSchema, 'pages/dictionary'), controller.lookup);
  }

  return router;
}
