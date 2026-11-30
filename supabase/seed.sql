insert into public.categories (name, slug) values
  ('Pain Relief', 'pain-relief'),
  ('Vitamins & Supplements', 'vitamins'),
  ('Cold & Flu', 'cold-flu'),
  ('Personal Care', 'personal-care');

insert into public.products (category_id, name, slug, description, price, stock, requires_prescription) values
  (1, 'Paracetamol 500mg (20 tabs)', 'paracetamol-500', 'Relief of mild to moderate pain and fever.', 3.50, 120, false),
  (1, 'Ibuprofen 400mg (24 tabs)', 'ibuprofen-400', 'Anti-inflammatory pain relief.', 4.90, 80, false),
  (2, 'Vitamin C 1000mg (30 tabs)', 'vitamin-c-1000', 'Supports the immune system.', 7.20, 200, false),
  (2, 'Vitamin D3 2000 IU (60 caps)', 'vitamin-d3-2000', 'Supports bones and immunity.', 9.90, 150, false),
  (3, 'Nasal Spray 15ml', 'nasal-spray-15', 'Fast relief of nasal congestion.', 5.40, 60, false),
  (3, 'Amoxicillin 500mg (16 caps)', 'amoxicillin-500', 'Antibiotic. Prescription required.', 8.00, 40, true),
  (4, 'Hand Sanitizer 250ml', 'hand-sanitizer-250', 'Kills 99.9% of germs.', 2.80, 300, false);
