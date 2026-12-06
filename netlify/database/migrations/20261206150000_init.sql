CREATE TABLE rooms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_name TEXT NOT NULL CHECK (char_length(team_name) BETWEEN 1 AND 80),
  facilitator_name TEXT NOT NULL CHECK (char_length(facilitator_name) BETWEEN 1 AND 40),
  period_kind TEXT NOT NULL CHECK (period_kind IN ('sprint', 'month', 'quarter', 'half', 'year', 'custom')),
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  phase TEXT NOT NULL DEFAULT 'collect' CHECK (phase IN ('collect', 'vote', 'reveal')),
  votes_per_person INTEGER NOT NULL DEFAULT 3 CHECK (votes_per_person BETWEEN 1 AND 10),
  admin_token TEXT NOT NULL UNIQUE,
  join_token TEXT NOT NULL UNIQUE,
  story_token TEXT NOT NULL UNIQUE,
  regenerate_used BOOLEAN NOT NULL DEFAULT FALSE,
  goals_accepted BOOLEAN NOT NULL DEFAULT FALSE,
  goals JSONB,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (period_end >= period_start)
);

CREATE TABLE participants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES rooms (id) ON DELETE CASCADE,
  display_name TEXT NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 40),
  participant_token TEXT NOT NULL UNIQUE,
  is_facilitator BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX participants_room_id_idx ON participants (room_id);

CREATE TABLE columns (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES rooms (id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 1 AND 40),
  position INTEGER NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX columns_room_id_idx ON columns (room_id, position);

CREATE TABLE notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES rooms (id) ON DELETE CASCADE,
  column_id UUID NOT NULL REFERENCES columns (id) ON DELETE CASCADE,
  body TEXT NOT NULL CHECK (char_length(body) BETWEEN 1 AND 500),
  anonymous BOOLEAN NOT NULL DEFAULT FALSE,
  author_id UUID REFERENCES participants (id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX notes_room_id_idx ON notes (room_id, created_at);
CREATE INDEX notes_column_id_idx ON notes (column_id);

CREATE TABLE votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES rooms (id) ON DELETE CASCADE,
  note_id UUID NOT NULL REFERENCES notes (id) ON DELETE CASCADE,
  participant_id UUID NOT NULL REFERENCES participants (id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX votes_room_participant_idx ON votes (room_id, participant_id);
CREATE INDEX votes_note_id_idx ON votes (note_id);

CREATE TABLE ai_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id UUID NOT NULL REFERENCES rooms (id) ON DELETE CASCADE,
  generation INTEGER NOT NULL CHECK (generation >= 1),
  source TEXT NOT NULL CHECK (source IN ('mock', 'live', 'fallback')),
  message TEXT,
  model TEXT,
  payload JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (room_id, generation)
);

CREATE TABLE ai_usage (
  id BIGSERIAL PRIMARY KEY,
  room_id UUID REFERENCES rooms (id) ON DELETE SET NULL,
  ip_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX ai_usage_created_idx ON ai_usage (created_at);
CREATE INDEX ai_usage_room_idx ON ai_usage (room_id, created_at);
CREATE INDEX ai_usage_ip_idx ON ai_usage (ip_hash, created_at);

CREATE TABLE write_events (
  id BIGSERIAL PRIMARY KEY,
  ip_hash TEXT NOT NULL,
  action TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX write_events_ip_idx ON write_events (ip_hash, action, created_at);
