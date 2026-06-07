-- ============================================
-- TICKETMU DATABASE SCHEMA
-- Platform Pembelian Tiket Acara
-- ============================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- TABEL: users
-- Menyimpan data pembeli tiket
-- ============================================
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password TEXT NOT NULL,
    phone VARCHAR(20),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TABEL: events
-- Menyimpan data acara/event
-- ============================================
CREATE TABLE events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    category VARCHAR(50) NOT NULL,
    event_date TIMESTAMP WITH TIME ZONE NOT NULL,
    location VARCHAR(255) NOT NULL,
    description TEXT,
    image_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TABEL: tickets
-- Menyimpan jenis tiket per event
-- ============================================
CREATE TABLE tickets (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    event_id UUID REFERENCES events(id) ON DELETE CASCADE,
    ticket_type VARCHAR(100) NOT NULL,
    price NUMERIC(12, 2) NOT NULL,
    quota INTEGER NOT NULL CHECK (quota >= 0),
    available INTEGER NOT NULL CHECK (available >= 0),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TABEL: orders
-- Menyimpan header pesanan
-- ============================================
CREATE TABLE orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    order_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    total_amount NUMERIC(12, 2) NOT NULL,
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'cancelled')),
    payment_method VARCHAR(50),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TABEL: order_details
-- Menyimpan detail tiket yang dipesan
-- ============================================
CREATE TABLE order_details (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
    ticket_id UUID REFERENCES tickets(id) ON DELETE CASCADE,
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    price NUMERIC(12, 2) NOT NULL,
    subtotal NUMERIC(12, 2) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TABEL: cancellations
-- Menyimpan pengajuan pembatalan order
-- ============================================
CREATE TABLE cancellations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_id UUID UNIQUE REFERENCES orders(id) ON DELETE CASCADE,
    reason TEXT NOT NULL,
    requested_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    approval_status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (approval_status IN ('pending', 'approved', 'rejected')),
    refund_percentage NUMERIC(5, 2) NOT NULL CHECK (refund_percentage >= 0 AND refund_percentage <= 100),
    estimated_refund_amount NUMERIC(12, 2) NOT NULL CHECK (estimated_refund_amount >= 0),
    approved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TABEL: refunds
-- Menyimpan proses refund per cancellation
-- ============================================
CREATE TABLE refunds (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    cancellation_id UUID UNIQUE REFERENCES cancellations(id) ON DELETE CASCADE,
    refund_method VARCHAR(50) NOT NULL,
    refund_amount NUMERIC(12, 2) NOT NULL CHECK (refund_amount >= 0),
    refund_status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (refund_status IN ('pending', 'processed', 'failed')),
    processed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- INDEXES untuk performa query
-- ============================================
CREATE INDEX idx_tickets_event_id ON tickets(event_id);
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_order_details_order_id ON order_details(order_id);
CREATE INDEX idx_order_details_ticket_id ON order_details(ticket_id);
CREATE INDEX idx_cancellations_order_id ON cancellations(order_id);
CREATE INDEX idx_cancellations_status ON cancellations(approval_status);
CREATE INDEX idx_refunds_cancellation_id ON refunds(cancellation_id);
CREATE INDEX idx_refunds_status ON refunds(refund_status);
CREATE INDEX idx_events_category ON events(category);
CREATE INDEX idx_events_date ON events(event_date);

-- ============================================
-- FUNCTION: Decrease ticket stock
-- Mengurangi stok tiket saat order
-- ============================================
CREATE OR REPLACE FUNCTION decrease_ticket_stock(
    p_ticket_id UUID,
    p_quantity INTEGER
) RETURNS VOID AS $$
BEGIN
    UPDATE tickets
    SET available = available - p_quantity
    WHERE id = p_ticket_id
    AND available >= p_quantity;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Insufficient ticket stock';
    END IF;
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- SAMPLE DATA untuk testing
-- ============================================

-- Insert sample events
INSERT INTO events (name, category, event_date, location, description, image_url) VALUES
('Konser Sheila On 7 Tour 2026', 'konser', '2026-08-15 19:00:00+07', 'Gelora Bung Karno, Jakarta', 'Konser reuni Sheila On 7 dengan hits terbaik mereka', 'https://images.unsplash.com/photo-1540039155733-5bb30b53aa14?w=800'),
('Java Jazz Festival 2026', 'festival', '2026-09-20 17:00:00+07', 'JIExpo Kemayoran, Jakarta', 'Festival musik jazz internasional terbesar di Indonesia', 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800'),
('Indonesia Tech Expo 2026', 'pameran', '2026-10-10 09:00:00+07', 'ICE BSD, Tangerang', 'Pameran teknologi dan inovasi terkini', 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800'),
('Final Piala Presiden 2026', 'olahraga', '2026-11-25 15:00:00+07', 'Stadion Utama GBK, Jakarta', 'Pertandingan final Piala Presiden', 'https://images.unsplash.com/photo-1459865264687-595d652de67e?w=800');

-- Insert tickets untuk setiap event
-- Event 1: Konser Sheila On 7
INSERT INTO tickets (event_id, ticket_type, price, quota, available)
SELECT id, 'VIP', 750000, 100, 100 FROM events WHERE name LIKE 'Konser Sheila%'
UNION ALL
SELECT id, 'Regular', 500000, 500, 500 FROM events WHERE name LIKE 'Konser Sheila%'
UNION ALL
SELECT id, 'Early Bird', 350000, 200, 200 FROM events WHERE name LIKE 'Konser Sheila%';

-- Event 2: Java Jazz Festival
INSERT INTO tickets (event_id, ticket_type, price, quota, available)
SELECT id, 'Festival Pass 3 Hari', 1500000, 300, 300 FROM events WHERE name LIKE 'Java Jazz%'
UNION ALL
SELECT id, 'Single Day', 600000, 1000, 1000 FROM events WHERE name LIKE 'Java Jazz%';

-- Event 3: Tech Expo
INSERT INTO tickets (event_id, ticket_type, price, quota, available)
SELECT id, 'Premium Access', 300000, 200, 200 FROM events WHERE name LIKE 'Indonesia Tech%'
UNION ALL
SELECT id, 'Regular Access', 150000, 1000, 1000 FROM events WHERE name LIKE 'Indonesia Tech%';

-- Event 4: Piala Presiden
INSERT INTO tickets (event_id, ticket_type, price, quota, available)
SELECT id, 'Tribune VIP', 500000, 150, 150 FROM events WHERE name LIKE 'Final Piala%'
UNION ALL
SELECT id, 'Tribune 1', 250000, 500, 500 FROM events WHERE name LIKE 'Final Piala%'
UNION ALL
SELECT id, 'Tribune 2', 150000, 1000, 1000 FROM events WHERE name LIKE 'Final Piala%';
