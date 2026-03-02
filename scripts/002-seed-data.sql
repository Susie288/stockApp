-- Seed demo users
INSERT INTO users (id, name, email) VALUES
  ('a1b2c3d4-e5f6-7890-abcd-ef1234567890', 'Alex Demo', 'alex@demo.com'),
  ('b2c3d4e5-f6a7-8901-bcde-f12345678901', 'Jordan Demo', 'jordan@demo.com')
ON CONFLICT (email) DO NOTHING;

-- Seed limited-stock products
INSERT INTO products (id, name, description, image_url, stock, price) VALUES
  (
    '11111111-1111-1111-1111-111111111111',
    'PHANTOM ECLIPSE Sneakers',
    'Ultra-limited drop. Triple-black knit upper with reactive sole technology. Only 50 pairs worldwide.',
    '/images/sneakers.jpg',
    50,
    249.99
  ),
  (
    '22222222-2222-2222-2222-222222222222',
    'VOID HOODIE',
    'Heavyweight 480gsm french terry. Embossed branding. Cut from a single bolt of midnight fabric.',
    '/images/hoodie.jpg',
    25,
    189.99
  ),
  (
    '33333333-3333-3333-3333-333333333333',
    'SIGNAL WATCH Limited Ed.',
    'Titanium case. Sapphire crystal. Swiss automatic movement. Numbered edition of 15.',
    '/images/watch.jpg',
    15,
    899.99
  )
ON CONFLICT DO NOTHING;
