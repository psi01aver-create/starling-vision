import React, { useState, useEffect } from "react";
import { Search, Mic, Plus, X, MapPin, ChevronDown, Megaphone, Check, Phone, AlertTriangle, CheckCircle2, Camera } from "lucide-react";

// ---------- Design tokens ----------
const T = {
  ink: "#10201D",
  bg: "#F1F3EF",
  card: "#FFFFFF",
  teal: "#1B6E6B",
  tealDeep: "#0E3E3C",
  amber: "#E8A33D",
  mint: "#4FD8C4",
  line: "#DCE0DA",
  sub: "#5C6B65",
  warn: "#C1531F",
};

const STANDARD_BLANKS = [55, 60, 65, 70, 75, 80];
const MATERIALS = [
  { index: 1.5, density: 1.32, name: "1.50 (CR-39)" },
  { index: 1.56, density: 1.3, name: "1.56" },
  { index: 1.6, density: 1.3, name: "1.60" },
  { index: 1.67, density: 1.2, name: "1.67" },
  { index: 1.74, density: 1.47, name: "1.74" },
];

// ---------- Optics math helpers ----------
function sagFromPower(diameter, powerD, index) {
  const p = Math.abs(Number(powerD));
  if (!p) return 0;
  const R = ((Number(index) - 1) * 1000) / p; // mm
  const r = Number(diameter) / 2;
  return (r * r) / (2 * R);
}
function edgeCenterThickness(diameter, powerD, index, refThickness) {
  const sag = sagFromPower(diameter, powerD, index);
  if (Number(powerD) < 0) {
    return { center: Number(refThickness), edge: Number(refThickness) + sag, sag };
  }
  return { center: Math.max(Number(refThickness) - sag, 0.6), edge: Number(refThickness), sag };
}
function decentrationCalc(A, DBL, PD) {
  const fpd = Number(A) + Number(DBL);
  return (fpd - Number(PD)) / 2;
}
function prismByPrentice(powerD, decMm) {
  return Math.abs(Number(powerD) * Number(decMm)) / 10;
}
function toVector(S, C, Ax) {
  const M = Number(S) + Number(C) / 2;
  const rad = (Number(Ax) * Math.PI) / 180;
  const J0 = (-Number(C) / 2) * Math.cos(2 * rad);
  const J45 = (-Number(C) / 2) * Math.sin(2 * rad);
  return { M, J0, J45 };
}
function fromVector(M, J0, J45) {
  const C = -2 * Math.sqrt(J0 * J0 + J45 * J45);
  let axisDeg = (0.5 * Math.atan2(J45, J0) * 180) / Math.PI;
  if (axisDeg < 0) axisDeg += 180;
  if (axisDeg <= 0) axisDeg = 180;
  const S = M - C / 2;
  return { S, C, Ax: Math.round(axisDeg) };
}
function volumeWeight(diameter, avgThicknessMm, density) {
  const rCm = Number(diameter) / 2 / 10;
  const tCm = avgThicknessMm / 10;
  const volumeCm3 = Math.PI * rCm * rCm * tCm;
  return volumeCm3 * density;
}

// ---------- i18n ----------
const STR = {
  ru: {
    tagline: "Сеть оптик Казахстана",
    tabs: { demand: "Спрос", offer: "Предложения", ads: "Объявления" },
    searchPlaceholder: "Поиск: линзы, оправы, мастер...",
    calcTitle: "Калькуляторы",
    block1: "Блок 1 · Базовые расчёты",
    block2: "Блок 2 · Мастер-оптик",
    block3: "Блок 3 · Продавец-консультант",
    calc1: "Транспозиция цилиндра",
    calc2: "Минимальный диаметр",
    calc3: "Толщина линзы",
    calc4: "Децентрация и призма",
    calc5: "Вертексная поправка",
    calc6: "Сферический эквивалент",
    calc7: "Сила в косом меридиане",
    calc8: "Близь / промежуточное расстояние",
    calc9: "Результирующая призма",
    calc10: "Диаметр заготовки",
    calc11: "Наклон и изгиб оправы",
    calc12: "Вертикальный дисбаланс",
    calc13: "Вес и материалы",
    calc14: "Сравнение индексов (продажа)",
    calc15: "Проверка заказа (RX)",
    adBlockTitle: "Реклама",
    placeAd: "Разместить рекламу",
    footerOferta: "Публичная оферта",
    footerContacts: "Контакты",
    boostToast: "Объявление опубликовано! Хотите поднять его в топ списка за 1500 ₸?",
    voiceDemo: "Голосовой поиск — демо-режим прототипа",
    postStep1: "Новое объявление",
    section: "Раздел",
    title: "Заголовок",
    desc: "Описание",
    city: "Город / район",
    continue: "Продолжить",
    postStep2: "Привязка организации",
    gisHint: "Прикрепите карточку организации из 2ГИС — адрес, телефоны и реквизиты подтянутся автоматически.",
    gisAttach: "Прикрепить карточку 2ГИС",
    postStep3: "Подтверждение номера",
    smsHint: "Код отправлен на номер, указанный в карточке 2ГИС",
    smsPlaceholder: "Код из SMS",
    verify: "Подтвердить",
    postSuccess: "Готово! Объявление опубликовано",
    close: "Закрыть",
    photoLabel: "Фото товара (необязательно, до 3)",
    photoAdd: "Добавить фото",
    photoLimit: "Максимум 3 фото",
    postCta: "Опубликовать объявление",
  },
  kz: {
    tagline: "Қазақстан оптикалар желісі",
    tabs: { demand: "Сұраныс", offer: "Ұсыныстар", ads: "Хабарландырулар" },
    searchPlaceholder: "Іздеу: линзалар, жақтаулар, шебер...",
    calcTitle: "Калькуляторлар",
    block1: "1-блок · Негізгі есептеулер",
    block2: "2-блок · Шебер-оптик",
    block3: "3-блок · Кеңесші-сатушы",
    calc1: "Цилиндр транспозициясы",
    calc2: "Минималды диаметр",
    calc3: "Линза қалыңдығы",
    calc4: "Децентрация және призма",
    calc5: "Вертекс түзетуі",
    calc6: "Сфералық эквивалент",
    calc7: "Қиғаш меридиандағы күш",
    calc8: "Жақын / аралық қашықтық",
    calc9: "Қорытынды призма",
    calc10: "Дайындама диаметрі",
    calc11: "Жақтау еңісі мен майысуы",
    calc12: "Тік теңгерімсіздік",
    calc13: "Салмақ және материалдар",
    calc14: "Индекстерді салыстыру",
    calc15: "Тапсырысты тексеру (RX)",
    adBlockTitle: "Жарнама",
    placeAd: "Жарнама орналастыру",
    footerOferta: "Жария оферта",
    footerContacts: "Байланыс",
    boostToast: "Хабарландыру жарияланды! Оны 1500 ₸-ге көтергіңіз келе ме?",
    voiceDemo: "Дауыстық іздеу — прототип демо-режимі",
    postStep1: "Жаңа хабарландыру",
    section: "Бөлім",
    title: "Тақырып",
    desc: "Сипаттама",
    city: "Қала / аудан",
    continue: "Жалғастыру",
    postStep2: "Ұйымды байланыстыру",
    gisHint: "2ГИС-тен ұйым карточкасын тіркеңіз — мекенжай мен телефондар автоматты түрде толтырылады.",
    gisAttach: "2ГИС карточкасын тіркеу",
    postStep3: "Нөмірді растау",
    smsHint: "Код 2ГИС карточкасында көрсетілген нөмірге жіберілді",
    smsPlaceholder: "SMS кодын енгізіңіз",
    verify: "Растау",
    postSuccess: "Дайын! Хабарландыру жарияланды",
    close: "Жабу",
    photoLabel: "Тауар фотосы (міндетті емес, 3-ке дейін)",
    photoAdd: "Фото қосу",
    photoLimit: "Ең көбі 3 фото",
    postCta: "Хабарландыру жариялау",
  },
  en: {
    tagline: "Kazakhstan optics network",
    tabs: { demand: "Demand", offer: "Offers", ads: "Listings" },
    searchPlaceholder: "Search: lenses, frames, technician...",
    calcTitle: "Calculators",
    block1: "Block 1 · Core calculations",
    block2: "Block 2 · Lab technician",
    block3: "Block 3 · Sales tools",
    calc1: "Cylinder transposition",
    calc2: "Minimum diameter",
    calc3: "Lens thickness",
    calc4: "Decentration & prism",
    calc5: "Vertex compensation",
    calc6: "Spherical equivalent",
    calc7: "Oblique meridian power",
    calc8: "Near / intermediate distance",
    calc9: "Resultant prism",
    calc10: "Blank size",
    calc11: "Tilt & wrap compensation",
    calc12: "Vertical imbalance",
    calc13: "Weight & materials",
    calc14: "Index comparison (sell-up)",
    calc15: "Order check (RX validator)",
    adBlockTitle: "Advertising",
    placeAd: "Place an ad",
    footerOferta: "Public offer",
    footerContacts: "Contacts",
    boostToast: "Listing published! Boost it to the top for 1500 ₸?",
    voiceDemo: "Voice search — prototype demo mode",
    postStep1: "New listing",
    section: "Section",
    title: "Title",
    desc: "Description",
    city: "City / district",
    continue: "Continue",
    postStep2: "Link organization",
    gisHint: "Attach your organization card from 2GIS — address and phones fill in automatically.",
    gisAttach: "Attach 2GIS card",
    postStep3: "Confirm phone",
    smsHint: "Code sent to the number listed on your 2GIS card",
    smsPlaceholder: "SMS code",
    verify: "Confirm",
    postSuccess: "Done! Listing published",
    close: "Close",
    photoLabel: "Product photo (optional, up to 3)",
    photoAdd: "Add photo",
    photoLimit: "Maximum 3 photos",
    postCta: "Post a listing",
  },
};

