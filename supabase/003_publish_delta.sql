-- Run once in the dedicated ROLLONI Supabase project (after migrations 001 and 002).
-- A null payload is initialized from the existing public catalog inside the first
-- non-empty delta transaction. An already published catalog is never replaced.
begin;
create or replace function public.rolloni_initial_catalog()
returns jsonb language sql immutable set search_path = '' as $fn$
  select $catalog${
  "schema": 1,
  "categories": [
    {
      "id": "sets",
      "name": "Zestawy",
      "visible": true,
      "quick": true,
      "quickName": "Zestawy",
      "tile": 3
    },
    {
      "id": "rolls",
      "name": "Rolki klasyczne",
      "visible": true,
      "quick": true,
      "quickName": "Klasyczne rolki",
      "tile": 0
    },
    {
      "id": "tempura",
      "name": "Tempura",
      "visible": true,
      "quick": true,
      "quickName": "Tempura",
      "tile": 1
    },
    {
      "id": "baked",
      "name": "Rolki pieczone",
      "visible": true,
      "quick": true,
      "quickName": "Na ciepło",
      "tile": 2
    },
    {
      "id": "maki",
      "name": "Hosomaki",
      "visible": true,
      "quick": false,
      "quickName": "Hosomaki",
      "tile": 5
    },
    {
      "id": "nigiri",
      "name": "Nigiri i sashimi",
      "visible": true,
      "quick": false,
      "quickName": "Nigiri i sashimi",
      "tile": 4
    },
    {
      "id": "starters",
      "name": "Przystawki",
      "visible": true,
      "quick": true,
      "quickName": "Przystawki",
      "tile": 6
    },
    {
      "id": "salads",
      "name": "Sałatki",
      "visible": true,
      "quick": false,
      "quickName": "Sałatki",
      "tile": 7
    },
    {
      "id": "drinks",
      "name": "Napoje",
      "visible": true,
      "quick": true,
      "quickName": "Napoje",
      "tile": 8
    },
    {
      "id": "extras",
      "name": "Dodatki",
      "visible": true,
      "quick": false,
      "quickName": "Dodatki",
      "tile": 7
    }
  ],
  "products": [
    {
      "id": "sets-0",
      "category": "sets",
      "name": "Atelier Set",
      "quantity": "32 szt.",
      "description": "Łosoś, krewetka, awokado i klasyczne rolki",
      "price": 129,
      "tile": 3,
      "image": "",
      "weight": "780 g",
      "energy": "190 kcal / 100 g",
      "ingredients": "Łosoś, krewetka, awokado, ryż, nori, serek kremowy",
      "allergens": "Ryby, skorupiaki, mleko, soja, sezam",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "sets-1",
      "category": "sets",
      "name": "Tokyo Set",
      "quantity": "24 szt.",
      "description": "Wybrane rolki z łososiem i tuńczykiem",
      "price": 99,
      "tile": 3,
      "image": "",
      "weight": "590 g",
      "energy": "185 kcal / 100 g",
      "ingredients": "Łosoś, tuńczyk, ryż, nori, ogórek",
      "allergens": "Ryby, soja, sezam",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "sets-2",
      "category": "sets",
      "name": "Family Set",
      "quantity": "48 szt.",
      "description": "Zestaw na wspólny wieczór",
      "price": 179,
      "tile": 3,
      "image": "",
      "weight": "1180 g",
      "energy": "195 kcal / 100 g",
      "ingredients": "Łosoś, tuńczyk, krewetka, ryż, nori, awokado",
      "allergens": "Ryby, skorupiaki, soja, sezam",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "sets-3",
      "category": "sets",
      "name": "Party Set",
      "quantity": "56 szt.",
      "description": "Duży wybór rolek i nigiri",
      "price": 219,
      "tile": 3,
      "image": "",
      "weight": "",
      "energy": "",
      "ingredients": "Łosoś, tuńczyk, krewetka, ryż, nori",
      "allergens": "Ryby, skorupiaki, soja",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "sets-4",
      "category": "sets",
      "name": "Mix Set",
      "quantity": "20 szt.",
      "description": "Klasyczne smaki sushi",
      "price": 89,
      "tile": 3,
      "image": "",
      "weight": "",
      "energy": "",
      "ingredients": "Ryż, nori, łosoś, ogórek, awokado",
      "allergens": "Ryby, soja",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "sets-5",
      "category": "sets",
      "name": "Premium Set",
      "quantity": "40 szt.",
      "description": "Selekcja rolek i sashimi",
      "price": 169,
      "tile": 3,
      "image": "",
      "weight": "",
      "energy": "",
      "ingredients": "Ryż, łosoś, tuńczyk, krewetka, nori",
      "allergens": "Ryby, skorupiaki, soja",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "rolls-0",
      "category": "rolls",
      "name": "Philadelphia",
      "quantity": "8 szt.",
      "description": "Łosoś, kremowy serek, awokado",
      "price": 38,
      "tile": 0,
      "image": "",
      "weight": "280 g",
      "energy": "189 kcal / 100 g",
      "ingredients": "Łosoś, serek kremowy, awokado, ryż, nori",
      "allergens": "Ryby, mleko",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "rolls-1",
      "category": "rolls",
      "name": "California",
      "quantity": "8 szt.",
      "description": "Surimi, ogórek, sezam",
      "price": 32,
      "tile": 5,
      "image": "",
      "weight": "250 g",
      "energy": "172 kcal / 100 g",
      "ingredients": "Surimi, ogórek, sezam, ryż, nori",
      "allergens": "Ryby, sezam, jaja, soja, gluten",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "rolls-2",
      "category": "rolls",
      "name": "Sake Avocado",
      "quantity": "8 szt.",
      "description": "Łosoś, awokado, ryż",
      "price": 36,
      "tile": 0,
      "image": "products/roll-salmon.webp",
      "weight": "270 g",
      "energy": "181 kcal / 100 g",
      "ingredients": "Łosoś, awokado, ryż, nori",
      "allergens": "Ryby",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "rolls-3",
      "category": "rolls",
      "name": "Maguro Roll",
      "quantity": "8 szt.",
      "description": "Tuńczyk, ogórek, sezam",
      "price": 39,
      "tile": 4,
      "image": "products/roll-tuna.webp",
      "weight": "",
      "energy": "",
      "ingredients": "Tuńczyk, ogórek, sezam, ryż, nori",
      "allergens": "Ryby, sezam",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "rolls-4",
      "category": "rolls",
      "name": "Ebi Roll",
      "quantity": "8 szt.",
      "description": "Krewetki, awokado, sos",
      "price": 40,
      "tile": 1,
      "image": "products/roll-shrimp.webp",
      "weight": "",
      "energy": "",
      "ingredients": "Krewetki, awokado, ryż, nori, sos",
      "allergens": "Skorupiaki, soja, jaja",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "rolls-5",
      "category": "rolls",
      "name": "Green Roll",
      "quantity": "8 szt.",
      "description": "Awokado, ogórek, sezam",
      "price": 27,
      "tile": 5,
      "image": "",
      "weight": "",
      "energy": "",
      "ingredients": "Awokado, ogórek, sezam, ryż, nori",
      "allergens": "Sezam",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "tempura-0",
      "category": "tempura",
      "name": "Ebi Tempura",
      "quantity": "8 szt.",
      "description": "Chrupiąca krewetka i sos spicy",
      "price": 42,
      "tile": 1,
      "image": "",
      "weight": "290 g",
      "energy": "224 kcal / 100 g",
      "ingredients": "Krewetka, ryż, nori, ciasto tempura, sos spicy",
      "allergens": "Skorupiaki, gluten, jaja, soja",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": true,
      "verified": false
    },
    {
      "id": "tempura-1",
      "category": "tempura",
      "name": "Sake Tempura",
      "quantity": "8 szt.",
      "description": "Łosoś, tempura, serek",
      "price": 40,
      "tile": 1,
      "image": "",
      "weight": "280 g",
      "energy": "218 kcal / 100 g",
      "ingredients": "Łosoś, ryż, nori, tempura, serek kremowy",
      "allergens": "Ryby, gluten, jaja, mleko",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "tempura-2",
      "category": "tempura",
      "name": "Crispy Roll",
      "quantity": "8 szt.",
      "description": "Warzywa w chrupiącej tempurze",
      "price": 34,
      "tile": 1,
      "image": "products/roll-crispy.webp",
      "weight": "260 g",
      "energy": "202 kcal / 100 g",
      "ingredients": "Warzywa, ryż, nori, ciasto tempura",
      "allergens": "Gluten, jaja",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "tempura-3",
      "category": "tempura",
      "name": "Spicy Ebi",
      "quantity": "8 szt.",
      "description": "Krewetka, chili, sos",
      "price": 43,
      "tile": 1,
      "image": "",
      "weight": "",
      "energy": "",
      "ingredients": "Krewetka, chili, ryż, nori, sos",
      "allergens": "Skorupiaki, gluten, jaja, soja",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "baked-0",
      "category": "baked",
      "name": "Grill Salmon",
      "quantity": "8 szt.",
      "description": "Pieczony łosoś i sos unagi",
      "price": 44,
      "tile": 2,
      "image": "",
      "weight": "290 g",
      "energy": "210 kcal / 100 g",
      "ingredients": "Łosoś, ryż, nori, sos unagi",
      "allergens": "Ryby, soja, gluten",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "baked-1",
      "category": "baked",
      "name": "Baked Ebi",
      "quantity": "8 szt.",
      "description": "Krewetka i kremowy sos",
      "price": 43,
      "tile": 2,
      "image": "",
      "weight": "280 g",
      "energy": "215 kcal / 100 g",
      "ingredients": "Krewetka, ryż, nori, kremowy sos",
      "allergens": "Skorupiaki, mleko, jaja",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "baked-2",
      "category": "baked",
      "name": "Hot California",
      "quantity": "8 szt.",
      "description": "Surimi i zapiekany sos",
      "price": 37,
      "tile": 2,
      "image": "",
      "weight": "270 g",
      "energy": "198 kcal / 100 g",
      "ingredients": "Surimi, ryż, nori, zapiekany sos",
      "allergens": "Ryby, jaja, soja, gluten",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "maki-0",
      "category": "maki",
      "name": "Sake Maki",
      "quantity": "6 szt.",
      "description": "Łosoś i ryż",
      "price": 21,
      "tile": 5,
      "image": "",
      "weight": "120 g",
      "energy": "165 kcal / 100 g",
      "ingredients": "Łosoś, ryż, nori",
      "allergens": "Ryby",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "maki-1",
      "category": "maki",
      "name": "Kappa Maki",
      "quantity": "6 szt.",
      "description": "Świeży ogórek",
      "price": 16,
      "tile": 5,
      "image": "",
      "weight": "110 g",
      "energy": "125 kcal / 100 g",
      "ingredients": "Ogórek, ryż, nori",
      "allergens": "",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "maki-2",
      "category": "maki",
      "name": "Avocado Maki",
      "quantity": "6 szt.",
      "description": "Dojrzałe awokado",
      "price": 19,
      "tile": 5,
      "image": "",
      "weight": "115 g",
      "energy": "148 kcal / 100 g",
      "ingredients": "Awokado, ryż, nori",
      "allergens": "",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "nigiri-0",
      "category": "nigiri",
      "name": "Sake Nigiri",
      "quantity": "2 szt.",
      "description": "Łosoś na ryżu",
      "price": 22,
      "tile": 4,
      "image": "products/nigiri-fish.webp",
      "weight": "80 g",
      "energy": "172 kcal / 100 g",
      "ingredients": "Łosoś, ryż",
      "allergens": "Ryby",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "nigiri-1",
      "category": "nigiri",
      "name": "Maguro Nigiri",
      "quantity": "2 szt.",
      "description": "Tuńczyk na ryżu",
      "price": 25,
      "tile": 4,
      "image": "products/nigiri-tuna.webp",
      "weight": "80 g",
      "energy": "158 kcal / 100 g",
      "ingredients": "Tuńczyk, ryż",
      "allergens": "Ryby",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "nigiri-2",
      "category": "nigiri",
      "name": "Sashimi Mix",
      "quantity": "6 szt.",
      "description": "Plastry świeżych ryb",
      "price": 49,
      "tile": 4,
      "image": "",
      "weight": "150 g",
      "energy": "141 kcal / 100 g",
      "ingredients": "Łosoś, tuńczyk",
      "allergens": "Ryby",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "starters-0",
      "category": "starters",
      "name": "Gyoza z kurczakiem",
      "quantity": "6 szt.",
      "description": "Japońskie pierożki",
      "price": 26,
      "tile": 6,
      "image": "",
      "weight": "150 g",
      "energy": "203 kcal / 100 g",
      "ingredients": "Kurczak, ciasto pszenne, kapusta, przyprawy",
      "allergens": "Gluten, soja",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "starters-1",
      "category": "starters",
      "name": "Edamame",
      "quantity": "150 g",
      "description": "Soja z solą morską",
      "price": 17,
      "tile": 7,
      "image": "",
      "weight": "",
      "energy": "122 kcal / 100 g",
      "ingredients": "Edamame, sól morska",
      "allergens": "Soja",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "starters-2",
      "category": "starters",
      "name": "Gyoza warzywne",
      "quantity": "6 szt.",
      "description": "Pierożki z warzywami",
      "price": 24,
      "tile": 6,
      "image": "",
      "weight": "145 g",
      "energy": "183 kcal / 100 g",
      "ingredients": "Warzywa, ciasto pszenne, przyprawy",
      "allergens": "Gluten, soja",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "salads-0",
      "category": "salads",
      "name": "Wakame",
      "quantity": "120 g",
      "description": "Sałatka z wodorostów",
      "price": 19,
      "tile": 7,
      "image": "",
      "weight": "",
      "energy": "105 kcal / 100 g",
      "ingredients": "Wodorosty wakame, sezam, sos",
      "allergens": "Sezam, soja",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "salads-1",
      "category": "salads",
      "name": "Edamame Salad",
      "quantity": "150 g",
      "description": "Edamame i sezam",
      "price": 23,
      "tile": 7,
      "image": "",
      "weight": "",
      "energy": "123 kcal / 100 g",
      "ingredients": "Edamame, sezam, dressing",
      "allergens": "Soja, sezam",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "salads-2",
      "category": "salads",
      "name": "Green Salad",
      "quantity": "150 g",
      "description": "Zielone warzywa i dressing",
      "price": 21,
      "tile": 7,
      "image": "",
      "weight": "",
      "energy": "82 kcal / 100 g",
      "ingredients": "Zielone warzywa, dressing",
      "allergens": "",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "drinks-0",
      "category": "drinks",
      "name": "Yuzu Lemonade",
      "quantity": "330 ml",
      "description": "Orzeźwiająca lemoniada",
      "price": 15,
      "tile": 8,
      "image": "",
      "weight": "",
      "energy": "42 kcal / 100 ml",
      "ingredients": "Yuzu, cytryna, woda, cukier",
      "allergens": "",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "drinks-1",
      "category": "drinks",
      "name": "Ice Tea",
      "quantity": "330 ml",
      "description": "Herbata na zimno",
      "price": 12,
      "tile": 8,
      "image": "",
      "weight": "",
      "energy": "29 kcal / 100 ml",
      "ingredients": "Herbata, cytryna, woda, cukier",
      "allergens": "",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "drinks-2",
      "category": "drinks",
      "name": "Lemoniada cytrynowa",
      "quantity": "330 ml",
      "description": "Cytryna i mięta",
      "price": 13,
      "tile": 8,
      "image": "",
      "weight": "",
      "energy": "40 kcal / 100 ml",
      "ingredients": "Cytryna, mięta, woda, cukier",
      "allergens": "",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "extras-0",
      "category": "extras",
      "name": "Sos sojowy",
      "quantity": "30 ml",
      "description": "Klasyczny dodatek do sushi",
      "price": 4,
      "tile": 7,
      "image": "",
      "weight": "",
      "energy": "55 kcal / 100 ml",
      "ingredients": "Sos sojowy",
      "allergens": "Soja, gluten",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "extras-1",
      "category": "extras",
      "name": "Imbir",
      "quantity": "30 g",
      "description": "Marynowany imbir",
      "price": 4,
      "tile": 7,
      "image": "",
      "weight": "",
      "energy": "64 kcal / 100 g",
      "ingredients": "Marynowany imbir",
      "allergens": "",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    },
    {
      "id": "extras-2",
      "category": "extras",
      "name": "Wasabi",
      "quantity": "15 g",
      "description": "Pikantny dodatek",
      "price": 4,
      "tile": 7,
      "image": "",
      "weight": "",
      "energy": "109 kcal / 100 g",
      "ingredients": "Wasabi",
      "allergens": "",
      "protein": "",
      "fat": "",
      "carbs": "",
      "salt": "",
      "visible": true,
      "available": true,
      "newProduct": false,
      "verified": false
    }
  ],
  "banners": [
    {
      "id": "banner-0",
      "tile": 3,
      "subtitle": "NA WSPÓLNY WIECZÓR",
      "title": "Zestawy\ndo dzielenia",
      "category": "sets",
      "button": "Zobacz zestawy",
      "image": "",
      "visible": true
    },
    {
      "id": "banner-1",
      "tile": 1,
      "subtitle": "CHRUPIĄCA TEMPURA",
      "title": "Spróbuj\nczegoś nowego",
      "category": "tempura",
      "button": "Zobacz menu",
      "image": "",
      "visible": true
    },
    {
      "id": "banner-2",
      "tile": 0,
      "subtitle": "KLASYKA SUSHI",
      "title": "Ulubione\nrolki",
      "category": "rolls",
      "button": "Wybierz rolki",
      "image": "",
      "visible": true
    },
    {
      "id": "banner-3",
      "tile": 2,
      "subtitle": "NA CIEPŁO",
      "title": "Pieczone\nrolki",
      "category": "baked",
      "button": "Zobacz rolki",
      "image": "",
      "visible": true
    },
    {
      "id": "banner-4",
      "tile": 6,
      "subtitle": "DO ZAMÓWIENIA",
      "title": "Japońskie\nprzystawki",
      "category": "starters",
      "button": "Zobacz przystawki",
      "image": "",
      "visible": true
    },
    {
      "id": "banner-5",
      "tile": 8,
      "subtitle": "ORZEŹWIENIE",
      "title": "Chwila\ndla siebie",
      "category": "drinks",
      "button": "Zobacz napoje",
      "image": "",
      "visible": true
    }
  ],
  "settings": {
    "brand": "Rolloni.pl",
    "phone": "+48 000 000 000",
    "phoneNote": "Numer przykładowy",
    "address": "ul. Przykładowa 12",
    "city": "Warszawa · adres przykładowy",
    "about": "Rolloni.pl to robocza marka naszego projektu restauracji. Menu, ceny i zdjęcia są demonstracyjne. Dane lokalu zostaną uzupełnione przed uruchomieniem sprzedaży.",
    "delivery": "Wybierz dostawę lub odbiór osobisty podczas składania zamówienia. Obszary, opłaty i godziny zostaną ustalone dla konkretnego lokalu.",
    "seoTitle": "Rolloni.pl — Menu",
    "seoDescription": "Menu restauracji sushi — wersja demonstracyjna",
    "footer": "Prototyp menu · ceny, wagi i wartości odżywcze przykładowe",
    "logo": "rolloni-logo-smile.webp"
  }
}
$catalog$::jsonb;
$fn$;

