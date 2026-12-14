use crate::error::{AppError, AppResult};
use crate::models::practice::{
    PracticeHistoryItemDto, PracticeQuestionDto, PracticeQuizDetailDto,
    SubmitPracticeAnswerResponse,
};
use crate::repositories::db::Database;
use chrono::Utc;
use libsql::params;

pub struct NewPracticeQuestionRow {
    pub vocabulary_id: Option<i64>,
    pub question_type: String,
    pub prompt: String,
    pub options: Vec<String>,
    pub correct_answer: String,
    pub explanation_vi: String,
    pub order_index: i64,
}

pub async fn insert_practice_quiz(
    db: &Database,
    title: &str,
    generation_mode: &str,
    question_type: &str,
    filter_topic_id: Option<i64>,
    filter_status: Option<&str>,
    filter_level: Option<&str>,
    difficulty: &str,
    questions: &[NewPracticeQuestionRow],
) -> AppResult<i64> {
    let conn = db.connect().await?;
    let now = Utc::now().to_rfc3339();
    conn.execute(
        "INSERT INTO practice_quizzes (
            title, generation_mode, question_type, filter_topic_id,
            filter_status, filter_level, question_count, difficulty, created_at
         ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)",
        params![
            title,
            generation_mode,
            question_type,
            filter_topic_id,
            filter_status,
            filter_level,
            questions.len() as i64,
            difficulty,
            now.clone()
        ],
    )
    .await?;
    let quiz_id = conn.last_insert_rowid();

    for q in questions {
        let options_json = serde_json::to_string(&q.options)?;
        conn.execute(
            "INSERT INTO practice_questions (
                quiz_id, vocabulary_id, question_type, prompt, options_json,
                correct_answer, explanation_vi, order_index
             ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
            params![
                quiz_id,
                q.vocabulary_id,
                q.question_type.as_str(),
                q.prompt.as_str(),
                options_json,
                q.correct_answer.as_str(),
                q.explanation_vi.as_str(),
                q.order_index
            ],
        )
        .await?;
    }

    conn.execute(
        "INSERT INTO study_sessions (session_type, quiz_id, total_questions, correct_count, created_at)
         VALUES ('practice', ?1, ?2, 0, ?3)",
        params![quiz_id, questions.len() as i64, now],
    )
    .await?;

    Ok(quiz_id)
}

pub async fn get_practice_quiz(db: &Database, quiz_id: i64) -> AppResult<PracticeQuizDetailDto> {
    let conn = db.connect().await?;
    let mut quiz_rows = conn
        .query(
            "SELECT id, title, generation_mode, question_type, question_count, difficulty, created_at
             FROM practice_quizzes WHERE id = ?1",
            params![quiz_id],
        )
        .await?;
    let quiz_row = quiz_rows
        .next()
        .await?
        .ok_or_else(|| AppError::NotFound("Không tìm thấy bài luyện tập.".to_string()))?;

    let mut q_rows = conn
        .query(
            "SELECT pq.id, pq.vocabulary_id, pq.question_type, pq.prompt, pq.options_json,
                    pq.user_answer, pq.is_correct, pq.correct_answer, pq.explanation_vi, pq.order_index,
                    v.part_of_speech, v.ipa, v.definition_en
             FROM practice_questions pq
             LEFT JOIN vocabularies v ON v.id = pq.vocabulary_id
             WHERE pq.quiz_id = ?1
             ORDER BY pq.order_index ASC",
            params![quiz_id],
        )
        .await?;

    let mut questions = Vec::new();
    while let Some(row) = q_rows.next().await? {
        let options_raw: String = row.get(4)?;
        let options: Vec<String> = serde_json::from_str(&options_raw).unwrap_or_default();
        let question_type: String = row.get(2)?;
        let user_answer: Option<String> = row.get(5)?;
        let is_correct_int: Option<i64> = row.get(6)?;
        let is_correct = is_correct_int.map(|v| v != 0);
        let correct_ans: String = row.get(7)?;
        let explanation: String = row.get(8)?;
        let pos: Option<String> = row.get(10)?;
        let ipa: Option<String> = row.get(11)?;
        let def_en: Option<String> = row.get(12)?;

        let hint_vi = build_question_hint(
            &question_type,
            &correct_ans,
            pos.as_deref(),
            ipa.as_deref(),
            def_en.as_deref(),
        );

        questions.push(PracticeQuestionDto {
            id: row.get(0)?,
            vocabulary_id: row.get(1)?,
            question_type,
            prompt: row.get(3)?,
            options,
            user_answer,
            is_correct,
            correct_answer: Some(correct_ans),
            explanation_vi: Some(explanation),
            hint_vi: Some(hint_vi),
            order_index: row.get(9)?,
        });
    }

    Ok(PracticeQuizDetailDto {
        id: quiz_row.get(0)?,
        title: quiz_row.get(1)?,
        generation_mode: quiz_row.get(2)?,
        question_type: quiz_row.get(3)?,
        question_count: quiz_row.get::<i64>(4)? as usize,
        difficulty: quiz_row.get(5)?,
        created_at: quiz_row.get(6)?,
        questions,
    })
}

