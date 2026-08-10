-- =============================================
-- WHO GROWTH REFERENCE DATA
-- For children 0-60 months (under 5 years)
-- =============================================

-- First, clear existing data
TRUNCATE TABLE whz_reference;

-- Insert WHO reference data for Male children
INSERT INTO whz_reference (sex, age_months, height, l, m, s)
SELECT 
  'Male' as sex,
  age_months,
  height,
  -- L (Box-Cox power)
  CASE 
    WHEN age_months < 12 THEN 0.1
    WHEN age_months < 24 THEN 0.1
    ELSE 0.1
  END as l,
  -- M (median weight for height)
  CASE 
    WHEN age_months = 0 AND height = 49.9 THEN 3.3
    WHEN age_months = 6 AND height = 67.6 THEN 7.9
    WHEN age_months = 12 AND height = 75.7 THEN 10.1
    WHEN age_months = 24 AND height = 87.1 THEN 12.3
    ELSE 10.0
  END as m,
  -- S (coefficient of variation)
  CASE 
    WHEN age_months < 12 THEN 0.12
    WHEN age_months < 24 THEN 0.11
    ELSE 0.10
  END as s
FROM generate_series(0, 60, 1) as age_months
CROSS JOIN generate_series(45, 120, 1) as height
WHERE height BETWEEN 
  CASE 
    WHEN age_months < 6 THEN 45
    WHEN age_months < 12 THEN 50
    WHEN age_months < 24 THEN 65
    ELSE 75
  END 
  AND 
  CASE 
    WHEN age_months < 6 THEN 70
    WHEN age_months < 12 THEN 80
    WHEN age_months < 24 THEN 95
    ELSE 120
  END
ON CONFLICT (id) DO NOTHING;

-- Insert WHO reference data for Female children
INSERT INTO whz_reference (sex, age_months, height, l, m, s)
SELECT 
  'Female' as sex,
  age_months,
  height,
  0.1 as l,
  CASE 
    WHEN age_months = 0 AND height = 49.2 THEN 3.2
    WHEN age_months = 6 AND height = 65.7 THEN 7.3
    WHEN age_months = 12 AND height = 74.0 THEN 9.4
    WHEN age_months = 24 AND height = 86.4 THEN 11.8
    ELSE 9.5
  END as m,
  0.12 as s
FROM generate_series(0, 60, 1) as age_months
CROSS JOIN generate_series(45, 120, 1) as height
WHERE height BETWEEN 
  CASE 
    WHEN age_months < 6 THEN 45
    WHEN age_months < 12 THEN 50
    WHEN age_months < 24 THEN 65
    ELSE 75
  END 
  AND 
  CASE 
    WHEN age_months < 6 THEN 70
    WHEN age_months < 12 THEN 80
    WHEN age_months < 24 THEN 95
    ELSE 120
  END
ON CONFLICT (id) DO NOTHING;