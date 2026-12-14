-- Up Migration
CREATE TABLE exchange_rates (
    currency char(3) NOT NULL,
    rate_date date NOT NULL,
    rate_pln numeric(12,6) NOT NULL CHECK (rate_pln > 0),
    source text NOT NULL DEFAULT 'NBP-A',
    fetched_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (currency, rate_date)
);

CREATE TABLE expense_history(
    id bigserial PRIMARY KEY,
    expense_id uuid NOT NULL,
    changed_by uuid NOT NULL REFERENCES users(id),
    changed_at timestamptz NOT NULL DEFAULT now(),
    action text NOT NULL CHECK(action IN ('create', 'update', 'delete')),
    before_json jsonb,
    after_json jsonb
);

-- Down Migration
DROP TABLE expense_history;
DROP TABLE exchange_rates;