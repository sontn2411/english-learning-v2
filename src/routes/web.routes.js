import { Router } from 'express';
import { db as defaultDb } from '../db/client.js';
import { aiUsageLogs } from '../db/schema/index.js';
import { GeminiProvider } from '../modules/ai/gemini.provider.js';
import { validateBody } from '../middleware/validate.middleware.js';
import { createDashboardRouter } from '../modules/dashboard/dashboard.routes.js';
import { createDictionaryRouter } from '../modules/dictionary/dictionary.routes.js';
import { createVocabularyRouter } from '../modules/vocabulary/vocabulary.routes.js';
import { createTopicSchema } from '../modules/vocabulary/vocabulary.controller.js';
import { createPracticeRouter } from '../modules/quiz/quiz.routes.js';
import { createReviewRouter } from '../modules/review/review.routes.js';
import { createSettingsRouter } from '../modules/settings/settings.routes.js';

export function createWebRouter({ db = null, aiProvider = null } = {}) {
  const router = Router();
  const resolvedDb = db || defaultDb;
  const resolvedAiProvider =
    aiProvider ||
    new GeminiProvider({
      onUsage: async ({ feature, model, promptTokens, completionTokens, totalTokens }) => {
        await resolvedDb.insert(aiUsageLogs).values({
          feature,
          model,
          promptTokens,
          completionTokens,
          totalTokens,
          createdAt: Date.now(),
        });
      },
    });

  router.use('/', createDashboardRouter({ db: resolvedDb }));
  router.use('/dictionary', createDictionaryRouter({ db: resolvedDb, aiProvider: resolvedAiProvider }));

  const { router: vocabularyRouter, controller: vocabularyController } = createVocabularyRouter({
    db: resolvedDb,
  });
  router.use('/vocabulary', vocabularyRouter);
  router.post('/topics', validateBody(createTopicSchema), vocabularyController.createTopic);

  router.use('/practice', createPracticeRouter({ db: resolvedDb, aiProvider: resolvedAiProvider }));
  router.use('/review', createReviewRouter({ db: resolvedDb }));
  router.use('/settings', createSettingsRouter({ db: resolvedDb }));

  return router;
}
