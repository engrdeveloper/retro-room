-- Fictional Harbor & Co. year-in-review. Anonymous notes belong to Riley Quinn.
-- The API must never return Riley as their author.

INSERT INTO rooms (
  id, team_name, facilitator_name, period_kind, period_start, period_end, phase,
  votes_per_person, admin_token, join_token, story_token, regenerate_used,
  goals_accepted, is_demo, created_at, updated_at, goals
) VALUES (
  'a11ce000-0000-4000-8000-000000000001',
  'Harbor & Co.',
  'Maya Chen',
  'year',
  '2026-01-01',
  '2026-12-06',
  'reveal',
  5,
  'demo-admin-harbor2026',
  'demo-join-harbor2026',
  'demo-story-harbor2026',
  FALSE,
  FALSE,
  TRUE,
  '2026-12-06T15:00:00Z',
  '2026-12-06T15:00:00Z',
  $goals$[
    {
      "title": "End release Fridays",
      "detail": "Stop shipping production changes on Friday. The board named this as the thing that burned the on-call rotation.",
      "ownerPlaceholder": "On-call lead",
      "metric": "Zero Friday production deploys in Q1 2027"
    },
    {
      "title": "Put the decision in the ticket first",
      "detail": "Specs arrived after work had started. Write the decision down before the build, the habit the team said saved two rewrites.",
      "ownerPlaceholder": "Product lead",
      "metric": "Every epic links a written decision before engineering starts"
    },
    {
      "title": "Name an owner for the data pipeline",
      "detail": "The pipeline has been ownerless since Alex left. Publish a primary and a backup.",
      "ownerPlaceholder": "Engineering manager",
      "metric": "Named owner and backup in the handbook by the end of January"
    }
  ]$goals$::jsonb
);

INSERT INTO participants (id, room_id, display_name, participant_token, is_facilitator, created_at) VALUES
  ('a11ce000-0000-4000-8000-000000000011', 'a11ce000-0000-4000-8000-000000000001', 'Maya Chen', 'demo-participant-maya', TRUE, '2026-12-06T15:00:00Z'),
  ('a11ce000-0000-4000-8000-000000000012', 'a11ce000-0000-4000-8000-000000000001', 'Jules Okonkwo', 'demo-participant-jules', FALSE, '2026-12-06T15:01:00Z'),
  ('a11ce000-0000-4000-8000-000000000013', 'a11ce000-0000-4000-8000-000000000001', 'Priya Shah', 'demo-participant-priya', FALSE, '2026-12-06T15:02:00Z'),
  ('a11ce000-0000-4000-8000-000000000014', 'a11ce000-0000-4000-8000-000000000001', 'Sam Alvarez', 'demo-participant-sam', FALSE, '2026-12-06T15:03:00Z'),
  ('a11ce000-0000-4000-8000-000000000015', 'a11ce000-0000-4000-8000-000000000001', 'Riley Quinn', 'demo-participant-riley', FALSE, '2026-12-06T15:04:00Z');

INSERT INTO columns (id, room_id, title, position) VALUES
  ('a11ce000-0000-4000-8000-000000000021', 'a11ce000-0000-4000-8000-000000000001', 'Wins', 0),
  ('a11ce000-0000-4000-8000-000000000022', 'a11ce000-0000-4000-8000-000000000001', 'Pain points', 1),
  ('a11ce000-0000-4000-8000-000000000023', 'a11ce000-0000-4000-8000-000000000001', 'What I learned', 2),
  ('a11ce000-0000-4000-8000-000000000024', 'a11ce000-0000-4000-8000-000000000001', 'Shout-outs', 3);

