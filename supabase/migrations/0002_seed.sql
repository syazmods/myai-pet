-- Generated from features/game/catalog.ts and progression.ts
insert into public.shop_items (id, name, kind, price, min_level) values
  ('apple', 'Apple', 'food', 8, 1),
  ('carrot_cake', 'Carrot Cake', 'food', 20, 1),
  ('fish_biscuit', 'Fish Biscuit', 'food', 20, 1),
  ('honey_toast', 'Honey Toast', 'food', 20, 1),
  ('star_berry', 'Star Berry', 'food', 20, 1),
  ('bow', 'Pink Bow', 'accessory', 60, 1),
  ('crown', 'Tiny Crown', 'accessory', 220, 5),
  ('glasses', 'Round Glasses', 'accessory', 90, 2),
  ('scarf', 'Cozy Scarf', 'accessory', 80, 3),
  ('ball', 'Bouncy Ball', 'toy', 50, 1),
  ('teddy', 'Mini Teddy', 'toy', 120, 3),
  ('wall_sky', 'Sky Wallpaper', 'decor', 100, 2),
  ('wall_rose', 'Rose Wallpaper', 'decor', 100, 4),
  ('rug', 'Cloud Rug', 'decor', 70, 1),
  ('plant', 'Happy Plant', 'decor', 45, 1);
insert into public.achievements (id, name, reward) values
  ('first_meal', 'First Bite', 20),
  ('playmate', 'Playmate', 40),
  ('sparkling', 'Sparkling', 40),
  ('chatterbox', 'Chatterbox', 50),
  ('gamer', 'Game Star', 50),
  ('shopper', 'Little Shopper', 30),
  ('level5', 'Growing Up', 80),
  ('bestie', 'Besties', 100);
