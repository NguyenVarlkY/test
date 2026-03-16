-- Run this ONCE on existing PostgreSQL DB if approval_steps.status or requests.status
-- are smallint (causing "operator does not exist: smallint = character varying").
-- StepStatus ordinal: 0=PENDING, 1=APPROVED, 2=REJECTED, 3=SKIPPED
-- RequestStatus ordinal: 0=DRAFT, 1=PENDING, 2=APPROVED, 3=REJECTED, 4=CANCELLED, 5=WITHDRAWN

-- approval_steps.status
ALTER TABLE approval_steps
  ALTER COLUMN status TYPE varchar(50)
  USING (
    CASE status::int
      WHEN 0 THEN 'PENDING'
      WHEN 1 THEN 'APPROVED'
      WHEN 2 THEN 'REJECTED'
      WHEN 3 THEN 'SKIPPED'
      ELSE 'PENDING'
    END
  );

-- requests.status
ALTER TABLE requests
  ALTER COLUMN status TYPE varchar(50)
  USING (
    CASE status::int
      WHEN 0 THEN 'DRAFT'
      WHEN 1 THEN 'PENDING'
      WHEN 2 THEN 'APPROVED'
      WHEN 3 THEN 'REJECTED'
      WHEN 4 THEN 'CANCELLED'
      WHEN 5 THEN 'WITHDRAWN'
      ELSE 'DRAFT'
    END
  );
