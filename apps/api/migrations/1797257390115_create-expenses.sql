-- Up Migration
CREATE TABLE expenses (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id uuid NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    title text NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
    amount_minor bigint NOT NULL CHECK (amount_minor > 0),
    currency char(3) NOT null,
    fx_rate numeric(12, 6) NOT NULL DEFAULT 1 CHECK (fx_rate > 0),
    amount_base bigint NOT NULL check (amount_base > 0),
    paid_by uuid NOT NULL,
    spent_on date NOT NULL,
    split_type text NOT NULL CHECK (split_type IN ('equal', 'shares', 'exact', 'percent')),
    created_by uuid NOT NULL REFERENCES users(id),
    idempotency_key uuid,
    version integer NOT NULL DEFAULT 1,
    deleted_at timestamptz,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    
    FOREIGN KEY (group_id, paid_by) REFERENCES group_members (group_id, member_id),
    UNIQUE (group_id, idempotency_key)
);

CREATE INDEX expenses_group_date_idx ON expenses (group_id, spent_on DESC) WHERE deleted_at IS NULL;

CREATE TABLE expense_splits (
    expense_id uuid NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
    group_id uuid NOT NULL,
    member_id uuid NOT NULL,
    share_base bigint NOT NULL CHECK (share_base >= 0),
    weight numeric(10,4),
    PRIMARY KEY (expense_id, member_id),
    FOREIGN KEY (group_id, member_id) REFERENCES group_members(group_id, member_id)
);

CREATE TABLE settlements (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    group_id uuid NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    from_member uuid NOT NULL,
    to_member uuid NOT NULL,
    amount_base bigint NOT NULL CHECK (amount_base > 0),
    settled_on date NOT NULL,
    created_by uuid NOT NULL REFERENCES users(id),
    created_at timestamptz NOT NULL DEFAULT now(),

    CHECK (from_member <> to_member),
    FOREIGN KEY (group_id, from_member) REFERENCES group_members(group_id, member_id),
    FOREIGN KEY (group_id, to_member) REFERENCES group_members(group_id, member_id)
);

-- Down Migration
DROP TABLE settlements;
DROP TABLE expense_splits;
DROP TABLE expenses;