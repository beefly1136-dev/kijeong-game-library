window.ASSET_CATALOG = {
  "categories": {
    "manufacturing": "제조기술",
    "transportation": "수송기술",
    "construction": "건설기술",
    "information": "정보통신기술",
    "biotechnology": "생명기술",
    "home": "가정 분야"
  },
  "models": [
    {
      "id": "apartment_layout_3_person",
      "name": "3인 가족 아파트 배치 모형",
      "category": "home",
      "collection": "주거 공간 배치 · 전체 모형",
      "description": "한 층의 아파트를 절개한 모형입니다. 현관과 복도를 기준으로 주방·거실·욕실·학생 방·부모 침실의 배치와 동선을 살펴볼 수 있습니다. 생활 동선과 가사 동선을 각각 재생할 수 있습니다.",
      "bytes": 1419328,
      "faces": 27927,
      "clips": [
        "daily_route",
        "housework_route"
      ],
      "parts": [],
      "planView": true,
      "preview": "./previews/apartment-layout.webp?v=housing-references",
      "camera": [
        -4.8,
        9.9,
        9.4
      ],
      "references": [
        {
          "src": "./references/housing-apartment.webp",
          "label": "아파트 가구 배치 평면도와 3D 절개 레퍼런스"
        }
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing"
    },
    {
      "id": "sink_base_cabinet",
      "name": "싱크대 하부장",
      "category": "home",
      "collection": "주거 공간 배치 · 주방·식사",
      "description": "주방·식사에 배치하는 개별 에셋입니다. 폭 0.84m · 깊이 0.652m · 높이 0.9m. 싱크볼을 끼우는 상판 개구부가 있습니다.",
      "previewTile": [
        0,
        0,
        6,
        6
      ],
      "bytes": 130320,
      "faces": 3196,
      "clips": [
        "cabinet_doors"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "kitchen_drawer_base",
      "name": "주방 서랍장",
      "category": "home",
      "collection": "주거 공간 배치 · 주방·식사",
      "description": "주방·식사에 배치하는 개별 에셋입니다. 폭 0.618m · 깊이 0.649m · 높이 0.9m.",
      "previewTile": [
        1,
        0,
        6,
        6
      ],
      "bytes": 150904,
      "faces": 3528,
      "clips": [
        "drawer_slide"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "kitchen_corner_base",
      "name": "ㄱ자 주방 코너장",
      "category": "home",
      "collection": "주거 공간 배치 · 주방·식사",
      "description": "주방·식사에 배치하는 개별 에셋입니다. 폭 0.638m · 깊이 0.649m · 높이 0.9m. 다른 주방 모듈 옆으로 이어 붙여 ㄱ자로 배치할 수 있습니다.",
      "previewTile": [
        2,
        0,
        6,
        6
      ],
      "bytes": 98144,
      "faces": 2068,
      "clips": [
        "cabinet_doors"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "cooktop_base_cabinet",
      "name": "인덕션 하부장",
      "category": "home",
      "collection": "주거 공간 배치 · 주방·식사",
      "description": "주방·식사에 배치하는 개별 에셋입니다. 폭 0.638m · 깊이 0.649m · 높이 0.9m.",
      "previewTile": [
        3,
        0,
        6,
        6
      ],
      "bytes": 142308,
      "faces": 3432,
      "clips": [
        "drawer_and_doors"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "kitchen_sink_and_tap",
      "name": "싱크볼과 수전",
      "category": "home",
      "collection": "주거 공간 배치 · 주방·식사",
      "description": "주방·식사에 배치하는 개별 에셋입니다. 폭 0.564m · 깊이 0.41m · 높이 0.423m. 상판에 끼우는 부품입니다. 배수구가 모델 바닥 기준입니다.",
      "previewTile": [
        4,
        0,
        6,
        6
      ],
      "bytes": 243632,
      "faces": 5660,
      "clips": [
        "sink_tap"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "induction_hob",
      "name": "4구 인덕션",
      "category": "home",
      "collection": "주거 공간 배치 · 주방·식사",
      "description": "주방·식사에 배치하는 개별 에셋입니다. 폭 0.57m · 깊이 0.49m · 높이 0.031m. 인덕션 하부장 위에 올리는 부품입니다.",
      "previewTile": [
        5,
        0,
        6,
        6
      ],
      "bytes": 174704,
      "faces": 6500,
      "clips": [
        "induction_power"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "refrigerator",
      "name": "냉장고",
      "category": "home",
      "collection": "주거 공간 배치 · 주방·식사",
      "description": "주방·식사에 배치하는 개별 에셋입니다. 폭 0.67m · 깊이 0.779m · 높이 1.778m.",
      "previewTile": [
        0,
        1,
        6,
        6
      ],
      "bytes": 87256,
      "faces": 2188,
      "clips": [
        "fridge_doors"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "dining_table",
      "name": "4인 식탁",
      "category": "home",
      "collection": "주거 공간 배치 · 주방·식사",
      "description": "주방·식사에 배치하는 개별 에셋입니다. 폭 1.437m · 깊이 0.82m · 높이 0.747m.",
      "previewTile": [
        1,
        1,
        6,
        6
      ],
      "bytes": 124900,
      "faces": 1820,
      "clips": [
        "table_assembly"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "dining_chair",
      "name": "식탁 의자",
      "category": "home",
      "collection": "주거 공간 배치 · 주방·식사",
      "description": "주방·식사에 배치하는 개별 에셋입니다. 폭 0.455m · 깊이 0.474m · 높이 0.883m.",
      "previewTile": [
        2,
        1,
        6,
        6
      ],
      "bytes": 139152,
      "faces": 2168,
      "clips": [
        "chair_slide"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "sage_two_cushion_sofa",
      "name": "세이지색 소파",
      "category": "home",
      "collection": "주거 공간 배치 · 거실",
      "description": "거실에 배치하는 개별 에셋입니다. 폭 2.467m · 깊이 0.961m · 높이 0.904m.",
      "previewTile": [
        3,
        1,
        6,
        6
      ],
      "bytes": 104324,
      "faces": 2456,
      "clips": [
        "sofa_cushions"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "linen_throw_pillow",
      "name": "소파 쿠션",
      "category": "home",
      "collection": "주거 공간 배치 · 거실",
      "description": "거실에 배치하는 개별 에셋입니다. 폭 0.461m · 깊이 0.46m · 높이 0.195m. 소파에 별도로 배치하는 쿠션입니다.",
      "previewTile": [
        4,
        1,
        6,
        6
      ],
      "bytes": 44716,
      "faces": 556,
      "clips": [
        "pillow_press"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "oak_coffee_table",
      "name": "거실 테이블",
      "category": "home",
      "collection": "주거 공간 배치 · 거실",
      "description": "거실에 배치하는 개별 에셋입니다. 폭 1.095m · 깊이 0.55m · 높이 0.405m.",
      "previewTile": [
        5,
        1,
        6,
        6
      ],
      "bytes": 124804,
      "faces": 1820,
      "clips": [
        "table_assembly"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "tv_console",
      "name": "TV 장식장",
      "category": "home",
      "collection": "주거 공간 배치 · 거실",
      "description": "거실에 배치하는 개별 에셋입니다. 폭 1.707m · 깊이 0.436m · 높이 0.453m.",
      "previewTile": [
        0,
        2,
        6,
        6
      ],
      "bytes": 157684,
      "faces": 2268,
      "clips": [
        "cabinet_doors"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "flat_screen_tv",
      "name": "평면 TV",
      "category": "home",
      "collection": "주거 공간 배치 · 거실",
      "description": "거실에 배치하는 개별 에셋입니다. 폭 1.16m · 깊이 0.197m · 높이 0.729m.",
      "previewTile": [
        1,
        2,
        6,
        6
      ],
      "bytes": 61208,
      "faces": 1520,
      "clips": [
        "television_power"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "woven_area_rug",
      "name": "거실 러그",
      "category": "home",
      "collection": "주거 공간 배치 · 거실",
      "description": "거실에 배치하는 개별 에셋입니다. 폭 2.385m · 깊이 1.623m · 높이 0.021m.",
      "previewTile": [
        2,
        2,
        6,
        6
      ],
      "bytes": 104428,
      "faces": 1100,
      "clips": [
        "rug_roll"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "linen_curtains",
      "name": "린넨 커튼",
      "category": "home",
      "collection": "주거 공간 배치 · 거실",
      "description": "거실에 배치하는 개별 에셋입니다. 폭 2.079m · 깊이 0.134m · 높이 1.888m. 좌우 커튼 두 폭과 봉이 한 파일에 들어 있습니다.",
      "previewTile": [
        3,
        2,
        6,
        6
      ],
      "bytes": 365916,
      "faces": 13004,
      "clips": [
        "curtains_open"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "entrance_shoe_cabinet",
      "name": "현관 신발장",
      "category": "home",
      "collection": "주거 공간 배치 · 현관",
      "description": "현관에 배치하는 개별 에셋입니다. 폭 1.025m · 깊이 0.349m · 높이 1.081m.",
      "previewTile": [
        4,
        2,
        6,
        6
      ],
      "bytes": 168216,
      "faces": 3104,
      "clips": [
        "cabinet_doors"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "single_bed",
      "name": "싱글 침대",
      "category": "home",
      "collection": "주거 공간 배치 · 학생 방",
      "description": "학생 방에 배치하는 개별 에셋입니다. 폭 1.145m · 깊이 2.101m · 높이 0.809m.",
      "previewTile": [
        5,
        2,
        6,
        6
      ],
      "bytes": 233944,
      "faces": 3556,
      "clips": [
        "bedding_fold"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "student_desk",
      "name": "학생 책상",
      "category": "home",
      "collection": "주거 공간 배치 · 학생 방",
      "description": "학생 방에 배치하는 개별 에셋입니다. 폭 1.1m · 깊이 0.59m · 높이 0.747m.",
      "previewTile": [
        0,
        3,
        6,
        6
      ],
      "bytes": 140440,
      "faces": 2056,
      "clips": [
        "drawer_slide"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "student_chair",
      "name": "책상 의자",
      "category": "home",
      "collection": "주거 공간 배치 · 학생 방",
      "description": "학생 방에 배치하는 개별 에셋입니다. 폭 0.434m · 깊이 0.458m · 높이 0.823m.",
      "previewTile": [
        1,
        3,
        6,
        6
      ],
      "bytes": 172940,
      "faces": 2356,
      "clips": [
        "chair_slide"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "open_bookshelf",
      "name": "3단 책장",
      "category": "home",
      "collection": "주거 공간 배치 · 학생 방",
      "description": "학생 방에 배치하는 개별 에셋입니다. 폭 0.66m · 깊이 0.282m · 높이 0.854m.",
      "previewTile": [
        2,
        3,
        6,
        6
      ],
      "bytes": 110012,
      "faces": 1552,
      "clips": [
        "book_on_shelf"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "student_desk_lamp",
      "name": "책상 스탠드",
      "category": "home",
      "collection": "주거 공간 배치 · 학생 방",
      "description": "학생 방에 배치하는 개별 에셋입니다. 폭 0.212m · 깊이 0.371m · 높이 0.364m.",
      "previewTile": [
        3,
        3,
        6,
        6
      ],
      "bytes": 90388,
      "faces": 2132,
      "clips": [
        "desk_lamp_power"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "double_bed",
      "name": "더블 침대",
      "category": "home",
      "collection": "주거 공간 배치 · 부모 침실",
      "description": "부모 침실에 배치하는 개별 에셋입니다. 폭 1.675m · 깊이 2.131m · 높이 0.809m.",
      "previewTile": [
        4,
        3,
        6,
        6
      ],
      "bytes": 197692,
      "faces": 3744,
      "clips": [
        "bedding_fold"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "two_door_wardrobe",
      "name": "양문형 옷장",
      "category": "home",
      "collection": "주거 공간 배치 · 부모 침실",
      "description": "부모 침실에 배치하는 개별 에셋입니다. 폭 1.333m · 깊이 0.646m · 높이 1.962m.",
      "previewTile": [
        5,
        3,
        6,
        6
      ],
      "bytes": 139476,
      "faces": 2024,
      "clips": [
        "cabinet_doors"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "wall_mounted_basin",
      "name": "벽걸이 세면대",
      "category": "home",
      "collection": "주거 공간 배치 · 욕실",
      "description": "욕실에 배치하는 개별 에셋입니다. 폭 0.54m · 깊이 0.447m · 높이 0.307m. 벽에 붙이는 설비입니다. 배치할 때 벽 높이에 맞춰 위로 옮겨 주세요.",
      "previewTile": [
        0,
        4,
        6,
        6
      ],
      "bytes": 160344,
      "faces": 3224,
      "clips": [
        "sink_tap"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "toilet",
      "name": "양변기",
      "category": "home",
      "collection": "주거 공간 배치 · 욕실",
      "description": "욕실에 배치하는 개별 에셋입니다. 폭 0.422m · 깊이 0.698m · 높이 0.683m.",
      "previewTile": [
        1,
        4,
        6,
        6
      ],
      "bytes": 139916,
      "faces": 2660,
      "clips": [
        "toilet_lid"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "corner_shower_enclosure",
      "name": "코너 샤워부스",
      "category": "home",
      "collection": "주거 공간 배치 · 욕실",
      "description": "욕실에 배치하는 개별 에셋입니다. 폭 0.908m · 깊이 0.905m · 높이 1.887m. 샤워 트레이와 유리 칸막이를 포함합니다.",
      "previewTile": [
        2,
        4,
        6,
        6
      ],
      "bytes": 132836,
      "faces": 3948,
      "clips": [
        "shower_door"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "shower_mixer_and_head",
      "name": "샤워 수전과 헤드",
      "category": "home",
      "collection": "주거 공간 배치 · 욕실",
      "description": "욕실에 배치하는 개별 에셋입니다. 폭 0.35m · 깊이 0.2m · 높이 1.232m. 샤워부스 벽에 맞춰 높이를 조절해 배치하는 설비입니다.",
      "previewTile": [
        3,
        4,
        6,
        6
      ],
      "bytes": 287400,
      "faces": 6984,
      "clips": [
        "shower_spray"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "small_potted_plant",
      "name": "탁상 화분",
      "category": "home",
      "collection": "주거 공간 배치 · 소품",
      "description": "소품에 배치하는 개별 에셋입니다. 폭 0.272m · 깊이 0.26m · 높이 0.335m.",
      "previewTile": [
        4,
        4,
        6,
        6
      ],
      "bytes": 149632,
      "faces": 4152,
      "clips": [
        "plant_sway"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "dining_flower_vase",
      "name": "꽃병",
      "category": "home",
      "collection": "주거 공간 배치 · 소품",
      "description": "소품에 배치하는 개별 에셋입니다. 폭 0.195m · 깊이 0.2m · 높이 0.338m.",
      "previewTile": [
        5,
        4,
        6,
        6
      ],
      "bytes": 601900,
      "faces": 23044,
      "clips": [
        "flower_sway"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "stacked_books",
      "name": "책 더미",
      "category": "home",
      "collection": "주거 공간 배치 · 소품",
      "description": "소품에 배치하는 개별 에셋입니다. 폭 0.208m · 깊이 0.264m · 높이 0.095m.",
      "previewTile": [
        0,
        5,
        6,
        6
      ],
      "bytes": 107228,
      "faces": 3384,
      "clips": [
        "book_from_stack"
      ],
      "parts": [],
      "camera": [
        3,
        3.6,
        5
      ],
      "revision": "housing-motion-20261204",
      "kind": "housing",
      "useIndividualReference": true
    },
    {
      "id": "horse_brown",
      "name": "갈색 말",
      "category": "biotechnology",
      "scene": "1장 · 수레와 마차",
      "description": "어두운 갈기와 튼튼한 다리를 지닌 갈색 견인마입니다. 걷기 동작이 들어 있습니다.",
      "bytes": 325964,
      "faces": 2700,
      "clips": [
        "walk"
      ],
      "parts": [],
      "kind": "animals"
    },
    {
      "id": "horse_white",
      "name": "흰 말",
      "category": "biotechnology",
      "scene": "1장 · 전차",
      "description": "밝은 회색 갈기와 가느다란 다리를 지닌 흰 말입니다. 걷기 동작이 들어 있습니다.",
      "bytes": 325976,
      "faces": 2700,
      "clips": [
        "walk"
      ],
      "parts": [],
      "kind": "animals"
    },
    {
      "id": "stork",
      "name": "황새",
      "category": "biotechnology",
      "scene": "7장 · 글라이더",
      "description": "검은 날개깃과 긴 붉은 부리로 구별되는 황새입니다. 날갯짓을 볼 수 있습니다.",
      "bytes": 219544,
      "faces": 1872,
      "clips": [
        "flap"
      ],
      "parts": [],
      "kind": "animals"
    },
    {
      "id": "dog",
      "name": "골든 리트리버",
      "category": "biotechnology",
      "scene": "5장 · 도꼬마리",
      "description": "도꼬마리 열매가 털에 붙어 있는 골든 리트리버입니다. 걷거나 꼬리를 흔드는 모습을 볼 수 있습니다.",
      "bytes": 269696,
      "faces": 2380,
      "clips": [
        "walk",
        "tail_wag"
      ],
      "parts": [],
      "kind": "animals"
    },
    {
      "id": "person_potter",
      "name": "고대 도공",
      "category": "manufacturing",
      "scene": "1장 · 도자기 물레",
      "description": "낮은 나무 의자에 앉아 두 손으로 그릇을 빚는 모습입니다.",
      "bytes": 209400,
      "faces": 2032,
      "clips": [
        "shape_pottery"
      ],
      "parts": [],
      "kind": "people"
    },
    {
      "id": "person_charioteer",
      "name": "전차 기수",
      "category": "transportation",
      "scene": "1장 · 전차",
      "description": "붉은 튜닉을 입고 서서 두 손으로 고삐를 쥔 기수입니다.",
      "bytes": 215560,
      "faces": 2128,
      "clips": [
        "guide_reins"
      ],
      "parts": [],
      "kind": "people"
    },
    {
      "id": "person_coachman",
      "name": "마부",
      "category": "transportation",
      "scene": "1장 · 마차",
      "description": "검은 실크햇과 코트를 차려입고 마부석에 앉은 인물입니다.",
      "bytes": 211796,
      "faces": 2232,
      "clips": [
        "tug_reins"
      ],
      "parts": [],
      "kind": "people"
    },
    {
      "id": "person_galileo",
      "name": "천체 관측자",
      "category": "information",
      "scene": "3장 · 망원경",
      "description": "흰 깃이 달린 긴 로브 차림으로, 관찰 노트를 들고 하늘을 올려다보는 인물입니다.",
      "bytes": 237596,
      "faces": 2160,
      "clips": [
        "look_up"
      ],
      "parts": [],
      "downloadName": "astronomer.glb",
      "kind": "people"
    },
    {
      "id": "person_demestral",
      "name": "발명가",
      "category": "manufacturing",
      "scene": "5장 · 도꼬마리",
      "description": "허리를 숙여 손에 든 도꼬마리 열매를 살펴보는 인물입니다.",
      "bytes": 210216,
      "faces": 2020,
      "clips": [
        "inspect_burr"
      ],
      "parts": [],
      "downloadName": "inventor.glb",
      "kind": "people"
    },
    {
      "id": "person_lilienthal",
      "name": "비행가",
      "category": "transportation",
      "scene": "7장 · 글라이더",
      "description": "글라이더 틀을 잡는 자세로 양팔을 들어 올린 비행가입니다.",
      "bytes": 209132,
      "faces": 1988,
      "clips": [
        "shift_weight"
      ],
      "parts": [],
      "downloadName": "aviator.glb",
      "kind": "people"
    },
    {
      "id": "person_mcmillan",
      "name": "자전거 탑승자",
      "category": "transportation",
      "scene": "7장 · 자전거",
      "description": "손잡이와 발판에 손과 발을 올리고 자전거에 앉은 자세입니다.",
      "bytes": 199588,
      "faces": 1992,
      "clips": [
        "pedal"
      ],
      "parts": [],
      "downloadName": "cyclist.glb",
      "kind": "people"
    },
    {
      "id": "people_spectators",
      "name": "19세기 구경꾼",
      "category": "transportation",
      "scene": "7장 · 글라이더",
      "description": "하늘을 올려다보는 19세기 독일 마을 사람 네 명입니다.",
      "bytes": 705312,
      "faces": 7876,
      "clips": [
        "point_up"
      ],
      "parts": [],
      "kind": "people"
    },
    {
      "id": "students",
      "name": "중학생",
      "category": "home",
      "scene": "8장 · 발명의 가치",
      "description": "교복을 입고 서 있는 학생 세 명입니다. 가운데 학생은 손을 들고 있습니다.",
      "bytes": 603820,
      "faces": 6104,
      "clips": [
        "raise_hand"
      ],
      "parts": [],
      "kind": "people"
    },
    {
      "id": "sailing_ship",
      "name": "18세기 범선",
      "category": "transportation",
      "scene": "7장 · 해상 시계",
      "description": "나무 선체에 크림색 돛과 붉은 깃발을 단 세 돛대 범선입니다.",
      "bytes": 334544,
      "faces": 7470,
      "clips": [
        "sail_away"
      ],
      "parts": [],
      "kind": "vehicles"
    },
    {
      "id": "sneaker_velcro",
      "name": "붙임띠 운동화",
      "category": "manufacturing",
      "scene": "6장 · 붙임띠",
      "description": "파란 붙임띠 두 개로 고정하는 운동화입니다. 한쪽 띠가 들린 모습을 볼 수 있습니다.",
      "bytes": 227952,
      "faces": 2328,
      "clips": [
        "open_strap"
      ],
      "parts": [],
      "kind": "everyday"
    },
    {
      "id": "backpack_velcro",
      "name": "붙임띠 배낭",
      "category": "manufacturing",
      "scene": "6장 · 붙임띠",
      "description": "파란 붙임띠가 달린 덮개와 앞주머니가 있는 초록색 배낭입니다.",
      "bytes": 95336,
      "faces": 1176,
      "clips": [
        "open_flap"
      ],
      "parts": [],
      "kind": "everyday"
    },
    {
      "id": "potters_wheel",
      "name": "도자기 물레",
      "category": "manufacturing",
      "scene": "1장 · 바퀴의 발명",
      "description": "반쯤 완성된 도자기가 회전판 위에 놓인 고대 물레입니다.",
      "bytes": 118880,
      "faces": 2656,
      "clips": [
        "spin_clay"
      ],
      "parts": [
        "kick_wheel",
        "turntable"
      ],
      "kind": "workshop"
    },
    {
      "id": "wooden_cart",
      "name": "통나무 바퀴 수레",
      "category": "transportation",
      "scene": "1장 · 바퀴의 발명",
      "description": "자루를 실은 나무 수레입니다. 통판으로 된 바퀴 두 개가 따로 돌아갑니다.",
      "bytes": 244008,
      "faces": 3004,
      "clips": [
        "roll_wheels"
      ],
      "parts": [
        "wheel_left",
        "wheel_right"
      ],
      "kind": "vehicles"
    },
    {
      "id": "chariot",
      "name": "고대 전차",
      "category": "transportation",
      "scene": "1장 · 바퀴의 발명",
      "description": "둥근 앞 난간과 여섯 개 바퀴살을 갖춘 두 바퀴 전차입니다.",
      "bytes": 157964,
      "faces": 2860,
      "clips": [
        "roll_wheels"
      ],
      "parts": [
        "wheel_left",
        "wheel_right"
      ],
      "kind": "vehicles"
    },
    {
      "id": "carriage",
      "name": "19세기 마차",
      "category": "transportation",
      "scene": "1장 · 바퀴의 발명",
      "description": "창문과 마부석이 달린 검은 여객 마차입니다. 뒷바퀴가 앞바퀴보다 큽니다.",
      "bytes": 313468,
      "faces": 5072,
      "clips": [
        "roll_wheels"
      ],
      "parts": [
        "wheel_front_left",
        "wheel_rear_left",
        "wheel_front_right",
        "wheel_rear_right"
      ],
      "kind": "vehicles"
    },
    {
      "id": "car",
      "name": "소형 해치백 자동차",
      "category": "transportation",
      "scene": "1장 · 바퀴의 발명",
      "description": "흰 차체와 검은 타이어를 갖춘 소형 자동차입니다.",
      "bytes": 541120,
      "faces": 9956,
      "clips": [
        "roll_wheels"
      ],
      "parts": [
        "wheel_front_left",
        "wheel_rear_left",
        "wheel_front_right",
        "wheel_rear_right"
      ],
      "kind": "vehicles"
    },
    {
      "id": "mars_rover",
      "name": "화성 탐사 로버",
      "category": "information",
      "scene": "1장 · 바퀴의 발명",
      "description": "카메라 기둥과 로봇팔, 험지를 지나기 위한 바퀴 여섯 개가 달린 탐사차입니다.",
      "bytes": 943072,
      "faces": 15060,
      "clips": [
        "roll_wheels",
        "survey"
      ],
      "parts": [
        "wheel_front_left",
        "wheel_middle_left",
        "wheel_rear_left",
        "wheel_front_right",
        "wheel_middle_right",
        "wheel_rear_right"
      ],
      "kind": "vehicles"
    },
    {
      "id": "galileo_telescope",
      "name": "갈릴레이 망원경",
      "category": "information",
      "scene": "도입 · 3장 망원경",
      "description": "황동 띠로 감싼 긴 경통과 나무 삼각대가 있는 굴절 망원경입니다.",
      "bytes": 186840,
      "faces": 3292,
      "clips": [
        "scan_sky"
      ],
      "parts": [],
      "kind": "instruments"
    },
    {
      "id": "marine_chronometer",
      "name": "해상 시계",
      "category": "transportation",
      "scene": "도입 · 7장 해상 시계",
      "description": "나무 보관함에 놓인 해리슨 H4풍 시계입니다. 시침·분침·초침이 분리되어 있습니다.",
      "bytes": 286244,
      "faces": 4452,
      "clips": [
        "tick"
      ],
      "parts": [
        "hour_hand",
        "minute_hand",
        "second_hand"
      ],
      "kind": "instruments"
    },
    {
      "id": "mcmillan_bicycle",
      "name": "맥밀런 자전거",
      "category": "transportation",
      "scene": "7장 · 자전거",
      "description": "나무 프레임과 말 머리 장식, 봉으로 연결된 발판을 갖춘 초기 자전거입니다.",
      "bytes": 211016,
      "faces": 3400,
      "clips": [
        "treadle_drive"
      ],
      "parts": [
        "wheel_rear",
        "wheel_front",
        "treadle_left",
        "treadle_right"
      ],
      "kind": "vehicles"
    },
    {
      "id": "lilienthal_glider",
      "name": "릴리엔탈 글라이더",
      "category": "transportation",
      "scene": "도입 · 7장 글라이더",
      "description": "부채꼴 꼬리와 박쥐 날개를 닮은 천 날개를 갖춘 활공기입니다.",
      "bytes": 236252,
      "faces": 6680,
      "clips": [
        "glide"
      ],
      "parts": [],
      "kind": "vehicles"
    },
    {
      "id": "brick_kiln",
      "name": "벽돌 가마",
      "category": "manufacturing",
      "scene": "7장 · 연필",
      "description": "벽돌을 쌓아 만든 둥근 가마입니다. 아치형 입구 안으로 불빛이 보입니다.",
      "bytes": 247392,
      "faces": 2508,
      "clips": [
        "fire_flicker"
      ],
      "parts": [],
      "kind": "workshop"
    },
    {
      "id": "bridge_simple_beam",
      "name": "단순보교",
      "category": "construction",
      "collection": "건설 기술 · 교량",
      "description": "양끝 교대의 받침 위에 주황색 I형 거더 세 개와 상판을 얹은 단경간 모형입니다.",
      "bytes": 55808,
      "faces": 1096,
      "clips": [
        "bridge_traffic"
      ],
      "parts": [],
      "revision": "traffic",
      "autoplay": true,
      "references": [
        {
          "src": "./references/bridge-simple-beam.webp",
          "label": "교량 모델링 시트"
        }
      ],
      "kind": "bridges"
    },
    {
      "id": "bridge_warren_truss",
      "name": "트러스교",
      "category": "construction",
      "collection": "건설 기술 · 교량",
      "description": "상판 양쪽에 삼각형 부재가 반복되는 워런 트러스를 배치했습니다.",
      "bytes": 61800,
      "faces": 1504,
      "clips": [
        "bridge_traffic"
      ],
      "parts": [],
      "revision": "traffic",
      "autoplay": true,
      "references": [
        {
          "src": "./references/bridge-warren-truss.webp",
          "label": "교량 모델링 시트"
        }
      ],
      "kind": "bridges"
    },
    {
      "id": "bridge_deck_arch",
      "name": "아치교",
      "category": "construction",
      "collection": "건설 기술 · 교량",
      "description": "상판 아래에 황금색 아치 리브 두 개를 두고 짧은 수직재로 상판과 연결했습니다.",
      "bytes": 74848,
      "faces": 1568,
      "clips": [
        "bridge_traffic"
      ],
      "parts": [],
      "revision": "traffic",
      "autoplay": true,
      "references": [
        {
          "src": "./references/bridge-deck-arch.webp",
          "label": "교량 모델링 시트"
        }
      ],
      "kind": "bridges"
    },
    {
      "id": "bridge_suspension",
      "name": "현수교",
      "category": "construction",
      "collection": "건설 기술 · 교량",
      "description": "두 주탑을 지나는 곡선 주케이블과 상판을 매다는 수직 행어를 관찰할 수 있습니다.",
      "bytes": 132940,
      "faces": 5748,
      "clips": [
        "bridge_traffic"
      ],
      "parts": [],
      "revision": "traffic",
      "autoplay": true,
      "references": [
        {
          "src": "./references/bridge-suspension.webp",
          "label": "교량 모델링 시트"
        }
      ],
      "kind": "bridges"
    },
    {
      "id": "bridge_cable_stayed",
      "name": "사장교",
      "category": "construction",
      "collection": "건설 기술 · 교량",
      "description": "중앙 주탑에서 상판 양쪽으로 직선 케이블이 부채꼴로 뻗습니다.",
      "bytes": 60916,
      "faces": 2092,
      "clips": [
        "bridge_traffic"
      ],
      "parts": [],
      "revision": "traffic",
      "autoplay": true,
      "references": [
        {
          "src": "./references/bridge-cable-stayed.webp",
          "label": "사장교 2시점 모델링 시트"
        },
        {
          "src": "./references/bridge-cable-stayed-study.webp",
          "label": "사장교 구조 참고 시트"
        }
      ],
      "kind": "bridges"
    },
    {
      "id": "bridge_rigid_frame",
      "name": "라멘교",
      "category": "construction",
      "collection": "건설 기술 · 교량",
      "description": "상판과 양쪽 벽체가 하나의 문형 프레임으로 이어진 모형입니다.",
      "bytes": 52416,
      "faces": 796,
      "clips": [
        "bridge_traffic"
      ],
      "parts": [],
      "revision": "traffic",
      "autoplay": true,
      "references": [
        {
          "src": "./references/bridge-rigid-frame.webp",
          "label": "포털교 모델링 시트"
        },
        {
          "src": "./references/bridge-rigid-frame-study.webp",
          "label": "포털교 구조 참고 시트"
        }
      ],
      "kind": "bridges"
    },
    {
      "id": "hydraulic_excavator",
      "name": "유압 굴착기",
      "category": "construction",
      "kind": "construction_models",
      "collection": "건설기술 · 현장 장비와 시공 과정",
      "description": "궤도형 굴착기가 붐·암·버킷을 움직여 흙을 파고 상부를 선회해 옮기는 과정을 볼 수 있습니다.",
      "bytes": 351500,
      "faces": 7704,
      "clips": [
        "excavate_swing_dump",
        "bucket_and_hydraulics"
      ],
      "parts": [],
      "camera": [
        7,
        4.6,
        9
      ],
      "revision": "construction-site-20261204",
      "references": [
        {
          "src": "./references/hydraulic_excavator.png",
          "label": "3D 모델 기본 모습과 작업 장면"
        }
      ]
    },
    {
      "id": "hammerhead_tower_crane",
      "name": "수평 지브 타워크레인",
      "category": "construction",
      "kind": "construction_models",
      "collection": "건설기술 · 현장 장비와 시공 과정",
      "description": "트롤리와 후크를 움직여 철근 묶음을 들어 올리고, 크레인 상부를 선회해 내려놓습니다.",
      "bytes": 217708,
      "faces": 11800,
      "clips": [
        "lift_slew_place",
        "trolley_and_hoist"
      ],
      "parts": [],
      "camera": [
        10,
        6,
        14
      ],
      "revision": "construction-site-20261204",
      "references": [
        {
          "src": "./references/hammerhead_tower_crane.png",
          "label": "3D 모델 기본 모습과 작업 장면"
        }
      ]
    },
    {
      "id": "concrete_pump_truck",
      "name": "콘크리트 펌프카",
      "category": "construction",
      "kind": "construction_models",
      "collection": "건설기술 · 현장 장비와 시공 과정",
      "description": "지지대를 내리고 5단 붐을 펼쳐 끝 호스를 거푸집 위에 위치시킨 뒤 콘크리트를 부어 넣습니다.",
      "bytes": 555128,
      "faces": 10164,
      "clips": [
        "deploy_and_pour",
        "fold_for_transport"
      ],
      "parts": [],
      "camera": [
        -8,
        5,
        10
      ],
      "revision": "construction-site-20261204",
      "references": [
        {
          "src": "./references/concrete_pump_truck.png",
          "label": "3D 모델 기본 모습과 작업 장면"
        }
      ]
    },
    {
      "id": "reinforced_concrete_column",
      "name": "철근콘크리트 기둥 절개 모형",
      "category": "construction",
      "kind": "construction_models",
      "collection": "건설기술 · 현장 장비와 시공 과정",
      "description": "절개면에서 주철근과 띠철근을 살펴보고, 배근·거푸집 설치·타설·탈형 순서를 재생할 수 있습니다.",
      "bytes": 294368,
      "faces": 7980,
      "clips": [
        "column_casting",
        "open_column_section"
      ],
      "parts": [],
      "camera": [
        4.8,
        2.75,
        6.7
      ],
      "revision": "construction-site-20261204",
      "references": [
        {
          "src": "./references/reinforced_concrete_column.png",
          "label": "3D 모델 기본 모습과 작업 장면"
        }
      ]
    },
    {
      "id": "reinforced_concrete_building_frame",
      "name": "3층 철근콘크리트 건물 골조",
      "category": "construction",
      "kind": "construction_models",
      "collection": "건설기술 · 현장 장비와 시공 과정",
      "description": "기초 위에 기둥·보·슬래브가 층별로 형성되는 과정을 보고, 층을 펼쳐 부재의 위치를 비교할 수 있습니다.",
      "bytes": 141172,
      "faces": 3548,
      "clips": [
        "erect_three_floors",
        "exploded_floors"
      ],
      "parts": [],
      "camera": [
        11,
        7.7,
        14
      ],
      "revision": "construction-site-20261204",
      "references": [
        {
          "src": "./references/reinforced_concrete_building_frame.png",
          "label": "3D 모델 기본 모습과 작업 장면"
        }
      ]
    },
    {
      "id": "gasoline_fwd_powertrain",
      "name": "내연기관차 구동계",
      "category": "transportation",
      "collection": "수송 기술 · 자동차 구동계 · 조립 모델",
      "description": "앞쪽 엔진과 다단 변속기가 앞바퀴에 동력을 전달합니다. 뒤쪽의 노란 연료탱크에서 엔진으로 이어지는 연료 배관을 볼 수 있습니다. 시동을 걸어 부품별 동력 전달 순서를 살펴볼 수 있습니다. 엔진을 절개해 실린더와 피스톤이 보입니다.",
      "bytes": 616204,
      "faces": 26976,
      "clips": [
        "powertrain_startup"
      ],
      "parts": [],
      "camera": [
        -7,
        5.8,
        5
      ],
      "revision": "startup-cutaway",
      "startup": [
        [
          0,
          "연료 탱크에서 엔진으로 연료 공급"
        ],
        [
          2,
          "엔진의 피스톤 왕복과 크랭크축 회전"
        ],
        [
          3.5,
          "변속기와 차동기어 회전"
        ],
        [
          5,
          "드라이브 샤프트 회전"
        ],
        [
          6,
          "앞바퀴 구동"
        ]
      ],
      "references": [
        {
          "src": "./references/powertrain-assemblies.webp",
          "label": "차종별 구동계 구성"
        },
        {
          "src": "./references/powertrain-chassis.webp",
          "label": "차종별 섀시 배치"
        }
      ],
      "kind": "powertrain"
    },
    {
      "id": "hybrid_fwd_powertrain",
      "name": "하이브리드차 구동계",
      "category": "transportation",
      "collection": "수송 기술 · 자동차 구동계 · 조립 모델",
      "description": "엔진과 다단 변속기 사이에 파란색 P2 모터를 연결했습니다. 차체 뒤쪽에 소형 구동 배터리와 연료탱크를 배치했습니다. 시동을 걸어 부품별 동력 전달 순서를 살펴볼 수 있습니다. 엔진을 절개해 실린더와 피스톤이 보입니다.",
      "bytes": 730108,
      "faces": 29988,
      "clips": [
        "powertrain_startup"
      ],
      "parts": [],
      "camera": [
        -7,
        5.8,
        5
      ],
      "revision": "startup-cutaway",
      "startup": [
        [
          0,
          "배터리에서 인버터로 전력 공급"
        ],
        [
          1.5,
          "인버터에서 구동 모터로 전력 전달"
        ],
        [
          3,
          "구동 모터 회전"
        ],
        [
          4.25,
          "변속기와 차동기어 회전"
        ],
        [
          5,
          "드라이브 샤프트 회전"
        ],
        [
          5.75,
          "모터로 출발하고 앞바퀴 구동"
        ],
        [
          7.25,
          "엔진으로 연료 공급"
        ],
        [
          9,
          "엔진이 작동해 모터와 함께 구동"
        ]
      ],
      "references": [
        {
          "src": "./references/powertrain-assemblies.webp",
          "label": "차종별 구동계 구성"
        },
        {
          "src": "./references/powertrain-chassis.webp",
          "label": "차종별 섀시 배치"
        }
      ],
      "kind": "powertrain"
    },
    {
      "id": "ev_fwd_powertrain",
      "name": "전기차 구동계",
      "category": "transportation",
      "collection": "수송 기술 · 자동차 구동계 · 조립 모델",
      "description": "파란색 모터와 은색 감속기가 앞바퀴를 구동합니다. 두 차축 사이에는 넓고 평평한 구동 배터리 팩이 놓입니다. 시동을 걸어 부품별 동력 전달 순서를 살펴볼 수 있습니다.",
      "bytes": 451560,
      "faces": 24596,
      "clips": [
        "powertrain_startup"
      ],
      "parts": [],
      "camera": [
        -7,
        5.8,
        5
      ],
      "revision": "startup-cutaway",
      "startup": [
        [
          0,
          "배터리에서 인버터로 전력 공급"
        ],
        [
          1.5,
          "인버터에서 구동 모터로 전력 전달"
        ],
        [
          3,
          "구동 모터 회전"
        ],
        [
          4.25,
          "감속기와 차동기어 회전"
        ],
        [
          5.5,
          "드라이브 샤프트 회전"
        ],
        [
          6.5,
          "앞바퀴 구동"
        ]
      ],
      "references": [
        {
          "src": "./references/powertrain-assemblies.webp",
          "label": "차종별 구동계 구성"
        },
        {
          "src": "./references/powertrain-chassis.webp",
          "label": "차종별 섀시 배치"
        }
      ],
      "kind": "powertrain"
    },
    {
      "id": "inline_four_engine",
      "name": "직렬 4기통 엔진",
      "category": "transportation",
      "collection": "수송 기술 · 자동차 구동계 · 개별 부품",
      "description": "엔진을 절개해 직렬로 놓인 실린더 네 개를 볼 수 있습니다. 피스톤과 커넥팅 로드의 왕복 운동이 크랭크축의 회전으로 바뀌는 모습을 살펴보세요.",
      "bytes": 120624,
      "faces": 3940,
      "clips": [
        "pistons_and_crankshaft"
      ],
      "parts": [],
      "camera": [
        -10,
        2.3,
        2.2
      ],
      "downloadName": "01_inline_four_engine.glb",
      "revision": "startup-cutaway",
      "references": [
        {
          "src": "./references/powertrain-engine.webp",
          "label": "직렬 4기통 엔진"
        }
      ],
      "kind": "powertrain"
    },
    {
      "id": "multispeed_transaxle",
      "name": "전륜구동 다단 변속기",
      "category": "transportation",
      "collection": "수송 기술 · 자동차 구동계 · 개별 부품",
      "description": "엔진 결합부와 차동기어가 들어가는 하우징, 앞바퀴 쪽 출력 연결부를 보여 주는 변속기 모형입니다. 절개된 케이스 안의 회전 부품을 볼 수 있습니다.",
      "bytes": 249076,
      "faces": 5308,
      "clips": [
        "transaxle_gears"
      ],
      "parts": [],
      "camera": [
        -9,
        7,
        1.4
      ],
      "downloadName": "02_multispeed_transaxle.glb",
      "revision": "startup-cutaway",
      "references": [
        {
          "src": "./references/powertrain-transaxle.webp",
          "label": "다단 변속기"
        }
      ],
      "kind": "powertrain"
    },
    {
      "id": "single_speed_reducer",
      "name": "전기차 감속기",
      "category": "transportation",
      "collection": "수송 기술 · 자동차 구동계 · 개별 부품",
      "description": "전기차 모터의 입력축과 차동기어 쪽 출력축의 위치가 서로 어긋나게 배치된 고정 감속비 모형입니다. 절개된 케이스 안의 회전 부품을 볼 수 있습니다.",
      "bytes": 121840,
      "faces": 4500,
      "clips": [
        "reduction_gears"
      ],
      "parts": [],
      "camera": [
        -9,
        7,
        2.2
      ],
      "downloadName": "03_single_speed_reducer.glb",
      "revision": "startup-cutaway",
      "references": [
        {
          "src": "./references/powertrain-reducer.webp",
          "label": "전기차 감속기"
        }
      ],
      "kind": "powertrain"
    },
    {
      "id": "p2_hybrid_motor",
      "name": "하이브리드 모터",
      "category": "transportation",
      "collection": "수송 기술 · 자동차 구동계 · 개별 부품",
      "description": "엔진과 변속기 사이에 들어가는 얇은 원판형 모터입니다. 중심 연결부와 측면 전력 커넥터를 볼 수 있습니다. 절개된 케이스 안의 회전 부품을 볼 수 있습니다.",
      "bytes": 45276,
      "faces": 1256,
      "clips": [
        "motor_rotor"
      ],
      "parts": [],
      "camera": [
        -7,
        6,
        6
      ],
      "downloadName": "04_p2_hybrid_motor.glb",
      "revision": "startup-cutaway",
      "references": [
        {
          "src": "./references/powertrain-p2-motor.webp",
          "label": "P2 하이브리드 모터"
        }
      ],
      "kind": "powertrain"
    },
    {
      "id": "ev_traction_motor",
      "name": "전기차 구동 모터",
      "category": "transportation",
      "collection": "수송 기술 · 자동차 구동계 · 개별 부품",
      "description": "파란 원통형 하우징, 냉각 리브와 감속기에 연결되는 은색 출력축을 표현했습니다. 절개된 케이스 안의 회전 부품을 볼 수 있습니다.",
      "bytes": 59024,
      "faces": 1564,
      "clips": [
        "motor_rotor"
      ],
      "parts": [],
      "camera": [
        -7,
        6,
        6
      ],
      "downloadName": "05_ev_traction_motor.glb",
      "revision": "startup-cutaway",
      "references": [
        {
          "src": "./references/powertrain-ev-motor.webp",
          "label": "전기차 구동 모터"
        }
      ],
      "kind": "powertrain"
    },
    {
      "id": "traction_inverter",
      "name": "구동 인버터",
      "category": "transportation",
      "collection": "수송 기술 · 자동차 구동계 · 개별 부품",
      "description": "배터리와 구동 모터 사이에 놓이는 전력 변환 장치입니다. 두 종류의 커넥터와 방열판을 살펴볼 수 있습니다.",
      "bytes": 41408,
      "faces": 852,
      "clips": [
        "inverter_flow"
      ],
      "parts": [],
      "camera": [
        -3,
        6,
        7
      ],
      "downloadName": "06_traction_inverter.glb",
      "revision": "startup-cutaway",
      "references": [
        {
          "src": "./references/powertrain-inverter.webp",
          "label": "구동 인버터"
        }
      ],
      "kind": "powertrain"
    },
    {
      "id": "fuel_tank",
      "name": "연료탱크",
      "category": "transportation",
      "collection": "수송 기술 · 자동차 구동계 · 개별 부품",
      "description": "연료를 담는 노란 탱크에 주입구, 점검 덮개와 고정 띠를 표현했습니다.",
      "bytes": 31608,
      "faces": 692,
      "clips": [
        "fuel_flow"
      ],
      "parts": [],
      "camera": [
        -3,
        6,
        7
      ],
      "downloadName": "07_fuel_tank.glb",
      "revision": "startup-cutaway",
      "references": [
        {
          "src": "./references/powertrain-fuel-tank.webp",
          "label": "연료탱크 양면도"
        }
      ],
      "kind": "powertrain"
    },
    {
      "id": "hybrid_battery",
      "name": "하이브리드 구동 배터리",
      "category": "transportation",
      "collection": "수송 기술 · 자동차 구동계 · 개별 부품",
      "description": "뒷좌석 부근에 배치하는 소형 배터리입니다. 전력 연결부와 냉각 공기 흡입구가 구분됩니다.",
      "bytes": 37904,
      "faces": 568,
      "clips": [
        "battery_flow"
      ],
      "parts": [],
      "camera": [
        -3,
        6,
        7
      ],
      "downloadName": "08_hybrid_battery.glb",
      "revision": "startup-cutaway",
      "references": [
        {
          "src": "./references/powertrain-hybrid-battery.webp",
          "label": "하이브리드 구동 배터리"
        }
      ],
      "kind": "powertrain"
    },
    {
      "id": "ev_underfloor_battery",
      "name": "전기차 배터리 팩",
      "category": "transportation",
      "collection": "수송 기술 · 자동차 구동계 · 개별 부품",
      "description": "차체 바닥에 놓는 넓고 얇은 배터리 팩입니다. 덮개와 둘레 고정 탭을 관찰할 수 있습니다.",
      "bytes": 34364,
      "faces": 752,
      "clips": [
        "battery_flow"
      ],
      "parts": [],
      "camera": [
        -3,
        6,
        7
      ],
      "downloadName": "09_ev_underfloor_battery.glb",
      "revision": "startup-cutaway",
      "references": [
        {
          "src": "./references/powertrain-ev-battery.webp",
          "label": "전기차 배터리 팩"
        }
      ],
      "kind": "powertrain"
    },
    {
      "id": "open_differential",
      "name": "차동기어",
      "category": "transportation",
      "collection": "수송 기술 · 자동차 구동계 · 개별 부품",
      "description": "좌우 바퀴로 동력을 전달하는 차동기어입니다. 케이스 틈으로 안쪽 기어와 핀을 볼 수 있습니다.",
      "bytes": 105540,
      "faces": 2624,
      "clips": [
        "differential_gears"
      ],
      "parts": [],
      "camera": [
        -3.3,
        4.6,
        8
      ],
      "downloadName": "10_open_differential.glb",
      "revision": "startup-cutaway",
      "references": [
        {
          "src": "./references/powertrain-differential.webp",
          "label": "오픈 디퍼렌셜 캐리어"
        },
        {
          "src": "./references/powertrain-differential-study.webp",
          "label": "소형 차동기어 참고 시트"
        }
      ],
      "kind": "powertrain"
    },
    {
      "id": "cv_half_shaft",
      "name": "전륜 드라이브샤프트",
      "category": "transportation",
      "collection": "수송 기술 · 자동차 구동계 · 개별 부품",
      "description": "차동기어와 앞바퀴 허브 사이를 연결하는 구동축입니다. 양끝에 등속 조인트와 고무 부트가 있습니다.",
      "bytes": 27040,
      "faces": 1100,
      "clips": [
        "shaft_rotation"
      ],
      "parts": [],
      "camera": [
        -7.4,
        4.5,
        3.7
      ],
      "downloadName": "11_cv_half_shaft.glb",
      "revision": "startup-cutaway",
      "references": [
        {
          "src": "./references/powertrain-cv-shaft.webp",
          "label": "전륜구동 CV 액슬 2면도"
        }
      ],
      "kind": "powertrain"
    },
    {
      "id": "wheel_and_tire",
      "name": "휠·타이어",
      "category": "transportation",
      "collection": "수송 기술 · 자동차 구동계 · 개별 부품",
      "description": "다섯 개의 스포크가 있는 휠과 트레드 홈을 표현한 타이어입니다.",
      "bytes": 87688,
      "faces": 3976,
      "clips": [
        "wheel_rotation"
      ],
      "parts": [],
      "camera": [
        -3.3,
        4.6,
        8
      ],
      "downloadName": "12_wheel_and_tire.glb",
      "revision": "startup-cutaway",
      "references": [
        {
          "src": "./references/powertrain-wheel.webp",
          "label": "휠·타이어 양면도"
        }
      ],
      "kind": "powertrain"
    }
  ],
  "kinds": {
    "housing": "주거 공간 배치",
    "powertrain": "자동차 구동계",
    "bridges": "교량",
    "people": "인물",
    "animals": "동물",
    "vehicles": "수송수단",
    "workshop": "제작 도구·설비",
    "instruments": "관측·측정 기기",
    "everyday": "의류·생활용품",
    "construction_models": "현장 장비·시공 모형"
  }
};
