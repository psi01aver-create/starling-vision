/*
  ============================================================================
  SMART PD · ЦИФРОВОЙ ПУПИЛЛОМЕТР — сохранённый модуль Starling Vision
  ============================================================================

  Этот модуль был убран из основного прототипа starling-vision-prototype.jsx
  по просьбе Алексея (чтобы не перегружать текущую версию приложения), но
  сохранён здесь целиком в рабочем виде — код не удалён, а просто вынесен
  в отдельный файл для возврата к работе позже.

  ЧТО ЭТО:
  Функциональный прототип модуля измерения межзрачкового расстояния (PD)
  по фотографии с использованием физической линейки (например, HOYA PD rule)
  как калибровочного эталона в кадре. Поддерживает:
    - калибровку масштаба "пиксели → мм" по двум отметкам на линейке;
    - раздельный монокулярный расчёт (Left PD / Right PD), не только сумму;
    - два режима — "Даль" (Distance PD) и "Близь" (Near PD);
    - серию измерений с автоматической проверкой повторяемости
      (разброс между измерениями → индикатор 🟢/🟡/🔴);
    - предупреждение о выраженной асимметрии PD между глазами.

  ЧЕГО ЗДЕСЬ НЕТ (важно помнить при возврате к разработке):
  Автоматическое распознавание делений линейки и центра зрачка (Computer
  Vision / Face AI) НЕ реализовано — точки на фото размечаются вручную
  кликом. Это самая дорогая и рискованная часть полноценной версии модуля
  и требует отдельной проработки с CV-специалистом (см. раздел 2.7
  в Starling_Vision_TZ.md, где расписана целевая архитектура: Face AI +
  Ruler CV + Geometry Engine + PD Calculator + Quality Control).

  КАК ВЕРНУТЬ МОДУЛЬ В ПРИЛОЖЕНИЕ:
  1. Скопировать секцию PUPIL_STRINGS (переводы pupil*) обратно в объекты
     ru/kz/en в starling-vision-prototype.jsx.
  2. Скопировать компонент PupillometerTool в конец файла прототипа.
  3. Добавить импорт иконок Camera, RotateCcw, Ruler, AlertTriangle из
     lucide-react (Camera и AlertTriangle там уже используются другими
     частями приложения — просто добавить RotateCcw и Ruler).
  4. Добавить состояние const [pupilOpen, setPupilOpen] = useState(false);
     и блок JSX с CalcCard, вызывающий <PupillometerTool s={s} />,
     разместив его перед секцией "Калькуляторы" на главном экране.

  Также есть отдельный автономный HTML-файл smart-pd-standalone.html
  (без сборки, открывается прямо в браузере телефона) — там та же логика
  без ограничений камеры, свойственных песочнице предпросмотра артефактов.
  ============================================================================
*/

import { useState, useEffect, useRef } from "react";
import { Camera, RotateCcw, Ruler, AlertTriangle } from "lucide-react";

// ---------- Design tokens (дублированы для автономности файла) ----------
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

