import { Router } from 'express';
import { validateBody, validateQuery } from '../../middleware/validate.middleware.js';
import { VocabularyRepository } from './vocabulary.repository.js';
import { VocabularyService } from './vocabulary.service.js';
import {
  VocabularyController,
  listVocabularyQuerySchema,
  saveVocabularySchema,
  updateVocabularySchema,
  createTopicSchema,
} from './vocabulary.controller.js';

export function createVocabularyRouter({ db }) {
  const router = Router();
  const vocabularyRepository = new VocabularyRepository(db);
  const vocabularyService = new VocabularyService({ vocabularyRepository });
  const controller = new VocabularyController({ vocabularyService });

  router.get('/', validateQuery(listVocabularyQuerySchema), controller.listPage);
  router.post('/save', validateBody(saveVocabularySchema), controller.save);
  router.post('/:id/update', validateBody(updateVocabularySchema), controller.update);
  router.post('/:id/delete', controller.remove);

  return { router, controller };
}
