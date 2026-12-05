// Reglas de cálculo del calendario de Naty. Sin pantalla: solo funciones puras (se pueden probar en Node).
// Fechas como "AAAA-MM-DD". Días de la semana: 0 = lunes ... 6 = domingo.
(function (root) {
  const POR_DEFECTO = {
    nombre: "Naty",
    horasAnuales: 1758,
    vacaciones: 32,
    festivos: 14,
    lvIni: "06:30",
    lvFin: "14:43",
    sabIni: "06:30",
    sabFin: "11:00",
    sabLibreInicio: "2027-01-02", // primer sábado libre; luego uno sí y otro no
    sabCada: 14, // días entre un sábado libre y el siguiente
    // Festivos del año (salen marcados solos; se pueden cambiar en Ajustes)
    festivosFechas: [
      "2027-01-01", "2027-01-06", "2027-03-19", "2027-03-25", "2027-03-26", "2027-03-29", "2027-05-01",
      "2027-07-07", "2027-10-12", "2027-11-01", "2027-12-03", "2027-12-06", "2027-12-08", "2027-12-25",
    ],
  };

  // Tipos de día que se pueden marcar (además de los automáticos: TRABAJADO, DOMINGO, SABADO_LIBRE)
  const ETIQUETA = {
    TRABAJADO: "Trabajado",
    DOMINGO: "Domingo",
    SABADO_LIBRE: "Sábado libre",
    VACACIONES: "Vacaciones",
    LIBRE: "Día libre",
    FESTIVO: "Festivo",
    FESTIVO_TRABAJADO: "Festivo trabajado",
    PERMISO: "Permiso retribuido o baja",
    HORAS_BOLSA: "Libre con horas del año pasado",
    NO_DISFRUTADO: "Día libre no disfrutado",
  };
  // Cuentan como día trabajado (suman sus horas normales)
  const CUENTAN_COMO_TRABAJADO = ["TRABAJADO", "PERMISO", "HORAS_BOLSA", "NO_DISFRUTADO"];

  const pad = (n) => String(n).padStart(2, "0");
  const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
  const utc = (f) => Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10));
  const dow = (f) => (new Date(utc(f)).getUTCDay() + 6) % 7;
  const diasDelMes = (y, m) => new Date(Date.UTC(y, m, 0)).getUTCDate();
  const diasEntre = (a, b) => Math.round((utc(b) - utc(a)) / 86400000);

  function aMinutos(hhmm) {
    const [h, m] = hhmm.split(":").map(Number);
    return h * 60 + m;
  }
  function minutosLV(cfg) { return aMinutos(cfg.lvFin) - aMinutos(cfg.lvIni); }
  function minutosSab(cfg) { return aMinutos(cfg.sabFin) - aMinutos(cfg.sabIni); }

  function esSabadoLibre(f, cfg) {
    if (dow(f) !== 5) return false;
    const r = diasEntre(cfg.sabLibreInicio, f) % cfg.sabCada;
    return (r + cfg.sabCada) % cfg.sabCada === 0;
  }

  function tipoPorDefecto(f, cfg) {
    const d = dow(f);
    if (d === 6) return "DOMINGO";
    if ((cfg.festivosFechas || []).includes(f)) return "FESTIVO";
    if (d === 5) return esSabadoLibre(f, cfg) ? "SABADO_LIBRE" : "TRABAJADO";
    return "TRABAJADO";
  }

  // Minutos que se trabajan en un día "normal" (sin marcas)
  function minutosDia(f, cfg) {
    const d = dow(f);
    if (d < 5) return minutosLV(cfg);
    if (d === 5) return minutosSab(cfg);
    return 0;
  }

  function resumen(anio, cfg, marcas, hoy) {
    const c = {};
    for (const k of Object.keys(ETIQUETA)) c[k] = 0;
    let minAnio = 0, minHoy = 0, sabLibresAuto = 0, sabLibres = 0, festivos = 0, libresEntreSemana = 0;
    const n = (y) => ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365);
    for (let m = 1; m <= 12; m++) {
      for (let d = 1; d <= diasDelMes(anio, m); d++) {
        const f = iso(anio, m, d);
        const auto = tipoPorDefecto(f, cfg);
        const t = marcas[f] || auto;
        c[t]++;
        if (auto === "SABADO_LIBRE") sabLibresAuto++;
        if (dow(f) === 5 && (t === "SABADO_LIBRE" || t === "LIBRE")) sabLibres++;
        if (t === "LIBRE" && dow(f) < 5) libresEntreSemana++;
        // un festivo no puede caer en domingo
        if ((t === "FESTIVO" || t === "FESTIVO_TRABAJADO") && dow(f) !== 6) festivos++;
        if (CUENTAN_COMO_TRABAJADO.includes(t)) {
          const mins = minutosDia(f, cfg);
          minAnio += mins;
          if (f <= hoy) minHoy += mins;
        }
      }
    }
    return {
      c,
      horasAnio: minAnio / 60,
      horasHoy: minHoy / 60,
      dif: minAnio / 60 - cfg.horasAnuales,
      vacaciones: c.VACACIONES,
      festivos,
      festivosTrabajados: c.FESTIVO_TRABAJADO,
      libresEntreSemana,
      sabLibresAuto,
      sabLibres,
      noDisfrutados: c.NO_DISFRUTADO,
      diasAnio: n(anio),
    };
  }

  function formatoHoras(h) {
    const neg = h < 0;
    const min = Math.round(Math.abs(h) * 60);
    return `${neg ? "−" : ""}${Math.floor(min / 60)} h ${pad(min % 60)} min`;
  }

  const api = { POR_DEFECTO, ETIQUETA, CUENTAN_COMO_TRABAJADO, iso, dow, diasDelMes, esSabadoLibre, tipoPorDefecto, minutosDia, minutosLV, minutosSab, resumen, formatoHoras, pad };
  if (typeof module !== "undefined") module.exports = api;
  else root.Reglas = api;
})(typeof self !== "undefined" ? self : this);
