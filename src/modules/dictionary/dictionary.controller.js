import { z } from 'zod';
import { AiServiceError } from '../ai/ai.provider.js';

export const lookupWordSchema = z.object({
  word: z
    .string({ required_error: 'Vui lòng nhập từ tiếng Anh cần tra cứu.' })
    .trim()
    .min(1, 'Vui lòng nhập từ tiếng Anh cần tra cứu.')
    .max(60, 'Từ tra cứu không được vượt quá 60 ký tự.')
    .regex(/^[a-zA-Z\s'-]+$/, 'Chỉ hỗ trợ tra cứu từ tiếng Anh (chữ cái, khoảng trắng, dấu gạch ngang).'),
});

export class DictionaryController {
  constructor({ dictionaryService }) {
    this.dictionaryService = dictionaryService;
  }

  showPage = async (req, res, next) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
      let result = null;
      let errorMessage = null;

      if (q) {
        const parsed = lookupWordSchema.safeParse({ word: q });
        if (!parsed.success) {
          errorMessage = parsed.error.issues[0]?.message || 'Từ tra cứu không hợp lệ.';
        } else {
          result = await this.dictionaryService.lookupWord(parsed.data.word);
        }
      }

      return res.render('pages/dictionary', {
        title: 'Từ điển tiếng Anh AI',
        queryWord: q,
        entry: result?.entry || null,
        source: result?.source || null,
        errorMessage,
      });
    } catch (error) {
      if (error instanceof AiServiceError) {
        return res.status(error.statusCode).render('pages/dictionary', {
          title: 'Từ điển tiếng Anh AI',
          queryWord: typeof req.query.q === 'string' ? req.query.q : '',
          entry: null,
          source: null,
          errorMessage: error.message,
        });
      }
      return next(error);
    }
  };

  lookup = async (req, res, next) => {
    try {
      const { word } = req.validatedBody;
      const result = await this.dictionaryService.lookupWord(word);

      return res.render('pages/dictionary', {
        title: `Từ điển: ${result.entry.word}`,
        queryWord: word,
        entry: result.entry,
        source: result.source,
        errorMessage: null,
      });
    } catch (error) {
      if (error instanceof AiServiceError) {
        return res.status(error.statusCode).render('pages/dictionary', {
          title: 'Từ điển tiếng Anh AI',
          queryWord: req.body?.word || '',
          entry: null,
          source: null,
          errorMessage: error.message,
        });
      }
      return next(error);
    }
  };
}
