CREATE TABLE IF NOT EXISTS consent_records (
 consent_id TEXT NOT NULL, policy_version INTEGER NOT NULL,
 client_timestamp INTEGER NOT NULL, received_at INTEGER NOT NULL,
 preferences INTEGER NOT NULL CHECK(preferences IN(0,1)),
 analytics INTEGER NOT NULL CHECK(analytics IN(0,1)),
 marketing INTEGER NOT NULL CHECK(marketing IN(0,1)),
 PRIMARY KEY(consent_id,policy_version,client_timestamp)
);
CREATE INDEX IF NOT EXISTS consent_received ON consent_records(received_at);
-- Suggested retention (review with privacy owner): scheduled job deletes records older than 12 months.