// ---------- Mock feed ----------
const INITIAL_FEED = {
  demand: [
    { title: "Ищу мастерскую для B2B: срочные заказы", org: "Оптика \u00abВзгляд\u00bb", city: "Алматы р-н, Астана", tag: "Изготовление очков", photos: [] },
    { title: "Нужен поставщик красителей для линз", org: "Divo Optics", city: "Есиль р-н, Астана", tag: "Красители TCN", photos: [] },
    { title: "Требуется покраска линз, широкий спектр", org: "Optika Plus", city: "Сарыарка р-н, Астана", tag: "Покраска линз", photos: [] },
  ],
  offer: [
    { title: "Solo Maestro: B2B-изготовление очков без своей мастерской", org: "Solo Maestro Lab", city: "Астана, центр", tag: "Лаборатория", photos: [] },
    { title: "Красители TCN (Франция) — прямые поставки", org: "Solo Maestro Lab", city: "Астана", tag: "Красители", photos: [] },
    { title: "Курьерская доставка готовых заказов день в день", org: "Solo Maestro Lab", city: "Астана", tag: "Доставка", photos: [] },
  ],
  ads: [
    { title: "Продаю б/у блокиратор линз, рабочее состояние", org: "Частное лицо", city: "Астана", tag: "Оборудование", photos: [] },
    { title: "Сдам в аренду 12 м² под мастерскую", org: "ТОО Аренда-Плюс", city: "Байконур р-н, Астана", tag: "Аренда", photos: [] },
  ],
};

// ---------- Geometric starling mark ----------
function StarlingMark({ size = 44, animate = false }) {
  const paths = [
    "M22 4 L34 16 L28 18 L22 12 Z",
    "M22 12 L28 18 L24 24 L18 20 Z",
    "M18 20 L24 24 L20 32 L12 28 Z",
    "M34 16 L40 22 L28 18 Z",
    "M28 18 L40 22 L32 26 L24 24 Z",
    "M32 26 L40 22 L38 30 L20 32 L24 24 Z",
    "M20 32 L38 30 L30 40 L14 36 Z",
  ];
  return (
    <svg width={size} height={size} viewBox="0 0 44 44" fill="none">
      {paths.map((d, i) => (
        <path
          key={i}
          d={d}
          fill={i % 3 === 0 ? T.mint : "none"}
          fillOpacity={i % 3 === 0 ? 0.18 : 0}
          stroke={i % 2 === 0 ? T.mint : "#FFFFFF"}
          strokeWidth="1.1"
          strokeLinejoin="round"
          style={
            animate
              ? { strokeDasharray: 140, strokeDashoffset: 140, animation: `draw 0.5s ease forwards`, animationDelay: `${i * 0.12}s` }
              : {}
          }
        />
      ))}
    </svg>
  );
}

