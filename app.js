// Pantalla del calendario de Naty. Los datos se guardan solo en este teléfono (localStorage).
(function () {
  const R = window.Reglas;
  const CLAVE = "calendario-naty-v1";
  const SEGUNDOS_BLOQUEO = 60;
  const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
  const LETRA = { VACACIONES: "V", LIBRE: "L", FESTIVO: "F", FESTIVO_TRABAJADO: "F", PERMISO: "P", HORAS_BOLSA: "H", NO_DISFRUTADO: "N", SABADO_LIBRE: "S" };
  const CORTO = { VACACIONES: "Vacaciones", LIBRE: "Día libre", FESTIVO: "Festivo", FESTIVO_TRABAJADO: "Festivo trabajado", PERMISO: "Permiso o baja", NO_DISFRUTADO: "No disfrutado", HORAS_BOLSA: "Horas año pasado", TRABAJADO: "Trabajado" };
  const PINCELES = ["VACACIONES", "LIBRE", "FESTIVO", "FESTIVO_TRABAJADO", "PERMISO", "NO_DISFRUTADO", "HORAS_BOLSA", "TRABAJADO"];

  // ---- Datos guardados ----
  function cargar() {
    try {
      const d = JSON.parse(localStorage.getItem(CLAVE) || "null");
      if (d && d.marcas) return { cfg: { ...R.POR_DEFECTO, ...d.cfg }, marcas: d.marcas };
    } catch (e) {}
    return { cfg: { ...R.POR_DEFECTO }, marcas: {} };
  }
  function guardar() {
    try {
      localStorage.setItem(CLAVE, JSON.stringify({ version: 1, cfg: datos.cfg, marcas: datos.marcas }));
    } catch (e) {
      alert("No se han podido guardar los datos en este teléfono.");
    }
  }
  let datos = cargar();

  const hoy = new Date();
  const hoyIso = R.iso(hoy.getFullYear(), hoy.getMonth() + 1, hoy.getDate());
  let anio = hoy.getFullYear();

  // ---- Bloqueo: hay que desbloquear para poder marcar, y se vuelve a bloquear solo ----
  let desbloqueado = false;
  let pincel = null;
  let temporizador = null;
  function reiniciarTiempo() {
    clearTimeout(temporizador);
    if (desbloqueado) temporizador = setTimeout(bloquear, SEGUNDOS_BLOQUEO * 1000);
  }
  function bloquear() {
    desbloqueado = false;
    pincel = null;
    clearTimeout(temporizador);
    pintar();
  }
  function desbloquearAhora() {
    desbloqueado = true;
    pincel = null;
    reiniciarTiempo();
    pintar();
  }

  // ---- Acciones ----
  function marcar(fecha) {
    if (!desbloqueado || !pincel) return;
    if (pincel === "NORMAL") {
      // Borrar: si el día tiene una marca, se quita (vuelve a lo de serie).
      // Si no tiene marca pero es un sábado libre o un festivo de serie, pasa a ser un día normal de trabajo.
      const deSerie = R.tipoPorDefecto(fecha, datos.cfg);
      if (!datos.marcas[fecha] && (deSerie === "SABADO_LIBRE" || deSerie === "FESTIVO")) datos.marcas[fecha] = "TRABAJADO";
      else delete datos.marcas[fecha];
    }
    else if (datos.marcas[fecha] === pincel) delete datos.marcas[fecha]; // tocar otra vez el mismo = quitar
    else datos.marcas[fecha] = pincel;
    guardar();
    reiniciarTiempo();
    pintar();
  }
  function cambiarAnio(delta) {
    anio += delta;
    pintar();
    irAlMes(anio === hoy.getFullYear() ? hoy.getMonth() : 0);
  }
  function irAlMes(m) {
    const el = document.getElementById("mes-" + m);
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 8, behavior: "auto" });
  }

  // ---- Dibujo ----
  const $ = (s) => document.querySelector(s);
  const horario = (c) => `L–V de ${c.lvIni.replace(/^0/, "")} a ${c.lvFin.replace(/^0/, "")} · Sábados de ${c.sabIni.replace(/^0/, "")} a ${c.sabFin.replace(/^0/, "")}`;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function pintar() {
    const yAntes = window.scrollY;
    const cfg = datos.cfg;
    const r = R.resumen(anio, cfg, datos.marcas, hoyIso);
    const sabLibresAnio = r.sabLibres;

    let meses = "";
    for (let m = 0; m < 12; m++) {
      const n = R.diasDelMes(anio, m + 1);
      const huecos = R.dow(R.iso(anio, m + 1, 1));
      let celdas = "";
      for (let i = 0; i < huecos; i++) celdas += `<div class="dia vacio"></div>`;
      for (let d = 1; d <= n; d++) {
        const f = R.iso(anio, m + 1, d);
        const t = datos.marcas[f] || R.tipoPorDefecto(f, cfg);
        celdas += `<button class="dia t-${t}${f === hoyIso ? " hoy" : ""}" data-f="${f}" aria-label="${d} de ${MESES[m]}: ${R.ETIQUETA[t]}">
          <span class="num">${d}</span><span class="let">${LETRA[t] || ""}</span></button>`;
      }
      meses += `<section class="mes" id="mes-${m}">
        <h2>${MESES[m]} ${anio}</h2>
        <div class="rejilla">
          ${["L", "M", "X", "J", "V", "S", "D"].map((c) => `<div class="sem">${c}</div>`).join("")}
          ${celdas}
        </div>
      </section>`;
    }

    const difTxt = `${r.dif >= 0 ? "+" : "−"}${R.formatoHoras(Math.abs(r.dif))} sobre ${cfg.horasAnuales} h`;
    const barra = desbloqueado
      ? `<p class="estado"><b>${pincel ? "Marcando: " + (pincel === "NORMAL" ? "borrar" : R.ETIQUETA[pincel]) : "Elige qué quieres marcar"}.</b> Se bloquea solo tras 1 minuto sin marcar.</p>
         <div class="pinceles">${PINCELES.map((p) => `<button class="pincel t-${p}${pincel === p ? " sel" : ""}" data-p="${p}">${CORTO[p]}</button>`).join("")}
           <button class="pincel borrar${pincel === "NORMAL" ? " sel" : ""}" data-p="NORMAL">Borrar</button></div>
         <button class="btn bloquear" id="bloquear" style="width:100%;margin-top:6px">🔒 Bloquear ya</button>`
      : `<p class="estado">🔒 <b>Bloqueado.</b> Así no marcas días sin querer.</p>
         <button class="desbloquear" id="desbloquear">Tocar para marcar días</button>`;

    $("#app").className = desbloqueado ? "" : "bloq";
    $("#app").innerHTML = `
      <div class="cab">
        <div><h1>Calendario ${anio}</h1><p class="sub">${esc(cfg.nombre)} · ${cfg.horasAnuales} h · ${horario(cfg)}</p></div>
        <div class="fila"><button class="btn" id="aMenos">←</button><button class="btn" id="aMas">→</button><button class="btn" id="abrirAjustes" aria-label="Ajustes">⚙</button></div>
      </div>
      <div class="resumen">
        <div class="tarjeta"><div class="t">Horas hasta hoy</div><div class="v">${R.formatoHoras(r.horasHoy)}</div></div>
        <div class="tarjeta"><div class="t">Horas a 31 dic</div><div class="v">${R.formatoHoras(r.horasAnio)}</div><div class="n ${Math.abs(r.dif) < 0.02 ? "bien" : "mal"}">${difTxt}</div></div>
        <div class="tarjeta"><div class="t">Vacaciones</div><div class="v">${r.vacaciones} <small>/ ${cfg.vacaciones}</small></div>${r.vacaciones > cfg.vacaciones ? `<div class="n mal">${r.vacaciones - cfg.vacaciones} de más</div>` : ""}</div>
        <div class="tarjeta"><div class="t">Días libres entre semana</div><div class="v">${r.libresEntreSemana}</div>${r.noDisfrutados ? `<div class="n mal">${r.noDisfrutados} sin disfrutar</div>` : ""}</div>
        <div class="tarjeta"><div class="t">Festivos</div><div class="v">${r.festivos} <small>/ ${cfg.festivos}</small></div>${r.festivosTrabajados ? `<div class="n">${r.festivosTrabajados} trabajado${r.festivosTrabajados > 1 ? "s" : ""}</div>` : ""}</div>
        <div class="tarjeta"><div class="t">Sábados libres</div><div class="v">${sabLibresAnio}</div><div class="n">uno sí, uno no</div></div>
      </div>
      ${meses}
      <div class="leyenda">
        <span><i class="t-DOMINGO"></i>Domingo / festivo</span><span><i class="t-VACACIONES"></i>Vacaciones</span>
        <span><i class="t-LIBRE"></i>Día libre (S = sábado libre)</span><span><i class="t-FESTIVO_TRABAJADO"></i>Festivo trabajado</span><span><i class="t-PERMISO"></i>Permiso o baja</span>
        <span><i class="t-HORAS_BOLSA"></i>Libre con horas del año pasado</span><span><i class="t-NO_DISFRUTADO"></i>No disfrutado</span>
      </div>
      <div class="barra"><div class="barra-in">${barra}</div></div>`;

    $("#aMenos").onclick = () => cambiarAnio(-1);
    $("#aMas").onclick = () => cambiarAnio(1);
    $("#abrirAjustes").onclick = abrirAjustes;
    document.querySelectorAll(".dia[data-f]").forEach((b) => (b.onclick = () => marcar(b.dataset.f)));
    if (desbloqueado) {
      document.querySelectorAll(".pincel").forEach((b) => (b.onclick = () => { pincel = b.dataset.p; reiniciarTiempo(); pintar(); }));
      $("#bloquear").onclick = bloquear;
    } else {
      $("#desbloquear").onclick = desbloquearAhora;
    }
    window.scrollTo(0, yAntes);
  }

  // ---- Ajustes y copia de seguridad ----
  function abrirAjustes() {
    const c = datos.cfg;
    const dlg = $("#ajustes");
    dlg.innerHTML = `<form method="dialog" class="aj" id="formAj" onsubmit="return false">
      <div class="aj-cab"><h2>Ajustes</h2><button type="button" class="btn" id="cerrarX" aria-label="Cerrar">✕ Cerrar</button></div>
      <label>Nombre</label><input name="nombre" value="${esc(c.nombre)}">
      <div class="dos">
        <div><label>Horas al año</label><input name="horasAnuales" inputmode="decimal" value="${c.horasAnuales}"></div>
        <div><label>Vacaciones (días)</label><input name="vacaciones" inputmode="numeric" value="${c.vacaciones}"></div>
        <div><label>Festivos (días)</label><input name="festivos" inputmode="numeric" value="${c.festivos}"></div>
        <div><label>Cada cuántos días hay sábado libre</label><input name="sabCada" inputmode="numeric" value="${c.sabCada}"></div>
      </div>
      <h3>Horario</h3>
      <div class="dos">
        <div><label>L–V entra</label><input type="time" name="lvIni" value="${c.lvIni}"></div>
        <div><label>L–V sale</label><input type="time" name="lvFin" value="${c.lvFin}"></div>
        <div><label>Sábado entra</label><input type="time" name="sabIni" value="${c.sabIni}"></div>
        <div><label>Sábado sale</label><input type="time" name="sabFin" value="${c.sabFin}"></div>
      </div>
      <label>Festivos (uno por línea, día/mes/año)</label>
      <textarea name="festivosTxt" rows="8">${esc((c.festivosFechas || []).slice().sort().map((f) => f.split("-").reverse().join("/")).join("\n"))}</textarea>
      <p class="nota">Salen marcados solos en el calendario. Para quitar o añadir uno, edita esta lista.</p>
      <label>Un sábado libre de referencia</label><input type="date" name="sabLibreInicio" value="${c.sabLibreInicio}">
      <p class="nota">Desde esa fecha se calculan todos los sábados libres: uno sí, uno no.</p>
      <div class="botones"><button type="button" class="btn" id="guardarAj">Guardar ajustes</button><button type="button" class="btn" id="cerrarAj">Cerrar</button></div>
      <h3>Copia de seguridad</h3>
      <p class="nota">Los datos están solo en este teléfono. Guarda una copia de vez en cuando y, si cambias de móvil, recupérala aquí.</p>
      <div class="botones"><button type="button" class="btn" id="exportar">Guardar copia</button><button type="button" class="btn" id="importar">Recuperar copia</button></div>
      <input type="file" id="archivo" accept="application/json,.json" hidden>
      <h3>Borrar todo</h3>
      <div class="botones"><button type="button" class="btn peligro" id="borrarTodo">Borrar todos mis datos</button></div>
    </form>`;
    const cerrar = () => dlg.close();
    dlg.showModal();
    $("#cerrarX").onclick = cerrar;
    $("#cerrarAj").onclick = cerrar;
    dlg.onclick = (e) => { if (e.target === dlg) cerrar(); };
    $("#guardarAj").onclick = () => {
      const f = new FormData($("#formAj"));
      const nuevo = { ...c };
      const fest = String(f.get("festivosTxt") || "").split(/\r?\n/).map((x) => x.trim()).filter(Boolean);
      const festIso = fest.map((x) => { const m = x.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{4})$/); return m ? `${m[3]}-${String(m[2]).padStart(2, "0")}-${String(m[1]).padStart(2, "0")}` : null; });
      if (festIso.includes(null)) { alert("Hay una fecha de festivo mal escrita. Usa el formato 25/12/2027, una por línea."); return; }
      nuevo.festivosFechas = festIso;
      f.delete("festivosTxt");
      for (const [k, v] of f.entries()) nuevo[k] = ["horasAnuales", "vacaciones", "festivos", "sabCada"].includes(k) ? Number(String(v).replace(",", ".")) : v;
      if (!(nuevo.horasAnuales > 0) || !(nuevo.sabCada > 0) || !nuevo.lvIni || !nuevo.lvFin || !nuevo.sabIni || !nuevo.sabFin || !nuevo.sabLibreInicio) { alert("Revisa los datos: hay campos vacíos o incorrectos."); return; }
      datos.cfg = nuevo;
      guardar();
      dlg.close();
      pintar();
    };
    $("#exportar").onclick = () => {
      const blob = new Blob([JSON.stringify({ version: 1, cfg: datos.cfg, marcas: datos.marcas }, null, 1)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `calendario-${datos.cfg.nombre}-${hoyIso}.json`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    $("#importar").onclick = () => $("#archivo").click();
    $("#archivo").onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const lector = new FileReader();
      lector.onload = () => {
        try {
          const d = JSON.parse(lector.result);
          if (!d || typeof d.marcas !== "object") throw new Error();
          if (!confirm("Esto sustituye los datos que hay ahora en este teléfono. ¿Seguro?")) return;
          datos = { cfg: { ...R.POR_DEFECTO, ...d.cfg }, marcas: d.marcas };
          guardar(); $("#ajustes").close(); pintar();
        } catch (err) { alert("Ese archivo no es una copia válida."); }
      };
      lector.readAsText(file);
    };
    $("#borrarTodo").onclick = () => {
      if (confirm("¿Borrar TODOS los días marcados y los ajustes de este teléfono?") && confirm("Última pregunta: no se puede deshacer, salvo con una copia guardada. ¿Borrar?")) {
        datos = { cfg: { ...R.POR_DEFECTO }, marcas: {} };
        guardar(); $("#ajustes").close(); pintar();
      }
    };
  }

  // Si el teléfono vuelve a la app tras un rato, que siga bloqueado
  document.addEventListener("visibilitychange", () => { if (document.hidden && desbloqueado) bloquear(); });

  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(() => {});
  pintar();
  irAlMes(hoy.getMonth()); // al abrir, ir al mes actual
})();
