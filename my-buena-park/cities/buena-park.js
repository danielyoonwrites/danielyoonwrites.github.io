// City pack: Buena Park, CA.
// Every fact here was read on the linked official page on the date in `checked`.
// To add a city, copy this file, fill it from that city's own pages, and load it in index.html.
// Anything that stops being true on its own has a date: `until` is the last day it shows.
window.CITY_PACKS = window.CITY_PACKS || {};
{
const CLOSED = { en: "Closed", es: "Cerrada", ko: "휴관" };
const EARLY = { en: "Closes at 5 p.m.", es: "Cierra a las 5 p.m.", ko: "오후 5시에 닫음" };
window.CITY_PACKS["buena-park"] = {
  id: "buena-park",
  name: { en: "Buena Park", es: "Buena Park", ko: "부에나파크" },
  appName: "My Buena Park",
  cityOfficialName: "City of Buena Park",
  checked: "2026-12-20",
  languages: ["en", "es", "ko"],
  timezone: "America/Los_Angeles",
  // The two photos on Home. Their pages and licenses were opened on December 22, 2026. Each license asks for the
  // photographer's name, a link to the photo and the license, and a note of what was changed: Home and About show them all.
  photos: {
    home: { file: "cities/buena-park-lake.webp?v=4feddaa0", title: "Ralph B Clark Park", by: "Fido", taken: "2011-07-21", url: "https://www.flickr.com/photos/elfidomx/5964341533",
      license: "CC BY 2.0", licenseUrl: "https://creativecommons.org/licenses/by/2.0/deed.en",
      alt: { en: "A lake with grass and trees around it, at Ralph B. Clark Regional Park", es: "Un lago rodeado de pasto y árboles en el parque Ralph B. Clark", ko: "잔디와 나무로 둘러싸인 랠프 B. 클라크 공원의 호수" } },
    bus: { file: "cities/buena-park-station.webp?v=1f3cde08", title: "Buena Park Station", by: "Adam Moss", taken: "2016-10-05", url: "https://www.flickr.com/photos/roadgeek/30250652672",
      license: "CC BY-SA 2.0", licenseUrl: "https://creativecommons.org/licenses/by-sa/2.0/deed.en",
      alt: { en: "The \"Buena Park\" sign at the train station", es: "El letrero \"Buena Park\" en la estación de tren", ko: "기차역의 \"Buena Park\" 표지판" } }
  },
  cityHall: {
    address: "6650 Beach Blvd., Buena Park, CA 90621",
    phone: "(714) 562-3500",
    source: "https://www.buenapark.com/"
  },

  // Where the app asks the National Weather Service about: a spot in the middle of the city, the county's code, and the
  // city's edge. The edge is there because a storm's warning is drawn as a shape, which can cover just one end of the city.
  weather: {
    page: "https://forecast.weather.gov/MapClick.php?lat=33.8675&lon=-117.9981", // the public page for the same spot
    spot: "33.8675,-117.9981",
    county: "CAC059", // Orange County
    // The corners of the city, from the Census Bureau's 2025 map, rounded off by about a tenth of a mile at most:
    // https://www2.census.gov/geo/tiger/TIGER2025/PLACE/ (tl_2025_06_place.zip, city number 0608786)
    edge: [
      [-118.037,33.854], [-118.033,33.854], [-118.033,33.859], [-118.029,33.859], [-118.029,33.873], [-118.011,33.873],
      [-118.011,33.881], [-118.003,33.881], [-118.003,33.888], [-117.994,33.888], [-117.99,33.895], [-117.977,33.896],
      [-117.976,33.874], [-117.985,33.876], [-117.985,33.87], [-117.982,33.868], [-117.982,33.866], [-117.985,33.866],
      [-117.985,33.86], [-117.981,33.86], [-117.981,33.865], [-117.976,33.865], [-117.977,33.859], [-117.985,33.859],
      [-117.983,33.858], [-117.985,33.854], [-117.981,33.854], [-117.981,33.847], [-117.978,33.847], [-117.98,33.84],
      [-117.986,33.839], [-117.986,33.836], [-118.002,33.836], [-118.002,33.834], [-118.013,33.83], [-118.017,33.823],
      [-118.014,33.824], [-118.011,33.822], [-118.016,33.82], [-118.017,33.81], [-118.028,33.81], [-118.028,33.817],
      [-118.02,33.817], [-118.02,33.825], [-118.017,33.826], [-118.02,33.826], [-118.022,33.832], [-118.033,33.832],
      [-118.033,33.838], [-118.037,33.842], [-118.029,33.845], [-118.029,33.851], [-118.037,33.851]
    ]
  },

  news: [
    { date: "2026-12-14", until: "2026-12-31", title: "Holiday Home Decoration Nominees", url: "https://www.buenapark.com/_T2_R575.php" },
    { date: "2026-12-10", until: "2027-01-31", title: "The Bridge Project Launches in Orange County", url: "https://www.buenapark.com/_T2_R574.php" },
    { date: "2026-12-09", until: "2027-01-05", title: "Learn, Connect, Thrive: Free Fair Housing Workshop", url: "https://www.buenapark.com/_T2_R573.php" } // the workshop is on January 5
  ],
  newsSource: "https://www.buenapark.com/newslist.php",

  trash: {
    holidays: ["new-year", "memorial", "july4", "labor", "thanksgiving", "christmas"],
    hauler: { name: "EDCO", phone: "(714) 522-3577" },
    source: "https://www.buenapark.com/city_departments/public_works/utilities/trash_services/index.php"
  },

  numbers: [
    { key: "police", label: { en: "Police, non-emergency and dispatch", es: "Policía, no emergencias y despacho", ko: "경찰 비응급 및 출동 요청" }, phone: "(714) 562-3902", source: "https://www.buenapark.com/city_departments/police/index.php" },
    { key: "policeCounter", label: { en: "Police front counter", es: "Recepción de la policía", ko: "경찰서 민원 창구" }, phone: "(714) 562-3950", source: "https://www.buenapark.com/city_departments/police/index.php" },
    { key: "fire", label: { en: "Orange County Fire Authority (the city's fire service)", es: "Autoridad de Bomberos del Condado de Orange (servicio de bomberos de la ciudad)", ko: "오렌지카운티 소방청 (시 소방 서비스)" }, phone: "(714) 573-6000", source: "https://www.buenapark.com/city_departments/fire_services.php" },
    { key: "cityHall", label: { en: "City Hall", es: "Ayuntamiento", ko: "시청" }, phone: "(714) 562-3500", source: "https://www.buenapark.com/" },
    { key: "waterEmergency", label: { en: "Water emergencies, after hours only", es: "Emergencias de agua, solo fuera de horario", ko: "수도 긴급 상황 (업무 시간 외에만)" }, phone: "(714) 562-3902", source: "https://www.buenapark.com/city_departments/finance/water_bill_payment/index.php" },
    { key: "waterBilling", label: { en: "Water billing (English, Spanish, or Korean)", es: "Facturación de agua (inglés, español o coreano)", ko: "수도 요금 문의 (영어, 스페인어, 한국어)" }, phone: "(714) 562-3721", source: "https://www.buenapark.com/city_departments/finance/water_bill_payment/index.php" },
    { key: "senior", label: { en: "Senior Center and senior rides", es: "Centro para personas mayores y transporte", ko: "시니어 센터 및 노인 교통 서비스" }, phone: "(714) 236-3870", source: "https://www.buenapark.com/city_departments/community_services/seniors___adults_50_plus/senior_transportation.php" },
    { key: "library", label: { en: "Buena Park Library", es: "Biblioteca de Buena Park", ko: "부에나파크 도서관" }, phone: "(714) 826-4100", source: "https://buenaparklibrary.org/about-us" },
    { key: "trash", label: { en: "Trash and bulky item pickup (EDCO)", es: "Basura y recolección de objetos grandes (EDCO)", ko: "쓰레기 및 대형 폐기물 수거 (EDCO)" }, phone: "(714) 522-3577", source: "https://www.buenapark.com/city_departments/public_works/utilities/trash_services/index.php" },
    { key: "hazwaste", label: { en: "Household hazardous waste hotline (county)", es: "Línea de desechos peligrosos del hogar (condado)", ko: "가정용 유해 폐기물 상담 (카운티)" }, phone: "(714) 834-6752", source: "https://www.buenapark.com/city_departments/public_works/utilities/trash_services/index.php" },
    { key: "bus", label: { en: "OC Bus information (OCTA)", es: "Información de autobuses OC (OCTA)", ko: "OC 버스 안내 (OCTA)" }, phone: "(714) 636-7433", source: "https://octa.net/planmytrip/" }
  ],
  fireStations: [
    "Station 61, 7440 La Palma Avenue",
    "Station 62, 7780 Artesia Boulevard",
    "Station 63, 9120 Holder Street"
  ],

  report: [
    { key: "danger", emergency: true,
      label: { en: "Someone is in danger, or there is a fire or crime happening now", es: "Alguien está en peligro, o hay un incendio o un delito ahora mismo", ko: "누군가 위험하거나 지금 화재나 범죄가 일어나고 있어요" },
      action: { en: "Call 911.", es: "Llame al 911.", ko: "911에 전화하세요." }, phone: "911" },
    { key: "police",
      label: { en: "Suspicious activity or a crime that is over", es: "Actividad sospechosa o un delito que ya pasó", ko: "수상한 활동이나 이미 끝난 범죄" },
      action: { en: "Call police non-emergency dispatch.", es: "Llame a la línea de despacho de policía para no emergencias.", ko: "경찰 비응급 출동 번호로 전화하세요." }, phone: "(714) 562-3902", source: "https://www.buenapark.com/city_departments/police/index.php" },
    { key: "water",
      label: { en: "Water leak or main break after hours", es: "Fuga de agua o tubería rota fuera de horario", ko: "업무 시간 외 누수 또는 수도관 파열" },
      action: { en: "Call the after-hours water emergency line.", es: "Llame a la línea de emergencias de agua fuera de horario.", ko: "업무 시간 외 수도 긴급 번호로 전화하세요." }, phone: "(714) 562-3902", source: "https://www.buenapark.com/city_departments/finance/water_bill_payment/index.php" },
    { key: "graffiti",
      label: { en: "Graffiti", es: "Grafiti", ko: "낙서 (그래피티)" },
      action: { en: "Use the city's request form and pick \"Graffiti Removal Program.\"", es: "Use el formulario de la ciudad y elija \"Graffiti Removal Program\".", ko: "시 요청 양식에서 \"Graffiti Removal Program\"을 선택하세요." }, url: "https://www.buenapark.com/how_do_i/contact/index.php" },
    { key: "code",
      label: { en: "Property problem, such as junk, overgrowth, or a code violation", es: "Problema de propiedad, como basura, maleza o una infracción", ko: "쓰레기, 잡초, 규정 위반 같은 부동산 문제" },
      action: { en: "Use the city's request form and pick \"Code Enforcement.\"", es: "Use el formulario de la ciudad y elija \"Code Enforcement\".", ko: "시 요청 양식에서 \"Code Enforcement\"를 선택하세요." }, url: "https://www.buenapark.com/how_do_i/contact/index.php" },
    { key: "streets",
      label: { en: "Street, sidewalk, or daytime water problem", es: "Problema de calle, banqueta o agua durante el día", ko: "도로, 보도 또는 주간 수도 문제" },
      action: { en: "Use the city's request form and pick \"Public Works Department.\"", es: "Use el formulario de la ciudad y elija \"Public Works Department\".", ko: "시 요청 양식에서 \"Public Works Department\"를 선택하세요." }, url: "https://www.buenapark.com/how_do_i/contact/index.php" },
    { key: "bulky",
      label: { en: "Large items to throw away", es: "Objetos grandes para tirar", ko: "버릴 대형 폐기물" },
      action: { en: "Call EDCO at least two days before your trash day. Pickup is free up to three times a year for residential customers.", es: "Llame a EDCO al menos dos días antes de su día de basura. Es gratis hasta tres veces al año para clientes residenciales.", ko: "쓰레기 수거일 최소 이틀 전에 EDCO에 전화하세요. 주거 고객은 1년에 3번까지 무료입니다." }, phone: "(714) 522-3577", source: "https://www.buenapark.com/city_departments/public_works/utilities/trash_services/index.php" },
    { key: "trash",
      label: { en: "Missed trash pickup", es: "No recogieron la basura", ko: "쓰레기를 수거하지 않았어요" },
      action: { en: "Call EDCO, the trash company.", es: "Llame a EDCO, la empresa de basura.", ko: "쓰레기 수거 업체 EDCO에 전화하세요." }, phone: "(714) 522-3577", url: "https://www.buenapark.com/city_departments/public_works/utilities/trash_services/index.php" },
    { key: "building",
      label: { en: "Building inspection", es: "Inspección de construcción", ko: "건축 검사" },
      // The number is an answering machine for inspection requests only, so the words can't promise a person.
      action: { en: "Get your permit first. Then ask at least one day ahead: leave a message at this number, or request online from the city's page.", es: "Primero obtenga su permiso. Luego pida la inspección al menos un día antes: deje un mensaje en este número o solicítela en línea desde la página de la ciudad.", ko: "먼저 허가를 받으세요. 그다음 최소 하루 전에 이 번호로 메시지를 남기거나 시 페이지에서 온라인으로 요청하세요." }, phone: "(714) 562-3641", url: "https://www.buenapark.com/city_departments/community_development/building_division/inspection_information.php" },
    { key: "other",
      label: { en: "Something else", es: "Otra cosa", ko: "기타" },
      action: { en: "Use the city's request form and pick the closest department, or call City Hall.", es: "Use el formulario de la ciudad y elija el departamento más cercano, o llame al Ayuntamiento.", ko: "시 요청 양식에서 가장 가까운 부서를 고르거나 시청에 전화하세요." }, phone: "(714) 562-3500", url: "https://www.buenapark.com/how_do_i/contact/index.php" }
  ],

  groups: [
    { need: "say", name: "City commissions and committees",
      text: { en: "Seven resident advisory bodies: Climate Action, Cultural Engagement, Community Services, Navigation Center Oversight, Planning, and Traffic and Transportation Commissions, and the Community Development Block Grant Committee. Any resident can apply through the City Clerk.", es: "Siete grupos asesores de residentes. Cualquier residente puede solicitar a través de la Secretaría Municipal.", ko: "주민 자문 기구 7곳. 주민이라면 누구나 시 서기실을 통해 지원할 수 있습니다." },
      url: "https://www.buenapark.com/city_departments/city_clerk/commissions_and_committees/index.php" },
    { need: "say", name: "City Council agendas",
      text: { en: "Agendas for upcoming council meetings.", es: "Agendas de las próximas reuniones del concejo.", ko: "다가오는 시의회 회의 안건." },
      url: "https://www.buenapark.com/city_departments/city_council/council_agenda.php" },
    { need: "prepare", name: "West County CERT",
      text: { en: "Trains volunteers in disaster response for Buena Park and five other cities. The city doesn't run its own CERT program.", es: "Capacita voluntarios para responder a desastres en Buena Park y otras cinco ciudades.", ko: "부에나파크와 다른 5개 도시의 재난 대응 자원봉사자를 교육합니다." },
      url: "https://www.buenapark.com/residents/disaster_preparedness/cert_training.php" },
    { need: "help", name: "Friendly Center",
      text: { en: "Community services, on the lower floor of the Buena Park Community Center at 6688 Beach Blvd.", es: "Servicios comunitarios en el Centro Comunitario, 6688 Beach Blvd.", ko: "6688 Beach Blvd. 커뮤니티 센터 아래층의 지역 서비스." },
      url: "https://www.buenaparklibrary.org/community-resources-for-adults" },
    { need: "help", name: "Community Action Partnership",
      text: { en: "Food assistance for seniors, at 7600 Crescent Ave.", es: "Ayuda con alimentos para personas mayores, 7600 Crescent Ave.", ko: "노인 식품 지원, 7600 Crescent Ave." },
      url: "https://www.buenaparklibrary.org/community-resources-for-adults" },
    { need: "help", name: "Buena Park Navigation Center",
      text: { en: "Housing and shelter support, at 6494 Caballero Blvd.", es: "Apoyo de vivienda y refugio, 6494 Caballero Blvd.", ko: "주거 및 쉼터 지원, 6494 Caballero Blvd." },
      url: "https://www.buenaparklibrary.org/community-resources-for-adults" },
    { need: "families", name: "Buena Park Collaborative",
      text: { en: "Connects the school district with local agencies to support students and families. Its page lists no direct contact.", es: "Conecta al distrito escolar con agencias locales para apoyar a estudiantes y familias.", ko: "학군과 지역 기관을 연결해 학생과 가족을 지원합니다." },
      url: "https://emery.bpsd.us/community-engagement-clone/buena-park-collaborative" },
    { need: "clubs", name: "Service clubs and veterans groups",
      text: { en: "American Legion Post 354, Elks Lodge 2046, VFW Post 8954, Buena Park Woman's Club, Buena Park Historical Society, and Boys and Girls Club of Buena Park. Listed in the city's phone directory; not yet confirmed on their own sites.", es: "Clubes de servicio y de veteranos de la guía telefónica de la ciudad; aún no confirmados en sus propios sitios.", ko: "시 전화번호부에 있는 봉사 단체와 재향군인 단체. 각 단체 사이트에서는 아직 확인하지 않았습니다." },
      url: "https://www.buenapark.com/residents/phone_numbers.php" }
  ],

  events: {
    cityCalendar: "https://www.buenapark.com/calendar.php",
    cityNote: {
      en: "City events aren't in this app yet. Open the city's calendar to see them.",
      es: "Los eventos de la ciudad todavía no están en esta app. Abra el calendario de la ciudad para verlos.",
      ko: "시 행사는 아직 이 앱에 없습니다. 시 달력에서 확인하세요."
    },
    // From the library's calendar, without its closures and board meetings. Each line is the event's page on the
    // library's site, which starts with the date, and its title. The app shows the next five.
    librarySite: "https://www.buenaparklibrary.org/",
    library: [
      ["2026-12-22-read-to-a-bark-dog", "Read to a BARK Dog"],
      ["2026-12-23-boggle", "Boggle"],
      ["2027-01-04-preschool-storytime", "Preschool Storytime"],
      ["2027-01-05-preschool-storytime", "Preschool Storytime"],
      ["2027-01-06-baby-toddler-storytime", "Baby/Toddler Storytime"],
      ["2027-01-07-spanish-english-bilingual-storytime", "Spanish/English Bilingual Storytime"],
      ["2027-01-09-family-storytime", "Family Storytime"],
      ["2027-01-11-junk-journal-evening-5-7pm", "Junk Journal Evening 5-7PM"],
      ["2027-01-11-preschool-storytime", "Preschool Storytime"],
      ["2027-01-12-preschool-storytime", "Preschool Storytime"],
      ["2027-01-12-read-to-a-bark-dog", "Read to a BARK Dog"],
      ["2027-01-13-baby-toddler-storytime", "Baby/Toddler Storytime"],
      ["2027-01-14-adult-book-club-careless-people-by-sarah-wynn-william", "Adult Book Club - Careless People"],
      ["2027-01-14-pajama-rama-storytime", "Pajama-rama Storytime"],
      ["2027-01-14-spanish-english-bilingual-storytime", "Spanish/English Bilingual Storytime"],
      ["2027-01-16-family-storytime", "Family Storytime"],
      ["2027-01-19-preschool-storytime", "Preschool Storytime"],
      ["2027-01-19-teens-study-cafe", "Teens Study Cafe"],
      ["2027-01-20-kid-builder-storytime", "Kid Builder Storytime"],
      ["2027-01-21-spanish-english-bilingual-storytime", "Spanish/English Bilingual Storytime"],
      ["2027-01-21-word-game-night-boggle", "Word Game Night: Boggle"],
      ["2027-01-23-family-storytime", "Family Storytime"],
      ["2027-01-25-chess-club", "Chess Club"],
      ["2027-01-25-preschool-storytime", "Preschool Storytime"],
      ["2027-01-26-preschool-storytime", "Preschool Storytime"],
      ["2027-01-26-teens-build-your-own-bucket-list", "Teens Build Your Own Bucket List"],
      ["2027-01-27-baby-toddler-storytime", "Baby/Toddler Storytime"],
      ["2027-01-27-beginners-origami-hour", "Beginners' Origami Hour"],
      ["2027-01-28-korean-english-bilingual-storytime", "Korean/English Bilingual Storytime"],
      ["2027-01-28-spanish-english-bilingual-storytime", "Spanish/English Bilingual Storytime"],
      ["2027-01-30-family-storytime", "Family Storytime"],
      ["2027-01-30-teens-gaming-cafe", "Teens Gaming Cafe"],
      ["2027-02-01-preschool-storytime", "Preschool Storytime"],
      ["2027-02-02-preschool-storytime", "Preschool Storytime"],
      ["2027-02-03-baby-toddler-storytime", "Baby/Toddler Storytime"],
      ["2027-02-04-spanish-english-bilingual-storytime", "Spanish/English Bilingual Storytime"],
      ["2027-02-06-family-storytime", "Family Storytime"],
      ["2027-02-08-preschool-storytime", "Preschool Storytime"],
      ["2027-02-09-preschool-storytime", "Preschool Storytime"],
      ["2027-02-09-read-to-a-bark-dog", "Read to a BARK Dog"],
      ["2027-02-10-baby-toddler-storytime", "Baby/Toddler Storytime"],
      ["2027-02-11-spanish-english-storytime", "Spanish/English Storytime"],
      ["2027-02-13-family-storytime", "Family Storytime"],
      ["2027-02-16-preschool-storytime", "Preschool Storytime"]
    ]
  },

  library: {
    name: "Buena Park Library District",
    note: { en: "An independent special district, not part of the city.", es: "Un distrito especial independiente, no forma parte de la ciudad.", ko: "시에 속하지 않은 독립 특별구입니다." },
    address: "7150 La Palma Ave, Buena Park, CA 90620",
    temporary: { en: "During renovation the library has moved to 7300 La Palma Ave, Building 10, with reduced services.", es: "Durante la renovación, la biblioteca está en 7300 La Palma Ave, Edificio 10, con servicios reducidos.", ko: "리모델링 기간 동안 도서관은 7300 La Palma Ave, 10동으로 옮겼으며 서비스가 줄었습니다." },
    phone: "(714) 826-4100",
    hours: [
      { days: { en: "Monday to Thursday", es: "Lunes a jueves", ko: "월요일~목요일" }, time: { en: "10:00 a.m. to 8:00 p.m.", es: "10:00 a.m. a 8:00 p.m.", ko: "오전 10시~오후 8시" } },
      { days: { en: "Friday and Saturday", es: "Viernes y sábado", ko: "금요일, 토요일" }, time: { en: "10:00 a.m. to 5:00 p.m.", es: "10:00 a.m. a 5:00 p.m.", ko: "오전 10시~오후 5시" } }
    ],
    // Every closure and early closing the library lists through January 3, 2028. The app shows the next five.
    // Two of the spans cross a Sunday, when the library is closed anyway.
    changes: [
      { from: "2026-12-21", to: "2026-12-23", text: EARLY },
      { from: "2026-12-24", to: "2026-12-26", text: CLOSED },
      { from: "2026-12-28", to: "2026-12-30", text: EARLY },
      { from: "2026-12-31", to: "2027-01-02", text: CLOSED },
      { from: "2027-01-18", to: "2027-01-18", text: CLOSED },
      { from: "2027-02-15", to: "2027-02-15", text: CLOSED },
      { from: "2027-05-31", to: "2027-05-31", text: CLOSED },
      { from: "2027-07-05", to: "2027-07-05", text: CLOSED },
      { from: "2027-09-06", to: "2027-09-06", text: CLOSED },
      { from: "2027-11-11", to: "2027-11-11", text: CLOSED },
      { from: "2027-11-24", to: "2027-11-24", text: EARLY },
      { from: "2027-11-25", to: "2027-11-27", text: CLOSED },
      { from: "2027-12-24", to: "2027-12-27", text: CLOSED },
      { from: "2027-12-28", to: "2027-12-30", text: EARLY },
      { from: "2027-12-31", to: "2028-01-03", text: CLOSED }
    ],
    catalog: "https://buenapark.polarislibrary.com",
    calendar: "https://buenaparklibrary.org/calendar",
    source: "https://www.buenaparklibrary.org/location-and-hours"
  },

  transit: {
    station: { name: "Buena Park Metrolink station", address: "8400 Lakeknoll Dr., Buena Park, CA 90621",
      lines: "91/Perris Valley and Orange County lines",
      parking: { en: "Free parking for Metrolink riders: 302 spaces, 11 accessible. No parking 1 a.m. to 4 a.m.", es: "Estacionamiento gratis para pasajeros de Metrolink: 302 espacios, 11 accesibles. Prohibido estacionar de 1 a.m. a 4 a.m.", ko: "Metrolink 승객 무료 주차: 302면, 장애인 11면. 오전 1시부터 4시까지는 주차할 수 없습니다." },
      url: "https://www.metrolinktrains.com/stations/buena-park/",
      // Which buses stop here comes from OCTA's schedule file. Metrolink's page still says Route 25, but OCTA's Route 25 comes no closer than about 1.2 miles.
      buses: ["29", "29A", "123", "129"], busStop: "Buena Park Metrolink Station" },
    // Bus times are in cities/buena-park-bus.js, made from `file` by scripts/build-bus.mjs.
    // Checked facts below: OCTA's pages, opened on the date in `checked`.
    // The area runs half a mile past the city's edges: Rosecrans Ave, Cerritos Ave, Walker St, and Magnolia St on the city's trash map.
    bus: {
      agency: "OCTA", name: "OC Bus", phone: "(714) 636-7433", checked: "2026-12-22",
      data: "cities/buena-park-bus.js?v=974a8bd9",
      file: "https://octa.net/current/google_transit.zip",
      source: "https://octa.net/about/about-octa/open-data",
      area: { south: 33.8029, west: -118.0466, north: 33.9038, east: -117.9671 },
      names: { "Ent Knotts": "Knott's Berry Farm" }, // OCTA's Route 29 timetable calls this stop "Knotts Berry Farm"
      example: "beach la palma",
      early: { minutes: 10, source: "https://www.octa.net/ebusbook/CompleteBusBook.pdf" }, // page 4, under "Times are estimated": "Please arrive at the bus stop at least 10 minutes early."
      text: { number: "628246", source: "https://www.octa.net/getting-around/bus/oc-bus/rider-tools/text4next" },
      alerts: "https://www.octa.net/getting-around/bus/oc-bus/rider-alerts/rider-alerts",
      tools: "https://octa.net/getting-around/bus/oc-bus/rider-tools/rider-tools-and-apps"
    },
    senior: {
      text: { en: "Senior non-emergency rides to medical visits, grocery shopping, and pharmacy pickups, Tuesday to Thursday, 8:30 a.m. to 1 p.m., suggested $1 each way. The ST*R bus takes residents 60 and older to the Senior Activity Center, shopping, and monthly trips, Monday to Friday.", es: "Viajes para personas mayores a citas médicas, compras y farmacia, martes a jueves de 8:30 a.m. a 1 p.m., donación sugerida de $1 por trayecto. El autobús ST*R lleva a residentes de 60 años o más, de lunes a viernes.", ko: "병원, 장보기, 약국 방문을 위한 노인 비응급 교통편: 화~목 오전 8:30~오후 1시, 편도 1달러 기부 권장. ST*R 버스는 60세 이상 주민을 월~금 시니어 센터, 쇼핑, 월례 나들이에 모십니다." },
      phone: "(714) 236-3870",
      url: "https://www.buenapark.com/city_departments/community_services/seniors___adults_50_plus/senior_transportation.php" }
  },

  services: [
    { name: "Building inspections", phone: "(714) 562-3641", url: "https://www.buenapark.com/city_departments/community_development/building_division/inspection_information.php" },
    { name: "Bulky item pickup (EDCO)", phone: "(714) 522-3577", url: "https://buena-park.edcodisposal.com/residential-waste-services/curbside-pickup/bulky-item-pickup/" },
    { name: "Business license", url: "https://www.buenapark.com/city_departments/finance/business_license.php" },
    { name: "City Council agendas", url: "https://www.buenapark.com/city_departments/city_council/council_agenda.php" },
    { name: "City Council meetings (video)", url: "https://www.buenapark.com/city_departments/city_manager/cable_television/online_video.php" },
    { name: "City jobs", url: "https://www.governmentjobs.com/careers/buenapark" },
    { name: "Classes and recreation sign-up", url: "https://anc.apm.activecommunities.com/buenapark/home?onlineSiteId=0&from_original_cui=true" },
    { name: "Commissions and committees", url: "https://www.buenapark.com/city_departments/city_clerk/commissions_and_committees/index.php" },
    { name: "Disaster preparedness (CERT)", url: "https://www.buenapark.com/residents/disaster_preparedness/cert_training.php" },
    { name: "Fire services (OCFA)", phone: "(714) 573-6000", url: "https://www.buenapark.com/city_departments/fire_services.php" },
    { name: "Maps and GIS data", url: "https://maps.buenapark.com/portal/apps/sites/#/home" },
    { name: "Library catalog", url: "https://buenapark.polarislibrary.com" },
    { name: "Passport services", url: "https://www.buenapark.com/city_departments/city_clerk/passport_services.php" },
    { name: "Planning and zoning", phone: "(714) 562-3620", url: "https://www.buenapark.com/city_departments/community_development/planning_division/index.php" },
    { name: "Police", phone: "(714) 562-3902", url: "https://www.buenapark.com/city_departments/police/index.php" },
    { name: "Request city services", url: "https://www.buenapark.com/how_do_i/contact/index.php" },
    { name: "Senior transportation", phone: "(714) 236-3870", url: "https://www.buenapark.com/city_departments/community_services/seniors___adults_50_plus/senior_transportation.php" },
    { name: "Trash and recycling", phone: "(714) 522-3577", url: "https://www.buenapark.com/city_departments/public_works/utilities/trash_services/index.php" },
    { name: "Transparency and city records", url: "https://www.buenapark.com/city_departments/transparency/index.php" },
    { name: "Water bill (pay on the city's site)", phone: "(714) 562-3721", url: "https://www.buenapark.com/city_departments/finance/water_bill_payment/index.php", placeholder: true }
  ]
};
}
