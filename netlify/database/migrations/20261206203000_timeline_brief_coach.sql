ALTER TABLE notes ADD COLUMN occurred_on DATE;

CREATE TABLE milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES rooms (id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 80),
  occurred_on DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX milestones_room_idx ON milestones (room_id, occurred_on);

CREATE TABLE note_placements (
  note_id UUID PRIMARY KEY REFERENCES notes (id) ON DELETE CASCADE,
  room_id UUID NOT NULL REFERENCES rooms (id) ON DELETE CASCADE,
  bucket_key TEXT NOT NULL,
  origin TEXT NOT NULL CHECK (origin IN ('author', 'ai', 'facilitator'))
);

CREATE TABLE timeline_segments (
  room_id UUID NOT NULL REFERENCES rooms (id) ON DELETE CASCADE,
  bucket_key TEXT NOT NULL,
  summary TEXT NOT NULL,
  PRIMARY KEY (room_id, bucket_key)
);

CREATE TABLE leadership_briefs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL UNIQUE REFERENCES rooms (id) ON DELETE CASCADE,
  brief_token TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  evidence JSONB NOT NULL,
  impact TEXT NOT NULL,
  already_tried TEXT NOT NULL,
  ask TEXT NOT NULL,
  reply_by DATE,
  workaround TEXT,
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'answered', 'declined', 'no_reply')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Harbor & Co. demo: dates, milestones, a leadership brief, and goal-coach fields.
UPDATE notes SET occurred_on = '2026-03-15' WHERE id = 'a11ce000-0000-4000-8000-000000000031';
UPDATE notes SET occurred_on = '2026-06-02' WHERE id = 'a11ce000-0000-4000-8000-000000000032';
UPDATE notes SET occurred_on = '2026-12-01' WHERE id = 'a11ce000-0000-4000-8000-000000000033';
UPDATE notes SET occurred_on = '2026-08-20' WHERE id = 'a11ce000-0000-4000-8000-000000000034';
UPDATE notes SET occurred_on = '2026-09-11' WHERE id = 'a11ce000-0000-4000-8000-000000000035';
UPDATE notes SET occurred_on = '2026-04-08' WHERE id = 'a11ce000-0000-4000-8000-000000000036';
UPDATE notes SET occurred_on = '2026-07-16' WHERE id = 'a11ce000-0000-4000-8000-000000000037';
UPDATE notes SET occurred_on = '2026-03-04' WHERE id = 'a11ce000-0000-4000-8000-000000000039';
UPDATE notes SET occurred_on = '2026-10-21' WHERE id = 'a11ce000-0000-4000-8000-000000000040';
UPDATE notes SET occurred_on = '2026-11-03' WHERE id = 'a11ce000-0000-4000-8000-000000000041';
UPDATE notes SET occurred_on = '2026-10-14' WHERE id = 'a11ce000-0000-4000-8000-000000000042';
UPDATE notes SET occurred_on = '2026-02-10' WHERE id = 'a11ce000-0000-4000-8000-000000000043';
UPDATE notes SET occurred_on = '2026-11-18' WHERE id = 'a11ce000-0000-4000-8000-000000000044';

INSERT INTO note_placements (note_id, room_id, bucket_key, origin) VALUES
  ('a11ce000-0000-4000-8000-000000000038', 'a11ce000-0000-4000-8000-000000000001', '2026-05', 'ai');

INSERT INTO milestones (id, room_id, title, occurred_on) VALUES
  ('a11ce000-0000-4000-8000-000000000201', 'a11ce000-0000-4000-8000-000000000001', 'Launched the billing rewrite', '2026-03-18'),
  ('a11ce000-0000-4000-8000-000000000202', 'a11ce000-0000-4000-8000-000000000001', 'October outage', '2026-10-12');

