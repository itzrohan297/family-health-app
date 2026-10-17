import os
import sqlite3
import json
import uuid
from typing import List, Dict, Any, Optional

DATA_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "data")
DB_PATH = os.path.join(DATA_DIR, "family_health.db")

os.makedirs(DATA_DIR, exist_ok=True)

def get_connection() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    # Enable foreign keys
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn

def init_db():
    conn = get_connection()
    cursor = conn.cursor()

    # 1. users
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        name TEXT,
        phone_number TEXT,
        email TEXT,
        created_at TEXT DEFAULT (datetime('now'))
    );
    """)

    # 2. family_members
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS family_members (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        name TEXT NOT NULL,
        relation TEXT NOT NULL,
        date_of_birth TEXT,
        blood_group TEXT DEFAULT 'O+',
        allergies TEXT,
        created_at TEXT DEFAULT (datetime('now'))
    );
    """)

    # 3. health_reports
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS health_reports (
        id TEXT PRIMARY KEY,
        member_id TEXT NOT NULL,
        file_url TEXT,
        file_name TEXT,
        report_title TEXT,
        file_path TEXT,
        report_type TEXT DEFAULT 'Medical Document',
        report_date TEXT,
        hospital_name TEXT,
        doctor_name TEXT,
        raw_text TEXT,
        ai_summary TEXT,
        category TEXT,
        ocr_status TEXT DEFAULT 'pending',
        processing_status TEXT DEFAULT 'uploaded',
        created_at TEXT DEFAULT (datetime('now'))
    );
    """)

    # Ensure report_title column exists if table was previously created
    try:
        cursor.execute("ALTER TABLE health_reports ADD COLUMN report_title TEXT;")
    except Exception:
        pass

    # 4. current_medicines
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS current_medicines (
        id TEXT PRIMARY KEY,
        member_id TEXT NOT NULL,
        medicine_name TEXT NOT NULL,
        generic_name TEXT,
        dosage TEXT,
        frequency TEXT,
        prescribed_by TEXT,
        start_date TEXT,
        end_date TEXT,
        is_active INTEGER DEFAULT 1,
        created_at TEXT DEFAULT (datetime('now'))
    );
    """)

    # 5. medicine_reminders
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS medicine_reminders (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        family_member_id TEXT NOT NULL,
        medicine_id TEXT NOT NULL,
        reminder_time TEXT NOT NULL,
        timezone TEXT DEFAULT 'UTC',
        enabled INTEGER DEFAULT 1,
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now'))
    );
    """)

    # 6. medical_document_pages
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS medical_document_pages (
        id TEXT PRIMARY KEY,
        report_id TEXT NOT NULL,
        page_number INTEGER NOT NULL,
        image_url TEXT,
        ocr_text TEXT,
        created_at TEXT DEFAULT (datetime('now'))
    );
    """)

    # 7. medical_extracted_data
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS medical_extracted_data (
        id TEXT PRIMARY KEY,
        report_id TEXT NOT NULL UNIQUE,
        extraction_status TEXT DEFAULT 'completed',
        patient_name TEXT,
        doctor_name TEXT,
        hospital_name TEXT,
        document_date TEXT,
        structured_payload TEXT DEFAULT '{}',
        created_at TEXT DEFAULT (datetime('now')),
        updated_at TEXT DEFAULT (datetime('now'))
    );
    """)

    # 8. medical_ai_explanations
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS medical_ai_explanations (
        id TEXT PRIMARY KEY,
        report_id TEXT NOT NULL,
        language TEXT DEFAULT 'en',
        summary TEXT,
        findings TEXT,
        explanation_json TEXT,
        created_at TEXT DEFAULT (datetime('now'))
    );
    """)

    # 9. health_metrics
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS health_metrics (
        id TEXT PRIMARY KEY,
        member_id TEXT NOT NULL,
        metric_type TEXT NOT NULL,
        value TEXT NOT NULL,
        unit TEXT,
        recorded_at TEXT,
        created_at TEXT DEFAULT (datetime('now'))
    );
    """)

    # 10. drug_interaction_checks
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS drug_interaction_checks (
        id TEXT PRIMARY KEY,
        family_member_id TEXT NOT NULL,
        medicines_checked TEXT,
        interactions_found TEXT,
        risk_level TEXT,
        created_at TEXT DEFAULT (datetime('now'))
    );
    """)

    # 11. timeline_events
    cursor.execute("""
    CREATE TABLE IF NOT EXISTS timeline_events (
        id TEXT PRIMARY KEY,
        user_id TEXT NOT NULL,
        member_id TEXT NOT NULL,
        event_type TEXT NOT NULL,
        title TEXT NOT NULL,
        description TEXT,
        event_date TEXT,
        created_at TEXT DEFAULT (datetime('now'))
    );
    """)

    # Seed default user profile if not present
    default_uid = "usr_2e68c3d3-4000-8000-000000000000"
    cursor.execute("SELECT id FROM users WHERE id = ?", (default_uid,))
    if not cursor.fetchone():
        cursor.execute(
            "INSERT INTO users (id, name, phone_number, email) VALUES (?, ?, ?, ?)",
            (default_uid, "Rohan Pandey", "pandeyrohan130@gmail.com", "pandeyrohan130@gmail.com")
        )

    conn.commit()
    conn.close()

init_db()
