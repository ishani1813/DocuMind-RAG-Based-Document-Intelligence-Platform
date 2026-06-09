-- DocuMind PostgreSQL Initialization
-- This runs once when the container is first created

-- Enable useful extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";      -- trigram similarity for text search
CREATE EXTENSION IF NOT EXISTS "unaccent";      -- accent-insensitive search

-- Set timezone
SET timezone = 'UTC';

-- Performance settings hint (also set in postgresql.conf for production)
-- Alembic / SQLAlchemy will create the actual tables on app startup.

-- Grant privileges to the app user
GRANT ALL PRIVILEGES ON DATABASE documind TO documind;

-- Create a read-only reporting role (optional — useful for analytics)
DO $$
BEGIN
    IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'documind_readonly') THEN
        CREATE ROLE documind_readonly;
        GRANT CONNECT ON DATABASE documind TO documind_readonly;
        GRANT USAGE ON SCHEMA public TO documind_readonly;
        ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT ON TABLES TO documind_readonly;
    END IF;
END$$;
