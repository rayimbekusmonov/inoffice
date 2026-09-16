-- Migration 1: Add SUPER_ADMIN value to UserRole enum
-- IMPORTANT: This must be a separate migration from the UPDATE below.
-- In PostgreSQL, new enum values cannot be used in the same transaction they were added.
ALTER TYPE "UserRole" ADD VALUE IF NOT EXISTS 'SUPER_ADMIN' BEFORE 'ADMIN';
