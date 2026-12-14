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
    questions: &[NewPracticeQuestionRow],
) -> AppResult<i64> {
    let conn = db.connect().await?;
    let now = Utc::now().to_rfc3339();
    conn.execute(
        "INSERT INTO practice_quizzes (
            title, generation_mode, question_type, filter_topic_id,
            filter_status, filter_level, question_count, created_at
         ) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)",
        params![
            title,
            generation_mode,
            question_type,
            filter_topic_id,
            filter_status,
            filter_level,
            questions.len() as i64,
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
            "SELECT id, title, generation_mode, question_type, question_count, created_at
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
            "SELECT id, vocabulary_id, question_type, prompt, options_json,
                    user_answer, is_correct, correct_answer, explanation_vi, order_index
             FROM practice_questions
             WHERE quiz_id = ?1
             ORDER BY order_index ASC",
            params![quiz_id],
        )
        .await?;

    let mut questions = Vec::new();
    while let Some(row) = q_rows.next().await? {
        let options_raw: String = row.get(4)?;
        let options: Vec<String> = serde_json::from_str(&options_raw).unwrap_or_default();
        let user_answer: Option<String> = row.get(5)?;
        let is_correct_int: Option<i64> = row.get(6)?;
        let is_correct = is_correct_int.map(|v| v != 0);
        let answered = user_answer.is_some();
        let correct_ans: String = row.get(7)?;
        let explanation: String = row.get(8)?;

        questions.push(PracticeQuestionDto {
            id: row.get(0)?,
            vocabulary_id: row.get(1)?,
            question_type: row.get(2)?,
            prompt: row.get(3)?,
            options,
            user_answer,
            is_correct,
            correct_answer: if answered { Some(correct_ans) } else { None },
            explanation_vi: if answered { Some(explanation) } else { None },
            order_index: row.get(9)?,
        });
    }

    Ok(PracticeQuizDetailDto {
        id: quiz_row.get(0)?,
        title: quiz_row.get(1)?,
        generation_mode: quiz_row.get(2)?,
        question_type: quiz_row.get(3)?,
        question_count: quiz_row.get::<i64>(4)? as usize,
        created_at: quiz_row.get(5)?,
        questions,
    })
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
            "SELECT correct_answer, explanation_vi, user_answer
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

    let trimmed_user = user_answer.trim();
    let is_correct = trimmed_user.eq_ignore_ascii_case(correct_answer.trim());

    if existing_answer.is_none() {
        conn.execute(
            "UPDATE practice_questions SET user_answer = ?1, is_correct = ?2 WHERE id = ?3",
            params![trimmed_user, if is_correct { 1 } else { 0 }, question_id],
        )
        .await?;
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