// ---------- Языковые строки, относящиеся к Smart PD ----------
// При возврате в основной файл — слить эти ключи обратно в объекты STR.ru / STR.kz / STR.en
export const PUPIL_STRINGS = {
  ru: {
    pupilTitle: "Smart PD · Цифровой пупиллометр",
    pupilCta: "Измерить PD по линейке HOYA",
    pupilStep0: "Отметьте деление А на линейке",
    pupilStep1: "Отметьте деление Б на линейке",
    pupilStep2: "Отметьте центр линейки (переносица)",
    pupilStep3: "Отметьте центр левого зрачка",
    pupilStep4: "Отметьте центр правого зрачка",
    pupilUpload: "Сделать / загрузить фото",
    pupilRetake: "Переснять",
    pupilUndo: "Отменить точку",
    pupilCalibLabel: "Расстояние между отметками А–Б, мм",
    pupilCalibCustomLabel: "Ширина эталона, мм",
    pupilHint: "Установите линейку на переносице пациента, деления должны быть хорошо видны в кадре вместе с обоими глазами. Снимок анфас, без наклона головы.",
    pupilDisclaimer: "Автоматическое распознавание делений линейки и зрачков (Computer Vision) требует полноценной разработки — здесь это заменено ручной разметкой точек. Геометрия и формулы расчёта (масштаб по линейке, монокулярный PD, контроль повторяемости) работают по-настоящему. Не заменяет профессиональный пупиллометр без клинической валидации.",
    pupilModeDistance: "Даль",
    pupilModeNear: "Близь",
    pupilAddMeasurement: "Добавить измерение",
    pupilClearMode: "Очистить серию",
    pupilMeasurementsCount: "Измерений в серии",
    pupilRepeatability: "Повторяемость",
    pupilQualityGreen: "Результат надёжен",
    pupilQualityYellow: "Разброс заметный — повторите ещё раз",
    pupilQualityRed: "Низкая повторяемость — переснимите",
    pupilQualityPending: "Добавьте ещё измерение для проверки повторяемости",
    pupilAsymmetry: "Обнаружена асимметрия PD между глазами",
    pupilSummary: "Итог",
    pupilBinocular: "Бинокулярный PD",
    pupilConsistencyWarn: "Проверьте, что линейка и зрачки лежат на одной горизонтальной линии",
  },
  kz: {
    pupilTitle: "Smart PD · Цифрлық пупиллометр",
    pupilCta: "HOYA сызғышымен PD өлшеу",
    pupilStep0: "Сызғыштағы А белгісін қойыңыз",
    pupilStep1: "Сызғыштағы Б белгісін қойыңыз",
    pupilStep2: "Сызғыш центрін белгілеңіз (мұрын көпірі)",
    pupilStep3: "Сол қарашықтың центрін белгілеңіз",
    pupilStep4: "Оң қарашықтың центрін белгілеңіз",
    pupilUpload: "Фото түсіру / жүктеу",
    pupilRetake: "Қайта түсіру",
    pupilUndo: "Нүктені болдырмау",
    pupilCalibLabel: "А–Б белгілері арасы, мм",
    pupilCalibCustomLabel: "Үлгі ені, мм",
    pupilHint: "Сызғышты пациенттің мұрын көпіріне қойыңыз, бөліктер екі көзбен бірге анық көрінуі керек. Сурет анфас, бас еңкеймеген күйде.",
    pupilDisclaimer: "Сызғыш бөліктері мен қарашықтарды автоматты тану (Computer Vision) толық әзірлеуді талап етеді — мұнда нүктелерді қолмен белгілеу қолданылған. Есептеу геометриясы (масштаб, монокулярлық PD, қайталанғыштық) нақты жұмыс істейді. Клиникалық валидациясыз кәсіби пупиллометрді алмастырмайды.",
    pupilModeDistance: "Алыс",
    pupilModeNear: "Жақын",
    pupilAddMeasurement: "Өлшеу қосу",
    pupilClearMode: "Сериясын тазарту",
    pupilMeasurementsCount: "Сериядағы өлшемдер",
    pupilRepeatability: "Қайталанғыштық",
    pupilQualityGreen: "Нәтиже сенімді",
    pupilQualityYellow: "Айырмашылық бар — қайталаңыз",
    pupilQualityRed: "Төмен қайталанғыштық — қайта түсіріңіз",
    pupilQualityPending: "Қайталанғыштықты тексеру үшін тағы өлшеу қосыңыз",
    pupilAsymmetry: "Көздер арасында PD асимметриясы табылды",
    pupilSummary: "Қорытынды",
    pupilBinocular: "Бинокулярлық PD",
    pupilConsistencyWarn: "Сызғыш пен қарашықтар бір көлденең сызықта екенін тексеріңіз",
  },
  en: {
    pupilTitle: "Smart PD · Digital pupillometer",
    pupilCta: "Measure PD with a HOYA ruler",
    pupilStep0: "Mark tick A on the ruler",
    pupilStep1: "Mark tick B on the ruler",
    pupilStep2: "Mark the ruler center (nose bridge)",
    pupilStep3: "Mark the center of the left pupil",
    pupilStep4: "Mark the center of the right pupil",
    pupilUpload: "Take / upload a photo",
    pupilRetake: "Retake",
    pupilUndo: "Undo point",
    pupilCalibLabel: "Distance between marks A–B, mm",
    pupilCalibCustomLabel: "Reference width, mm",
    pupilHint: "Place the ruler on the patient's nose bridge; the marks must be clearly visible together with both eyes. Face-on shot, no head tilt.",
    pupilDisclaimer: "Automatic detection of ruler ticks and pupils (computer vision) requires full-scale development — here it's replaced by manual point marking. The geometry engine (ruler-based scale, monocular PD, repeatability check) is real math. Not a substitute for a professional pupillometer without clinical validation.",
    pupilModeDistance: "Distance",
    pupilModeNear: "Near",
    pupilAddMeasurement: "Add measurement",
    pupilClearMode: "Clear series",
    pupilMeasurementsCount: "Measurements in series",
    pupilRepeatability: "Repeatability",
    pupilQualityGreen: "Result is reliable",
    pupilQualityYellow: "Noticeable spread — measure again",
    pupilQualityRed: "Low repeatability — retake",
    pupilQualityPending: "Add another measurement to check repeatability",
    pupilAsymmetry: "PD asymmetry detected between eyes",
    pupilSummary: "Summary",
    pupilBinocular: "Binocular PD",
    pupilConsistencyWarn: "Check that the ruler and pupils lie on the same horizontal line",
  },
};