INSERT INTO timeline_segments (room_id, bucket_key, summary) VALUES
  ('a11ce000-0000-4000-8000-000000000001', '2026-02', 'Feb 2026: Sam''s onboarding doc started getting new hires shipping in week two.'),
  ('a11ce000-0000-4000-8000-000000000001', '2026-03', 'Mar 2026: Launched the billing rewrite. Support tickets dropped by a third.'),
  ('a11ce000-0000-4000-8000-000000000001', '2026-04', 'Apr 2026: Specs were still arriving after the build had started.'),
  ('a11ce000-0000-4000-8000-000000000001', '2026-05', 'May 2026: Too many tools, and none of them the source of truth.'),
  ('a11ce000-0000-4000-8000-000000000001', '2026-06', 'Jun 2026: The weekly status meeting ended, and nobody missed it.'),
  ('a11ce000-0000-4000-8000-000000000001', '2026-07', 'Jul 2026: The data pipeline still had no owner after Alex left.'),
  ('a11ce000-0000-4000-8000-000000000001', '2026-08', 'Aug 2026: The design system showed up on the marketing site.'),
  ('a11ce000-0000-4000-8000-000000000001', '2026-09', 'Sep 2026: Release Fridays kept burning the on-call rotation.'),
  ('a11ce000-0000-4000-8000-000000000001', '2026-10', 'Oct 2026: October outage. Priya wrote the timeline everyone trusted.'),
  ('a11ce000-0000-4000-8000-000000000001', '2026-11', 'Nov 2026: People asked for help earlier, and support started tagging themes.'),
  ('a11ce000-0000-4000-8000-000000000001', '2026-12', 'Dec 2026: Retention closed at its highest quarter.');

INSERT INTO leadership_briefs (
  id, room_id, brief_token, title, evidence, impact, already_tried, ask, reply_by, workaround, status
) VALUES (
  'a11ce000-0000-4000-8000-000000000301',
  'a11ce000-0000-4000-8000-000000000001',
  'demo-brief-harbor2026',
  'Decision needed: Where it hurt',
  $evidence$[
    "Release Fridays kept burning the on-call rotation.",
    "I still don't know who owns the data pipeline after Alex left.",
    "Too many tools, none of them the source of truth."
  ]$evidence$::jsonb,
  'Harbor & Co. can keep shipping, but release Fridays and an ownerless pipeline sit outside the team. Goals written in the retro will not stick until someone above the team decides.',
  'The team already stopped pretending the weekly status meeting helped, wrote decisions into tickets, and paired on the billing migration. The release calendar and the pipeline owner did not move.',
  'Please name an owner for the data pipeline and end Friday production deploys. Tell Harbor & Co. what will be true in Q1 2027.',
  '2026-12-20',
  'Until that decision lands, the team can publish one temporary owner and refuse new Friday deploys unless the on-call lead agrees.',
  'draft'
);

UPDATE rooms SET goals = $goals$[
  {
    "title": "End release Fridays",
    "detail": "Stop shipping production changes on Friday. The board named this as the thing that burned the on-call rotation.",
    "ownerPlaceholder": "On-call lead",
    "metric": "Zero Friday production deploys in Q1 2027",
    "clarity": "clear",
    "rewriteChoice": "accepted",
    "original": {
      "title": "Release Fridays kept burning the on-call rotation and we should probably do something about that soon",
      "detail": "The board named this as the thing that burned the on-call rotation.",
      "metric": "Fewer bad Fridays"
    },
    "experiment": {
      "action": "End release Fridays",
      "successSignal": "We'll know it worked when a Friday production deploy is rare enough that on-call stops planning for it.",
      "checkDate": "2027-01-16"
    }
  },
  {
    "title": "Put the decision in the ticket first",
    "detail": "Specs arrived after work had started. Write the decision down before the build, the habit the team said saved two rewrites.",
    "ownerPlaceholder": "Product lead",
    "metric": "Every epic links a written decision before engineering starts",
    "clarity": "clear",
    "rewriteChoice": "pending",
    "experiment": null
  },
  {
    "title": "Someone should probably figure out the data pipeline ownership situation at some point",
    "detail": "The pipeline has been ownerless since Alex left. Publish a primary and a backup.",
    "ownerPlaceholder": "Engineering manager",
    "metric": "Soon",
    "clarity": "vague",
    "rewriteChoice": "pending",
    "experiment": {
      "action": "Name one pipeline owner and one backup",
      "successSignal": "We'll know it worked when a new incident names the owner without asking who Alex was.",
      "checkDate": "2027-01-27"
    }
  }
]$goals$::jsonb
WHERE id = 'a11ce000-0000-4000-8000-000000000001';
