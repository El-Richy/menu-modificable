-- Más datos de ejemplo (is_example = true) para ver cómo luce el menú con muchos platos.
-- Se suman a los de 20261210000100_example_data.sql. Correr una sola vez: si se corre dos veces
-- duplica las categorías nuevas. Para quitarlos junto con los otros:
--   delete from public.dishes where is_example; delete from public.categories where is_example;
with cats as (
  insert into public.categories (name, sort_order, is_example) values
    ('Desayunos', 0, true),
    ('Sopas', 4, true),
    ('Para compartir', 5, true),
    ('Postres', 6, true)
  returning id, name
)
insert into public.dishes (category_id, name, description, price, sort_order, is_available, is_special, is_example)
select c.id, d.name, d.description, d.price, d.sort_order, d.is_available, d.is_special, true
from (values
  ('Desayunos', 'Calentado paisa (ejemplo)', 'Fríjoles, arroz, huevo, arepa y chorizo.', 14000, 1, true, false),
  ('Desayunos', 'Huevos pericos (ejemplo)', 'Con arepa, queso y chocolate o café.', 11000, 2, true, false),
  ('Desayunos', 'Caldo de costilla (ejemplo)', 'Con papa, cilantro y arepa.', 12000, 3, false, false),
  ('Sopas', 'Sancocho de gallina (ejemplo)', 'Con yuca, plátano, mazorca y arroz.', 19000, 1, true, false),
  ('Sopas', 'Sopa de lentejas (ejemplo)', 'Con verduras y un toque de tocineta.', 12000, 2, true, false),
  ('Sopas', 'Crema de ahuyama (ejemplo)', 'Con crotones y queso rallado.', 11000, 3, false, false),
  ('Para compartir', 'Picada para dos (ejemplo)', 'Chorizo, morcilla, chicharrón, papa criolla y arepitas.', 38000, 1, true, false),
  ('Para compartir', 'Nachos con guacamole (ejemplo)', 'Con queso fundido y pico de gallo.', 18000, 2, true, false),
  ('Para compartir', 'Alitas BBQ x8 (ejemplo)', 'Con salsa de la casa y papas.', 26000, 3, true, true),
  ('Postres', 'Tres leches (ejemplo)', 'Porción individual.', 9000, 1, true, false),
  ('Postres', 'Brownie con helado (ejemplo)', 'Brownie tibio con bola de vainilla.', 12000, 2, true, false),
  ('Postres', 'Arroz con leche (ejemplo)', 'Con canela y pasas.', 7000, 3, false, false)
) as d(cat, name, description, price, sort_order, is_available, is_special)
join cats c on c.name = d.cat;