// ---------- Вспомогательные UI-компоненты (дублированы для автономности файла) ----------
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

// ============================================================================
// Smart PD / Digital pupillometer (ruler calibration + monocular + repeatability)
// Points per capture, in order:
// 0: ruler tick A   1: ruler tick B   2: ruler/bridge center (reference)   3: left pupil   4: right pupil
// ============================================================================
export function PupillometerTool({ s }) {
  const [pdMode, setPdMode] = useState("distance"); // 'distance' | 'near'
  const [imgSrc, setImgSrc] = useState(null);
  const [points, setPoints] = useState([]);
  const [dims, setDims] = useState({ w: 300, h: 220 });
  const [calibMm, setCalibMm] = useState(40);
  const [sessions, setSessions] = useState({ distance: [], near: [] });
  const canvasRef = useRef(null);
  const imgElRef = useRef(null);
  const CONTAINER_W = 300;
  const N_POINTS = 5;

  function handleFile(e) {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImgSrc(reader.result);
      setPoints([]);
    };
    reader.readAsDataURL(file);
  }

  useEffect(() => {
    if (!imgSrc) return;
    const img = new Image();
    img.onload = () => {
      const w = CONTAINER_W;
      const h = Math.round((img.naturalHeight / img.naturalWidth) * w);
      setDims({ w, h });
      imgElRef.current = img;
      draw(img, w, h, []);
    };
    img.src = imgSrc;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imgSrc]);

  useEffect(() => {
    if (imgElRef.current) draw(imgElRef.current, dims.w, dims.h, points);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points]);

  function draw(img, w, h, pts) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    const labels = ["А", "Б", "Ц", "Л", "П"];
    const colors = [T.amber, T.amber, "#8E7CC3", T.teal, T.teal];
    pts.forEach((p, i) => {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.fillStyle = colors[i];
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = "#fff";
      ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.font = "bold 9px sans-serif";
      ctx.fillText(labels[i], p.x - 3, p.y + 3);
    });
    if (pts.length >= 2) {
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.strokeStyle = T.amber;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (pts.length >= 5) {
      ctx.beginPath();
      ctx.moveTo(pts[3].x, pts[3].y);
      ctx.lineTo(pts[4].x, pts[4].y);
      ctx.strokeStyle = T.teal;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(pts[2].x, pts[2].y);
      ctx.lineTo(pts[3].x, pts[3].y);
      ctx.moveTo(pts[2].x, pts[2].y);
      ctx.lineTo(pts[4].x, pts[4].y);
      ctx.strokeStyle = "#8E7CC3";
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }

  function handleCanvasClick(e) {
    if (points.length >= N_POINTS) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setPoints([...points, { x, y }]);
  }

  function dist(a, b) {
    return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2);
  }

  let live = null;
  if (points.length === N_POINTS) {
    const rulerPx = dist(points[0], points[1]);
    const mmPerPx = rulerPx > 0 ? Number(calibMm) / rulerPx : 0;
    const pdTotal = dist(points[3], points[4]) * mmPerPx;
    const l = dist(points[2], points[3]) * mmPerPx;
    const r = dist(points[2], points[4]) * mmPerPx;
    const consistency = Math.abs(l + r - pdTotal);
    live = { pdTotal, l, r, consistency };
  }

  const stepLabels = [s.pupilStep0, s.pupilStep1, s.pupilStep2, s.pupilStep3, s.pupilStep4];
  const currentStep = points.length < N_POINTS ? stepLabels[points.length] : null;

  function addMeasurement() {
    if (!live) return;
    setSessions((prev) => ({ ...prev, [pdMode]: [...prev[pdMode], live] }));
    setImgSrc(null);
    setPoints([]);
  }

  const series = sessions[pdMode];
  const seriesStats = (() => {
    if (series.length === 0) return null;
    const vals = series.map((m) => m.pdTotal);
    const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
    const lMean = series.reduce((a, m) => a + m.l, 0) / series.length;
    const rMean = series.reduce((a, m) => a + m.r, 0) / series.length;
    const range = series.length > 1 ? Math.max(...vals) - Math.min(...vals) : null;
    let quality = "pending";
    if (range !== null) quality = range <= 0.3 ? "green" : range <= 0.7 ? "yellow" : "red";
    return { mean, lMean, rMean, range, quality };
  })();

  const qualityColor = { green: T.teal, yellow: T.amber, red: T.warn, pending: T.sub };
  const qualityText = { green: s.pupilQualityGreen, yellow: s.pupilQualityYellow, red: s.pupilQualityRed, pending: s.pupilQualityPending };

  const distStats = sessions.distance.length
    ? { mean: sessions.distance.reduce((a, m) => a + m.pdTotal, 0) / sessions.distance.length, l: sessions.distance.reduce((a, m) => a + m.l, 0) / sessions.distance.length, r: sessions.distance.reduce((a, m) => a + m.r, 0) / sessions.distance.length }
    : null;
  const nearStats = sessions.near.length
    ? { mean: sessions.near.reduce((a, m) => a + m.pdTotal, 0) / sessions.near.length, l: sessions.near.reduce((a, m) => a + m.l, 0) / sessions.near.length, r: sessions.near.reduce((a, m) => a + m.r, 0) / sessions.near.length }
    : null;
  const asymmetryWarn = (st) => st && Math.abs(st.l - st.r) >= 1.0;

  return (
    <div>
      <div style={{ display: "flex", gap: 6, marginBottom: 10 }}>
        <Pill active={pdMode === "distance"} onClick={() => setPdMode("distance")}>
          {s.pupilModeDistance}
        </Pill>
        <Pill active={pdMode === "near"} onClick={() => setPdMode("near")}>
          {s.pupilModeNear}
        </Pill>
      </div>

      <div style={{ fontSize: 10.5, color: T.sub, lineHeight: 1.5, marginBottom: 10, display: "flex", gap: 6 }}>
        <Ruler size={13} style={{ flexShrink: 0, marginTop: 1 }} />
        <span>{s.pupilHint}</span>
      </div>

      <NumField label={s.pupilCalibLabel} value={calibMm} onChange={setCalibMm} step="1" />

      {!imgSrc ? (
        <label
          style={{
            position: "relative",
            width: "100%",
            border: `1.5px dashed ${T.line}`,
            background: T.bg,
            borderRadius: 12,
            padding: "22px 0",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 6,
            cursor: "pointer",
          }}
        >
          <input
            type="file"
            accept="image/*"
            onChange={handleFile}
            style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0, cursor: "pointer" }}
          />
          <Camera size={20} color={T.teal} />
          <span style={{ fontSize: 12, fontWeight: 600, color: T.ink }}>{s.pupilUpload}</span>
        </label>
      ) : (
        <div>
          <div style={{ position: "relative", width: dims.w, margin: "0 auto", borderRadius: 10, overflow: "hidden", border: `1px solid ${T.line}` }}>
            <canvas ref={canvasRef} onClick={handleCanvasClick} style={{ display: "block", width: dims.w, height: dims.h, cursor: points.length < N_POINTS ? "crosshair" : "default" }} />
          </div>

          {currentStep && (
            <div style={{ marginTop: 8, fontSize: 11.5, fontWeight: 600, color: T.tealDeep, background: "#EAF6F0", borderRadius: 8, padding: "6px 9px" }}>
              {points.length + 1}/{N_POINTS} · {currentStep}
            </div>
          )}

          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            <button
              onClick={() => setPoints(points.slice(0, -1))}
              disabled={points.length === 0}
              style={{ flex: 1, border: `1px solid ${T.line}`, background: "#fff", borderRadius: 8, padding: "7px 4px", fontSize: 10.5, display: "flex", alignItems: "center", justifyContent: "center", gap: 4, cursor: points.length === 0 ? "not-allowed" : "pointer", color: points.length === 0 ? T.sub : T.ink }}
            >
              <RotateCcw size={12} /> {s.pupilUndo}
            </button>
            <button
              onClick={() => {
                setImgSrc(null);
                setPoints([]);
              }}
              style={{ flex: 1, border: `1px solid ${T.line}`, background: "#fff", borderRadius: 8, padding: "7px 4px", fontSize: 10.5, display: "flex", alignItems: "center", justifyContent: "center", gap: 4, cursor: "pointer", color: T.ink }}
            >
              <Camera size={12} /> {s.pupilRetake}
            </button>
          </div>

          {live && (
            <>
              <ResultBox>
                {s.pupilBinocular}: {live.pdTotal.toFixed(1)} мм · L {live.l.toFixed(1)} / R {live.r.toFixed(1)} мм
              </ResultBox>
              {live.consistency > 1 && (
                <div style={{ display: "flex", gap: 5, marginTop: 6, fontSize: 10.5, color: T.warn }}>
                  <AlertTriangle size={12} style={{ flexShrink: 0, marginTop: 1 }} />
                  <span>{s.pupilConsistencyWarn}</span>
                </div>
              )}
              <button onClick={addMeasurement} style={{ width: "100%", marginTop: 8, border: "none", borderRadius: 10, padding: "9px 0", background: T.teal, color: "#fff", fontSize: 12, fontWeight: 600, cursor: "pointer" }}>
                {s.pupilAddMeasurement}
              </button>
            </>
          )}
        </div>
      )}

      {series.length > 0 && (
        <div style={{ marginTop: 12, borderTop: `1px solid ${T.line}`, paddingTop: 10 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
            <span style={{ fontSize: 11, fontWeight: 600, color: T.ink }}>
              {s.pupilMeasurementsCount}: {series.length}
            </span>
            <button
              onClick={() => setSessions((prev) => ({ ...prev, [pdMode]: [] }))}
              style={{ border: "none", background: "none", fontSize: 10.5, color: T.sub, textDecoration: "underline", cursor: "pointer" }}
            >
              {s.pupilClearMode}
            </button>
          </div>
          {seriesStats && (
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, padding: "6px 9px", borderRadius: 8, background: T.bg }}>
              <span style={{ width: 8, height: 8, borderRadius: 4, background: qualityColor[seriesStats.quality], flexShrink: 0 }} />
              <span>
                {s.pupilRepeatability}: {seriesStats.range !== null ? `±${(seriesStats.range / 2).toFixed(2)} мм` : "—"} · {qualityText[seriesStats.quality]}
              </span>
            </div>
          )}
        </div>
      )}

      {(distStats || nearStats) && (
        <div style={{ marginTop: 12, borderTop: `1px solid ${T.line}`, paddingTop: 10 }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: T.ink, marginBottom: 6 }}>{s.pupilSummary}</div>
          {distStats && (
            <div style={{ fontSize: 11.5, color: T.ink, marginBottom: 4 }}>
              {s.pupilModeDistance}: {s.pupilBinocular} {distStats.mean.toFixed(1)} мм · L {distStats.l.toFixed(1)} / R {distStats.r.toFixed(1)} мм
              {asymmetryWarn(distStats) && (
                <div style={{ display: "flex", gap: 5, marginTop: 3, color: T.warn, fontSize: 10.5 }}>
                  <AlertTriangle size={12} style={{ flexShrink: 0, marginTop: 1 }} /> {s.pupilAsymmetry}
                </div>
              )}
            </div>
          )}
          {nearStats && (
            <div style={{ fontSize: 11.5, color: T.ink }}>
              {s.pupilModeNear}: {s.pupilBinocular} {nearStats.mean.toFixed(1)} мм · L {nearStats.l.toFixed(1)} / R {nearStats.r.toFixed(1)} мм
              {asymmetryWarn(nearStats) && (
                <div style={{ display: "flex", gap: 5, marginTop: 3, color: T.warn, fontSize: 10.5 }}>
                  <AlertTriangle size={12} style={{ flexShrink: 0, marginTop: 1 }} /> {s.pupilAsymmetry}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      <Note>{s.pupilDisclaimer}</Note>
    </div>
  );
}

export default PupillometerTool;
