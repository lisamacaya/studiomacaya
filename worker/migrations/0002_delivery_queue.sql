ALTER TABLE inquiries ADD COLUMN next_attempt INTEGER NOT NULL DEFAULT 0;
CREATE INDEX inquiries_due ON inquiries(next_attempt) WHERE status != 'sent';
