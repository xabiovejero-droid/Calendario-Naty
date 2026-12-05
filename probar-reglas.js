// Prueba rápida de las reglas: node probar-reglas.js
const R = require("./reglas.js");
const cfg = R.POR_DEFECTO;
let fallos = 0;
const ok = (c, m) => { console.log((c ? "OK   " : "FALLA") + " " + m); if (!c) fallos++; };

// Sábados libres 2027
const libres = [];
for (let m = 1; m <= 12; m++) for (let d = 1; d <= R.diasDelMes(2027, m); d++) {
  const f = R.iso(2027, m, d);
  if (R.esSabadoLibre(f, cfg)) libres.push(f);
}
ok(libres.length === 26, "26 sábados libres en 2027 (" + libres.length + ")");
ok(libres[0] === "2027-01-02", "primero: 2 de enero (" + libres[0] + ")");
ok(libres[libres.length - 1] === "2027-12-18", "último: 18 de diciembre (" + libres[libres.length - 1] + ")");

// Jornadas
ok(R.minutosLV(cfg) === 493, "L-V = 8 h 13 min");
ok(R.minutosSab(cfg) === 270, "sábado = 4 h 30 min");

// Año sin marcar: todos los días trabajados
const r0 = R.resumen(2027, cfg, {}, "2027-06-30");
console.log("Sin marcar:", R.formatoHoras(r0.horasAnio), "· sábados libres", r0.sabLibresAuto);

// Festivos de 2027 ya marcados de serie
const r1 = R.resumen(2027, cfg, {}, "2027-12-31");
ok(r1.festivos === 14, "14 festivos marcados de serie (" + r1.festivos + ")");
ok(R.tipoPorDefecto("2027-05-01", cfg) === "FESTIVO", "1 de mayo (sábado) es festivo");
ok(R.tipoPorDefecto("2027-12-25", cfg) === "FESTIVO", "25 de diciembre (sábado) es festivo");
ok(R.tipoPorDefecto("2027-03-29", cfg) === "FESTIVO", "29 de marzo es festivo");
// 32 vacaciones naturales seguidas en agosto
const marcas = {};
for (let i = 0; i < 32; i++) marcas[new Date(Date.UTC(2027, 7, 1 + i)).toISOString().slice(0, 10)] = "VACACIONES";
const r1b = R.resumen(2027, cfg, marcas, "2027-12-31");
console.log("Con 32 vacaciones y 14 festivos, sin días libres:", R.formatoHoras(r1b.horasAnio), "· vacaciones", r1b.vacaciones);
console.log("Días libres entre semana que quedan por marcar para llegar a 1758 h:", ((r1b.horasAnio - 1758) / (R.minutosLV(cfg) / 60)).toFixed(1));

// Un festivo en domingo no cuenta
const r2 = R.resumen(2027, cfg, { "2027-01-03": "FESTIVO_TRABAJADO" }, "2027-12-31");
ok(r2.festivos === 14, "festivo en domingo no cuenta (" + r2.festivos + ")");
process.exit(fallos ? 1 : 0);
