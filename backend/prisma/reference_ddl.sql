-- ============================================================
-- TTning 5-bo'limidagi original DDL (hujjatga so'zma-so'z mos)
-- ESLATMA: haqiqiy migratsiya uchun Prisma ishlatiladi
-- (`npx prisma migrate dev`), bu fayl faqat hujjatlashtirish
-- va solishtirish uchun saqlangan.
-- ============================================================

-- Filiallar
CREATE TABLE branches (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    radius_meters INT DEFAULT 50,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Xodimlar va Administratorlar
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    telegram_id BIGINT UNIQUE,
    telegram_username VARCHAR(100),
    invite_token VARCHAR(64) UNIQUE,
    full_name VARCHAR(100) NOT NULL,
    nickname VARCHAR(50),
    avatar_url VARCHAR(500),
    phone_number VARCHAR(20),
    role VARCHAR(20) NOT NULL DEFAULT 'EMPLOYEE', -- 'SUPER_ADMIN', 'ADMIN', 'EMPLOYEE'
    branch_id BIGINT REFERENCES branches(id) ON DELETE SET NULL,
    work_start_time TIME NOT NULL DEFAULT '09:00:00',
    work_end_time TIME NOT NULL DEFAULT '18:00:00',
    grace_period_minutes INT NOT NULL DEFAULT 10,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Davomat yozuvlari
CREATE TABLE attendances (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    branch_id BIGINT REFERENCES branches(id),
    attendance_date DATE NOT NULL,
    check_in_time TIMESTAMP WITH TIME ZONE,
    check_out_time TIMESTAMP WITH TIME ZONE,
    check_in_lat DECIMAL(10, 8),
    check_in_long DECIMAL(11, 8),
    selfie_url VARCHAR(500),
    status VARCHAR(20) NOT NULL DEFAULT 'ABSENT', -- 'ON_TIME','LATE','EARLY_LEAVE','ABSENT','ON_LEAVE'
    late_minutes INT NOT NULL DEFAULT 0,
    worked_minutes INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_user_attendance_date UNIQUE (user_id, attendance_date)
);

-- Ruxsat so'rovlari
CREATE TABLE leave_requests (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    request_type VARCHAR(30) NOT NULL, -- 'SICK', 'VACATION', 'PERSONAL'
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    reason TEXT,
    rejection_reason TEXT,
    document_url VARCHAR(500),
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING', -- 'PENDING', 'APPROVED', 'REJECTED'
    reviewed_by BIGINT REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
