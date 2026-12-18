-- Run once as the development database administrator.
-- Refuse to reuse an existing role or schema. Set a login password separately.
CREATE ROLE learning_app LOGIN NOINHERIT NOSUPERUSER NOCREATEDB NOCREATEROLE NOBYPASSRLS;
GRANT learning_app TO CURRENT_USER;
CREATE SCHEMA learning_app AUTHORIZATION learning_app;
REVOKE ALL ON SCHEMA learning_app FROM PUBLIC;
DO $$
DECLARE api_role text;
BEGIN
  FOREACH api_role IN ARRAY ARRAY['anon','authenticated','service_role'] LOOP
    IF EXISTS (SELECT FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL ON SCHEMA learning_app FROM %I', api_role);
    END IF;
  END LOOP;
END $$;
