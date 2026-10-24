-- Where the learner left a session's workstation, so opening it again puts
-- them back there: { "sourceId": "src_…", "pages": { "src_…": 3 }, "threadId": "main" }.
-- Pages are 0-based. Null until the session is first opened.
alter table sessions add column place jsonb;
