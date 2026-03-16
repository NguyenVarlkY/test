-- User: department and job_title as FK to departments.id and job_titles.id
-- Run once. Safe to re-run: only alters if old columns exist.

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'department'
  ) THEN
    ALTER TABLE users ADD COLUMN IF NOT EXISTS department_id UUID REFERENCES departments(id);
    ALTER TABLE users ADD COLUMN IF NOT EXISTS job_title_id UUID REFERENCES job_titles(id);
    ALTER TABLE users DROP COLUMN IF EXISTS department;
    ALTER TABLE users DROP COLUMN IF EXISTS job_title;
  END IF;
END $$;
