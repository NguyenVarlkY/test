-- Chạy trên Neon: sửa lỗi "operator does not exist: smallint = character varying"
-- Chỉ ALTER khi cột còn smallint; nếu đã varchar thì bỏ qua (chạy nhiều lần an toàn).

DO $$
DECLARE
  step_typ text;
  req_typ text;
BEGIN
  SELECT data_type INTO step_typ FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name = 'approval_steps' AND column_name = 'status';
  IF step_typ = 'smallint' THEN
    EXECUTE 'ALTER TABLE approval_steps ALTER COLUMN status TYPE varchar(50) USING (
      CASE status::int WHEN 0 THEN ''PENDING'' WHEN 1 THEN ''APPROVED'' WHEN 2 THEN ''REJECTED'' WHEN 3 THEN ''SKIPPED'' ELSE ''PENDING'' END
    )';
    RAISE NOTICE 'approval_steps.status: smallint -> varchar(50)';
  END IF;

  SELECT data_type INTO req_typ FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name = 'requests' AND column_name = 'status';
  IF req_typ = 'smallint' THEN
    EXECUTE 'ALTER TABLE requests ALTER COLUMN status TYPE varchar(50) USING (
      CASE status::int WHEN 0 THEN ''DRAFT'' WHEN 1 THEN ''PENDING'' WHEN 2 THEN ''APPROVED'' WHEN 3 THEN ''REJECTED'' WHEN 4 THEN ''CANCELLED'' WHEN 5 THEN ''WITHDRAWN'' ELSE ''DRAFT'' END
    )';
    RAISE NOTICE 'requests.status: smallint -> varchar(50)';
  END IF;
END $$;
