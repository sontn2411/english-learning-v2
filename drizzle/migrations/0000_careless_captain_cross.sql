CREATE TABLE `dictionary_collocations` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`dictionary_entry_id` integer NOT NULL,
	`phrase_en` text NOT NULL,
	`meaning_vi` text NOT NULL,
	`order_index` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`dictionary_entry_id`) REFERENCES `dictionary_entries`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_collocations_entry_id` ON `dictionary_collocations` (`dictionary_entry_id`);--> statement-breakpoint
CREATE TABLE `dictionary_entries` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`word` text NOT NULL,
	`normalized_word` text NOT NULL,
	`ipa` text NOT NULL,
	`part_of_speech` text NOT NULL,
	`cefr_level` text NOT NULL,
	`vietnamese_meaning` text NOT NULL,
	`simple_definition_en` text NOT NULL,
	`synonyms_json` text DEFAULT '[]' NOT NULL,
	`antonyms_json` text DEFAULT '[]' NOT NULL,
	`ai_model` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dictionary_entries_normalized_word_unique` ON `dictionary_entries` (`normalized_word`);--> statement-breakpoint
CREATE INDEX `idx_dictionary_cefr` ON `dictionary_entries` (`cefr_level`);--> statement-breakpoint
CREATE TABLE `dictionary_examples` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`dictionary_entry_id` integer NOT NULL,
	`sentence_en` text NOT NULL,
	`translation_vi` text NOT NULL,
	`order_index` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`dictionary_entry_id`) REFERENCES `dictionary_entries`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_examples_entry_id` ON `dictionary_examples` (`dictionary_entry_id`);--> statement-breakpoint
CREATE TABLE `topics` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`description` text,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `topics_name_unique` ON `topics` (`name`);--> statement-breakpoint
CREATE UNIQUE INDEX `topics_slug_unique` ON `topics` (`slug`);--> statement-breakpoint
CREATE TABLE `user_vocabularies` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`dictionary_entry_id` integer NOT NULL,
	`topic_id` integer,
	`word` text NOT NULL,
	`personal_note` text DEFAULT '',
	`memorization_status` text DEFAULT 'new' NOT NULL,
	`mastery_level` integer DEFAULT 0 NOT NULL,
	`correct_count` integer DEFAULT 0 NOT NULL,
	`wrong_count` integer DEFAULT 0 NOT NULL,
	`next_review_at` integer NOT NULL,
	`last_reviewed_at` integer,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`dictionary_entry_id`) REFERENCES `dictionary_entries`(`id`) ON UPDATE no action ON DELETE restrict,
	FOREIGN KEY (`topic_id`) REFERENCES `topics`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE UNIQUE INDEX `user_vocabularies_dictionary_entry_id_unique` ON `user_vocabularies` (`dictionary_entry_id`);--> statement-breakpoint
CREATE INDEX `idx_user_vocab_review_queue` ON `user_vocabularies` (`next_review_at`,`wrong_count`,`mastery_level`);--> statement-breakpoint
CREATE INDEX `idx_user_vocab_status` ON `user_vocabularies` (`memorization_status`);--> statement-breakpoint
CREATE INDEX `idx_user_vocab_topic` ON `user_vocabularies` (`topic_id`);--> statement-breakpoint
CREATE INDEX `idx_user_vocab_word` ON `user_vocabularies` (`word`);--> statement-breakpoint
CREATE TABLE `review_logs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`user_vocabulary_id` integer NOT NULL,
	`is_correct` integer NOT NULL,
	`previous_mastery_level` integer NOT NULL,
	`new_mastery_level` integer NOT NULL,
	`scheduled_next_review_at` integer NOT NULL,
	`reviewed_at` integer NOT NULL,
	FOREIGN KEY (`user_vocabulary_id`) REFERENCES `user_vocabularies`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_review_logs_vocab_id` ON `review_logs` (`user_vocabulary_id`);--> statement-breakpoint
CREATE INDEX `idx_review_logs_reviewed_at` ON `review_logs` (`reviewed_at`);--> statement-breakpoint
CREATE TABLE `quiz_attempt_answers` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`attempt_id` integer NOT NULL,
	`question_id` integer NOT NULL,
	`user_answer` text NOT NULL,
	`is_correct` integer NOT NULL,
	`answered_at` integer NOT NULL,
	FOREIGN KEY (`attempt_id`) REFERENCES `quiz_attempts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`question_id`) REFERENCES `quiz_questions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `uq_attempt_question` ON `quiz_attempt_answers` (`attempt_id`,`question_id`);--> statement-breakpoint
CREATE INDEX `idx_attempt_answers_attempt_id` ON `quiz_attempt_answers` (`attempt_id`);--> statement-breakpoint
CREATE TABLE `quiz_attempts` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`quiz_id` integer NOT NULL,
	`score` integer DEFAULT 0 NOT NULL,
	`total_questions` integer NOT NULL,
	`started_at` integer NOT NULL,
	`completed_at` integer,
	FOREIGN KEY (`quiz_id`) REFERENCES `quizzes`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_quiz_attempts_quiz_id` ON `quiz_attempts` (`quiz_id`);--> statement-breakpoint
CREATE TABLE `quiz_options` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`question_id` integer NOT NULL,
	`option_text` text NOT NULL,
	`is_correct` integer DEFAULT 0 NOT NULL,
	`order_index` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`question_id`) REFERENCES `quiz_questions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_quiz_options_question_id` ON `quiz_options` (`question_id`);--> statement-breakpoint
CREATE TABLE `quiz_questions` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`quiz_id` integer NOT NULL,
	`user_vocabulary_id` integer NOT NULL,
	`question_type` text NOT NULL,
	`prompt_text` text NOT NULL,
	`blank_sentence` text,
	`correct_answer` text NOT NULL,
	`explanation_vi` text NOT NULL,
	`order_index` integer DEFAULT 0 NOT NULL,
	FOREIGN KEY (`quiz_id`) REFERENCES `quizzes`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_vocabulary_id`) REFERENCES `user_vocabularies`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `idx_quiz_questions_quiz_id` ON `quiz_questions` (`quiz_id`);--> statement-breakpoint
CREATE INDEX `idx_quiz_questions_vocab_id` ON `quiz_questions` (`user_vocabulary_id`);--> statement-breakpoint
CREATE TABLE `quizzes` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`title` text NOT NULL,
	`question_type` text NOT NULL,
	`topic_id` integer,
	`total_questions` integer NOT NULL,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`topic_id`) REFERENCES `topics`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE TABLE `daily_learning_stats` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`stat_date` text NOT NULL,
	`words_saved_count` integer DEFAULT 0 NOT NULL,
	`words_reviewed_count` integer DEFAULT 0 NOT NULL,
	`quizzes_completed_count` integer DEFAULT 0 NOT NULL,
	`correct_answers_count` integer DEFAULT 0 NOT NULL,
	`wrong_answers_count` integer DEFAULT 0 NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `daily_learning_stats_stat_date_unique` ON `daily_learning_stats` (`stat_date`);