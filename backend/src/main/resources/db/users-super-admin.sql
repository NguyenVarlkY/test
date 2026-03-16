-- Admin tổng (super admin): xem mọi request và pending. Admin phòng: chỉ phòng mình.
ALTER TABLE users ADD COLUMN IF NOT EXISTS super_admin BOOLEAN DEFAULT FALSE;
