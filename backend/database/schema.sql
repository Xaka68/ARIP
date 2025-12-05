
-- ======================================================
-- 1. USERS (students, administrators, professors)
-- ======================================================
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK (role IN ('student', 'administrator', 'professor')),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ======================================================
-- 2. APPLICATIONS
-- ======================================================
CREATE TABLE applications (
    id SERIAL PRIMARY KEY,
    student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'draft'
        CHECK (status IN ('draft', 'submitted', 'under_review', 'completed')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ======================================================
-- 3. TUM MODULES (basic info)
-- ======================================================
CREATE TABLE tum_modules (
    module_id VARCHAR(50) PRIMARY KEY,
    title_en TEXT,
    title_de TEXT,
    credits NUMERIC,
    level TEXT,
    language TEXT,
    total_hours INT,
    module_area TEXT,
    responsible_for_module TEXT
);

-- ======================================================
-- 4. TUM MODULE DETAILS (long text fields)
-- ======================================================
CREATE TABLE tum_module_details (
    module_id VARCHAR(50) PRIMARY KEY REFERENCES tum_modules(module_id) ON DELETE CASCADE,
    description_of_examination_method TEXT,
    repeat_examination TEXT,
    prerequisites TEXT,
    content TEXT,
    intended_learning_outcomes TEXT,
    teaching_and_learning_methods TEXT,
    media TEXT,
    reading_list TEXT,
    courses TEXT
);

-- ======================================================
-- 5. PROFESSORS TEACHING MODULES (access control)
-- ======================================================
CREATE TABLE professor_modules (
    id SERIAL PRIMARY KEY,
    professor_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    tum_module_id VARCHAR(50) NOT NULL REFERENCES tum_modules(module_id) ON DELETE CASCADE
);

-- ======================================================
-- 6. EXTERNAL MODULES (from old university)
-- ======================================================
CREATE TABLE external_modules (
    id SERIAL PRIMARY KEY,
    application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    old_university TEXT,
    module_code TEXT,
    module_name TEXT NOT NULL,
    grade TEXT,
    extracted_description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ======================================================
-- 7. MODULE MAPPINGS (AI → admin → professor workflow)
-- ======================================================
CREATE TABLE module_mappings (
    id SERIAL PRIMARY KEY,
    external_module_id INTEGER NOT NULL REFERENCES external_modules(id) ON DELETE CASCADE,
    tum_module_id VARCHAR(50) NOT NULL REFERENCES tum_modules(module_id) ON DELETE CASCADE,

    -- AI suggestions
    ai_similarity_score NUMERIC,
    ai_summary TEXT,

    -- Administrator first review
    admin_review TEXT DEFAULT 'pending'
        CHECK (admin_review IN ('pending', 'rejected', 'forwarded_to_professor')),
    reviewer_comment TEXT,

    -- Professor final decision
    professor_decision TEXT DEFAULT 'pending'
        CHECK (professor_decision IN ('pending', 'accepted', 'rejected')),
    professor_comment TEXT,

    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- ======================================================
-- 8. DOCUMENTS (PDF, syllabus text extraction)
-- ======================================================
CREATE TABLE documents (
    id SERIAL PRIMARY KEY,
    external_module_id INTEGER REFERENCES external_modules(id) ON DELETE CASCADE,
    file_path TEXT NOT NULL,
    extracted_text TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ======================================================
-- 9. REVIEW NOTES (student ↔ admin ↔ professor)
-- ======================================================
CREATE TABLE review_notes (
    id SERIAL PRIMARY KEY,
    application_id INTEGER NOT NULL REFERENCES applications(id) ON DELETE CASCADE,
    sender_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    receiver_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    note TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
