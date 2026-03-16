-- Workflow template step: optional department per step
-- - Make approver_email nullable (để dùng auto theo phòng ban)
-- - Add department_id FK so each step can auto-route to a department.
-- Safe to re-run.

DO $$
BEGIN
  -- 1) Cho phép approver_email NULL nếu đang NOT NULL
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'workflow_template_steps'
      AND column_name = 'approver_email'
      AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE workflow_template_steps
      ALTER COLUMN approver_email DROP NOT NULL;
  END IF;

  -- 2) Thêm department_id nếu chưa có
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'workflow_template_steps'
      AND column_name = 'department_id'
  ) THEN
    ALTER TABLE workflow_template_steps
      ADD COLUMN department_id UUID NULL;

    ALTER TABLE workflow_template_steps
      ADD CONSTRAINT fk_wf_step_department
      FOREIGN KEY (department_id) REFERENCES departments(id);
  END IF;
END $$;