fn build_question_hint(
    question_type: &str,
    correct_answer: &str,
    part_of_speech: Option<&str>,
    ipa: Option<&str>,
    definition_en: Option<&str>,
) -> String {
    let trimmed = correct_answer.trim();
    let first_char = trimmed.chars().next().unwrap_or('?');
    let char_count = trimmed.chars().count();
    let meta = match (part_of_speech, ipa) {
        (Some(p), Some(i)) if !p.trim().is_empty() && !i.trim().is_empty() => {
            format!(" ({}, {})", p.trim(), i.trim())
        }
        (Some(p), _) if !p.trim().is_empty() => format!(" ({})", p.trim()),
        _ => String::new(),
    };

    if matches!(question_type, "fill_blank" | "vi_to_en") {
        return format!(
            "Bắt đầu bằng \"{}\", gồm {} ký tự{}.",
            first_char, char_count, meta
        );
    }

    if question_type != "guess_meaning" {
        if let Some(def) = definition_en.map(str::trim).filter(|s| !s.is_empty()) {
            return if meta.is_empty() {
                format!("Định nghĩa: \"{}\".", def)
            } else {
                format!("Loại từ{} — \"{}\".", meta, def)
            };
        }
    }

    format!(
        "Đáp án bắt đầu bằng \"{}\"{}.",
        first_char,
        if meta.is_empty() {
            format!(" (dài {} ký tự)", char_count)
        } else {
            meta
        }
    )
}

