BEGIN;

CREATE TYPE invoice_status AS ENUM ('pending', 'processing', 'completed', 'failed');
CREATE TYPE invoice_request_status AS ENUM ('pending', 'queued', 'processing', 'completed', 'failed');

CREATE TABLE companies (
    id BIGSERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    address TEXT NOT NULL,
    tax_id TEXT NULL
);

CREATE TABLE clients (
    id BIGSERIAL PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    company_id BIGINT NULL REFERENCES companies(id) ON UPDATE CASCADE ON DELETE SET NULL
);

CREATE TABLE invoices (
    id BIGSERIAL PRIMARY KEY,
    client_id BIGINT NOT NULL REFERENCES clients(id) ON UPDATE CASCADE ON DELETE RESTRICT,
    invoice_number TEXT NOT NULL UNIQUE,
    issued_date DATE NOT NULL,
    total_amount NUMERIC(12, 2) NOT NULL CHECK (total_amount >= 0),
    status invoice_status NOT NULL DEFAULT 'pending',
    items JSONB NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE invoice_requests (
    id BIGSERIAL PRIMARY KEY,
    email TEXT NOT NULL,
    payload JSONB NOT NULL,
    status invoice_request_status NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_clients_company_id ON clients(company_id);
CREATE INDEX idx_invoices_client_id ON invoices(client_id);
CREATE INDEX idx_invoices_status ON invoices(status);
CREATE INDEX idx_invoice_requests_email ON invoice_requests(email);
CREATE INDEX idx_invoice_requests_status ON invoice_requests(status);

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_invoices_updated_at
BEFORE UPDATE ON invoices
FOR EACH ROW
EXECUTE FUNCTION set_updated_at();

COMMIT;
