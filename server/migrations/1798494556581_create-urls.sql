-- Up Migration
CREATE TABLE urls (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  short_url text NOT NULL UNIQUE,
  long_url text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz
);

-- Down Migration
DROP TABLE urls;
