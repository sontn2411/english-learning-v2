use crate::error::{AppError, AppResult};
use crate::models::dashboard::{DashboardSummaryDto, LearningHistoryDto, StudySessionDto};
use crate::repositories::db::Database;
use chrono::Utc;

pub fn get_dashboard_summary(db: &Database) -> AppResult<DashboardSummaryDto> {
    let conn = db
        .conn
        .lock()
        .map_err(|_| AppError::DatabaseError("Không khóa được kết nối DB".to_string()))?;

    let (total_words, mastered_words, learning_words, new_words): (i64, i64, i64, i64) = conn
        .query_row(
            "SELECT
                COUNT(*),
                COALESCE(SUM(CASE WHEN status = 'mastered' THEN 1 ELSE 0 END), 0),
                COALESCE(SUM(CASE WHEN status = 'learning' THEN 1 ELSE 0 END), 0),
                COALESCE(SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END), 0)
             FROM vocabularies",
            [],
            |row| Ok((row.get(0)?, row.get(1)?, row.get(2)?, row.get(3)?)),
        )?;

    let now = Utc::now().to_rfc3339();
    let due_review_count: i64 = conn.query_row(
        "SELECT COUNT(*) FROM vocabularies WHERE next_review_at <= ?1",
        [now],
        |row| row.get(0),
    )?;

    let mut history_stmt = conn.prepare(
        "SELECT activity_date, words_added, words_practiced, words_reviewed
         FROM learning_history
         ORDER BY activity_date DESC
         LIMIT 7",
    )?;
    let history_rows = history_stmt.query_map([], |row| {
        Ok(LearningHistoryDto {
            activity_date: row.get(0)?,
            words_added: row.get(1)?,
            words_practiced: row.get(2)?,
            words_reviewed: row.get(3)?,
        })
    })?;
    let mut recent_history = Vec::new();
    for h in history_rows {
        recent_history.push(h?);
    }

    let mut session_stmt = conn.prepare(
        "SELECT s.id, s.session_type, s.quiz_id,
                COALESCE(q.title, 'Ôn tập theo lịch'),
                q.generation_mode, s.total_questions, s.correct_count,
                s.completed_at, s.created_at
         FROM study_sessions s
         LEFT JOIN practice_quizzes q ON q.id = s.quiz_id
         ORDER BY s.created_at DESC, s.id DESC
         LIMIT 8",
    )?;
    let session_rows = session_stmt.query_map([], |row| {
        Ok(StudySessionDto {
            id: row.get(0)?,
            session_type: row.get(1)?,
            quiz_id: row.get(2)?,
            title: row.get(3)?,
            generation_mode: row.get(4)?,
            total_questions: row.get(5)?,
            correct_count: row.get(6)?,
            completed_at: row.get(7)?,
            created_at: row.get(8)?,
        })
    })?;
    let mut recent_sessions = Vec::new();
    for s in session_rows {
        recent_sessions.push(s?);
    }

    Ok(DashboardSummaryDto {
        total_words,
        mastered_words,
        learning_words,
        new_words,
        due_review_count,
        recent_history,
        recent_sessions,
    })
}
