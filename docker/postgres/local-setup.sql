-- Run as a Postgres superuser (e.g. psql -U postgres -f local-setup.sql)
CREATE USER ska WITH PASSWORD 'ska_dev_password';
CREATE DATABASE secure_ka OWNER ska;
\c secure_ka
CREATE EXTENSION IF NOT EXISTS vector;
GRANT ALL ON SCHEMA public TO ska;