import { z } from 'zod';
import { VocabularyError } from './vocabulary.service.js';

export const listVocabularyQuerySchema = z.object({
  q: z.string().trim().optional().default(''),
  topicId: z.coerce.number().int().positive().optional().catch(undefined),
  status: z.enum(['new', 'learning', 'mastered', '']).optional().default(''),
  cefrLevel: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2', '']).optional().default(''),
  page: z.coerce.number().int().positive().default(1).catch(1),
  limit: z.coerce.number().int().positive().max(100).default(20).catch(20),
});

export const saveVocabularySchema = z.object({
  dictionaryEntryId: z.coerce.number().int().positive('Mã từ điển không hợp lệ.'),
  topicId: z
    .union([z.literal(''), z.coerce.number().int().positive()])
    .optional()
    .transform((val) => (val === '' || val === undefined ? null : val)),
  personalNote: z.string().trim().max(500, 'Ghi chú tối đa 500 ký tự.').optional().default(''),
});

export const updateVocabularySchema = z.object({
  topicId: z
    .union([z.literal(''), z.coerce.number().int().positive()])
    .optional()
    .transform((val) => (val === '' || val === undefined ? null : val)),
  personalNote: z.string().trim().max(500, 'Ghi chú tối đa 500 ký tự.').optional().default(''),
  memorizationStatus: z.enum(['new', 'learning', 'mastered'], {
    errorMap: () => ({ message: 'Trạng thái ghi nhớ không hợp lệ.' }),
  }),
});

export const createTopicSchema = z.object({
  name: z.string().trim().min(1, 'Vui lòng nhập tên chủ đề.').max(60, 'Tên chủ đề tối đa 60 ký tự.'),
  description: z.string().trim().max(200).optional().default(''),
});

const NOTICE_MESSAGES = {
  saved: 'Đã lưu từ vựng vào kho cá nhân.',
  updated: 'Đã cập nhật thông tin từ vựng.',
  deleted: 'Đã xóa từ vựng khỏi kho cá nhân.',
  topic_created: 'Đã tạo chủ đề mới thành công.',
};

export class VocabularyController {
  constructor({ vocabularyService }) {
    this.vocabularyService = vocabularyService;
  }

  listPage = async (req, res, next) => {
    try {
      const filters = req.validatedQuery;
      const [vocabResult, topics] = await Promise.all([
        this.vocabularyService.listVocabularies(filters),
        this.vocabularyService.listTopics(),
      ]);

      const noticeKey = typeof req.query.notice === 'string' ? req.query.notice : '';
      const errorMessage = typeof req.query.error === 'string' ? req.query.error : null;
      const selectedId = Number(req.query.selectedId || 0);
      const selectedItem =
        vocabResult.items.find((item) => item.id === selectedId) || vocabResult.items[0] || null;

      return res.render('pages/vocabulary', {
        title: 'Kho từ vựng cá nhân',
        items: vocabResult.items,
        selectedItem,
        pagination: vocabResult.pagination,
        topics,
        filters,
        noticeMessage: NOTICE_MESSAGES[noticeKey] || null,
        errorMessage,
      });
    } catch (error) {
      return next(error);
    }
  };

  save = async (req, res, next) => {
    try {
      await this.vocabularyService.saveFromDictionary(req.validatedBody);
      return res.redirect('/vocabulary?notice=saved');
    } catch (error) {
      if (error instanceof VocabularyError) {
        return res.redirect(`/vocabulary?error=${encodeURIComponent(error.message)}`);
      }
      return next(error);
    }
  };

  update = async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.redirect('/vocabulary?error=' + encodeURIComponent('Mã từ vựng không hợp lệ.'));
      }
      await this.vocabularyService.updateVocabulary(id, req.validatedBody);
      return res.redirect('/vocabulary?notice=updated');
    } catch (error) {
      if (error instanceof VocabularyError) {
        return res.redirect(`/vocabulary?error=${encodeURIComponent(error.message)}`);
      }
      return next(error);
    }
  };

  remove = async (req, res, next) => {
    try {
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        return res.redirect('/vocabulary?error=' + encodeURIComponent('Mã từ vựng không hợp lệ.'));
      }
      await this.vocabularyService.deleteVocabulary(id);
      return res.redirect('/vocabulary?notice=deleted');
    } catch (error) {
      if (error instanceof VocabularyError) {
        return res.redirect(`/vocabulary?error=${encodeURIComponent(error.message)}`);
      }
      return next(error);
    }
  };

  createTopic = async (req, res, next) => {
    try {
      await this.vocabularyService.createTopic(req.validatedBody);
      return res.redirect('/vocabulary?notice=topic_created');
    } catch (error) {
      if (error instanceof VocabularyError) {
        return res.redirect(`/vocabulary?error=${encodeURIComponent(error.message)}`);
      }
      return next(error);
    }
  };
}
