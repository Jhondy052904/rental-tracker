-- ==========================================
-- Seed Data: Items (3 Digicams, 3 Phones)
-- ==========================================
INSERT INTO items (name, brand, model, category, serial_number, daily_rate, deposit_amount, status, notes)
VALUES
  (
    'Canon PowerShot G7X Mark II',
    'Canon',
    'G7X Mark II',
    'digicam',
    'CN-G7XM2-001',
    35.00,
    150.00,
    'available',
    'Includes 2 batteries, charger, 64GB SD card, and wrist strap.'
  ),
  (
    'Sony ZV-1 Vlogging Camera',
    'Sony',
    'ZV-1',
    'digicam',
    'SN-ZV1-002',
    40.00,
    180.00,
    'available',
    'Includes windscreen, shooting grip, 2 batteries, and 128GB SD card.'
  ),
  (
    'Fujifilm X100V',
    'Fujifilm',
    'X100V',
    'digicam',
    'FJ-X100V-003',
    55.00,
    250.00,
    'available',
    'Silver body, includes UV filter, lens hood, battery, and 64GB SD card.'
  ),
  (
    'iPhone 15 Pro (256GB)',
    'Apple',
    'iPhone 15 Pro',
    'phone',
    'AP-15PRO-004',
    45.00,
    200.00,
    'available',
    'Natural Titanium, unlocked, includes MagSafe case and USB-C cable.'
  ),
  (
    'Samsung Galaxy S24 Ultra (512GB)',
    'Samsung',
    'Galaxy S24 Ultra',
    'phone',
    'SM-S24U-005',
    48.00,
    200.00,
    'available',
    'Titanium Gray, unlocked, includes S-Pen, protective case, and fast charger.'
  ),
  (
    'iPhone 13 (128GB)',
    'Apple',
    'iPhone 13',
    'phone',
    'AP-13-006',
    25.00,
    100.00,
    'available',
    'Midnight, unlocked, includes clear case and Lightning cable.'
  );

-- ==========================================
-- Seed Data: Renters (3 Sample Renters)
-- ==========================================
INSERT INTO renters (full_name, email, phone, address, id_type, id_number, notes)
VALUES
  (
    'Maya Santos',
    'maya.santos@example.com',
    '+1-555-0142',
    '742 Evergreen Ave, Apt 4B',
    'Driver License',
    'DL-9823410',
    'Frequent weekend traveler, prefers Canon G7X.'
  ),
  (
    'Liam Chen',
    'liam.chen@example.com',
    '+1-555-0189',
    '1205 Oakridge Blvd',
    'Passport',
    'P-4410928',
    'Content creator, rents phones and ZV-1 for shoots.'
  ),
  (
    'Sofia Reyes',
    'sofia.reyes@example.com',
    '+1-555-0164',
    '88 Maple Street, Suite 2',
    'National ID',
    'NID-7731054',
    'Verified corporate client.'
  );
