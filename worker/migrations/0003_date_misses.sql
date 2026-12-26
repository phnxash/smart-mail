-- "This date is wrong / a date is missing" taps, counted per day. Only a number: no mail, no name, no email.
CREATE TABLE date_misses (
  day  TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('wrong', 'missing')),
  n    INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, kind)
) WITHOUT ROWID;
