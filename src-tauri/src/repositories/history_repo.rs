use crate::error::AppResult;
use crate::models::dashboard::{DashboardSummaryDto, LearningHistoryDto, StudySessionDto};
use crate::repositories::db::Database;
use chrono::Utc;
use libsql::params;

pub async fn get_dashboard_summary(db: &Database) -> AppResult<DashboardSummaryDto> {
    let conn = db.connect().await?;

    let mut count_rows = conn
        .query(
            "SELECT
                COUNT(*),
                COALESCE(SUM(CASE WHEN status = 'mastered' THEN 1 ELSE 0 END), 0),
                COALESCE(SUM(CASE WHEN status = 'learning' THEN 1 ELSE 0 END), 0),
                COALESCE(SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END), 0)
             FROM vocabularies",
            (),
        )
        .await?;
    let (total_words, mastered_words, learning_words, new_words) = match count_rows.next().await? {
        Some(row) => (row.get(0)?, row.get(1)?, row.get(2)?, row.get(3)?),
        None => (0, 0, 0, 0),
    };

    let now = Utc::now().to_rfc3339();
    let due_review_count: i64 = conn
        .query(
            "SELECT COUNT(*) FROM vocabularies WHERE next_review_at <= ?1",
            params![now],
        )
        .await?
        .next()
        .await?
        .map(|r| r.get::<i64>(0))
        .transpose()?
        .unwrap_or(0);

    let mut history_rows = conn
        .query(
            "SELECT activity_date, words_added, words_practiced, words_reviewed
             FROM learning_history
             ORDER BY activity_date DESC
             LIMIT 7",
            (),
        )
        .await?;
    let mut recent_history = Vec::new();
    while let Some(row) = history_rows.next().await? {
        recent_history.push(LearningHistoryDto {
            activity_date: row.get(0)?,
            words_added: row.get(1)?,
            words_practiced: row.get(2)?,
            words_reviewed: row.get(3)?,
        });
    }

    let mut session_rows = conn
        .query(
            "SELECT s.id, s.session_type, s.quiz_id,
                    COALESCE(q.title, 'Ôn tập theo lịch'),
                    q.generation_mode, s.total_questions, s.correct_count,
                    s.completed_at, s.created_at
             FROM study_sessions s
             LEFT JOIN practice_quizzes q ON q.id = s.quiz_id
             ORDER BY s.created_at DESC, s.id DESC
             LIMIT 8",
            (),
        )
        .await?;
    let mut recent_sessions = Vec::new();
    while let Some(row) = session_rows.next().await? {
        recent_sessions.push(StudySessionDto {
            id: row.get(0)?,
            session_type: row.get(1)?,
            quiz_id: row.get(2)?,
            title: row.get(3)?,
            generation_mode: row.get(4)?,
            total_questions: row.get(5)?,
            correct_count: row.get(6)?,
            completed_at: row.get(7)?,
            created_at: row.get(8)?,
        });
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