create or replace function public.rolloni_apply_section(items jsonb, ops jsonb)
returns jsonb language plpgsql immutable set search_path = '' as $fn$
declare
  result jsonb := items;
  entry jsonb;
  item_id text;
  requested jsonb;
  updated_count bigint;
begin
  if jsonb_typeof(items) is distinct from 'array' or jsonb_typeof(ops) is distinct from 'object'
    or (ops - array['remove','update','add','order']) <> '{}'::jsonb then
    raise exception 'Invalid section delta';
  end if;
  for entry in select value from jsonb_array_elements(coalesce(ops->'remove','[]'::jsonb)) loop
    if jsonb_typeof(entry) <> 'string' then raise exception 'Invalid removal'; end if;
    item_id := entry #>> '{}';
    if not exists (select 1 from jsonb_array_elements(result) e where e->>'id'=item_id) then
      raise exception 'Unknown removal ID';
    end if;
    select coalesce(jsonb_agg(e order by pos),'[]'::jsonb) into result
    from jsonb_array_elements(result) with ordinality as x(e,pos) where e->>'id'<>item_id;
  end loop;
  for entry in select value from jsonb_array_elements(coalesce(ops->'update','[]'::jsonb)) loop
    item_id := entry->>'id';
    if item_id is null or jsonb_typeof(entry->'set') is distinct from 'object'
      or (entry->'set') ? 'id' or (entry->'set') = '{}'::jsonb
      or not exists (select 1 from jsonb_array_elements(result) e where e->>'id'=item_id) then
      raise exception 'Invalid update';
    end if;
    select coalesce(jsonb_agg(case when e->>'id'=item_id then e||(entry->'set') else e end order by pos),'[]'::jsonb)
      into result from jsonb_array_elements(result) with ordinality as x(e,pos);
  end loop;
  for entry in select value from jsonb_array_elements(coalesce(ops->'add','[]'::jsonb)) loop
    item_id := entry->>'id';
    if jsonb_typeof(entry) is distinct from 'object' or item_id is null or item_id !~ '^[a-z0-9][a-z0-9-]{0,63}$'
      or exists (select 1 from jsonb_array_elements(result) e where e->>'id'=item_id) then
      raise exception 'Invalid or duplicate addition';
    end if;
    result := result||jsonb_build_array(entry);
  end loop;
  if ops ? 'order' then
    requested := ops->'order';
    if jsonb_typeof(requested) is distinct from 'array' or jsonb_array_length(requested)<>jsonb_array_length(result) then
      raise exception 'Invalid order length';
    end if;
    if (select count(distinct value) from jsonb_array_elements_text(requested))<>jsonb_array_length(result) then
      raise exception 'Duplicate order IDs';
    end if;
    select count(*) into updated_count
      from jsonb_array_elements_text(requested) q(id)
      join jsonb_array_elements(result) e on e->>'id'=q.id;
    if updated_count<>jsonb_array_length(result) then raise exception 'Unknown order ID'; end if;
    select coalesce(jsonb_agg(e order by q.pos),'[]'::jsonb) into result
      from jsonb_array_elements_text(requested) with ordinality as q(id,pos)
      join jsonb_array_elements(result) e on e->>'id'=q.id;
  end if;
  return result;
