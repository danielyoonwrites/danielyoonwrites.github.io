// City pack: Buena Park, CA.
// Every fact here was read on the linked official page on the date in `checked`.
// To add a city, copy this file, fill it from that city's own pages, and load it in index.html.
// Anything that stops being true on its own has a date: `until` is the last day it shows.
// `find` holds the everyday words that lead to something in search, in each language. They're never shown. The first ones are
// what most people would type. A + joins words that only count together: "christmas+tree" is found by "christmas tree," but not
// by "tree." A `name` is searched too. Something without `find` is also in another list, which has the words.
window.CITY_PACKS = window.CITY_PACKS || {};
{
const CLOSED = { en: "Closed", es: "Cerrada", ko: "휴관" };
const EARLY = { en: "Closes at 5 p.m.", es: "Cierra a las 5 p.m.", ko: "오후 5시까지" };
window.CITY_PACKS["buena-park"] = {
  id: "buena-park",
  name: { en: "Buena Park", es: "Buena Park", ko: "부에나파크" },
  alsoCalled: ["부에나 파크", "부에나팍", "부에나 팍"], // other ways its name is typed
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
    source: "https://www.buenapark.com/residents/contact_city_hall.php",
    hours: { en: "City Hall is open Monday to Thursday, 7:00 a.m. to 6:00 p.m., except on holidays.", es: "El Ayuntamiento abre de lunes a jueves, de 7:00 a.m. a 6:00 p.m., excepto los días festivos.", ko: "시청은 공휴일을 제외하고 월요일부터 목요일까지 오전 7시부터 오후 6시까지 문을 엽니다." },
    // The holidays the city has given dates for: the first day it's closed, and the day it opens again
    closed: [{ from: "2026-12-23", opens: "2027-01-04", source: "https://www.buenapark.com/city_departments/city_clerk/access_to_public_records.php" }],
    checked: "2026-12-22",
    search: "https://www.buenapark.com/search.php?q=" // where the search box on the city's own site leads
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
    // Not the city's, but nobody should have to hunt for it, so it's on top here and in a search
    { key: "crisis", first: true, label: { en: "988 Suicide and Crisis Lifeline", es: "Línea de Prevención del Suicidio y Crisis 988", ko: "988 자살 및 위기 상담 전화" },
      find: { en: "988, suicide, suicidal, kill+myself, kill+himself, kill+herself, kill+themselves, killing+myself, killing+himself, killing+herself, killing+themselves, killed+himself, killed+herself, die, wish+dead, want+be+dead, better+off+dead, end+life, end+my+life, end+it+all, want+end+it, take+my+life, taking+my+life, take+own+life, took+own+life, dont+want+live, dont+wanna+live, not+want+live, tired+of+living, no+reason+live, no+reason+living, give+up+on+life, giving+up+on+life, cant+go+on, cant+do+this+anymore, cant+take+it+anymore, self+harm, harm+myself, harming+myself, hurt+myself, hurting+myself, cutting+myself, hurt+himself, hurt+herself, hurt+themselves, hurting+himself, hurting+herself, hurting+themselves, cutting+himself, cutting+herself, cutting+themselves, cuts+himself, cuts+herself, jump+off+bridge, jump+off+building, crisis, crisis+line, mental+health, mental+illness, mentally+ill, depression, depressed, anxiety, emotional+distress, hopeless, worthless, panic, panic+attack, lonely, grief, grieving, breakdown, hearing+voices, doesnt+want+live, didnt+want+live", es: "988, suicidio, suicida, suicidarme, suicidarse, matarme, me+matar, quiero+matar, matarse, morir, hacerme+daño, crisis, línea+crisis, salud+mental, depresión, deprimido, deprimida, ansiedad, no+vivir, quitarme+vida, quitarse+vida, desesperado, desesperada, pánico, tristeza, estrés, soledad, autolesión, quitar+vida, quitó+vida, se+matar, acabar+vida, no+seguir+viviendo, no+ganas+vivir, sin+ganas+vivir, morirme, quiero+hacer+daño, se+quiere+hacer+daño, ataque+nervios, siento+solo, siento+sola", ko: "988, 자살, 죽고 싶어요, 자해, 위기+상담, 정신+건강, 우울증, 우울, 불안, 죽고싶, 죽고, 살기+싫, 살고+싶지, 극단적, 극단적+선택, 힘들, 우울해, 공황, 공황장애, 외로워, 외로움, 스트레스, 생명의+전화, 생명의전화, 위기, 정신+상담, 너무+힘들, 마음+힘들, 살기+힘들, 사는+힘들, 요즘+힘들, 정말+힘들, 매일+힘들, 혼자+힘들, 삶+힘들, 인생+힘들, 정신+힘들, 너무+힘든, 너무+힘듭, WHO+힘들, 외로운" },
      text: { en: "If you or someone you know is suicidal or in emotional distress, call 988, day or night. If a life is in danger right now, call 911.", es: "Si usted o alguien que conoce piensa en el suicidio o sufre una crisis emocional, llame al 988, de día o de noche. Si una vida corre peligro en este momento, llame al 911.", ko: "본인이나 아는 사람이 자살을 생각하거나 정서적으로 많이 힘들다면 밤낮 상관없이 988로 전화하세요. 지금 생명이 위험하다면 911에 전화하세요." },
      phone: "988", source: "https://www.usa.gov/features/the-988-lifeline-and-other-mental-health-services", checked: "2026-12-22" },
    { key: "police", label: { en: "Police, non-emergency and dispatch", es: "Policía, para casos que no sean de emergencia", ko: "경찰 비응급 신고 전화" }, phone: "(714) 562-3902", source: "https://www.buenapark.com/city_departments/police/index.php" },
    { key: "policeCounter", label: { en: "Police front counter", es: "Recepción de la policía", ko: "경찰서 민원 창구" }, find: { en: "police station, police front desk, police+report, copy+police+report, copy+report, accident+report, police+report+copy, accident+report+copy", es: "estación de policía, comisaría, recepción+policía, copia+reporte, copia+reporte+policía, reporte+accidente, copia+accidente, copia+reporte+accidente", ko: "경찰서, 경찰서 전화번호, 민원+창구, 경찰+리포트, 폴리스+리포트, 리포트+사본, 사고+리포트, 교통사고+리포트, 교통사고+사본, 사고+사본, 사고+경위서" }, phone: "(714) 562-3950", source: "https://www.buenapark.com/city_departments/police/index.php" },
    { key: "fire", label: { en: "Orange County Fire Authority (the city's fire service)", es: "Autoridad de Bomberos del Condado de Orange (servicio de bomberos de la ciudad)", ko: "오렌지카운티 소방국 (부에나파크 담당)" }, phone: "(714) 573-6000", source: "https://www.buenapark.com/city_departments/fire_services.php" },
    { key: "cityHall", label: { en: "City Hall", es: "Ayuntamiento (City Hall)", ko: "시청" }, phone: "(714) 562-3500", source: "https://www.buenapark.com/residents/contact_city_hall.php" },
    { key: "waterEmergency", label: { en: "Water emergencies, after hours only", es: "Emergencias de agua, solo fuera del horario de oficina", ko: "수도 긴급 상황 (업무 시간 외에만)" }, phone: "(714) 562-3902", source: "https://www.buenapark.com/city_departments/finance/water_bill_payment/index.php" },
    { key: "waterBilling", label: { en: "Water billing (English, Spanish, or Korean)", es: "Facturación de agua (inglés, español o coreano)", ko: "수도 요금 문의 (영어, 스페인어, 한국어)" }, phone: "(714) 562-3721", source: "https://www.buenapark.com/city_departments/finance/water_bill_payment/index.php" },
    { key: "senior", label: { en: "Senior Center and senior rides", es: "Centro y transporte para personas mayores", ko: "시니어 센터 및 시니어 교통 서비스" }, find: { en: "senior center, senior, senior+citizen, senior+citizens, elderly, older+adults, senior+activities, seniors, retired, retirement, retiree, retirees, grandma, grandpa, grandparents, grandmother, grandfather", es: "personas mayores, adultos+mayores, tercera+edad, ancianos, centro para personas mayores, centro de ancianos, jubilado, jubilada, jubilados, viejitos, abuelo, abuela, abuelos, abuelitos, adulto+mayor, persona+mayor, gente+mayor, abuelita, abuelito", ko: "시니어 센터, 시니어, 노인, 노인 센터, 노인복지관, 노인회관, 경로당, 어르신, 부모님, 할머니, 할아버지, 은퇴, 은퇴자, 실버, 시니어+프로그램, 시니어+활동, 탁구, 피클볼, 당구" }, phone: "(714) 236-3870", source: "https://www.buenapark.com/city_departments/community_services/seniors___adults_50_plus/senior_transportation.php" },
    { key: "library", label: { en: "Buena Park Library", es: "Biblioteca de Buena Park", ko: "부에나파크 도서관" }, phone: "(714) 826-4100", source: "https://buenaparklibrary.org/about-us" },
    { key: "trash", label: { en: "Trash and bulky item pickup (EDCO)", es: "Basura y recolección de artículos voluminosos (EDCO)", ko: "쓰레기 및 대형 폐기물 수거 (EDCO)" }, phone: "(714) 522-3577", source: "https://www.buenapark.com/city_departments/public_works/utilities/trash_services/index.php" },
    { key: "hazwaste", label: { en: "Household hazardous waste hotline (county)", es: "Línea de desechos domésticos peligrosos (condado)", ko: "가정 유해 폐기물 상담 (카운티)" }, find: { en: "hazardous waste, toxic+waste, paint, old paint, battery, chemicals, motor+oil, oil, used+oil, pesticide, e+waste, ewaste, electronics, old+gasoline, batteries, light+bulb, light+bulbs, lightbulbs, fluorescent, propane, antifreeze, bleach, old+computer, old+phone, old+laptop, ink+cartridge, aerosol, cooking+oil, throw+computer, broken+computer, dispose+computer, recycle+computer, recycle+laptop, throw+laptop, recycle+phone", es: "desechos peligrosos, residuos peligrosos, pintura, pintura vieja, batería, pilas, productos+químicos, químicos, aceite+motor, aceite, pesticidas, solventes, gasolina+vieja, baterías, focos, foco+fundido, propano, tanque+propano, electrónicos, computadora+vieja, celular+viejo, cloro, veneno, tirar+computadora, computadora+descompuesta, reciclar+computadora, tíner, insecticida, foco+quemado, foco+quemó", ko: "유해 폐기물, 위험+폐기물, 페인트, 배터리, 건전지, 화학 물질, 화학+약품, 엔진+오일, 폐유, 살충제, 농약, 전자+폐기물, 휘발유+버리, 형광등, 전구, 부탄가스, 프로판, 밧데리, 전자제품, 컴퓨터+버리, 노트북+버리, 식용유, 폐식용유, 잉크, 컴퓨터+버리기, 노트북+버리기, 핸드폰+버리기, 핸드폰+버리, 컴퓨터+버려요, 컴퓨터+버리는, 노트북+버려요, 핸드폰+버려요, 아이폰+버리기, 아이폰+버리" }, phone: "(714) 834-6752", source: "https://www.buenapark.com/city_departments/public_works/utilities/trash_services/index.php" },
    { key: "bus", label: { en: "OC Bus information (OCTA)", es: "Información de OC Bus (OCTA)", ko: "OC Bus 안내 (OCTA)" }, phone: "(714) 636-7433", source: "https://octa.net/planmytrip/" }
  ],
  fireStations: [
    "Station 61, 7440 La Palma Avenue",
    "Station 62, 7780 Artesia Boulevard",
    "Station 63, 9120 Holder Street"
  ],

  report: [
    { key: "danger", emergency: true,
      label: { en: "Someone is in danger, or there is a fire or crime happening now", es: "Alguien está en peligro, hay un incendio o se está cometiendo un delito", ko: "위험에 처한 사람이 있거나, 지금 화재나 범죄가 일어나고 있어요" },
      find: { en: "911, help, help+now, help+right+now, sos, emergency, medical+emergency, danger, ambulance, paramedics, call+police, call+cops, need+police, need+cops, send+police, fire, house on fire, smoke, flames, burning, sparks, sparking, explosion, exploded, bomb, carbon+monoxide, heart attack, stroke, chest+pain, chest+hurts, face+drooping, slurred+speech, not breathing, breathe, cant+breathe, trouble+breathing, hard+breathe, suffocating, choking, strangled, strangling, drowning, overdose, poisoned, poisoning, swallowed, swallowing, ate+pills, took+pills, many+pills, drank+bleach, drank+poison, electrocuted, electric+shock, allergic+reaction, bee+sting, snake+bite, snake+bit, unconscious, unresponsive, wake up, passed+out, passing+out, collapsed, fainted, seizure, WHO+not+moving, cant+move+arm, cant+move+leg, cant+feel+leg, bleeding, bleeding+out, lots+blood, much+blood, losing+blood, coughing+blood, vomiting+blood, throwing+up+blood, cut+badly, deep+cut, cut+finger, hurt, injured, injury, hit+head, broken+leg, broke+leg, broken+arm, broke+arm, broken+hip, broke+hip, broken+bone, broke+bone, broken+neck, broke+neck, i+fell, WHO+fell, WHO+fallen, fell+stairs, fell+ladder, fell+roof, cant+get+up, im+dying, am+dying, WHO+dying, into+labor, wife+labor, contractions, giving+birth, baby+is+coming, her+water+broke, wife+water+broke, water+broke+pregnant, dog+bit, dog+bite, dog+biting, bitten, accident, car accident, car crash, crashed, wreck, car+hit, hit+my+car, hit+WHO+car, run+over, got+hit, car+flipped, car+upside, car+overturned, truck+flipped, truck+overturned, drunk+driver, drunk+driving, road+rage, shooting, shots+fired, gunshot, gunshots, gunpoint, got+shot, been+shot, was+shot, weapon, gun, has+gun, with+gun, got+gun, gun+house, gun+home, gun+street, gun+outside, gun+neighbor, gun+shots, gun+fired, gun+school, gun+pointed, stabbing, stabbed, knife, fight, beating, beaten, beat+up, hits+me, hit+me, hitting+me, hitting+WHO, hit+wife, hit+husband, hit+kid, hit+child, hit+baby, hit+mom, hit+girlfriend, hit+boyfriend, beat+me, beats+me, beat+wife, beat+kid, beat+child, punched, punching, slapped, kicked+me, attack, attacked, assault, assaulted, rape, raped, raping, molested, abuse, abused, abusing, abusive, domestic+violence, domestic+dispute, trafficking, murder, murdered, kill+me, kill+us, kill+him, kill+her, kill+them, kill+WHO, killing+WHO, killed+WHO, was+killed, got+killed, threatened+kill, threatening+kill, death+threat, wants+hurt+me, trying+hurt+me, following+me, follows+me, followed+me, being+followed, chasing+me, chased+me, im+scared, scared+of+WHO, afraid+of+WHO, scared+go+home, afraid+go+home, dont+feel+safe, ex+outside, kidnapped, kidnapping, abducted, hostage, robbery, robbed, robbing, carjacking, carjacked, intruder, prowler, break+in, breaking+in, breaking+into, trying+break+into, broke+into+house, broke+into+home, broken+into+house, trying+open+door, trying+get+inside, banging+door, pounding+door, kicking+door, thief+house, thief+inside, burglar+house, burglar+home, burglar+inside, someone+inside, someone+in+my+house, stranger+house, stranger+backyard, stranger+yard, man+backyard, someone+is+in+backyard, someone+is+in+yard, missing+child, lost+child, missing+person, WHO+missing, WHO+is+lost, WHO+got+lost, WHO+disappeared, WHO+ran+away, runaway, WHO+wandered, wandered+off, cant+find+WHO, im+trapped, WHO+trapped, are+trapped, were+trapped, trapped+inside, trapped+elevator, stuck+elevator, WHO+locked+car, WHO+hot+car, dog+hot+car, dog+locked+car, WHO+left+alone, WHO+home+alone, power+line+down, power+line+fell, power+line+fallen, power+line+ground, power+line+hanging, power+pole+down, power+pole+fell, downed+line, downed+wire, fallen+wire, wire+down, wire+ground, wire+hanging, live+wire, transformer+blew, tree+fell+house, tree+fell+car, tree+on+house, tree+on+car", es: "911, ayuda, ayúdame, ayúdeme, ayúdenme, auxilio, socorro, emergencia, emergencia+médica, peligro, ambulancia, paramédicos, incendio, fuego, lumbre, humo, quema, quemó, quemando, quemado, explosión, explotó, amenaza+bomba, hay+bomba, ataque al corazón, infarto, derrame+cerebral, dio+derrame, embolia, dolor+pecho, duele+pecho, no respira, respirando, asfixia, ahogando, sobredosis, envenenado, electrocutado, reacción+alérgica, convulsión, convulsiones, inconsciente, despierta, desmayó, desmayo, desmayada, sangra, sangrando, mucha+sangre, herido, herida, heridos, me+caí, WHO+cayó, cayó+mayor, cayó+escaleras, muriendo, se+va+morir, trabajo+parto, dolores+parto, contracciones, dando+luz, rompió+fuente, viene+bebé, perro+mordió, perro+mordida, perro+atacó, perro+atacando, accidente, accidente de carro, choque, chocó, chocaron, chocó+carro, chocaron+carro, pegaron+carro, atropellado, atropellaron, borracho+manejando, disparos, dispararon, balazos, balacera, tiroteo, pistola, arma, cuchillo, apuñalado, pelea, golpea, golpeando, golpeó, me+pega, me+pegan, me+pegó, me+pegaron, le+pega, le+pegó, les+pega, me+pegando, le+pegando, está+pegando, están+pegando, ataque, abuso, abuso+sexual, agresión+sexual, ataque+sexual, violación, violación+sexual, violaron, violada, violencia doméstica, me+quiere+matar, me+quieren+matar, nos+quiere+matar, nos+quieren+matar, me+va+matar, me+van+matar, quiere+matarme, quieren+matarme, va+matarme, van+matarme, quiere+matar+a, quieren+matar+a, amenaza+muerte, me+quiere+hacer+daño, me+quieren+hacer+daño, quiere+hacerme+daño, quieren+hacerme+daño, me+siguiendo, están+siguiendo, secuestro, asalto, asaltando, robando, meterse, ladrón+casa, hay+ladrón, ladrón+adentro, hay+alguien+casa, hay+alguien+adentro, WHO+metió+casa, WHO+entró+casa, alguien+entrar+casa, entraron+casa, metieron+casa, niño+perdido, niña+perdida, persona+perdida, persona+desaparecida, WHO+está+perdido, WHO+está+perdida, se+perdió+WHO, WHO+desaparecido, WHO+desaparecida, WHO+desapareció, no+encuentro+hijo, no+encuentro+hija, atrapado, atrapada, cable+caído, cable+cayó, cables+cayeron, árbol+cayó+casa, árbol+cayó+carro, árbol+encima+casa, árbol+encima+carro, hijo+perdido, hija+perdida", ko: "911, 119, 112, 도와주세요, 도와줘, 도와줘요, 도움, 살려주세요, 응급, 응급실, 긴급, 비상, 위험, 구급차, 앰뷸런스, 화재, 불, 불났어요, 불났, 불이야, 산불, 연기, 타는+냄새, 탄+냄새, 폭발, 폭탄, 심장마비, 심근경색, 심정지, 뇌졸중, 뇌출혈, 중풍, 가슴+통증, 가슴+아파요, 가슴+아프, 가슴+답답, 호흡+곤란, 호흡+힘들, 숨쉬기, 숨+쉬, 숨+못쉬, 숨+안쉬, 숨+쉬겠, 숨+막혀, 숨막혀, 숨+차, 숨차, 질식, 익사, 물+빠졌, 약물+과다, 과다복용, 과다+복용, 오버도즈, 약+많이+먹, 감전, 알레르기+반응, 알러지+반응, 경련, 발작, 의식, 의식+불명, 기절, 쓰러졌, 쓰러져, 쓰러지, 쓰러진+사람, 넘어졌, 넘어져, 넘어지셨, 떨어져서+다쳤, 다쳤, 부상, 출혈, 피나, 피가+나, 화상+입었, 화상+입은, 죽어가, 진통, 양수+터졌, 아기+나오, 아기+나와, 개+물렸, 개+물었, 개+물려, 개+공격, 사고, 교통사고, 뺑소니, 차+치였, 차+박았, 차+받았, 차+들이받, 음주+운전, 총, 총소리, 총격, 칼, 싸움, 폭행, 구타, 때려, 때렸, 맞았, 맞고+있, 학대, 가정+폭력, 가정폭력, 성폭행, 성폭력, 강간, 죽이려, 죽인다, 죽이겠, 살해, 해치려, 협박, 스토커, 따라와, 쫓아와, 납치, 강도, 침입, 들어오려, 도둑+집, 도둑+들어, 도둑+들었, 누가+집+들어, 모르는+사람+집, 낯선+사람+집, 실종, 미아, WHO+없어졌, 치매+없어졌, WHO+안+보여, WHO+잃어버렸, 길+잃었, 길+잃어, 갇혔, 전선+끊어졌, 전선+끊겼, 전선+떨어, 전깃줄, 나무+넘어졌+집, 나무+넘어졌+차, 나무+쓰러졌+집, 나무+쓰러졌+차, 나무+집+덮, 화상" },
      action: { en: "Call 911.", es: "Llame al 911.", ko: "911에 전화하세요." }, phone: "911" },
    // The number is in the city's phone directory. What to do is from https://www.ready.gov/safety-skills
    { key: "gas", first: true,
      label: { en: "Smell of gas", es: "Olor a gas", ko: "가스 냄새" },
      find: { en: "smell gas, smells+gas, gas+leak, gas+smell, natural gas, gas+company, gas+emergency, gas, rotten+eggs, socalgas, gas+leaking, leaking+gas, gas+leaks, gas+house, gas+home, gas+apartment, gas+kitchen, gas+stove, gas+street, gas+outside, gas+call, gas+number, gas+line, gas+pipe, gas+pipes, gas+pipe+broke, gas+pipe+broken, gas+line+broke, gas+line+broken, hit+gas+line, smell+something, strange+smell, weird+smell, funny+smell", es: "olor+gas, huele+gas, fuga+gas, escape+gas, gas natural, compañía+gas, gas, socalgas, gas+casa, gas+cocina, gas+apartamento, gas+estufa, gas+calle, gas+afuera, gas+llamo, gas+llamar, gas+teléfono, gas+número, fugas+gas, sale+gas, saliendo+gas, tirando+gas, tubo+gas, huevo+podrido, tubería+gas, rompió+tubo+gas, rompió+tubería+gas, tubo+gas+roto", ko: "가스 냄새, 가스 누출, 가스 누설, 가스 새는 곳, 가스+회사, 가스, 천연가스, 도시가스, socalgas, 가스+새, 개스, 가스+집, 가스+집에서, 가스+부엌, 가스+주방, 가스+아파트, 가스+전화, 가스+전화번호, 가스+신고, 가스+밖, 계란+썩은, 달걀+썩은, 가스관, 가스+배관, 가스+밸브, 가스+터졌" },
      action: { en: "Get everyone out first. From a safe place outside, call the gas company, SoCalGas. If someone is in danger, call 911.", es: "Primero salgan todos. Desde un lugar seguro afuera, llame a la compañía de gas, SoCalGas. Si alguien está en peligro, llame al 911.", ko: "먼저 모두 밖으로 나가세요. 건물 밖 안전한 곳에서 가스 회사(SoCalGas)에 전화하세요. 위험에 처한 사람이 있으면 911에 전화하세요." },
      who: "SoCalGas", phone: "(800) 427-2200", source: "https://www.buenapark.com/residents/phone_numbers.php", checked: "2026-12-22" },
    { key: "police",
      label: { en: "Suspicious activity or a crime that is over", es: "Actividad sospechosa o un delito que ya pasó", ko: "수상한 사람이나 행동, 또는 이미 끝난 범죄" },
      find: { en: "suspicious person, suspicious car, suspicious+activity, theft, thief, stolen, stolen car, stolen+package, package+theft, burglary, break+in, robbery, robbed, vandalism, crime, report a crime, police report, trespassing, scam, fraud, broken+into, broke+into, breaking+into, stole, steal, stealing, mugged, shoplifting, hit+run, vandalized, smashed, broken+window, identity+theft, stalker, stalking, harassment, harassing, threats, threatening, drugs, drug+dealer, prowler, missing+package, missing+person, strange+person, strange+man, gang, gangs, broke+into+house, broke+into+home, broken+into+house, break+into, trying+break+in, burglar, car+hit, hit+my+car, crashed+car, threatened, burglar+house, burglar+home, wont+leave", es: "persona sospechosa, carro sospechoso, actividad+sospechosa, robo, robaron, ladrón, carro robado, paquete robado, vandalismo, crimen, delito, reporte de policía, denuncia, denunciar, estafa, fraude, metieron, quebraron, vidrio+carro, vidrio+roto, ladrones, ratero, rateros, asaltaron, amenaza, amenazas, acoso, acosando, drogas, vendiendo+drogas, estafaron, paquete, paquetes, chocaron+fueron, pandillas, sospechoso, sospechosos, gente+rara, rondando, alguien+metió, cartera, entraron+casa, metieron+casa, ladrón+casa, chocaron+carro, pegaron+carro, chocó+carro, WHO+metió+casa, WHO+entró+casa", ko: "수상한 사람, 수상한 차, 도난, 도난 신고, 도둑, 절도, 차량 도난, 택배 도난, 빈집+털이, 털이, 강도, 기물 파손, 범죄, 범죄 신고, 경찰 신고, 무단 침입, 사기, 훔쳐, 훔쳤, 훔쳐갔, 훔쳐감, 털렸, 털림, 유리창, 유리+깨, 뺑소니, 협박, 스토킹, 스토커, 마약, 소매치기, 보이스피싱, 신분+도용, 명의+도용, 택배, 이상한+사람, 이상한+차, 갱, 112, 유리+깨졌, 유리+깼, 도둑+집, 도둑+들어, 도둑+들었, 누가+집+들어, 차+박았, 차+받았, 차+들이받, 도둑맞았, 도둑맞은, 도둑+맞았" },
      action: { en: "Call police non-emergency dispatch.", es: "Llame al número de la policía para casos que no sean de emergencia.", ko: "경찰 비응급 신고 번호로 전화하세요." }, phone: "(714) 562-3902", source: "https://www.buenapark.com/city_departments/police/index.php" },
    { key: "water",
      label: { en: "Water leak or main break after hours", es: "Fuga de agua o tubería principal rota, fuera del horario de oficina", ko: "업무 시간 외 누수 또는 수도관 파열" },
      find: { en: "water leak, leak, leaking, leaking pipe, burst pipe, broken pipe, main+break, water+main, water outage, water+emergency, water+shut, shutoff, burst, pipe, pipes, gushing, water+everywhere, water+running+street, no+water, water+off, water+out, house+flooding, house+flooded, flooded+basement, flooding+kitchen, flooding+bathroom, burst+pipe, pipe+burst", es: "fuga de agua, fuga, tubería rota, tubo roto, corte+agua, emergencia+agua, tubo, tubos, reventó, reventado, reventada, cañería, tirando+agua, saliendo+agua, sale+agua, gotea, goteando, falta+agua, inundó+casa, casa+inundada, inundó+cocina, inundó+baño, reventó+tubo, tubo+reventado, reventó+tubería, agua+entró+casa, agua+metió+casa, agua+entrando+casa", ko: "누수, 물+새는, 수도관, 수도관 파열, 배관 파열, 단수, 수도 고장, 수도+긴급, 물+새, 물+세, 물+안나와, 파이프, 배관, 터졌, 파열, 물바다, 물난리, 집+침수, 집+물난리, 집+물+넘쳐, 집+물+넘치, 파이프+터졌, 배관+터졌, 수도관+터졌" },
      action: { en: "Call the after-hours water emergency line.", es: "Llame al número de emergencias de agua que atiende fuera del horario de oficina.", ko: "업무 시간 외 수도 긴급 번호로 전화하세요." }, phone: "(714) 562-3902", source: "https://www.buenapark.com/city_departments/finance/water_bill_payment/index.php" },
    { key: "graffiti",
      label: { en: "Graffiti", es: "Grafiti", ko: "낙서 (그래피티)" },
      find: { en: "graffiti, tagging, spray+paint, vandalism, tagged, tagger, taggers, painted+wall, writing+wall, spray+painted", es: "grafiti, graffiti, pintas, rayones, vandalismo, letras+pared, letras+pintadas, pintadas, pared+pintada, rayaron, rayado, rayada, borrar, borra, borran, pintaron+barda, pintaron+pared", ko: "낙서, 낙서 제거, 벽+낙서, 그래피티, 그라피티, 스프레이, 벽+글씨, 벽+페인트, 벽+그림, 담+낙서" },
      action: { en: "Use the city's request form and pick \"Graffiti Removal Program.\"", es: "Use el formulario de la ciudad y elija \"Graffiti Removal Program\".", ko: "시 서비스 요청 양식(영어)에서 \"Graffiti Removal Program\"을 선택하세요." }, url: "https://www.buenapark.com/how_do_i/contact/index.php" },
    { key: "code",
      label: { en: "Property problem, such as junk, overgrowth, or a code violation", es: "Problema en una propiedad, como basura acumulada, maleza o una infracción del código municipal", ko: "쌓인 잡동사니, 무성한 잡초, 시 규정 위반 등 집이나 건물 문제" },
      find: { en: "code enforcement, code violation, junk, junk in yard, messy yard, neighbor's yard, neighbor, overgrown, weeds, tall+grass, lawn, parking+lawn, abandoned car, abandoned vehicle, junk car, property maintenance, unpermitted+construction, hoarder, hoarding, trash+yard, dirty+yard, dead+grass, illegal+unit, illegal+construction, renting+garage, living+garage, vacant, abandoned+house, abandoned+building, blight, squatters", es: "infracción+código, código municipal, código, yarda sucia, yarda del vecino, vecino, maleza, hierba+alta, zacate, pasto+alto, carro abandonado, vehículo abandonado, carro descompuesto, propiedad+descuidada, construcción sin permiso, tiradero, cochinero, mugrero, basura+yarda, basura+vecino, patio+sucio, casa+abandonada, garaje+rentando, garaje+rentado, garaje+rentan, yerba, hierba, monte+alto, lote+baldío, terreno+baldío, pasto, violación+código, abandonada, violación+permiso, violación+ordenanza, violación+zonificación", ko: "규정 위반, 코드 위반, 코드 인포스먼트, 잡초, 마당, 지저분한 마당, 이웃, 이웃집, 옆집, 버려진 차, 방치된 차, 방치 차량, 고장난 차, 주택 관리, 불법 건축, 무허가 공사, 쓰레기+마당, 쓰레기+쌓, 폐가, 빈집, 빈+집, 불법+개조, 차고+개조, 풀, 풀+무성, 옆집+쓰레기, 잔디, 잡동사니" },
      action: { en: "Use the city's request form and pick \"Code Enforcement.\"", es: "Use el formulario de la ciudad y elija \"Code Enforcement\".", ko: "시 서비스 요청 양식(영어)에서 \"Code Enforcement\"를 선택하세요." }, url: "https://www.buenapark.com/how_do_i/contact/index.php" },
    { key: "streets",
      label: { en: "Street, sidewalk, or daytime water problem", es: "Problema en la calle o la banqueta, o con el agua en horario de oficina", ko: "도로나 보도 문제, 또는 업무 시간 중 수도 문제" },
      find: { en: "pothole, pot+hole, street repair, road repair, road damage, sidewalk, side+walk, broken sidewalk, curb, gutter, sewer, storm+drain, drain, manhole, tree, tree trimming, fallen tree, tree branch, traffic signal, stoplight, stop sign, street sign, shopping+cart, illegal dumping, dumping, alley, water+pressure, water leak, leak, leaking, water meter, water+smell, water+taste, public+works, hole+street, hole+road, cracked+sidewalk, crack+sidewalk, uneven+sidewalk, branch, branches, roots, stump, traffic+light, crosswalk, speed+bump, sign+down, sewage, clogged+drain, dumped, trash+alley, trash+street, brown+water, dirty+water, cloudy+water, water+color, hydrant, flooded+street, street+flooding, tree+fell+house, tree+fell+car, tree+on+house, tree+on+car, tree+fell, tree+fall, tree+dying, tree+dead, fire+hydrant", es: "bache, hoyo en la calle, reparar calle, calle dañada, banqueta, acera, banqueta rota, cordón, alcantarilla, alcantarillado, drenaje, desagüe, árbol, podar árbol, árbol+caído, rama, semáforo, señal de alto, carrito+supermercado, carrito+compras, basura+tirada, callejón, presión+agua, medidor de agua, fuga de agua, fuga, obras+públicas, hoyo, hoyos, coladera, drenaje+tapado, tapado, tapada, semáforo+descompuesto, poste, árbol+tirado, ramas, raíces, banqueta+levantada, tope, agua+café, agua+sucia, agua+amarilla, aguas+negras, hidrante, tiraron+basura, calle+inundada, letrero, árbol+cayó+casa, árbol+cayó+carro, árbol+encima+casa, árbol+encima+carro, árbol+cayó, árbol+muriendo, árbol+seco, bache+carretera, hoyo+carretera, bache+golpeé", ko: "포트홀, 도로, 도로 파손, 도로 보수, 도로 수리, 보도, 인도, 보도 파손, 보도블록, 배수구, 하수구, 하수도, 맨홀, 나무, 가로수, 나뭇가지, 쓰러진+나무, 나무+쓰러져, 나무+쓰러졌, 신호등, 교통+신호, 표지판, 쇼핑+카트, 불법 투기, 무단 투기, 골목, 수압, 계량기, 누수, 구멍, 길+구멍, 도로+구멍, 싱크홀, 아스팔트, 하수구+막, 막혔, 막힘, 나무+뿌리, 횡단보도, 과속방지턱, 녹물, 흙탕물, 물+색, 물+냄새, 소화전, 버려진+쓰레기, 버려진+가구, 길+물, 신호등+고장, 나무+넘어졌+집, 나무+넘어졌+차, 나무+쓰러졌+집, 나무+쓰러졌+차, 나무+집+덮, 나무+넘어졌, 나무+넘어져, 나무+죽어가, 나무+죽었" },
      action: { en: "Use the city's request form and pick \"Public Works Department.\"", es: "Use el formulario de la ciudad y elija \"Public Works Department\".", ko: "시 서비스 요청 양식(영어)에서 \"Public Works Department\"를 선택하세요." }, url: "https://www.buenapark.com/how_do_i/contact/index.php" },
    { key: "bulky",
      label: { en: "Large items to throw away", es: "Objetos grandes para tirar", ko: "버려야 할 큰 물건 (대형 폐기물)" },
      find: { en: "bulky item, bulk pickup, large item, big item, large+trash, couch, sofa, mattress, bed, furniture, old furniture, refrigerator, fridge, stove, oven, washer, dryer, washing+machine, appliance, tv, television, microwave, air+conditioner, heater, water+heater, computer+monitor, haul away, junk+removal, junk+pickup, mattresses, couches, desk, table, chair, chairs, dresser, recliner, dishwasher, freezer, box+spring, bed+frame, carpet, rug, old+tv, broken+tv", es: "objeto+grande, cosas+grandes, basura+grande, artículos voluminosos, muebles, mueble, sofá, sillón, colchón, cama, refrigerador, refri, estufa, horno, lavadora, secadora, electrodomésticos, televisión, televisor, tele, microondas, aire+acondicionado, calentador, calentador+agua, cosas+viejas, mesa, silla, sillas, escritorio, ropero, congelador, lavaplatos, alfombra, tiliches, tirar+muebles, sacar+muebles, voluminoso, boiler, chatarra, fierro+viejo", ko: "대형 폐기물, 대용량 물품, 대형+쓰레기, 큰+쓰레기, 벌크, 가구, 가구 버리기, 소파, 매트리스, 침대, 냉장고, 세탁기, 건조기, 가전제품, 가전, 텔레비전, 티비, tv, 전자레인지, 에어컨, 온수기, 스토브, 쇼파, 책상, 의자, 식탁, 옷장, 서랍장, 장롱, 냉동고, 식기세척기, 카펫, 큰+물건, 폐가전" },
      action: { en: "Call EDCO at least two days before your trash day. Pickup is free up to three times a year for residential customers.", es: "Llame a EDCO al menos dos días antes de su día de basura. La recolección es gratis hasta tres veces al año para clientes residenciales.", ko: "쓰레기 수거일 최소 이틀 전에 EDCO에 전화하세요. 가정 고객은 1년에 3번까지 무료입니다." }, phone: "(714) 522-3577", source: "https://www.buenapark.com/city_departments/public_works/utilities/trash_services/index.php" },
    { key: "trash",
      label: { en: "Missed trash pickup", es: "No recogieron la basura", ko: "쓰레기를 수거해 가지 않았어요" },
      find: { en: "missed+trash, missed+pickup, missed+collection, trash not picked up, garbage not picked up, trash not collected, skipped, skipped+trash, skipped+recycling, missed+recycling, still+full, bins+full, bin+full, trash+full, truck+came, truck+come, trash+truck", es: "no recogieron la basura, no recogen la basura, basura no recogida, no pasó la basura, no pasaron por la basura, no han recogido la basura, no han recogido los botes, no recogieron los botes, no recogieron el reciclaje, bote+lleno, botes+llenos, sigue+lleno, llevaron+basura, pasó+camión+basura", ko: "미수거, 쓰레기 안 가져감, 쓰레기 안 가져갔어요, 쓰레기 안 치움, 비워갔, 비워, 가져갔, 안가져가, 안가져갔, 쓰레기차+왔, 쓰레기+그대로, 쓰레기통+그대로" },
      action: { en: "Call EDCO, the trash company.", es: "Llame a EDCO, la empresa de basura.", ko: "쓰레기 수거 업체 EDCO에 전화하세요." }, phone: "(714) 522-3577", url: "https://www.buenapark.com/city_departments/public_works/utilities/trash_services/index.php" },
    { key: "building",
      label: { en: "Building inspection", es: "Inspección de construcción", ko: "건축 검사" },
      find: { en: "building inspection, inspection, inspector, schedule inspection, building permit, permit, construction, remodel, remodeling, roof, electrical, plumbing, permits, patio, patio+cover, deck, shed, pergola, carport, new+kitchen, kitchen+remodel, kitchen+permit, redo+kitchen, new+bathroom, bathroom+remodel, bathroom+permit, redo+bathroom, window+replacement, new+windows, solar+panels, contractor, contractors, build, building, wiring, demolition, roofing, plan+check, blueprints, old+permits", es: "inspección, inspección de construcción, inspector, permiso de construcción, permiso, permiso+eléctrico, construcción, remodelación, remodelar, techo, plomería, permisos, permiso+construir, construir, cocina+nueva, remodelar+cocina, permiso+cocina, baño+nuevo, remodelar+baño, permiso+baño, ventanas, contratista, paneles+solares, demolición, planos, casita, instalación+eléctrica", ko: "건축 검사, 건물 검사, 공사 검사, 인스펙션, 검사 예약, 건축 허가, 퍼밋, 허가, 건축, 공사, 리모델링, 화장실+공사, 욕실+공사, 욕실+리모델링, 주방+공사, 주방+리모델링, 지붕, 창문, 전기+공사, 배관+공사, 시공, 철거, 도면, 태양광+허가, 집수리, 집+고치" },
      // The number is an answering machine for inspection requests only, so the words can't promise a person.
      action: { en: "Get your permit first. Then ask at least one day ahead: leave a message at this number, or request online from the city's page.", es: "Primero obtenga su permiso. Luego pida la inspección al menos un día antes: deje un mensaje en este número o solicítela en línea desde la página de la ciudad.", ko: "먼저 건축 허가(퍼밋)를 받으세요. 그다음 검사받을 날의 최소 하루 전까지 이 번호로 메시지를 남기거나 시 페이지에서 온라인으로 신청하세요." }, phone: "(714) 562-3641", url: "https://www.buenapark.com/city_departments/community_development/building_division/inspection_information.php" },
    { key: "other",
      label: { en: "Something else", es: "Otra cosa", ko: "기타" },
      action: { en: "Use the city's request form and pick the closest department, or call City Hall.", es: "Use el formulario de la ciudad y elija el departamento que más se relacione con su problema, o llame al Ayuntamiento.", ko: "시 서비스 요청 양식(영어)에서 가장 관련 있는 부서를 고르거나 시청에 전화하세요." }, phone: "(714) 562-3500", url: "https://www.buenapark.com/how_do_i/contact/index.php" }
  ],

  groups: [
    { need: "say", name: { en: "City commissions and committees", es: "Comisiones y comités de la ciudad", ko: "시 위원회" },
      find: { en: "commission, committee, planning+commission, board, join a commission, advisory+board, volunteer, get involved, serve, commissions, commissioner, apply+commission, boards", es: "comisión, comité, comisión+planificación, voluntario, voluntariado, participar, comisiones, comisionado, comités", ko: "위원회, 커미션, 기획 위원회, 도시 계획 위원회, 자문 위원회, 위원, 위원 지원, 자원봉사, 시정+참여, 위원회+신청, 위원+신청" },
      text: { en: "Seven resident advisory bodies: Climate Action, Cultural Engagement, Community Services, Navigation Center Oversight, Planning, and Traffic and Transportation Commissions, and the Community Development Block Grant Committee. Any resident can apply through the City Clerk.", es: "Siete grupos de residentes que asesoran a la ciudad: las comisiones de Acción Climática, Participación Cultural, Servicios Comunitarios, Supervisión del Navigation Center, Planificación, y Tráfico y Transporte, y el comité de Subvención en Bloque para el Desarrollo Comunitario (CDBG). Cualquier residente puede postularse a través de la Secretaría Municipal (City Clerk).", ko: "주민 자문 기구 7곳: 기후 행동, 문화 참여, 지역사회 서비스, 내비게이션 센터(노숙인 쉼터) 감독, 도시 계획, 교통 위원회와 지역사회개발 보조금(CDBG) 위원회. 주민이라면 누구나 시 서기실(City Clerk)을 통해 지원할 수 있습니다." },
      url: "https://www.buenapark.com/city_departments/city_clerk/commissions_and_committees/index.php" },
    { need: "say", name: { en: "City Council agendas", es: "Agendas del Concejo Municipal", ko: "시의회 회의 안건" },
      find: { en: "city council, officials, elected+officials, council, council agenda, agenda, council meeting, city council meeting, council member, councilmember, mayor, public comment, minutes, speak at council, councilman, councilwoman, city+meeting, city+meetings, public+hearing, ordinance, representative, next+meeting", es: "concejo, concejo municipal, consejo, consejo municipal, consejo de la ciudad, agenda, orden+día, reunión del concejo, junta del concejo, cabildo, concejal, alcalde, alcaldesa, comentario+público, actas, minutas, junta, juntas, junta+ciudad, reunión, reuniones, sesión, representante, ordenanza, audiencia+pública, regidor, presidente+municipal", ko: "시의회, 시의회 안건, 시의회 회의, 의회, 안건, 의제, 회의, 회의록, 시의원, 시장, 공개+발언, 미팅, 회의 일정, 시의회 일정, 공청회, 조례, 시장님" },
      text: { en: "Agendas for upcoming council meetings.", es: "Agendas de las próximas reuniones del concejo.", ko: "앞으로 열릴 시의회 회의의 안건입니다." },
      url: "https://www.buenapark.com/city_departments/city_council/council_agenda.php" },
    { need: "prepare", name: "West County CERT",
      find: { en: "cert, disaster, disaster preparedness, emergency+preparedness, preparedness, earthquake, emergency+kit, emergency+training, disaster training, volunteer, disasters, prepare, prepared, earthquakes, emergency+supplies, go+bag, survival, emergency+plan, big+one", es: "cert, desastre, preparación+desastres, preparación+emergencias, terremoto, temblor, sismo, kit+emergencia, voluntario, voluntariado, desastres, prepararse, preparado, mochila+emergencia, simulacro, plan+emergencia", ko: "cert, 재난, 재난 대비, 재해, 지진, 지진 대비, 비상+대비, 비상+용품, 재난 교육, 자원봉사, 대피, 비상+식량, 비상+배낭, 생존, 대비, 재난+훈련, 비상약" },
      text: { en: "Trains volunteers in disaster response for Buena Park and five other cities. The city doesn't run its own CERT program.", es: "Capacita a voluntarios para responder a desastres en Buena Park y otras cinco ciudades. La ciudad no tiene su propio programa CERT.", ko: "지역사회 비상 대응팀(CERT)입니다. 부에나파크와 다른 5개 도시의 재난 대응 자원봉사자를 교육합니다. 시에서 따로 운영하는 CERT 프로그램은 없습니다." },
      url: "https://www.buenapark.com/residents/disaster_preparedness/cert_training.php" },
    { need: "help", name: "Friendly Center",
      find: { en: "family resource center, family services, family help, families, food, food+pantry, food+distribution, free food, counseling, parenting, basic needs, emergency+assistance, ged, high+school+equivalency, social+services, therapy, therapist, counselor, counciling, marriage+counseling, rent+help, help+rent, rent+assistance, diapers, formula, clothes, clothing, low+income, struggling, financial+help, resume, job+help, find+job, eviction, evicted, single+mom, fell+behind, behind+rent, behind+bills, WHO+fell+behind, stressed, stress, overwhelmed", es: "centro+recursos+familiares, familia, ayuda familiar, comida, despensa, alimentos, comida gratis, consejería, crianza, servicios+sociales, terapia, terapeuta, psicólogo, psicóloga, consejero, ayuda+renta, pañales, fórmula, ropa, bajos+ingresos, bajos+recursos, ayuda+económica, desalojo, corrieron+casa, corriendo+casa, corrió+casa, correr+casa, mamá+soltera, estampillas, consejera, clases+padres, renta+atrasada, atrasado+renta, atrasada+renta, atrasados+renta, ayudarme+renta, ayudan+renta, ayuden+renta, pagar+renta, estrés, estresado, estresada", ko: "프렌들리 센터, 가족 지원, 가족 센터, 상담, 가족 상담, 식품, 식료품, 무료+식품, 음식, 푸드+뱅크, 푸드+스탬프, 부모 교육, 생활+지원, 사회+복지, 복지, 테라피, 심리+상담, 심리상담, 부부상담, 부부+상담, 렌트+지원, 렌트비+도움, 기저귀, 분유, 저소득, 저소득층, 생활+어려운, 어려운+가정, 생활비, 생활고, 싱글맘, 한부모, 공짜+음식, 생활+힘들, 생활+어려, 형편, 정신+상담, 검정고시, 먹고살기, 돈+없, 경제적, 월세+지원, 월세+도움, 월세+도와주세요, 월세+밀렸, 월세+밀려, 월세+못, 렌트비+지원, 렌트비+도와주세요, 렌트비+밀렸, 렌트비+못, 렌트+도움, 렌트+도와주세요, 렌트+밀렸, 위기+가정, 스트레스" },
      text: { en: "Food, counseling, parenting classes, and other help for families, on the lower floor of the Buena Park Community Center at 6688 Beach Blvd.", es: "Comida, consejería, clases para padres y otra ayuda para familias, en el piso inferior del Centro Comunitario, 6688 Beach Blvd.", ko: "식품, 상담, 부모 교육 등 가족을 위한 지원. 6688 Beach Blvd. 커뮤니티 센터 아래층." },
      url: "https://www.buenapark.com/city_departments/community_services/family_resource_center.php" },
    { need: "help", name: "Community Action Partnership",
      find: { en: "food, senior food, food assistance, food help, food+bank, groceries, free food, hungry, food+box, food+boxes, meals, free+meals, lunch, senior+lunch, grocery, starving", es: "comida, alimentos, banco+comida, banco+alimentos, ayuda con comida, comida gratis, comida para personas mayores, hambre, despensas, caja+comida, almuerzo, almuerzos, comidas, estampillas, morir+hambre, muriendo+hambre, muero+hambre", ko: "식품, 식품 지원, 노인 식품, 음식, 무료+식품, 푸드+뱅크, 식료품, 배고파, 배고프, 점심, 시니어+점심, 도시락, 무료+급식, 급식, 공짜+음식, 음식+나눔" },
      text: { en: "Food assistance for seniors, at 7600 Crescent Ave.", es: "Ayuda con alimentos para personas mayores, 7600 Crescent Ave.", ko: "시니어 식품 지원, 7600 Crescent Ave." },
      url: "https://www.buenaparklibrary.org/community-resources-for-adults" },
    { need: "help", name: "Buena Park Navigation Center",
      find: { en: "homeless, homeless shelter, shelter, homelessness, housing, housing help, place+sleep, place+stay, sleep+tonight, somewhere+sleep, nowhere+go, eviction, evicted, kicked+out, living+car, live+car, sleeping+car, sleeping+street, encampment, tent, tents, housing+crisis", es: "refugio, albergue, sin+hogar, personas+sin+hogar, desamparado, vivienda, ayuda de vivienda, lugar+dormir, dónde+dormir, dormir+calle, dormir+carro, viviendo+carro, vivo+carro, duermo+carro, corrieron+casa, corriendo+casa, corrió+casa, correr+casa, desalojo, desalojaron, indigente, indigentes, sin casa, no+tengo+hogar, no+tengo+vivir, quedé+sin+casa, crisis+vivienda, me+corrieron+casa, me+echaron+casa, me+sacaron+casa, echaron+casa, sacaron+casa", ko: "노숙자, 노숙인, 홈리스, 쉼터, 쉘터, 보호소, 주거, 주거 지원, 주택 지원, 잘+곳, 쫓겨났, 퇴거, 갈+곳+없, 차에서+자, 차+생활, 집+없, 텐트, 노숙, 셸터, 주거+위기, 주거+불안정" },
      text: { en: "A temporary homeless shelter that takes people by referral only, not walk-ins. To ask for a referral, call the city's Homeless Outreach Team.", es: "Un albergue temporal para personas sin hogar. No se puede llegar directamente: hace falta una referencia. Para pedirla, llame al equipo de la ciudad que ayuda a personas sin hogar (Homeless Outreach Team).", ko: "지낼 곳이 없는 분을 위한 임시 쉼터입니다. 담당 기관에서 소개받은 분만 들어갈 수 있고, 소개 없이 바로 찾아가면 들어갈 수 없습니다. 소개를 받으려면 시 노숙인 지원팀(Homeless Outreach Team)에 전화하세요." },
      who: "Homeless Outreach Team", phone: "(714) 236-3877", url: "https://www.buenapark.com/residents/navigation_center.php" },
    { need: "families", name: "Buena Park Collaborative",
      find: { en: "school, school+district, students, student support, families, schools, elementary, elementary+school, middle+school, high+school, kindergarten, enroll, enrollment, bullying, bullied, bully, teacher, tutor, tutoring, backpack, backpacks, school+supplies, special+education", es: "escuela, distrito+escolar, escolar, estudiantes, familias, escuelas, primaria, secundaria, preparatoria, kínder, inscribir+escuela, bullying, bulin, acoso+escolar, maestra, maestro, mochila, mochilas, útiles, tutoría", ko: "학교, 학군, 교육구, 학생, 학생 지원, 학부모, 초등학교, 중학교, 고등학교, 유치원, 입학, 왕따, 괴롭힘, 학폭, 선생님, 책가방, 학용품, 과외" },
      text: { en: "Connects the school district with local agencies to support students and families. Its page lists no direct contact.", es: "Conecta al distrito escolar con agencias locales para apoyar a estudiantes y familias. Su página no da un contacto directo.", ko: "교육구와 지역 기관을 연결해 학생과 가족을 지원합니다. 해당 페이지에 직접 연락처는 없습니다." },
      url: "https://emery.bpsd.us/community-engagement-clone/buena-park-collaborative" },
    { need: "clubs", name: { en: "Service clubs and veterans groups", es: "Clubes de servicio y grupos de veteranos", ko: "봉사 단체와 재향군인 단체" },
      find: { en: "club, service club, veterans, american+legion, vfw, elks, boys+girls+club, womans club, historical+society, historical, history, volunteer, clubs, veteran, boys+girls, social+club", es: "club, veteranos, legión+americana, club+niños, sociedad+histórica, histórica, voluntario, clubes, veterano", ko: "클럽, 동호회, 봉사 단체, 재향군인, 참전용사, 보훈, 역사+단체, 자원봉사, 참전+용사, 퇴역+군인, 베테랑, 향군" },
      text: { en: "American Legion Post 354, Elks Lodge 2046, VFW Post 8954, Buena Park Woman's Club, Buena Park Historical Society, and Boys and Girls Club of Buena Park. Listed in the city's phone directory; not yet confirmed on their own sites.", es: "American Legion Post 354, Elks Lodge 2046, VFW Post 8954, Buena Park Woman's Club, Buena Park Historical Society y Boys and Girls Club of Buena Park. Están en el directorio telefónico de la ciudad; aún no se han confirmado en sus propios sitios web.", ko: "American Legion Post 354, Elks Lodge 2046, VFW Post 8954, Buena Park Woman's Club, Buena Park Historical Society, Boys and Girls Club of Buena Park. 시 전화번호부에 있는 단체이며, 각 단체 사이트에서는 아직 확인하지 않았습니다." },
      url: "https://www.buenapark.com/residents/phone_numbers.php" }
  ],

  events: {
    cityCalendar: "https://www.buenapark.com/calendar.php",
    cityNote: {
      en: "City events aren't in this app yet. Open the city's calendar to see them.",
      es: "Los eventos de la ciudad todavía no están en esta app. Abra el calendario de la ciudad para verlos.",
      ko: "시 행사는 아직 이 앱에 없습니다. 시 행사 일정에서 확인하세요."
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
    note: { en: "An independent special district, not part of the city.", es: "Es un distrito especial independiente y no forma parte de la ciudad.", ko: "시청과 별도로 운영되는 독립 기관(특별구)입니다." },
    address: "7150 La Palma Ave, Buena Park, CA 90620",
    temporary: { en: "During renovation the library has moved to 7300 La Palma Ave, Building 10, with reduced services.", es: "Durante la renovación, la biblioteca está en 7300 La Palma Ave, Edificio 10, con servicios reducidos.", ko: "리모델링 공사 동안 도서관은 7300 La Palma Ave, 10동(Building 10)에서 임시로 운영하며, 서비스는 평소보다 줄었습니다." },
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
    station: { name: { en: "Buena Park Metrolink station", es: "Estación de Metrolink de Buena Park", ko: "부에나파크 메트로링크역" },
      find: { en: "train, train station, metrolink, station parking, commuter+train, rail, trains, train+schedule, train+times, train+ticket, last+train, union+station, metro, park+ride", es: "tren, estación de tren, metrolink, estacionamiento de la estación, trenes, último+tren, boleto+tren, horario+tren, metro", ko: "기차, 기차역, 전철, 전철역, 메트로링크, 역, 역 주차, 주차장, 열차, 지하철, 통근+열차, 기차표, 기차 시간, 유니언+스테이션, 메트로" },
      address: "8400 Lakeknoll Dr., Buena Park, CA 90621",
      lines: { en: "91/Perris Valley and Orange County lines", es: "Líneas 91/Perris Valley y Orange County", ko: "91/Perris Valley 노선, Orange County 노선" },
      parking: { en: "Free parking for Metrolink riders: 302 spaces, 11 accessible. No parking 1 a.m. to 4 a.m.", es: "Estacionamiento gratis para pasajeros de Metrolink: 302 espacios, 11 de ellos para personas con discapacidad. Prohibido estacionar de 1 a.m. a 4 a.m.", ko: "메트로링크(Metrolink) 승객 무료 주차 302면, 장애인 주차 11면. 새벽 1시부터 4시까지는 주차할 수 없습니다." },
      url: "https://www.metrolinktrains.com/stations/buena-park/",
      // Which buses stop here comes from OCTA's schedule file. Metrolink's page still says Route 25, but OCTA's Route 25 comes no closer than about 1.2 miles.
      buses: ["29", "29A", "123", "129"], busStop: "Buena Park Metrolink Station" },
    // Bus times are in cities/buena-park-bus.js, made from `file` by scripts/build-bus.mjs.
    // Checked facts below: OCTA's pages, opened on the date in `checked`.
    // The area runs half a mile past the city's edges: Rosecrans Ave, Cerritos Ave, Walker St, and Magnolia St on the city's trash map.
    bus: {
      agency: "OCTA", name: "OC Bus", phone: "(714) 636-7433", checked: "2026-12-22",
      routes: ["25", "26", "29", "29A", "30", "33", "35", "38", "42", "42A", "46", "50", "83", "123", "129", "529"], // the same ones as in the data file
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
      text: { en: "Senior non-emergency rides to medical visits, grocery shopping, and pharmacy pickups, Tuesday to Thursday, 8:30 a.m. to 1 p.m., with a suggested donation of $1 each way. The ST*R bus takes residents 60 and older to the Senior Activity Center, shopping, and monthly trips, Monday to Friday.", es: "Viajes para personas mayores (no para emergencias) a citas médicas, al supermercado y a la farmacia, de martes a jueves, de 8:30 a.m. a 1 p.m.; donación sugerida de $1 por trayecto. El autobús ST*R lleva a residentes de 60 años o más al Centro de Actividades para Personas Mayores, de compras y a paseos mensuales, de lunes a viernes.", ko: "병원이나 약국에 가거나 장을 볼 때 이용하는 시니어 차량 서비스입니다(응급 상황 제외). 화~목 오전 8:30~오후 1시에 운행하며, 편도 1달러 기부를 권장합니다. ST*R 버스는 월~금에 60세 이상 주민을 시니어 센터, 마켓, 월례 나들이 장소까지 태워 드립니다." },
      phone: "(714) 236-3870",
      url: "https://www.buenapark.com/city_departments/community_services/seniors___adults_50_plus/senior_transportation.php" }
  },

  services: [
    { name: { en: "Building inspections", es: "Inspecciones de construcción", ko: "건축 검사" },
      phone: "(714) 562-3641", url: "https://www.buenapark.com/city_departments/community_development/building_division/inspection_information.php" },
    { name: { en: "Bulky item pickup (EDCO)", es: "Recolección de artículos voluminosos (EDCO)", ko: "대형 폐기물 수거 (EDCO)" },
      phone: "(714) 522-3577", url: "https://buena-park.edcodisposal.com/residential-waste-services/curbside-pickup/bulky-item-pickup/" },
    { name: { en: "Business license", es: "Licencia comercial", ko: "사업자 등록증 (비즈니스 라이선스)" },
      find: { en: "business license, business, start a business, open a business, open a store, home+business, new business, renew business license, license, company, sell, selling, sell+food, vendor, street+vendor, food+truck, food+cart, self+employed, dba, llc, shop+open, restaurant+open, start+company", es: "licencia de negocio, licencia comercial, negocio, abrir un negocio, permiso de negocio, negocio+casa, empresa, licencia, tienda, vender, vender+comida, vendedor, vendedora, ambulante, puesto, puesto+comida, venta+comida, puesto+tacos, abrir+restaurante, abrir+tienda, comercio, vendiendo", ko: "사업자 등록증, 사업+면허, 영업+면허, 비즈니스 라이선스, 비즈니스 라이센스, 비즈니스, 사업자 등록, 사업자, 영업 허가, 영업, 사업, 가게, 창업, 개업, 자영업, 장사, 노점, 노점상, 판매, 음식+판매, 푸드트럭, 식당+개업, 식당+오픈, 가게+오픈, 사업체, 프리랜서" },
      url: "https://www.buenapark.com/city_departments/finance/business_license.php" },
    { name: { en: "City Council agendas", es: "Agendas del Concejo Municipal", ko: "시의회 회의 안건" },
      url: "https://www.buenapark.com/city_departments/city_council/council_agenda.php" },
    { name: { en: "City Council meetings (video)", es: "Reuniones del Concejo Municipal (video)", ko: "시의회 회의 (영상)" },
      find: { en: "council video, council meeting video, watch council meeting, council+meeting+online, live+council+meeting, livestream, bptv, tv+channel, recording, recordings, recorded, watch+meeting, watch+council, youtube, replay, streaming, stream, past+meetings", es: "video del concejo, ver+reunión+concejo, reunión+concejo+vivo, canal+ciudad, grabación, grabado, ver+junta, ver+concejo, junta+vivo, reunión+vivo, transmisión, youtube", ko: "시의회 영상, 시의회 방송, 시의회 생중계, 회의 영상, 회의 생중계, 녹화, 다시보기, 유튜브, 라이브, 중계, 시의회+보기, 회의+보기" },
      url: "https://www.buenapark.com/city_departments/city_manager/cable_television/online_video.php" },
    { name: { en: "City jobs", es: "Empleos de la ciudad", ko: "시 채용 정보" },
      find: { en: "job, city jobs, employment, career, hiring, job openings, job application, work for the city, work, jobs, summer+job, teen+job, internship, intern, part+time, vacancies, vacancy, openings, human+resources", es: "trabajo, empleo, vacantes, carrera, contratando, solicitud de empleo, trabajar para la ciudad, empleos, trabajos, chamba, buscar+trabajo, busco+trabajo, trabajo+verano, medio+tiempo, vacante, contratan, contrataciones, contratación", ko: "일자리, 채용, 채용+공고, 구인, 구직, 취업, 직장, 직업, 공무원, 알바, 아르바이트, 파트타임, 인턴, 사람+뽑, 시청+취업, 여름+일자리, 이력서, 취직" },
      url: "https://www.governmentjobs.com/careers/buenapark" },
    { name: { en: "Classes and recreation sign-up", es: "Inscripción a clases y recreación", ko: "강좌 및 레크리에이션 등록" },
      find: { en: "class, classes, lessons, recreation, sign up for classes, class registration, sports, youth sports, tennis, basketball, soccer, volleyball, karate, self+defense, yoga, zumba, dance, gymnastics, cpr, first+aid, drivers+ed, fitness, gym, preschool, playschool, summer+camp, camp, garden, community garden, activities, community services, kids classes, art, art+class, music+lessons, piano, guitar, ballet, martial+arts, tumbling, cheer, cheerleading, toddler, toddlers, after+school, baseball, softball, pickleball, football, golf, crafts, photography+class, exercise, league, leagues, learn, hobby, hobbies, swim, swimming, swim+lessons, aqua+aerobics, rec, parks+rec, parks+recreation", es: "clases, lecciones, cursos, recreación, inscripción a clases, deportes, tenis, básquetbol, baloncesto, fútbol, voleibol, karate, defensa+personal, yoga, zumba, baile, gimnasia, primeros+auxilios, gimnasio, preescolar, campamento, campamento+verano, jardín comunitario, actividades, clases para niños, aprender, clases+inglés, arte, clases+música, piano, guitarra, ballet, artes+marciales, béisbol, ejercicio, manualidades, danza, liga, nadar, natación, clases+natación", ko: "강좌, 수업, 강습, 클래스, 레크리에이션, 레크레이션, 수강 신청, 강좌 등록, 스포츠, 운동, 체육, 테니스, 농구, 축구, 배구, 가라테, 호신술, 요가, 줌바, 댄스, 춤, 체조, 심폐소생술, 응급처치, 헬스장, 피트니스, 유아원, 여름+캠프, 캠프, 텃밭, 커뮤니티 가든, 취미, 어린이 수업, 레슨, 배우기, 배우, 미술, 그림, 발레, 태권도, 피아노, 영어+수업, 방과후, 야구, 피클볼, 에어로빅, 탁구, 공예, 뜨개질, 교실, 수영, 프리스쿨" },
      url: "https://anc.apm.activecommunities.com/buenapark/home?onlineSiteId=0&from_original_cui=true" },
    { name: { en: "Commissions and committees", es: "Comisiones y comités", ko: "위원회" },
      url: "https://www.buenapark.com/city_departments/city_clerk/commissions_and_committees/index.php" },
    { name: { en: "Disaster preparedness (CERT)", es: "Preparación para desastres (CERT)", ko: "재난 대비 (CERT)" },
      url: "https://www.buenapark.com/residents/disaster_preparedness/cert_training.php" },
    { name: { en: "Fire services (OCFA)", es: "Servicios de bomberos (OCFA)", ko: "소방 서비스 (OCFA)" },
      find: { en: "fire department, fire, smoke, fire station, firefighter, firehouse, fire+authority, ocfa, smoke detector, smoke+alarm, fire+alarm, alarm+beeping, fire+inspection, fire+marshal, fire+prevention, fire+safety, fire+extinguisher, extinguisher", es: "bomberos, bombero, incendio, humo, departamento de bomberos, estación de bomberos, ocfa, detector de humo, alarma+humo, alarma+incendio, extintor, inspección+incendio, prevención+incendio", ko: "소방서, 소방, 화재, 연기, 소방관, 소방국, 소방청, ocfa, 연기 감지기, 감지기, 화재경보기, 화재 경보기, 경보기, 소화기, 화재+예방, 소방+점검, 산불" },
      phone: "(714) 573-6000", url: "https://www.buenapark.com/city_departments/fire_services.php" },
    { name: { en: "Maps and GIS data", es: "Mapas y datos GIS", ko: "지도 및 GIS 데이터" },
      find: { en: "map, maps, city map, gis, zoning map, city+limits, city+boundary, boundary, boundaries, what+city, which+city, parcel, property+lines", es: "mapa, mapas, mapa de la ciudad, mapa de zonificación, gis, límites, límite+ciudad, qué+ciudad, parcela", ko: "지도, 시 지도, 구역+지도, gis, 시+경계, 경계, 어느+도시, 필지" },
      url: "https://maps.buenapark.com/portal/apps/sites/#/home" },
    { name: { en: "Library catalog", es: "Catálogo de la biblioteca", ko: "도서관 도서 검색" },
      find: { en: "book, library book, catalog, borrow books, renew books, reserve+book, dvd, ebook, books, novel, novels, audiobook, audiobooks, ebooks, comics, magazines, overdue, borrow, dvds", es: "libro, libros, catálogo, buscar libros, sacar libros, renovar libros, libros+español, libros+niños, revistas, audiolibros, novela, novelas, libro+electrónico", ko: "책, 도서, 도서 검색, 책 검색, 책+대출, 도서+대출, 책 연장, 책 예약, 전자책, 한국+책, 한국어+책, 책+찾기, 책+빌리, 책+반납, 소설, 만화책, 만화, 잡지, 오디오북, 연체, 반납, 디비디" },
      url: "https://buenapark.polarislibrary.com" },
    { name: { en: "Passport services", es: "Servicios de pasaporte", ko: "미국 여권 신청" },
      find: { en: "passport, passport appointment, passport application, apply for passport, new passport, renew passport, passport+renewal, child passport, passports, kids+passport, lost+passport", es: "pasaporte, cita de pasaporte, solicitar pasaporte, sacar pasaporte, renovar pasaporte, pasaportes, pasaporte+niño, papeles+pasaporte, WHO+perdió+pasaporte, perdí+pasaporte", ko: "여권, 여권 신청, 여권 예약, 여권 발급, 여권 갱신, 패스포트, 여권+서류, 미국+여권, 아이+여권, 어린이+여권, WHO+여권+잃어버렸, 여권+잃어버렸" },
      url: "https://www.buenapark.com/city_departments/city_clerk/passport_services.php" },
    { name: { en: "Planning and zoning", es: "Planificación y zonificación", ko: "도시 계획 및 조닝" },
      find: { en: "planning, zoning, planner, adu, granny+flat, accessory+dwelling+unit, room addition, fence, wall, setback, lot+size, short+term+rental, airbnb, home+occupation, zoning+code, general+plan, land+use, patio, patio+cover, pergola, gazebo, shed, deck, carport, driveway, second+unit, back+house, guest+house, tiny+house, build+house, add+room, fence+height, garage+conversion", es: "planificación, zonificación, planeación, adu, ampliación+casa, agregar+cuarto, cerca, barda, alquiler+corto+plazo, airbnb, uso+suelo, casita, cuarto+extra, construir, construir+casa, agrandar, ampliar, ampliación, patio+techado, cochera, garaje+convertir, altura+cerca, renta+corto+plazo, reja, segunda+unidad", ko: "도시 계획, 조닝, 용도 지역, 용도+구역, adu, 별채, 증축, 담장, 울타리, 펜스, 단기+임대, 에어비앤비, 토지+이용, 담장+높이, 높이+제한, 집+짓, 뒤채, 데크, 파티오, 창고, 차고+개조, 방+추가, 부속 주택, 차고+방" },
      phone: "(714) 562-3620", url: "https://www.buenapark.com/city_departments/community_development/planning_division/index.php" },
    { name: { en: "Police", es: "Policía", ko: "경찰" },
      find: { en: "police, police department, police phone number, non+emergency, nonemergency, cops, officer, dispatch, sheriff, police+number, not+emergency, not+an+emergency", es: "policía, departamento de policía, teléfono de la policía, policías, número+policía, no+emergencia, no+es+emergencia, policía+no+emergencia", ko: "경찰, 경찰 전화번호, 경찰국, 비응급, 비긴급, 폴리스, 순찰, 경찰관" },
      phone: "(714) 562-3902", url: "https://www.buenapark.com/city_departments/police/index.php" },
    { name: { en: "Request city services", es: "Solicitar servicios de la ciudad", ko: "시 서비스 요청" },
      find: { en: "request form, city request, service request, contact the city, email the city, complaint, file+complaint, complain, suggestion, suggestions, suggest, idea, ideas, complaints, ask+city, question+city, message+city, write+city", es: "formulario, solicitar servicios, contactar a la ciudad, queja, hacer una queja, sugerencia, sugerencias, quejas, quejarme, pregunta+ciudad, mensaje+ciudad, escribir+ciudad, reclamo", ko: "민원, 민원 신청, 요청 양식, 불만, 불편 신고, 건의, 시청 문의, 컴플레인, 제안, 건의+사항, 문의+사항, 불만+접수, 시청+이메일" },
      url: "https://www.buenapark.com/how_do_i/contact/index.php" },
    { name: { en: "Senior transportation", es: "Transporte para personas mayores", ko: "시니어 교통 서비스" },
      find: { en: "senior ride, senior transportation, senior+bus, ride, ride+doctor, medical+ride, elderly transportation, mom+drive, dad+drive, longer+drive, anymore+drive, anymore+driving, stopped+driving, doctor+appointment+ride, appointment+ride, wheelchair, dialysis, grandma+ride, grandpa+ride", es: "transporte para personas mayores, transporte para ancianos, transporte, transporte+médico, transporte+doctor, viaje+doctor, llevar+doctor, lleva+doctor, lleve+doctor, llevar+cita, mamá+doctor, papá+doctor, abuela+doctor, abuelo+doctor, silla+ruedas, raite, aventón, cita+médica, cita+doctor, adulto+mayor, persona+mayor", ko: "노인 교통, 노인 차량, 시니어+버스, 시니어 교통, 병원+교통편, 병원+차량, 병원+라이드, 라이드, 병원+데려, 병원+모셔, 병원+픽업, 운전+못, 휠체어, 부모님+병원, 어머니+병원, 아버지+병원, 할머니+병원, 할아버지+병원, 셔틀, 교통편, 병원+차, 차편" },
      phone: "(714) 236-3870", url: "https://www.buenapark.com/city_departments/community_services/seniors___adults_50_plus/senior_transportation.php" },
    { name: { en: "Trash and recycling", es: "Basura y reciclaje", ko: "쓰레기 및 재활용" },
      find: { en: "trash, garbage, rubbish, waste, trash day, trash+schedule, trash company, edco, recycling, recycle, recycle bin, trash can, trash bin, trash cart, new trash can, green waste, yard+waste, organic waste, food+waste, food+scraps, grass+clippings, leaves, fallen+leaves, compost, christmas+tree, bin, bins, blue+bin, green+bin, black+bin, broken+bin, extra+bin, bigger+bin, new+bin, cardboard, bottles, cans, plastic, styrofoam, dumpster", es: "basura, día de basura, horario+basura, compañía de basura, edco, reciclaje, reciclar, bote de basura, contenedor, desechos orgánicos, desechos+jardín, hojas, hojas+secas, desperdicios, restos+comida, composta, árbol+navidad, bote, botes, bote+roto, bote+azul, bote+verde, bote+negro, cartón, botellas, latas, plástico", ko: "쓰레기, 쓰레기 버리는 날, 쓰레기 회사, 쓰레기 업체, 재활용, 분리수거, 분리배출, 리사이클, 쓰레기통, 쓰레기차, 음식물 쓰레기, 음식물, 유기물, 정원+쓰레기, 조경+폐기물, 낙엽, 녹색+통, 녹색통, edco, 크리스마스+트리, 파란+통, 검은+통, 쓰레기통+고장, 쓰레기통+교체, 재활용품, 박스, 상자, 플라스틱, 페트병, 스티로폼, 리싸이클, 종이, 캔, 유리병, 빈+병" },
      phone: "(714) 522-3577", url: "https://www.buenapark.com/city_departments/public_works/utilities/trash_services/index.php" },
    { name: { en: "Transparency and city records", es: "Transparencia y registros públicos", ko: "정보 공개 및 공공 기록" },
      find: { en: "public records, public records request, records, city records, transparency, budget, city budget, salaries, salary, financial+report, old+permits, past+permits, permit+history, city+documents, contracts, city+spending, city+spend, tax+money, taxes+spent, expenses, audit", es: "registros públicos, documentos públicos, registros, transparencia, presupuesto, salarios, sueldos, gastos, gastan, gasta+dinero, impuestos+gastan, contratos, auditoría, permisos+viejos", ko: "정보+공개, 정보+공개+청구, 공공 기록, 공공 문서, 공문서, 기록, 투명성, 예산, 시 예산, 연봉, 세금+쓰, 지출, 계약, 감사+보고서, 재정, 허가+기록" },
      url: "https://www.buenapark.com/city_departments/transparency/index.php" },
    { name: { en: "Water bill", es: "Factura de agua", ko: "수도 요금" },
      find: { en: "water bill, pay water bill, water payment, water, water account, water service, start water service, stop water service, water+shut, shutoff, trash+bill, utility bill, utilities, autopay, water rates, water+discount, senior+discount, turn+water+on, water+on, start+water, water+new+house, water+moving, moved, high+water+bill, water+company, water department, past+due, due+date", es: "factura de agua, recibo de agua, pagar el agua, pago de agua, agua, cuenta de agua, servicio de agua, corte+agua, cortaron+agua, pago+automático, tarifas de agua, descuento+agua, descuento+mayores, servicios+públicos, conectar+agua, poner+agua, abrir+agua, agua+nombre, recibo+alto, recibo+caro, agua+cara, compañía de agua, cobro+agua, mudar, mudé, mudarme, pagando+agua", ko: "수도 요금, 수도 요금 납부, 수도 요금 고지서, 수도세, 물세, 물값, 수도, 물, 수돗물, 수도 신청, 수도 개통, 수도+사용료, 단수, 청구서, 고지서, 자동+납부, 유틸리티, 워터+빌, 워터빌, 물+연결, 수도+연결, 이사+수도, 수도+명의, 수도비, 요금+많이, 이사, 명의+변경, 페이먼트, 빌" },
      text: { en: "Pay on the city's site. Questions by phone in English, Spanish, or Korean.", es: "Se paga en línea, en el sitio web de la ciudad. Atienden preguntas por teléfono en inglés, español o coreano.", ko: "시 웹사이트에서 납부하세요. 전화 문의는 영어, 스페인어, 한국어로 가능합니다." },
      phone: "(714) 562-3721", url: "https://www.buenapark.com/city_departments/finance/water_bill_payment/index.php" }
  ]
};
}
