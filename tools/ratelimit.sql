-- Tabelle für die Begrenzung von Login- und Newsletter-Versuchen (D1-Binding RATE_DB, siehe README).
-- id = HMAC aus Bereich und IP bzw. E-Mail, n = Zahl der Versuche, expires = Ablauf (Unix-Zeit in Sekunden)
CREATE TABLE IF NOT EXISTS rate_limits (
  id TEXT PRIMARY KEY,
  n INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS rate_limits_expires ON rate_limits (expires);
