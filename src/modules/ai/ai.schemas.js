import { z } from 'zod';

export const dictionaryExampleAiSchema = z.object({
  sentenceEn: z.string().trim().min(3),
  translationVi: z.string().trim().min(2),
});

export const dictionaryCollocationAiSchema = z.object({
  phraseEn: z.string().trim().min(2),
  meaningVi: z.string().trim().min(2),
});

export const dictionaryEntryAiSchema = z.object({
  word: z.string().trim().min(1),
  ipa: z.string().trim().min(1),
  partOfSpeech: z.string().trim().min(1),
  cefrLevel: z.enum(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']),
  vietnameseMeaning: z.string().trim().min(1),
  simpleDefinitionEn: z.string().trim().min(3),
  synonyms: z.array(z.string().trim().min(1)).max(5).default([]),
  antonyms: z.array(z.string().trim().min(1)).max(5).default([]),
  examples: z.array(dictionaryExampleAiSchema).min(1).max(3),
  collocations: z.array(dictionaryCollocationAiSchema).max(4).default([]),
});

export const quizOptionAiSchema = z.object({
  optionText: z.string().trim().min(1),
  isCorrect: z.boolean(),
});

export const quizQuestionAiSchema = z.object({
  userVocabularyId: z.number().int().positive(),
  questionType: z.enum(['multiple_choice', 'fill_blank', 'guess_meaning', 'en_to_vi', 'vi_to_en']),
  promptText: z.string().trim().min(3),
  blankSentence: z.string().trim().nullable().optional(),
  correctAnswer: z.string().trim().min(1),
  explanationVi: z.string().trim().min(5),
  options: z.array(quizOptionAiSchema).max(4).optional().default([]),
});

export const quizQuestionsAiSchema = z.object({
  questions: z.array(quizQuestionAiSchema).min(1).max(10),
});

export const answerExplanationAiSchema = z.object({
  isCorrect: z.boolean(),
  explanationVi: z.string().trim().min(3),
});