INSERT INTO notes (id, room_id, column_id, body, anonymous, author_id, created_at) VALUES
  ('a11ce000-0000-4000-8000-000000000031', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000021', 'Shipped the billing rewrite in March and support tickets dropped by a third.', FALSE, 'a11ce000-0000-4000-8000-000000000011', '2026-12-06T16:00:00Z'),
  ('a11ce000-0000-4000-8000-000000000032', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000021', 'We finally killed the weekly status meeting and nobody missed it.', FALSE, 'a11ce000-0000-4000-8000-000000000012', '2026-12-06T16:01:00Z'),
  ('a11ce000-0000-4000-8000-000000000033', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000021', 'Closed the year with our highest retention quarter.', FALSE, 'a11ce000-0000-4000-8000-000000000013', '2026-12-06T16:02:00Z'),
  ('a11ce000-0000-4000-8000-000000000034', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000021', 'The design system actually got adopted by the marketing site.', TRUE, 'a11ce000-0000-4000-8000-000000000015', '2026-12-06T16:03:00Z'),
  ('a11ce000-0000-4000-8000-000000000035', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000022', 'Release Fridays kept burning the on-call rotation.', FALSE, 'a11ce000-0000-4000-8000-000000000014', '2026-12-06T16:04:00Z'),
  ('a11ce000-0000-4000-8000-000000000036', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000022', 'Specs arrived after the build had started, again.', FALSE, 'a11ce000-0000-4000-8000-000000000012', '2026-12-06T16:05:00Z'),
  ('a11ce000-0000-4000-8000-000000000037', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000022', 'I still don''t know who owns the data pipeline after Alex left.', TRUE, 'a11ce000-0000-4000-8000-000000000015', '2026-12-06T16:06:00Z'),
  ('a11ce000-0000-4000-8000-000000000038', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000022', 'Too many tools, none of them the source of truth.', FALSE, 'a11ce000-0000-4000-8000-000000000013', '2026-12-06T16:07:00Z'),
  ('a11ce000-0000-4000-8000-000000000039', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000023', 'Writing the decision down in the ticket saved us two rewrites.', FALSE, 'a11ce000-0000-4000-8000-000000000011', '2026-12-06T16:08:00Z'),
  ('a11ce000-0000-4000-8000-000000000040', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000023', 'Pairing on the gnarly migration was faster than reviewing it cold.', FALSE, 'a11ce000-0000-4000-8000-000000000014', '2026-12-06T16:09:00Z'),
  ('a11ce000-0000-4000-8000-000000000041', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000023', 'I learned I need to ask for help before the week is on fire.', TRUE, 'a11ce000-0000-4000-8000-000000000015', '2026-12-06T16:10:00Z'),
  ('a11ce000-0000-4000-8000-000000000042', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000024', 'Shout-out to Priya for staying calm in the October outage and writing the timeline everyone trusted.', FALSE, 'a11ce000-0000-4000-8000-000000000012', '2026-12-06T16:11:00Z'),
  ('a11ce000-0000-4000-8000-000000000043', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000024', 'Sam''s onboarding doc is the reason new hires ship in week two.', FALSE, 'a11ce000-0000-4000-8000-000000000011', '2026-12-06T16:12:00Z'),
  ('a11ce000-0000-4000-8000-000000000044', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000024', 'Thanks to the support crew for tagging themes instead of just forwarding pain.', FALSE, 'a11ce000-0000-4000-8000-000000000013', '2026-12-06T16:13:00Z');

INSERT INTO votes (id, room_id, note_id, participant_id) VALUES
  ('a11ce000-0000-4000-8000-000000000101', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000042', 'a11ce000-0000-4000-8000-000000000011'),
  ('a11ce000-0000-4000-8000-000000000102', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000042', 'a11ce000-0000-4000-8000-000000000011'),
  ('a11ce000-0000-4000-8000-000000000103', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000035', 'a11ce000-0000-4000-8000-000000000011'),
  ('a11ce000-0000-4000-8000-000000000104', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000031', 'a11ce000-0000-4000-8000-000000000011'),
  ('a11ce000-0000-4000-8000-000000000105', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000043', 'a11ce000-0000-4000-8000-000000000011'),
  ('a11ce000-0000-4000-8000-000000000106', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000042', 'a11ce000-0000-4000-8000-000000000012'),
  ('a11ce000-0000-4000-8000-000000000107', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000035', 'a11ce000-0000-4000-8000-000000000012'),
  ('a11ce000-0000-4000-8000-000000000108', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000035', 'a11ce000-0000-4000-8000-000000000012'),
  ('a11ce000-0000-4000-8000-000000000109', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000036', 'a11ce000-0000-4000-8000-000000000012'),
  ('a11ce000-0000-4000-8000-000000000110', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000036', 'a11ce000-0000-4000-8000-000000000012'),
  ('a11ce000-0000-4000-8000-000000000111', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000042', 'a11ce000-0000-4000-8000-000000000013'),
  ('a11ce000-0000-4000-8000-000000000112', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000043', 'a11ce000-0000-4000-8000-000000000013'),
  ('a11ce000-0000-4000-8000-000000000113', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000037', 'a11ce000-0000-4000-8000-000000000013'),
  ('a11ce000-0000-4000-8000-000000000114', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000037', 'a11ce000-0000-4000-8000-000000000013'),
  ('a11ce000-0000-4000-8000-000000000115', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000033', 'a11ce000-0000-4000-8000-000000000013'),
  ('a11ce000-0000-4000-8000-000000000116', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000042', 'a11ce000-0000-4000-8000-000000000014'),
  ('a11ce000-0000-4000-8000-000000000117', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000031', 'a11ce000-0000-4000-8000-000000000014'),
  ('a11ce000-0000-4000-8000-000000000118', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000036', 'a11ce000-0000-4000-8000-000000000014'),
  ('a11ce000-0000-4000-8000-000000000119', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000034', 'a11ce000-0000-4000-8000-000000000014'),
  ('a11ce000-0000-4000-8000-000000000120', 'a11ce000-0000-4000-8000-000000000001', 'a11ce000-0000-4000-8000-000000000039', 'a11ce000-0000-4000-8000-000000000014');

INSERT INTO ai_results (id, room_id, generation, source, message, model, payload) VALUES (
  'a11ce000-0000-4000-8000-000000000091',
  'a11ce000-0000-4000-8000-000000000001',
  1,
  'mock',
  NULL,
  NULL,
  $json${
    "themes": [
      {
        "name": "What went right",
        "summary": "The billing rewrite landed, the status meeting died, retention peaked, and the design system escaped onto the marketing site.",
        "count": 4,
        "noteIds": [
          "a11ce000-0000-4000-8000-000000000031",
          "a11ce000-0000-4000-8000-000000000032",
          "a11ce000-0000-4000-8000-000000000033",
          "a11ce000-0000-4000-8000-000000000034"
        ],
        "quotes": [
          "Shipped the billing rewrite in March and support tickets dropped by a third.",
          "Closed the year with our highest retention quarter."
        ]
      },
      {
        "name": "Where it hurt",
        "summary": "Release Fridays, late specs, a pile of tools, and a data pipeline with no owner.",
        "count": 4,
        "noteIds": [
          "a11ce000-0000-4000-8000-000000000035",
          "a11ce000-0000-4000-8000-000000000036",
          "a11ce000-0000-4000-8000-000000000037",
          "a11ce000-0000-4000-8000-000000000038"
        ],
        "quotes": [
          "Release Fridays kept burning the on-call rotation.",
          "Specs arrived after the build had started, again."
        ]
      },
      {
        "name": "What we learned",
        "summary": "Write the decision in the ticket, pair on the hard migration, and ask for help before the week is on fire.",
        "count": 3,
        "noteIds": [
          "a11ce000-0000-4000-8000-000000000039",
          "a11ce000-0000-4000-8000-000000000040",
          "a11ce000-0000-4000-8000-000000000041"
        ],
        "quotes": [
          "Writing the decision down in the ticket saved us two rewrites.",
          "Pairing on the gnarly migration was faster than reviewing it cold."
        ]
      },
      {
        "name": "People who made it",
        "summary": "Priya in the October outage, Sam's onboarding doc, and the support crew tagging themes.",
        "count": 3,
        "noteIds": [
          "a11ce000-0000-4000-8000-000000000042",
          "a11ce000-0000-4000-8000-000000000043",
          "a11ce000-0000-4000-8000-000000000044"
        ],
        "quotes": [
          "Shout-out to Priya for staying calm in the October outage and writing the timeline everyone trusted.",
          "Sam's onboarding doc is the reason new hires ship in week two."
        ]
      }
    ],
    "story": {
      "headline": "Harbor & Co. got sharper by telling the truth",
      "paragraphs": [
        "2026 was the year the billing rewrite landed and the weekly status meeting finally died. Retention closed at its highest quarter, and the design system escaped the product org and showed up on the marketing site.",
        "The friction was specific. Release Fridays kept burning the on-call rotation, specs arrived after the build had started, and the data pipeline still has no named owner. The lesson written on the board: a decision in the ticket saves a rewrite, and pairing on a migration beats reviewing it cold. One unsigned note asked for help before the week is on fire.",
        "The shout-outs had names. Jules thanked Priya for staying calm in the October outage and writing the timeline everyone trusted. Maya credited Sam's onboarding doc for getting new hires shipping in week two. Priya pointed at the support crew, who started tagging themes instead of only forwarding pain."
      ]
    },
    "highlights": [
      {
        "noteId": "a11ce000-0000-4000-8000-000000000042",
        "text": "Shout-out to Priya for staying calm in the October outage and writing the timeline everyone trusted.",
        "votes": 5,
        "why": "The room spent the most dots on Priya's calm in the October outage."
      },
      {
        "noteId": "a11ce000-0000-4000-8000-000000000035",
        "text": "Release Fridays kept burning the on-call rotation.",
        "votes": 3,
        "why": "Release Fridays was the pain the team was ready to stop."
      },
      {
        "noteId": "a11ce000-0000-4000-8000-000000000036",
        "text": "Specs arrived after the build had started, again.",
        "votes": 3,
        "why": "Late specs showed up again, and the dots said it is still unresolved."
      }
    ],
    "goals": [
      {
        "title": "End release Fridays",
        "detail": "Stop shipping production changes on Friday. The board named this as the thing that burned the on-call rotation.",
        "ownerPlaceholder": "On-call lead",
        "metric": "Zero Friday production deploys in Q1 2027"
      },
      {
        "title": "Put the decision in the ticket first",
        "detail": "Specs arrived after work had started. Write the decision down before the build, the habit the team said saved two rewrites.",
        "ownerPlaceholder": "Product lead",
        "metric": "Every epic links a written decision before engineering starts"
      },
      {
        "title": "Name an owner for the data pipeline",
        "detail": "The pipeline has been ownerless since Alex left. Publish a primary and a backup.",
        "ownerPlaceholder": "Engineering manager",
        "metric": "Named owner and backup in the handbook by the end of January"
      }
    ]
  }$json$::jsonb
);