export default function StarlingVisionPrototype() {
  const [screen, setScreen] = useState("splash");
  const [lang, setLang] = useState("ru");
  const [tab, setTab] = useState("offer");
  const [feedData, setFeedData] = useState(INITIAL_FEED);
  const [toast, setToast] = useState(null);
  const [postOpen, setPostOpen] = useState(false);
  const [postStep, setPostStep] = useState(0);
  const [postSection, setPostSection] = useState("offer");
  const [calcOpen, setCalcOpen] = useState(null);
  const [blockOpen, setBlockOpen] = useState("b1");
  const s = STR[lang];

  useEffect(() => {
    const t = setTimeout(() => setScreen("app"), 1900);
    return () => clearTimeout(t);
  }, []);

  function flashToast(msg) {
    setToast({ msg });
    setTimeout(() => setToast(null), 4000);
  }
  function openPost(section) {
    setPostSection(section);
    setPostStep(0);
    setPostOpen(true);
  }
  function toggleCalc(id) {
    setCalcOpen(calcOpen === id ? null : id);
  }
  function toggleBlock(id) {
    setBlockOpen(blockOpen === id ? null : id);
    setCalcOpen(null);
  }

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "linear-gradient(180deg,#E7EAE4,#F1F3EF 30%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "32px 16px",
        fontFamily: "'IBM Plex Sans', sans-serif",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=IBM+Plex+Sans:wght@400;500;600;700&family=IBM+Plex+Mono:wght@500;600&display=swap');
        @keyframes draw { to { stroke-dashoffset: 0; } }
        @keyframes fadeUp { from { opacity:0; transform: translateY(8px);} to {opacity:1; transform:translateY(0);} }
        * { box-sizing: border-box; }
        ::-webkit-scrollbar { display: none; }
        button { font-family: inherit; }
      `}</style>

      <div
        style={{
          width: 390,
          height: 780,
          background: T.card,
          borderRadius: 34,
          border: `8px solid ${T.ink}`,
          boxShadow: "0 30px 60px -20px rgba(16,32,29,0.35)",
          overflow: "hidden",
          position: "relative",
        }}
      >
        {screen === "splash" ? (
          <div
            style={{
              height: "100%",
              background: `radial-gradient(circle at 50% 30%, ${T.tealDeep}, ${T.ink})`,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 14,
            }}
          >
            <StarlingMark size={72} animate />
            <div style={{ fontFamily: "'Space Grotesk', sans-serif", color: "#fff", fontSize: 22, fontWeight: 600, opacity: 0, animation: "fadeUp 0.6s ease 0.9s forwards" }}>
              Starling Vision
            </div>
            <div style={{ color: T.mint, fontSize: 12, letterSpacing: "0.08em", textTransform: "uppercase", opacity: 0, animation: "fadeUp 0.6s ease 1.15s forwards" }}>
              {STR.ru.tagline}
            </div>
          </div>
        ) : (
          <div style={{ height: "100%", overflowY: "auto", background: T.bg, paddingBottom: 90 }}>
            {/* Header */}
            <div style={{ background: T.tealDeep, padding: "16px 16px 14px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <StarlingMark size={30} />
                <span style={{ fontFamily: "'Space Grotesk', sans-serif", color: "#fff", fontSize: 15, fontWeight: 600 }}>Starling Vision</span>
              </div>
              <div style={{ display: "flex", gap: 2, background: "rgba(255,255,255,0.08)", borderRadius: 999, padding: 2 }}>
                {["ru", "kz", "en"].map((l) => (
                  <button
                    key={l}
                    onClick={() => setLang(l)}
                    style={{
                      border: "none",
                      cursor: "pointer",
                      fontSize: 10,
                      fontWeight: 700,
                      padding: "4px 7px",
                      borderRadius: 999,
                      background: lang === l ? T.mint : "transparent",
                      color: lang === l ? T.ink : "rgba(255,255,255,0.6)",
                    }}
                  >
                    {l.toUpperCase()}
                  </button>
                ))}
              </div>
            </div>

            {/* Tabs */}
            <div style={{ display: "flex", gap: 6, padding: "12px 14px 0" }}>
              {["demand", "offer", "ads"].map((k) => (
                <button
                  key={k}
                  onClick={() => setTab(k)}
                  style={{
                    flex: 1,
                    border: `1.5px solid ${tab === k ? T.teal : T.line}`,
                    cursor: "pointer",
                    background: tab === k ? T.teal : "#fff",
                    color: tab === k ? "#fff" : T.ink,
                    borderRadius: 12,
                    padding: "9px 4px",
                    fontSize: 12.5,
                    fontWeight: 600,
                  }}
                >
                  {s.tabs[k]}
                </button>
              ))}
            </div>

            {/* Search */}
            <div style={{ padding: "10px 14px 0" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, background: "#fff", border: `1px solid ${T.line}`, borderRadius: 12, padding: "9px 10px" }}>
                <Search size={15} color={T.sub} />
                <input placeholder={s.searchPlaceholder} style={{ border: "none", outline: "none", fontSize: 12.5, flex: 1, background: "transparent", color: T.ink }} />
                <button
                  onClick={() => flashToast(s.voiceDemo)}
                  style={{ border: "none", background: T.mint, borderRadius: 8, width: 26, height: 26, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                >
                  <Mic size={13} color={T.ink} />
                </button>
              </div>
            </div>

            {/* Feed */}
            <div style={{ padding: "12px 14px 0" }}>
              <button
                onClick={() => openPost(tab)}
                style={{
                  width: "100%",
                  border: "none",
                  borderRadius: 12,
                  padding: "10px 0",
                  background: T.tealDeep,
                  color: "#fff",
                  fontSize: 12.5,
                  fontWeight: 600,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  cursor: "pointer",
                  marginBottom: 10,
                }}
              >
                <Plus size={15} /> {s.postCta} · {s.tabs[tab]}
              </button>
            </div>
            <div style={{ padding: "0 14px 0", display: "flex", flexDirection: "column", gap: 8 }}>
              {feedData[tab].map((item, i) => (
                <div key={i} style={{ background: "#fff", border: `1px solid ${T.line}`, borderRadius: 14, padding: "11px 12px", display: "flex", gap: 10 }}>
                  {item.photos && item.photos.length > 0 && (
                    <div style={{ position: "relative", flexShrink: 0 }}>
                      <img src={item.photos[0]} alt="" style={{ width: 56, height: 56, borderRadius: 10, objectFit: "cover", border: `1px solid ${T.line}` }} />
                      {item.photos.length > 1 && (
                        <span style={{ position: "absolute", right: 2, bottom: 2, background: "rgba(16,32,29,0.75)", color: "#fff", fontSize: 8.5, fontWeight: 700, borderRadius: 999, padding: "1px 4px" }}>
                          +{item.photos.length - 1}
                        </span>
                      )}
                    </div>
                  )}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 8 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, color: T.ink, lineHeight: 1.3 }}>{item.title}</div>
                      <span style={{ fontSize: 9.5, fontWeight: 700, background: "#EAF6F0", color: T.teal, borderRadius: 999, padding: "3px 7px", whiteSpace: "nowrap", flexShrink: 0 }}>
                        {item.tag}
                      </span>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 5, marginTop: 6, color: T.sub, fontSize: 11 }}>
                      <MapPin size={11} />
                      {item.city} · {item.org}
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Calculators */}
            <div style={{ padding: "18px 14px 0" }}>
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 14, fontWeight: 600, color: T.ink, marginBottom: 8 }}>{s.calcTitle}</div>

              <BlockHeader label={s.block1} count={9} open={blockOpen === "b1"} onClick={() => toggleBlock("b1")} />
              {blockOpen === "b1" && (
                <div style={{ marginBottom: 10 }}>
                  <CalcCard label={s.calc1} open={calcOpen === 1} onToggle={() => toggleCalc(1)}>
                    <TranspositionCalc />
                  </CalcCard>
                  <CalcCard label={s.calc2} open={calcOpen === 2} onToggle={() => toggleCalc(2)}>
                    <MinDiameterCalc />
                  </CalcCard>
                  <CalcCard label={s.calc3} open={calcOpen === 3} onToggle={() => toggleCalc(3)}>
                    <LensThicknessCalc />
                  </CalcCard>
                  <CalcCard label={s.calc4} open={calcOpen === 4} onToggle={() => toggleCalc(4)}>
                    <DecentrationPrismCalc />
                  </CalcCard>
                  <CalcCard label={s.calc5} open={calcOpen === 5} onToggle={() => toggleCalc(5)}>
                    <VertexCalc />
                  </CalcCard>
                  <CalcCard label={s.calc6} open={calcOpen === 6} onToggle={() => toggleCalc(6)}>
                    <SphericalEquivalentCalc />
                  </CalcCard>
                  <CalcCard label={s.calc7} open={calcOpen === 7} onToggle={() => toggleCalc(7)}>
                    <ObliqueMeridianCalc />
                  </CalcCard>
                  <CalcCard label={s.calc8} open={calcOpen === 8} onToggle={() => toggleCalc(8)}>
                    <NearIntermediateCalc />
                  </CalcCard>
                  <CalcCard label={s.calc9} open={calcOpen === 9} onToggle={() => toggleCalc(9)}>
                    <CompoundPrismCalc />
                  </CalcCard>
                </div>
              )}

              <BlockHeader label={s.block2} count={3} open={blockOpen === "b2"} onClick={() => toggleBlock("b2")} />
              {blockOpen === "b2" && (
                <div style={{ marginBottom: 10 }}>
                  <CalcCard label={s.calc10} open={calcOpen === 10} onToggle={() => toggleCalc(10)}>
                    <BlankSizeCalc />
                  </CalcCard>
                  <CalcCard label={s.calc11} open={calcOpen === 11} onToggle={() => toggleCalc(11)}>
                    <TiltWrapCalc />
                  </CalcCard>
                  <CalcCard label={s.calc12} open={calcOpen === 12} onToggle={() => toggleCalc(12)}>
                    <VerticalImbalanceCalc />
                  </CalcCard>
                </div>
              )}

              <BlockHeader label={s.block3} count={3} open={blockOpen === "b3"} onClick={() => toggleBlock("b3")} />
              {blockOpen === "b3" && (
                <div style={{ marginBottom: 10 }}>
                  <CalcCard label={s.calc13} open={calcOpen === 13} onToggle={() => toggleCalc(13)}>
                    <WeightMaterialCalc />
                  </CalcCard>
                  <CalcCard label={s.calc14} open={calcOpen === 14} onToggle={() => toggleCalc(14)}>
                    <SellUpCalc />
                  </CalcCard>
                  <CalcCard label={s.calc15} open={calcOpen === 15} onToggle={() => toggleCalc(15)}>
                    <RxValidatorCalc />
                  </CalcCard>
                </div>
              )}
            </div>

            {/* Ads */}
            <div style={{ padding: "18px 14px 0" }}>
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 13, fontWeight: 600, color: T.ink, marginBottom: 8 }}>{s.adBlockTitle}</div>
              <div
                style={{
                  height: 150,
                  overflowY: "auto",
                  scrollSnapType: "y mandatory",
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  borderRadius: 14,
                }}
              >
                {[T.teal, T.amber, T.tealDeep].map((c, i) => (
                  <div
                    key={i}
                    style={{
                      width: "100%",
                      height: 150,
                      flexShrink: 0,
                      scrollSnapAlign: "start",
                      borderRadius: 14,
                      background: `linear-gradient(135deg, ${c}, ${T.ink})`,
                      display: "flex",
                      alignItems: "flex-end",
                      padding: 10,
                      color: "#fff",
                      fontSize: 11,
                      fontWeight: 600,
                    }}
                  >
                    Solo Maestro — красители TCN
                  </div>
                ))}
              </div>
              <button
                onClick={() => flashToast("Форма подачи рекламы — демо")}
                style={{
                  marginTop: 8,
                  width: "100%",
                  border: `1.5px dashed ${T.line}`,
                  background: "transparent",
                  borderRadius: 12,
                  padding: "9px 0",
                  fontSize: 12,
                  fontWeight: 600,
                  color: T.sub,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                  cursor: "pointer",
                }}
              >
                <Megaphone size={13} /> {s.placeAd}
              </button>
            </div>

            {/* Footer */}
            <div style={{ padding: "22px 14px 8px", display: "flex", flexDirection: "column", gap: 4 }}>
              <div style={{ height: 1, background: T.line, marginBottom: 8 }} />
              <button onClick={() => flashToast(s.footerOferta)} style={{ background: "none", border: "none", textAlign: "left", fontSize: 11, color: T.sub, padding: "2px 0", cursor: "pointer" }}>
                {s.footerOferta}
              </button>
              <button onClick={() => flashToast(s.footerContacts)} style={{ background: "none", border: "none", textAlign: "left", fontSize: 11, color: T.sub, padding: "2px 0", cursor: "pointer" }}>
                {s.footerContacts}
              </button>
            </div>

            {/* FAB */}
            <button
              onClick={() => openPost(tab)}
              style={{
                position: "absolute",
                right: 16,
                bottom: 20,
                width: 52,
                height: 52,
                borderRadius: 26,
                background: T.amber,
                border: "none",
                boxShadow: "0 10px 20px -6px rgba(232,163,61,0.6)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <Plus size={22} color={T.ink} />
            </button>

            {toast && (
              <div
                style={{
                  position: "absolute",
                  left: 14,
                  right: 14,
                  bottom: 86,
                  background: T.ink,
                  color: "#fff",
                  borderRadius: 12,
                  padding: "10px 12px",
                  fontSize: 11.5,
                  animation: "fadeUp 0.25s ease",
                }}
              >
                {toast.msg}
              </div>
            )}

            {postOpen && (
              <PostFlow
                s={s}
                step={postStep}
                setStep={setPostStep}
                initialSection={postSection}
                onClose={() => setPostOpen(false)}
                onDone={(listing) => {
                  setPostOpen(false);
                  if (listing) {
                    setFeedData((prev) => ({ ...prev, [listing.section]: [listing, ...prev[listing.section]] }));
                    setTab(listing.section);
                  }
                  flashToast(s.boostToast);
                }}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ---------- Block accordion header ----------
function BlockHeader({ label, count, open, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: "100%",
        border: `1px solid ${T.tealDeep}`,
        background: open ? T.tealDeep : "#fff",
        color: open ? "#fff" : T.ink,
        borderRadius: 12,
        padding: "10px 12px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        cursor: "pointer",
        marginBottom: 8,
      }}
    >
      <span style={{ fontSize: 12, fontWeight: 700 }}>{label}</span>
      <span style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <span
          style={{
            fontSize: 10,
            fontWeight: 700,
            background: open ? "rgba(255,255,255,0.15)" : "#EAF6F0",
            color: open ? "#fff" : T.teal,
            borderRadius: 999,
            padding: "2px 7px",
          }}
        >
          {count}
        </span>
        <ChevronDown size={14} style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 0.2s" }} />
      </span>
    </button>
  );
}

// ---------- Calc card wrapper ----------
function CalcCard({ label, open, onToggle, children }) {
  return (
    <div style={{ background: "#fff", border: `1px solid ${T.line}`, borderRadius: 14, marginBottom: 8, overflow: "hidden" }}>
      <button onClick={onToggle} style={{ width: "100%", border: "none", background: "transparent", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "11px 12px", cursor: "pointer" }}>
        <span style={{ fontSize: 12.5, fontWeight: 600, color: T.ink, textAlign: "left" }}>{label}</span>
        <ChevronDown size={15} color={T.sub} style={{ transform: open ? "rotate(180deg)" : "none", transition: "transform 0.2s", flexShrink: 0 }} />
      </button>
      {open && <div style={{ padding: "0 12px 14px" }}>{children}</div>}
    </div>
  );
}

function NumField({ label, value, onChange, step = "0.1" }) {
  return (
    <label style={{ display: "block", marginBottom: 8 }}>
      <div style={{ fontSize: 10.5, color: T.sub, marginBottom: 3 }}>{label}</div>
      <input
        type="number"
        step={step}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{ width: "100%", border: `1px solid ${T.line}`, borderRadius: 8, padding: "7px 9px", fontFamily: "'IBM Plex Mono', monospace", fontSize: 12.5, color: T.ink, outline: "none" }}
      />
    </label>
  );
}
function SelectField({ label, value, onChange, options }) {
  return (
    <label style={{ display: "block", marginBottom: 8 }}>
      <div style={{ fontSize: 10.5, color: T.sub, marginBottom: 3 }}>{label}</div>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        style={{ width: "100%", border: `1px solid ${T.line}`, borderRadius: 8, padding: "7px 9px", fontSize: 12, color: T.ink, outline: "none", background: "#fff" }}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}
function ResultBox({ children }) {
  return (
    <div style={{ background: "#EAF6F0", border: `1px solid ${T.mint}`, borderRadius: 10, padding: "9px 10px", fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: T.tealDeep, marginTop: 4 }}>
      {children}
    </div>
  );
}
function Note({ children }) {
  return <div style={{ fontSize: 9.5, color: T.sub, marginTop: 5, lineHeight: 1.4 }}>{children}</div>;
}

// ===================== BLOCK 1 =====================

function TranspositionCalc() {
  const [sphere, setSphere] = useState(-1.5);
  const [cyl, setCyl] = useState(-2.0);
  const [axis, setAxis] = useState(90);
  const newSphere = Number(sphere) + Number(cyl);
  const newCyl = -Number(cyl);
  let newAxis = Number(axis) + 90;
  if (newAxis > 180) newAxis -= 180;
  if (newAxis <= 0) newAxis += 180;
  return (
    <div>
      <NumField label="Сфера, дптр" value={sphere} onChange={setSphere} step="0.25" />
      <NumField label="Цилиндр, дптр" value={cyl} onChange={setCyl} step="0.25" />
      <NumField label="Ось, °" value={axis} onChange={setAxis} step="1" />
      <ResultBox>{newSphere.toFixed(2)} / {newCyl.toFixed(2)} × {newAxis}°</ResultBox>
      <Note>Стандартная транспозиция: sph' = sph + cyl; cyl' = −cyl; ось' = ось ± 90°.</Note>
    </div>
  );
}

function MinDiameterCalc() {
  const [ed, setEd] = useState(52);
  const [fpd, setFpd] = useState(64);
  const [pd, setPd] = useState(62);
  const [margin, setMargin] = useState(2);
  const decentration = Math.abs(Number(fpd) - Number(pd)) / 2;
  const minDiameter = Number(ed) + 2 * decentration + 2 * Number(margin);
  return (
    <div>
      <NumField label="Диагональ окна оправы (ED), мм" value={ed} onChange={setEd} step="1" />
      <NumField label="Расстояние между центрами оправы (FPD), мм" value={fpd} onChange={setFpd} step="1" />
      <NumField label="Межзрачковое расстояние (PD), мм" value={pd} onChange={setPd} step="1" />
      <NumField label="Технологический запас, мм" value={margin} onChange={setMargin} step="0.5" />
      <ResultBox>Минимальный диаметр заготовки: ≈ {minDiameter.toFixed(1)} мм</ResultBox>
      <Note>Децентрация = |FPD − PD| / 2. Итог включает запас на обработку по контуру оправы.</Note>
    </div>
  );
}

function LensThicknessCalc() {
  const [diameter, setDiameter] = useState(60);
  const [power, setPower] = useState(-4);
  const [index, setIndex] = useState(1.6);
  const [center, setCenter] = useState(1.2);
  const isMinus = Number(power) < 0;
  const r = edgeCenterThickness(diameter, power, index, center);
  return (
    <div>
      <NumField label="Диаметр линзы, мм" value={diameter} onChange={setDiameter} step="1" />
      <NumField label="Рецепт (сфера), дптр" value={power} onChange={setPower} step="0.25" />
      <NumField label="Индекс преломления" value={index} onChange={setIndex} step="0.01" />
      <NumField label={isMinus ? "Толщина по центру, мм" : "Толщина по краю, мм"} value={center} onChange={setCenter} step="0.1" />
      <ResultBox>{isMinus ? "Толщина по краю" : "Толщина по центру"}: ≈ {(isMinus ? r.edge : r.center).toFixed(2)} мм</ResultBox>
      <Note>Приближённый расчёт по стрелке прогиба сферической линзы. Не учитывает призму и асферику.</Note>
    </div>
  );
}

function DecentrationPrismCalc() {
  const [power, setPower] = useState(-3);
  const [a, setA] = useState(52);
  const [dbl, setDbl] = useState(18);
  const [pd, setPd] = useState(31);
  const dec = decentrationCalc(a, dbl, pd);
  const prism = prismByPrentice(power, dec);
  const dir = dec >= 0 ? "к виску (temporal)" : "к переносице (nasal)";
  return (
    <div>
      <NumField label="Сила линзы, дптр" value={power} onChange={setPower} step="0.25" />
      <NumField label="A (ширина проёма оправы), мм" value={a} onChange={setA} step="1" />
      <NumField label="DBL (переносица), мм" value={dbl} onChange={setDbl} step="1" />
      <NumField label="Монокулярный PD, мм" value={pd} onChange={setPd} step="0.5" />
      <ResultBox>
        Децентрация: {Math.abs(dec).toFixed(1)} мм, {dir}
        <br />
        Индуцированная призма: {prism.toFixed(2)} Δ
      </ResultBox>
      <Note>Dec = (A+DBL)/2 − монокулярный PD. Призма по правилу Прентиса: Δ = Сила × Dec(мм) / 10.</Note>
    </div>
  );
}

function VertexCalc() {
  const [power, setPower] = useState(-6);
  const [oldV, setOldV] = useState(12);
  const [newV, setNewV] = useState(0);
  const d = (Number(newV) - Number(oldV)) / 1000;
  const denom = 1 - d * Number(power);
  const fNew = denom !== 0 ? Number(power) / denom : NaN;
  return (
    <div>
      <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
        <button
          onClick={() => {
            setOldV(12);
            setNewV(0);
          }}
          style={{ flex: 1, border: `1px solid ${T.line}`, borderRadius: 8, padding: "6px 4px", fontSize: 10.5, background: "#fff", cursor: "pointer" }}
        >
          Очки → КЛ
        </button>
        <button
          onClick={() => {
            setOldV(8);
            setNewV(14);
          }}
          style={{ flex: 1, border: `1px solid ${T.line}`, borderRadius: 8, padding: "6px 4px", fontSize: 10.5, background: "#fff", cursor: "pointer" }}
        >
          Смена оправы
        </button>
      </div>
      <NumField label="Исходная сила, дптр" value={power} onChange={setPower} step="0.25" />
      <NumField label="Старое вертексное расстояние, мм" value={oldV} onChange={setOldV} step="1" />
      <NumField label="Новое вертексное расстояние, мм" value={newV} onChange={setNewV} step="1" />
      <ResultBox>Пересчитанная сила: {isNaN(fNew) ? "—" : fNew.toFixed(2)} дптр</ResultBox>
      <Note>F' = F / (1 − d·F), d — изменение вертексного расстояния в метрах. Значимо при |F| ≥ 4.0 D.</Note>
    </div>
  );
}

function SphericalEquivalentCalc() {
  const [sphere, setSphere] = useState(-2.0);
  const [cyl, setCyl] = useState(-1.0);
  const se = Number(sphere) + Number(cyl) / 2;
  return (
    <div>
      <NumField label="Сфера, дптр" value={sphere} onChange={setSphere} step="0.25" />
      <NumField label="Цилиндр, дптр" value={cyl} onChange={setCyl} step="0.25" />
      <ResultBox>Сферический эквивалент: {se.toFixed(2)} дптр</ResultBox>
      <Note>SE = Сфера + Цилиндр / 2. Ориентир для подбора сферических мягких контактных линз.</Note>
    </div>
  );
}

function ObliqueMeridianCalc() {
  const [sphere, setSphere] = useState(-1.0);
  const [cyl, setCyl] = useState(-2.0);
  const [axis, setAxis] = useState(180);
  const [meridian, setMeridian] = useState(90);
  const theta = ((Number(meridian) - Number(axis)) * Math.PI) / 180;
  const fTheta = Number(sphere) + Number(cyl) * Math.pow(Math.sin(theta), 2);
  return (
    <div>
      <NumField label="Сфера, дптр" value={sphere} onChange={setSphere} step="0.25" />
      <NumField label="Цилиндр, дптр" value={cyl} onChange={setCyl} step="0.25" />
      <NumField label="Ось цилиндра, °" value={axis} onChange={setAxis} step="1" />
      <NumField label="Искомый меридиан, °" value={meridian} onChange={setMeridian} step="1" />
      <ResultBox>Сила в меридиане {meridian}°: {fTheta.toFixed(2)} дптр</ResultBox>
      <Note>Fθ = Сфера + Цилиндр × sin²(θ − Ось).</Note>
    </div>
  );
}

function NearIntermediateCalc() {
  const [mode, setMode] = useState("rx");
  const [fDist, setFDist] = useState(-1.0);
  const [add, setAdd] = useState(2.0);
  const [distance, setDistance] = useState("0.4");
  const workDist = distance === "custom" ? 0.5 : Number(distance);
  const fNeeded = Number(fDist) + Number(add) - 1 / workDist;
  const [age, setAge] = useState(50);
  function ageAdd(a) {
    if (a < 40) return 0;
    if (a < 45) return 1.0;
    if (a < 50) return 1.5;
    if (a < 55) return 2.0;
    if (a < 60) return 2.5;
    return 3.0;
  }
  return (
    <div>
      <div style={{ display: "flex", gap: 6, marginBottom: 8 }}>
        <Pill active={mode === "rx"} onClick={() => setMode("rx")}>Рабочее расстояние</Pill>
        <Pill active={mode === "age"} onClick={() => setMode("age")}>Оценка по возрасту</Pill>
      </div>
      {mode === "rx" ? (
        <div>
          <NumField label="Рецепт для дали (сфера), дптр" value={fDist} onChange={setFDist} step="0.25" />
          <NumField label="Аддидация (Add), дптр" value={add} onChange={setAdd} step="0.25" />
          <SelectField
            label="Рабочее расстояние"
            value={distance}
            onChange={setDistance}
            options={[
              { value: "0.4", label: "40 см — чтение" },
              { value: "0.65", label: "65 см — компьютер" },
              { value: "1.0", label: "100 см — музыкант/ноты" },
            ]}
          />
          <ResultBox>Рецепт для этого расстояния: {fNeeded.toFixed(2)} дптр</ResultBox>
          <Note>F_нужное = F_даль + Add − 1/рабочее расстояние (м). Оценочный расчёт для консультации.</Note>
        </div>
      ) : (
        <div>
          <NumField label="Возраст пациента, лет" value={age} onChange={setAge} step="1" />
          <ResultBox>Примерная аддидация: +{ageAdd(Number(age)).toFixed(2)} дптр</ResultBox>
          <Note>Грубая возрастная оценка для консультанта, не заменяет рефракцию.</Note>
        </div>
      )}
    </div>
  );
}

function Pill({ active, children, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{ flex: 1, border: `1px solid ${active ? T.teal : T.line}`, background: active ? T.teal : "#fff", color: active ? "#fff" : T.sub, borderRadius: 8, padding: "6px 4px", fontSize: 10.5, fontWeight: 600, cursor: "pointer" }}
    >
      {children}
    </button>
  );
}

function CompoundPrismCalc() {
  const [m1, setM1] = useState(3.0);
  const [d1, setD1] = useState("out");
  const [m2, setM2] = useState(4.0);
  const [d2, setD2] = useState("up");
  function toXY(mag, dir) {
    if (dir === "in") return { x: -Number(mag), y: 0 };
    if (dir === "out") return { x: Number(mag), y: 0 };
    if (dir === "up") return { x: 0, y: Number(mag) };
    return { x: 0, y: -Number(mag) };
  }
  const p1 = toXY(m1, d1);
  const p2 = toXY(m2, d2);
  const x = p1.x + p2.x;
  const y = p1.y + p2.y;
  const magnitude = Math.sqrt(x * x + y * y);
  const horiz = x >= 0 ? "Out" : "In";
  const vert = y >= 0 ? "Up" : "Down";
  const angle = (Math.atan2(Math.abs(y), Math.abs(x)) * 180) / Math.PI;
  return (
    <div>
      <NumField label="Призма 1, Δ" value={m1} onChange={setM1} step="0.25" />
      <SelectField label="Базис 1" value={d1} onChange={setD1} options={[{ value: "up", label: "Base Up" }, { value: "down", label: "Base Down" }, { value: "in", label: "Base In" }, { value: "out", label: "Base Out" }]} />
      <NumField label="Призма 2, Δ" value={m2} onChange={setM2} step="0.25" />
      <SelectField label="Базис 2" value={d2} onChange={setD2} options={[{ value: "up", label: "Base Up" }, { value: "down", label: "Base Down" }, { value: "in", label: "Base In" }, { value: "out", label: "Base Out" }]} />
      <ResultBox>
        Результирующая призма: {magnitude.toFixed(2)} Δ, Base {vert}-{horiz} (≈{angle.toFixed(0)}° от горизонтали)
      </ResultBox>
      <Note>Компоненты складываются по осям X/Y, результат — по теореме Пифагора, направление — через арктангенс.</Note>
    </div>
  );
}

// ===================== BLOCK 2 =====================

function BlankSizeCalc() {
  const [ed, setEd] = useState(53);
  const [dbl, setDbl] = useState(17);
  const [pd, setPd] = useState(63);
  const [margin, setMargin] = useState(2);
  const dec = Math.abs(decentrationCalc(ed, dbl, pd));
  const mbs = Number(ed) + 2 * dec + 2 * Number(margin);
  return (
    <div>
      <NumField label="A — ширина проёма оправы, мм" value={ed} onChange={setEd} step="1" />
      <NumField label="DBL — переносица, мм" value={dbl} onChange={setDbl} step="1" />
      <NumField label="PD пациента, мм" value={pd} onChange={setPd} step="1" />
      <NumField label="Запас на обработку, мм" value={margin} onChange={setMargin} step="0.5" />
      <ResultBox>
        Минимальный диаметр (MBS): {mbs.toFixed(1)} мм
        <br />
        {STANDARD_BLANKS.map((b) => (
          <span key={b} style={{ marginRight: 8 }}>
            {b >= mbs ? "✅" : "❌"} Ø{b}
          </span>
        ))}
      </ResultBox>
      <Note>ED приближённо принят равным A. MBS = ED + 2×Dec + 2×запас, сравнение со стандартным рядом заготовок.</Note>
    </div>
  );
}

function TiltWrapCalc() {
  const [sphere, setSphere] = useState(-3);
  const [cyl, setCyl] = useState(-1);
  const [axis, setAxis] = useState(90);
  const [panto, setPanto] = useState(8);
  const [wrap, setWrap] = useState(5);
  const fSE = Number(sphere) + Number(cyl) / 2;
  const cTilt = fSE * Math.pow(Math.tan((Number(panto) * Math.PI) / 180), 2);
  const cWrap = fSE * Math.pow(Math.tan((Number(wrap) * Math.PI) / 180), 2);
  const base = toVector(sphere, cyl, axis);
  const vTilt = toVector(0, cTilt, 180);
  const vWrap = toVector(0, cWrap, 90);
  const result = fromVector(base.M - vTilt.M - vWrap.M, base.J0 - vTilt.J0 - vWrap.J0, base.J45 - vTilt.J45 - vWrap.J45);
  return (
    <div>
      <NumField label="Сфера, дптр" value={sphere} onChange={setSphere} step="0.25" />
      <NumField label="Цилиндр, дптр" value={cyl} onChange={setCyl} step="0.25" />
      <NumField label="Ось, °" value={axis} onChange={setAxis} step="1" />
      <NumField label="Пантоскопический наклон, °" value={panto} onChange={setPanto} step="1" />
      <NumField label="Угол оборачиваемости (wrap), °" value={wrap} onChange={setWrap} step="1" />
      <ResultBox>
        Rx для заказа с поправкой: {result.S.toFixed(2)} / {result.C.toFixed(2)} × {result.Ax}°
      </ResultBox>
      <Note>Приближение по формулам Мартина через оптические векторы (M, J0, J45). Для точного заказа сверяйтесь с ПО производителя линз.</Note>
    </div>
  );
}

function VerticalImbalanceCalc() {
  const [od, setOd] = useState(-4);
  const [os, setOs] = useState(-1);
  const [dec, setDec] = useState(10);
  const prismOD = prismByPrentice(od, dec);
  const prismOS = prismByPrentice(os, dec);
  const diff = Math.abs(prismOD - prismOS);
  const verdict = diff < 1.0 ? "не требуется" : diff < 2.0 ? "погранично — обсудить симптомы с пациентом" : "рекомендуется slab-off";
  return (
    <div>
      <NumField label="Сфера OD (правый), дптр" value={od} onChange={setOd} step="0.25" />
      <NumField label="Сфера OS (левый), дптр" value={os} onChange={setOs} step="0.25" />
      <NumField label="Точка чтения ниже центра, мм" value={dec} onChange={setDec} step="1" />
      <ResultBox>
        Разница призмы: {diff.toFixed(2)} Δ — {verdict}
      </ResultBox>
      <Note>Правило Прентиса применяется к каждому глазу в точке чтения, берётся разница между глазами.</Note>
    </div>
  );
}

// ===================== BLOCK 3 =====================

function WeightMaterialCalc() {
  const [diameter, setDiameter] = useState(65);
  const [power, setPower] = useState(-4);
  const [ref, setRef] = useState(1.2);
  return (
    <div>
      <NumField label="Диаметр линзы, мм" value={diameter} onChange={setDiameter} step="1" />
      <NumField label="Сила, дптр" value={power} onChange={setPower} step="0.25" />
      <NumField label="Базовая толщина (центр/край), мм" value={ref} onChange={setRef} step="0.1" />
      <ResultBox>
        {MATERIALS.map((m) => {
          const t = edgeCenterThickness(diameter, power, m.index, ref);
          const avg = (t.center + t.edge) / 2;
          const w = volumeWeight(diameter, avg, m.density);
          return (
            <div key={m.index} style={{ display: "flex", justifyContent: "space-between", padding: "2px 0" }}>
              <span>{m.name}</span>
              <span>{w.toFixed(1)} г / линза · {(w * 2).toFixed(1)} г / пара</span>
            </div>
          );
        })}
      </ResultBox>
      <Note>Объём приближён как цилиндр средней толщины линзы, вес = объём × плотность материала.</Note>
    </div>
  );
}

function SellUpCalc() {
  const [diameter, setDiameter] = useState(65);
  const [power, setPower] = useState(-5);
  const [ref, setRef] = useState(1.2);
  const [idxA, setIdxA] = useState("1.5");
  const [priceA, setPriceA] = useState(15000);
  const [idxB, setIdxB] = useState("1.67");
  const [priceB, setPriceB] = useState(38000);

  function calcFor(indexStr) {
    const mat = MATERIALS.find((m) => String(m.index) === indexStr) || MATERIALS[0];
    const t = edgeCenterThickness(diameter, power, mat.index, ref);
    const relevant = Number(power) < 0 ? t.edge : t.center;
    const avg = (t.center + t.edge) / 2;
    const weight = volumeWeight(diameter, avg, mat.density);
    return { relevant, weight };
  }
  const a = calcFor(idxA);
  const b = calcFor(idxB);
  const diffThickness = a.relevant - b.relevant;
  const diffWeightPair = (a.weight - b.weight) * 2;
  const diffPrice = Number(priceB) - Number(priceA);

  return (
    <div>
      <NumField label="Диаметр линзы, мм" value={diameter} onChange={setDiameter} step="1" />
      <NumField label="Сила, дптр" value={power} onChange={setPower} step="0.25" />
      <NumField label="Базовая толщина, мм" value={ref} onChange={setRef} step="0.1" />
      <SelectField label="Индекс A" value={idxA} onChange={setIdxA} options={MATERIALS.map((m) => ({ value: String(m.index), label: m.name }))} />
      <NumField label="Цена A, ₸" value={priceA} onChange={setPriceA} step="500" />
      <SelectField label="Индекс B" value={idxB} onChange={setIdxB} options={MATERIALS.map((m) => ({ value: String(m.index), label: m.name }))} />
      <NumField label="Цена B, ₸" value={priceB} onChange={setPriceB} step="500" />
      <ResultBox>
        Ваши линзы будут на {Math.abs(diffThickness).toFixed(1)} мм тоньше и на {Math.abs(diffWeightPair).toFixed(1)} г легче (пара). Доплата за переход: {diffPrice.toLocaleString("ru-RU")} ₸.
      </ResultBox>
      <Note>Готовый текст для клиента на основе разницы толщины, веса и цены между двумя индексами.</Note>
    </div>
  );
}

function RxValidatorCalc() {
  const [od, setOd] = useState(-5);
  const [os, setOs] = useState(-1.5);
  const [cyl, setCyl] = useState(-1);
  const [axis, setAxis] = useState(90);
  const [a, setA] = useState(54);
  const [dbl, setDbl] = useState(18);
  const [pd, setPd] = useState(62);
  const [diameter, setDiameter] = useState(65);
  const [margin, setMargin] = useState(2);
  const [index, setIndex] = useState(1.6);

  const dec = Math.abs(decentrationCalc(a, dbl, pd));
  const minDiam = Number(a) + 2 * dec + 2 * Number(margin);
  const diamOk = Number(diameter) >= minDiam;

  const seAvg = (Number(od) + Number(os)) / 2 + Number(cyl) / 2;
  const t = edgeCenterThickness(diameter, seAvg, index, 1.2);
  const edgeVal = seAvg < 0 ? t.edge : t.center;
  const edgeOk = edgeVal <= 5;

  const prism = prismByPrentice(seAvg, dec);
  const prismOk = prism <= 2;

  const decOk = dec <= 4;

  const prismOD = prismByPrentice(od, 10);
  const prismOS = prismByPrentice(os, 10);
  const imbalance = Math.abs(prismOD - prismOS);
  const imbalanceOk = imbalance < 1.5;

  const checks = [
    { ok: diamOk, text: `Диаметр заготовки: нужно ≥ ${minDiam.toFixed(1)} мм, выбрано ${diameter} мм` },
    { ok: decOk, text: `Децентрация: ${dec.toFixed(1)} мм (норма ≤ 4 мм)` },
    { ok: edgeOk, text: `Толщина по краю: ≈ ${edgeVal.toFixed(1)} мм (порог 5 мм)` },
    { ok: prismOk, text: `Индуцированная призма: ${prism.toFixed(2)} Δ (порог 2 Δ)` },
    { ok: imbalanceOk, text: `Вертикальный дисбаланс: ${imbalance.toFixed(2)} Δ (порог 1.5 Δ)` },
  ];
  const allOk = checks.every((c) => c.ok);

  return (
    <div>
      <NumField label="Сфера OD, дптр" value={od} onChange={setOd} step="0.25" />
      <NumField label="Сфера OS, дптр" value={os} onChange={setOs} step="0.25" />
      <NumField label="Цилиндр, дптр" value={cyl} onChange={setCyl} step="0.25" />
      <NumField label="A — ширина проёма, мм" value={a} onChange={setA} step="1" />
      <NumField label="DBL, мм" value={dbl} onChange={setDbl} step="1" />
      <NumField label="PD, мм" value={pd} onChange={setPd} step="1" />
      <NumField label="Выбранный диаметр заготовки, мм" value={diameter} onChange={setDiameter} step="1" />
      <NumField label="Запас, мм" value={margin} onChange={setMargin} step="0.5" />
      <NumField label="Индекс линзы" value={index} onChange={setIndex} step="0.01" />

      <div style={{ marginTop: 6 }}>
        {checks.map((c, i) => (
          <div key={i} style={{ display: "flex", alignItems: "flex-start", gap: 6, padding: "4px 0", fontSize: 11.5, color: T.ink }}>
            {c.ok ? <CheckCircle2 size={14} color={T.teal} style={{ flexShrink: 0, marginTop: 1 }} /> : <AlertTriangle size={14} color={T.warn} style={{ flexShrink: 0, marginTop: 1 }} />}
            <span>{c.text}</span>
          </div>
        ))}
      </div>
      <ResultBox>{allOk ? "✅ Все хорошо, можно оформлять заказ" : "⚠️ Есть риски — см. пункты выше перед отправкой в лабораторию"}</ResultBox>
      <Note>Сводный алгоритм последовательно запускает проверки из калькуляторов выше.</Note>
    </div>
  );
}

// ---------- Post-a-listing flow ----------
function PostFlow({ s, step, setStep, onClose, onDone, initialSection }) {
  const [gisAttached, setGisAttached] = useState(false);
  const [code, setCode] = useState("");
  const [section, setSection] = useState(initialSection || "offer");
  const [title, setTitle] = useState("");
  const [desc, setDesc] = useState("");
  const [city, setCity] = useState("");
  const [photos, setPhotos] = useState([]);

  function handlePhotoFiles(e) {
    const files = Array.from(e.target.files || []).slice(0, 3 - photos.length);
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onload = () => setPhotos((prev) => (prev.length < 3 ? [...prev, reader.result] : prev));
      reader.readAsDataURL(file);
    });
    e.target.value = "";
  }
  function removePhoto(idx) {
    setPhotos((prev) => prev.filter((_, i) => i !== idx));
  }

  function handleDone() {
    onDone({
      title: title || s.title,
      org: "Optika \u00abVzglyad\u00bb",
      city: city || "Астана",
      tag: s.tabs[section],
      section,
      desc,
      photos,
    });
  }

  return (
    <div style={{ position: "absolute", inset: 0, background: "rgba(16,32,29,0.55)", display: "flex", alignItems: "flex-end", zIndex: 20 }}>
      <div style={{ width: "100%", background: "#fff", borderRadius: "20px 20px 0 0", padding: 16, maxHeight: "78%", overflowY: "auto", animation: "fadeUp 0.25s ease" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
          <div style={{ fontFamily: "'Space Grotesk', sans-serif", fontSize: 15, fontWeight: 600, color: T.ink }}>
            {step === 0 ? s.postStep1 : step === 1 ? s.postStep2 : step === 2 ? s.postStep3 : s.postSuccess}
          </div>
          <button onClick={onClose} style={{ border: "none", background: T.bg, borderRadius: 8, width: 26, height: 26, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
            <X size={14} color={T.ink} />
          </button>
        </div>

        {step === 0 && (
          <div>
            <SelectField
              label={s.section}
              value={section}
              onChange={setSection}
              options={[
                { value: "demand", label: s.tabs.demand },
                { value: "offer", label: s.tabs.offer },
                { value: "ads", label: s.tabs.ads },
              ]}
            />
            <FieldStub label={s.title} placeholder="Например: ищу мастерскую для срочных заказов" value={title} onChange={setTitle} />
            <FieldStub label={s.desc} placeholder="Опишите, что нужно или что предлагаете" tall value={desc} onChange={setDesc} />
            <FieldStub label={s.city} placeholder="Астана, Есиль р-н" value={city} onChange={setCity} />

            <label style={{ display: "block", marginBottom: 10 }}>
              <div style={{ fontSize: 10.5, color: T.sub, marginBottom: 5 }}>{s.photoLabel}</div>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                {photos.map((p, i) => (
                  <div key={i} style={{ position: "relative", width: 60, height: 60 }}>
                    <img src={p} alt="" style={{ width: 60, height: 60, borderRadius: 10, objectFit: "cover", border: `1px solid ${T.line}` }} />
                    <button
                      onClick={() => removePhoto(i)}
                      style={{ position: "absolute", top: -6, right: -6, width: 18, height: 18, borderRadius: 9, border: "none", background: T.ink, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer" }}
                    >
                      <X size={10} />
                    </button>
                  </div>
                ))}
                {photos.length < 3 && (
                  <label style={{ position: "relative", width: 60, height: 60, border: `1.5px dashed ${T.line}`, borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", background: T.bg }}>
                    <input type="file" accept="image/*" multiple onChange={handlePhotoFiles} style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0, cursor: "pointer" }} />
                    <Camera size={18} color={T.teal} />
                  </label>
                )}
              </div>
              <div style={{ fontSize: 9.5, color: T.sub, marginTop: 4 }}>{s.photoLimit}</div>
            </label>

            <PrimaryBtn onClick={() => setStep(1)}>{s.continue}</PrimaryBtn>
          </div>
        )}
        {step === 1 && (
          <div>
            <div style={{ fontSize: 11.5, color: T.sub, lineHeight: 1.5, marginBottom: 12 }}>{s.gisHint}</div>
            <button
              onClick={() => setGisAttached(true)}
              style={{
                width: "100%",
                border: `1.5px solid ${gisAttached ? T.teal : T.line}`,
                background: gisAttached ? "#EAF6F0" : "#fff",
                borderRadius: 12,
                padding: "12px",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                fontSize: 12.5,
                fontWeight: 600,
                color: gisAttached ? T.teal : T.ink,
                cursor: "pointer",
                marginBottom: 12,
              }}
            >
              {gisAttached ? <Check size={15} /> : <MapPin size={15} />}
              {gisAttached ? "Optika \u00abVzglyad\u00bb — прикреплено" : s.gisAttach}
            </button>
            <PrimaryBtn disabled={!gisAttached} onClick={() => setStep(2)}>
              {s.continue}
            </PrimaryBtn>
          </div>
        )}
        {step === 2 && (
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5, color: T.sub, lineHeight: 1.5, marginBottom: 12 }}>
              <Phone size={13} /> {s.smsHint}: +7 700 250 95 10
            </div>
            <FieldStub label={s.smsPlaceholder} placeholder="••••" value={code} onChange={setCode} />
            <PrimaryBtn onClick={() => setStep(3)}>{s.verify}</PrimaryBtn>
          </div>
        )}
        {step === 3 && (
          <div style={{ textAlign: "center", padding: "10px 0 4px" }}>
            <div style={{ width: 52, height: 52, borderRadius: 26, background: "#EAF6F0", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 12px" }}>
              <Check size={24} color={T.teal} />
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, color: T.ink, marginBottom: 14 }}>{s.postSuccess}</div>
            <PrimaryBtn onClick={handleDone}>{s.close}</PrimaryBtn>
          </div>
        )}
      </div>
    </div>
  );
}

function FieldStub({ label, placeholder, tall, value, onChange }) {
  return (
    <label style={{ display: "block", marginBottom: 10 }}>
      <div style={{ fontSize: 10.5, color: T.sub, marginBottom: 3 }}>{label}</div>
      {tall ? (
        <textarea
          placeholder={placeholder}
          rows={3}
          value={value}
          onChange={(e) => onChange && onChange(e.target.value)}
          style={{ width: "100%", border: `1px solid ${T.line}`, borderRadius: 8, padding: "8px 10px", fontSize: 12.5, outline: "none", resize: "none", fontFamily: "inherit" }}
        />
      ) : (
        <input
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange && onChange(e.target.value)}
          style={{ width: "100%", border: `1px solid ${T.line}`, borderRadius: 8, padding: "9px 10px", fontSize: 12.5, outline: "none", fontFamily: "inherit" }}
        />
      )}
    </label>
  );
}

function PrimaryBtn({ children, onClick, disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{ width: "100%", border: "none", borderRadius: 12, padding: "12px 0", background: disabled ? T.line : T.teal, color: disabled ? T.sub : "#fff", fontSize: 13, fontWeight: 600, cursor: disabled ? "not-allowed" : "pointer" }}
    >
      {children}
    </button>
  );
}
