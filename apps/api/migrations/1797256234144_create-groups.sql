-- Up Migration
CREATE TABLE groups(
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    name text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
    base_currency char(3) NOT NULL DEFAULT 'PLN',
    created_by uuid NOT NULL REFERENCES users(id),
    created_at timestamptz NOT NULL DEFAULT now(),
    archived_at timestamptz
);

CREATE TABLE group_members(
    group_id uuid NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    member_id uuid NOT NULL,
    user_id uuid REFERENCES users(id),
    display_name text NOT NULL,
    role text NOT NULL CHECK(role IN ('owner', 'member')),
    joined_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (group_id, member_id)
);

CREATE TABLE invites(
    token_hash text PRIMARY KEY,
    group_id uuid NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL,
    used_at timestamptz
);
-- Down Migration
DROP TABLE invites;
DROP TABLE group_members;
DROP TABLE groups;