end;
$fn$;

create or replace function public.rolloni_apply_changes(p_revision bigint,p_changes jsonb)
returns bigint language plpgsql security invoker set search_path = '' as $fn$
declare
  original jsonb;
  next_payload jsonb;
  group_name text;
  next_revision bigint;
begin
  if auth.uid() is null or not exists (
    select 1 from public.rolloni_admins where user_id=auth.uid()
  ) then raise exception 'Administrator required' using errcode='42501'; end if;
  if jsonb_typeof(p_changes) is distinct from 'object' or p_changes='{}'::jsonb
    or (p_changes - array['products','categories','banners','settings'])<>'{}'::jsonb
    or octet_length(p_changes::text)>4000000 then raise exception 'Invalid catalog delta'; end if;
  select coalesce(payload,public.rolloni_initial_catalog()) into original
    from public.rolloni_content where id='site' and revision=p_revision for update;
  if not found then raise exception 'Catalog revision conflict' using errcode='40001'; end if;
  next_payload:=original;
  foreach group_name in array array['products','categories','banners'] loop
    if p_changes ? group_name then
      next_payload:=jsonb_set(next_payload,array[group_name],public.rolloni_apply_section(next_payload->group_name,p_changes->group_name),false);
    end if;
  end loop;
  if p_changes ? 'settings' then
    if jsonb_typeof(p_changes->'settings') is distinct from 'object' then raise exception 'Invalid settings delta'; end if;
    next_payload:=jsonb_set(next_payload,array['settings'],(next_payload->'settings')||(p_changes->'settings'),false);
  end if;
  if next_payload=original then raise exception 'No changes'; end if;

  -- Enforce valid data relationships and the existing file-path-only invariant.
  if not public.rolloni_images_are_paths(next_payload) then raise exception 'Image files must remain on the website'; end if;
  if jsonb_array_length(next_payload->'products')>2000 or jsonb_array_length(next_payload->'categories')>100 or jsonb_array_length(next_payload->'banners')>100
    or exists (
      select 1 from jsonb_array_elements(next_payload->'products') p
      where not exists (select 1 from jsonb_array_elements(next_payload->'categories') c where c->>'id'=p->>'category')
    ) then raise exception 'Invalid catalog data'; end if;
  if exists (
    select id from (
      select e->>'id' as id from jsonb_array_elements(next_payload->'products') e
      union all select e->>'id' from jsonb_array_elements(next_payload->'categories') e
      union all select e->>'id' from jsonb_array_elements(next_payload->'banners') e
    ) ids group by id having id is null or count(*)>1
  ) then raise exception 'Duplicate catalog ID'; end if;

  update public.rolloni_content set payload=next_payload,revision=revision+1
    where id='site' and revision=p_revision returning revision into next_revision;
  if next_revision is null then raise exception 'Catalog revision conflict' using errcode='40001'; end if;
  return next_revision;
end;
$fn$;
revoke all on function public.rolloni_initial_catalog() from public, anon, authenticated;
revoke all on function public.rolloni_apply_section(jsonb,jsonb) from public, anon, authenticated;
revoke all on function public.rolloni_apply_changes(bigint,jsonb) from public, anon, authenticated;
grant execute on function public.rolloni_initial_catalog() to authenticated;
grant execute on function public.rolloni_apply_section(jsonb,jsonb) to authenticated;
grant execute on function public.rolloni_apply_changes(bigint,jsonb) to authenticated;
commit;