pub async fn submit_practice_answer(
    db: &Database,
    quiz_id: i64,
    question_id: i64,
    user_answer: &str,
) -> AppResult<SubmitPracticeAnswerResponse> {
    let conn = db.connect().await?;
    let mut rows = conn
        .query(
            "SELECT correct_answer, explanation_vi, user_answer, vocabulary_id
             FROM practice_questions
             WHERE id = ?1 AND quiz_id = ?2",
            params![question_id, quiz_id],
        )
        .await?;
    let row = rows
        .next()
        .await?
        .ok_or_else(|| AppError::NotFound("Không tìm thấy câu hỏi luyện tập.".to_string()))?;

    let correct_answer: String = row.get(0)?;
    let explanation_vi: String = row.get(1)?;
    let existing_answer: Option<String> = row.get(2)?;
    let vocabulary_id: Option<i64> = row.get(3)?;

    let trimmed_user = user_answer.trim();
    let is_correct = trimmed_user.eq_ignore_ascii_case(correct_answer.trim());

    if existing_answer.is_none() {
        conn.execute(
            "UPDATE practice_questions SET user_answer = ?1, is_correct = ?2 WHERE id = ?3",
            params![trimmed_user, if is_correct { 1 } else { 0 }, question_id],
        )
        .await?;

        if is_correct {
            if let Some(vocab_id) = vocabulary_id {
                let now_vocab = Utc::now().to_rfc3339();
                conn.execute(
                    "UPDATE vocabularies
                     SET mastery_level = MIN(3, mastery_level + 1),
                         correct_count = correct_count + 1,
                         consecutive_correct = consecutive_correct + 1,
                         status = CASE
                           WHEN mastery_level + 1 >= 3 THEN 'mastered'
                           WHEN status = 'new' THEN 'learning'
                           ELSE status
                         END,
                         updated_at = ?1
                     WHERE id = ?2",
                    params![now_vocab, vocab_id],
                )
                .await?;
            }
        }
    }

    let remaining: i64 = conn
        .query(
            "SELECT COUNT(*) FROM practice_questions WHERE quiz_id = ?1 AND user_answer IS NULL",
            params![quiz_id],
        )
        .await?
        .next()
        .await?
        .map(|r| r.get::<i64>(0))
        .transpose()?
        .unwrap_or(0);

    let correct_total: i64 = conn
        .query(
            "SELECT COUNT(*) FROM practice_questions WHERE quiz_id = ?1 AND is_correct = 1",
            params![quiz_id],
        )
        .await?
        .next()
        .await?
        .map(|r| r.get::<i64>(0))
        .transpose()?
        .unwrap_or(0);

    let total_questions: i64 = conn
        .query(
            "SELECT COUNT(*) FROM practice_questions WHERE quiz_id = ?1",
            params![quiz_id],
        )
        .await?
        .next()
        .await?
        .map(|r| r.get::<i64>(0))
        .transpose()?
        .unwrap_or(0);

    let quiz_completed = remaining == 0;
    if quiz_completed && existing_answer.is_none() {
        let now = Utc::now().to_rfc3339();
        let today = Utc::now().format("%Y-%m-%d").to_string();
        conn.execute(
            "UPDATE study_sessions
             SET correct_count = ?1, completed_at = ?2
             WHERE quiz_id = ?3 AND session_type = 'practice'",
            params![correct_total, now, quiz_id],
        )
        .await?;
        conn.execute(
            "INSERT INTO learning_history (activity_date, words_added, words_practiced, words_reviewed)
             VALUES (?1, 0, ?2, 0)
             ON CONFLICT(activity_date) DO UPDATE SET words_practiced = words_practiced + ?2",
            params![today, total_questions],
        )
        .await?;
    } else if existing_answer.is_none() {
        conn.execute(
            "UPDATE study_sessions SET correct_count = ?1 WHERE quiz_id = ?2 AND session_type = 'practice'",
            params![correct_total, quiz_id],
        )
        .await?;
    }

    Ok(SubmitPracticeAnswerResponse {
        is_correct,
        correct_answer,
        explanation_vi,
        quiz_completed,
    })
}

pub async fn list_practice_history(
    db: &Database,
    limit: usize,
) -> AppResult<Vec<PracticeHistoryItemDto>> {
    let conn = db.connect().await?;
    let mut rows = conn
        .query(
            "SELECT q.id, q.title, q.generation_mode, q.question_type, q.question_count,
                    COALESCE(s.correct_count, 0) AS correct_count, q.created_at
             FROM practice_quizzes q
             LEFT JOIN study_sessions s ON s.quiz_id = q.id AND s.session_type = 'practice'
             ORDER BY q.created_at DESC, q.id DESC
             LIMIT ?1",
            params![limit as i64],
        )
        .await?;

    let mut items = Vec::new();
    while let Some(row) = rows.next().await? {
        items.push(PracticeHistoryItemDto {
            quiz_id: row.get(0)?,
            title: row.get(1)?,
            generation_mode: row.get(2)?,
            question_type: row.get(3)?,
            question_count: row.get(4)?,
            correct_count: row.get(5)?,
            created_at: row.get(6)?,
        });
    }
    Ok(items)
}
