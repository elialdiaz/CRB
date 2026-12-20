/**
 * Control de repartos: recepción de datos en Google Sheets.
 * Pasos: pega este código en Extensiones > Apps Script, crea el archivo Panel (HTML),
 * ejecuta "configurar" una vez y luego Implementar > Nueva implementación > Aplicación web.
 */
var SIGLAS = ["NH", "BA", "CX", "CA", "PC", "DI", "MR", "RD", "CM"];
var ENCABEZADO = ["Enviado", "Ruta", "Repartidor", "ID", "Fecha", "Hora", "Día", "Transporte", "Ruta de la carga",
  "Cargados", "Entregados", "Devoluciones"].concat(SIGLAS).concat(["Mes", "Clave", "Persona"]);
var DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
var VEHICULOS = ["Furgón", "Moto", "Camioneta", "Auto"];

function configurar() {
  var libro = SpreadsheetApp.getActiveSpreadsheet();
  var reg = hoja_(libro, "Registros");
  reg.getRange(1, 1, 1, ENCABEZADO.length).setValues([ENCABEZADO]).setFontWeight("bold").setBackground("#e8eef8");
  reg.setFrozenRows(1);
  [2, 4, 22, 23, 24].forEach(function (c) { reg.getRange(1, c, reg.getMaxRows(), 1).setNumberFormat("@"); });
  reg.getRange(2, 5, reg.getMaxRows() - 1, 1).setNumberFormat("dd/mm/yyyy");
  reg.getRange(2, 1, reg.getMaxRows() - 1, 1).setNumberFormat("dd/mm/yyyy hh:mm");

  var rep = hoja_(libro, "Repartidores");
  if (rep.getLastRow() < 1) {
    rep.getRange(1, 1, 3, 4).setValues([["Ruta", "Nombre", "RUT", "Activo"], ["R-001", "Nombre de ejemplo", "12.345.678-5", "SI"], ["R-002", "Otro repartidor", "11.111.111-1", "SI"]]);
  }
  rep.getRange(1, 5).setValue("ID (automático, no tocar)");
  rep.getRange(1, 1, 1, 5).setFontWeight("bold").setBackground("#e8eef8");
  [1, 3, 5].forEach(function (c) { rep.getRange(2, c, rep.getMaxRows() - 1, 1).setNumberFormat("@"); });
  rep.setFrozenRows(1);
  rep.getRange(2, 4, rep.getMaxRows() - 1, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(["SI", "NO"], true).build());
  idsPersonas_(rep);

  var rpt = hoja_(libro, "Reportes");
  rpt.getRange(1, 1, 1, 10).setValues([["Enviado", "Ruta", "Repartidor", "Fecha", "Cargas", "Cargados", "Entregados", "Devoluciones", "Clave", "Persona"]]).setFontWeight("bold").setBackground("#e8eef8");
  rpt.setFrozenRows(1);
  rpt.getRange(2, 1, rpt.getMaxRows() - 1, 1).setNumberFormat("dd/mm/yyyy hh:mm");
  rpt.getRange(2, 4, rpt.getMaxRows() - 1, 1).setNumberFormat("dd/mm/yyyy");
  rpt.getRange(2, 2, rpt.getMaxRows() - 1, 1).setNumberFormat("@");
  rpt.getRange(2, 9, rpt.getMaxRows() - 1, 2).setNumberFormat("@");

  var sumas = "count(D), sum(J), sum(K), sum(L) ";
  var etiquetas = "count(D) 'Cargas', sum(J) 'Cargados', sum(K) 'Entregados', sum(L) 'Devoluciones'";
  formula_(libro, "Diario", "=QUERY(Registros!A1:V,\"select E, " + sumas + "where E is not null group by E order by E desc label E 'Fecha', " + etiquetas + "\",1)");
  formula_(libro, "Mensual", "=QUERY(Registros!A1:V,\"select V, " + sumas + "where V is not null group by V order by V desc label V 'Mes', " + etiquetas + "\",1)");
  formula_(libro, "Por repartidor", "=QUERY(Registros!A1:V,\"select C, V, " + sumas + "where C is not null group by C, V order by V desc, C label C 'Repartidor', V 'Mes', " + etiquetas + "\",1)");
  var cols = "M,N,O,P,Q,R,S,T,U".split(",").map(function (c, i) { return "sum(" + c + ") '" + SIGLAS[i] + "'"; }).join(", ");
  formula_(libro, "Motivos", "=QUERY(Registros!A1:V,\"select V, " + "sum(M), sum(N), sum(O), sum(P), sum(Q), sum(R), sum(S), sum(T), sum(U) where V is not null group by V order by V desc label V 'Mes', " + cols + "\",1)");

  var sobra = libro.getSheetByName("Hoja 1") || libro.getSheetByName("Sheet1");
  membresiaConfig_(libro);
  if (sobra && libro.getSheets().length > 1 && sobra.getLastRow() === 0) libro.deleteSheet(sobra);
}

/** Hoja Membresía: Empresa, Estado (ACTIVA o SUSPENDIDA), Vence (fecha opcional) y tope de repartidores activos (opcional). */
function membresiaConfig_(libro) {
  var h = hoja_(libro, "Membresía");
  if (h.getLastRow() < 1) {
    h.getRange(1, 1, 5, 3).setValues([
      ["Dato", "Valor", "Qué hace"],
      ["Empresa", "Nombre de la empresa", "Aparece en el título del panel."],
      ["Estado", "ACTIVA", "Cambia a SUSPENDIDA para cortar envíos y cerrar el panel de esta empresa."],
      ["Vence", "", "Opcional. Fecha hasta la que está pagada la membresía (ej. 31/01/2027). Al pasar esa fecha se suspende sola."],
      ["Máx. repartidores activos", "", "Opcional. Número de repartidores incluidos en el plan. Vacío = sin límite."]]);
    h.getRange(1, 1, 1, 3).setFontWeight("bold").setBackground("#e8eef8");
    h.getRange(3, 2).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(["ACTIVA", "SUSPENDIDA"], true).build());
    h.setColumnWidth(1, 190); h.setColumnWidth(2, 190); h.setColumnWidth(3, 520);
  }
  return h;
}

/** Devuelve {activa, empresa, motivo, tope}. Si la hoja no existe se considera activa. */
function membresia_(libro) {
  var h = libro.getSheetByName("Membresía");
  var r = { activa: true, empresa: "", motivo: "", tope: 0 };
  if (!h || h.getLastRow() < 2) return r;
  var v = h.getRange(2, 1, Math.max(1, Math.min(h.getLastRow() - 1, 10)), 2).getValues(), k = {};
  v.forEach(function (f) { k[String(f[0]).trim().toLowerCase()] = f[1]; });
  r.empresa = String(k["empresa"] || "").trim();
  r.tope = Number(k["máx. repartidores activos"]) || 0;
  var estado = String(k["estado"] || "ACTIVA").trim().toUpperCase();
  if (estado !== "ACTIVA") { r.activa = false; r.motivo = "suspendida"; }
  var vence = fechaTxt_(k["vence"]);
  if (r.activa && vence && vence < Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd")) { r.activa = false; r.motivo = "vencida"; }
  return r;
}

function hoja_(libro, nombre) { return libro.getSheetByName(nombre) || libro.insertSheet(nombre); }
function formula_(libro, nombre, f) { var h = hoja_(libro, nombre); h.getRange("A1").setFormula(f); h.setFrozenRows(1); }

function doGet(e) {
  if (e && e.parameter && e.parameter.ping) return salida_({ ok: true, mensaje: "Control de repartos activo" });
  return HtmlService.createHtmlOutputFromFile("Panel").setTitle("Control de repartos").addMetaTag("viewport", "width=device-width, initial-scale=1");
}

/** Datos para el panel web (últimos 13 meses). */
function datosPanel() {
  var libro = SpreadsheetApp.getActiveSpreadsheet(), tz = Session.getScriptTimeZone();
  var mem = membresia_(libro);
  if (!mem.activa) return { suspendida: true, motivo: mem.motivo, empresa: mem.empresa };
  var desde = new Date(); desde.setMonth(desde.getMonth() - 13);
  var desdeTxt = Utilities.formatDate(desde, tz, "yyyy-MM-dd");
  var reg = libro.getSheetByName("Registros"), regs = [], reps = [], reportes = [];
  if (reg.getLastRow() > 1) {
    reg.getRange(2, 1, reg.getLastRow() - 1, 24).getValues().forEach(function (v) {
      var f = fechaTxt_(v[4]);
      if (!f || f < desdeTxt) return;
      regs.push({ f: f, c: String(v[23] || v[1]), ru: String(v[1]), n: String(v[2]), h: String(v[5]), v: v[7], r: String(v[8]), ca: +v[9] || 0, en: +v[10] || 0, dv: +v[11] || 0, m: v.slice(12, 21).map(function (x) { return +x || 0; }) });
    });
  }
  var rp = libro.getSheetByName("Repartidores");
  idsPersonas_(rp);
  if (rp.getLastRow() > 1) {
    // El RUT nunca sale hacia el panel: solo el ID interno, la ruta, el nombre y si está activo.
    rp.getRange(2, 1, rp.getLastRow() - 1, 5).getValues().forEach(function (v) {
      if (String(v[4]).trim()) reps.push({ c: String(v[4]).trim(), r: String(v[0]).trim(), n: String(v[1]), a: String(v[3]).trim().toUpperCase() === "SI" });
    });
  }
  var rr = libro.getSheetByName("Reportes");
  if (rr && rr.getLastRow() > 1) {
    rr.getRange(2, 1, rr.getLastRow() - 1, 10).getValues().forEach(function (v) {
      reportes.push({ t: Utilities.formatDate(new Date(v[0]), tz, "dd/MM HH:mm"), c: String(v[9] || v[1]), f: fechaTxt_(v[3]) });
    });
  }
  return { empresa: mem.empresa, hoy: Utilities.formatDate(new Date(), tz, "yyyy-MM-dd"), siglas: SIGLAS, repartidores: reps, registros: regs, reportes: reportes };
}

function fechaTxt_(x) {
  if (x instanceof Date) return Utilities.formatDate(x, Session.getScriptTimeZone(), "yyyy-MM-dd");
  return String(x || "");
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var d = JSON.parse(e.postData.contents);
    var libro = SpreadsheetApp.getActiveSpreadsheet();
    var mem = membresia_(libro);
    if (!mem.activa) return salida_({ ok: false, error: "membresia" });
    var codigo = String(d.codigo || "").replace(/\s+/g, "").toUpperCase();
    var pin = rut_(d.rut);
    // Máximo 10 intentos fallidos cada 10 minutos por ruta, para que nadie pruebe RUT ajenos.
    var cache = CacheService.getScriptCache(), kf = "f|" + codigo, fallos = Number(cache.get(kf)) || 0;
    if (fallos >= 10) return salida_({ ok: false, error: "intentos" });
    var persona = repartidor_(libro, codigo, pin, mem.tope);
    if (!persona) {
      if (codigo) { bloqueo_(libro, codigo); cache.put(kf, String(fallos + 1), 600); }
      return salida_({ ok: false, error: "codigo" });
    }
    if (persona.excedido) return salida_({ ok: false, error: "plan" });
    if (fallos) cache.remove(kf);
    var nombre = persona.nombre, pid = persona.id;
    if (d.accion === "probar") return salida_({ ok: true, nombre: nombre });
    if (d.accion !== "reporte") return salida_({ ok: false, error: "accion" });

    var fecha = String(d.fecha || ""), p = /^(\d{4})-(\d\d)-(\d\d)$/.exec(fecha);
    var lista = d.registros || [];
    if (!p || !Array.isArray(lista) || lista.length > 300) return salida_({ ok: false, error: "datos" });
    var f = new Date(+p[1], +p[2] - 1, +p[3]);
    var n = function (v) { v = Math.round(Number(v) || 0); return v < 0 ? 0 : v; };
    var ahora = new Date(), lineas = [], tc = 0, te = 0, ids = {}, clave = pid + "|" + fecha;
    for (var i = 0; i < lista.length; i++) {
      var r = lista[i];
      if (!r || String(r.fecha) !== fecha || VEHICULOS.indexOf(r.veh) < 0 || !r.id) return salida_({ ok: false, error: "datos" });
      var ca = n(r.cargados), en = n(r.entregados);
      tc += ca; te += en; ids[String(r.id)] = true;
      lineas.push([ahora, codigo, nombre, String(r.id), f, String(r.hora || ""), DIAS[f.getDay()], r.veh,
        String(r.ruta || "").slice(0, 80), ca, en, Math.max(0, ca - en)]
        .concat(SIGLAS.map(function (s) { return n((r.mot || {})[s]); })).concat([p[1] + "-" + p[2], clave, pid]));
    }

    // Un reenvío reemplaza el reporte del día: se borran las filas anteriores de esa persona y fecha
    // (por la clave de texto, por la fecha leída o por el ID de cada carga) y se escriben de nuevo.
    // Se compara por persona, no por ruta: dos personas pueden haber tenido la misma ruta.
    var reg = libro.getSheetByName("Registros"), ultima = reg.getLastRow();
    if (ultima >= 2) {
      var v = reg.getRange(2, 1, ultima - 1, 24).getValues();
      for (var j = v.length - 1; j >= 0; j--) {
        var mismaPersona = String(v[j][23]) === pid;
        if (mismaPersona && (String(v[j][22]) === clave || fechaTxt_(v[j][4]) === fecha || ids[String(v[j][3])])) reg.deleteRow(j + 2);
      }
    }
    if (lineas.length) reg.getRange(Math.max(reg.getLastRow(), 1) + 1, 1, lineas.length, lineas[0].length).setValues(lineas);

    var rep = libro.getSheetByName("Reportes"), fila = 0, ur = rep.getLastRow();
    if (ur >= 2) {
      var w = rep.getRange(2, 1, ur - 1, 10).getValues();
      for (var k = w.length - 1; k >= 0; k--) {
        if (String(w[k][9]) === pid && (String(w[k][8]) === clave || fechaTxt_(w[k][3]) === fecha)) {
          if (fila) rep.deleteRow(k + 2); else fila = k + 2;
        }
      }
    }
    if (!fila) fila = Math.max(ur, 1) + 1;
    rep.getRange(fila, 1, 1, 10).setValues([[ahora, codigo, nombre, f, lineas.length, tc, te, Math.max(0, tc - te), clave, pid]]);
    return salida_({ ok: true });
  } catch (err) {
    return salida_({ ok: false, error: "servidor" });
  } finally {
    lock.releaseLock();
  }
}

/** Normaliza un RUT chileno: sin puntos, guion ni espacios, K en mayúscula; "" si el dígito verificador no calza. */
function rut_(t) {
  var r = String(t || "").replace(/[^0-9kK]/g, "").toUpperCase();
  if (r.length < 2 || r.length > 9) return "";
  var c = r.slice(0, -1), dv = r.slice(-1);
  if (!/^\d+$/.test(c)) return "";
  var m = 2, suma = 0;
  for (var i = c.length - 1; i >= 0; i--) { suma += Number(c.charAt(i)) * m; m = m === 7 ? 2 : m + 1; }
  var e = 11 - (suma % 11), esp = e === 11 ? "0" : e === 10 ? "K" : String(e);
  return dv === esp ? r : "";
}

/** Devuelve {id, nombre} si la ruta y el RUT coinciden con una fila activa; si no, null.
 *  La ruta no distingue mayúsculas ni espacios. Dos personas pueden tener la misma ruta (con distinto RUT).
 *  Para bloquear a alguien: en la pestaña Repartidores, cambiar Activo a NO en su fila. */
function repartidor_(libro, ruta, pin, tope) {
  if (!ruta || !pin) return null;
  var h = libro.getSheetByName("Repartidores");
  if (!h || h.getLastRow() < 2) return null;
  idsPersonas_(h);
  var buscada = String(ruta).replace(/\s+/g, "").toUpperCase();
  var v = h.getRange(2, 1, h.getLastRow() - 1, 5).getValues(), res = null, activos = 0;
  for (var i = 0; i < v.length; i++) {
    var esActivo = String(v[i][3]).trim().toUpperCase() === "SI" && String(v[i][0]).trim() !== "";
    if (esActivo) activos++;
    if (String(v[i][0]).replace(/\s+/g, "").toUpperCase() !== buscada) continue;
    if (rut_(v[i][2]) !== pin) continue;
    // Si el mismo RUT aparece en dos filas y una está en NO, queda bloqueado.
    if (String(v[i][3]).trim().toUpperCase() !== "SI") return null;
    // Si el plan tiene tope de repartidores activos, los que superan el tope (por orden de fila) no pueden enviar.
    res = { id: String(v[i][4]).trim(), nombre: String(v[i][1]) || String(v[i][0]), excedido: tope > 0 && activos > tope };
  }
  return res;
}

/** Asigna un ID interno (P-001, P-002...) a cada fila de Repartidores que no lo tenga. */
function idsPersonas_(h) {
  var ultima = h.getLastRow();
  if (ultima < 2) return;
  var v = h.getRange(2, 1, ultima - 1, 5).getValues(), mayor = 0, huecos = [];
  for (var i = 0; i < v.length; i++) {
    var id = String(v[i][4]).trim(), m = /^P-(\d+)$/.exec(id);
    if (m) mayor = Math.max(mayor, +m[1]);
    else if (!id && (String(v[i][0]).trim() || String(v[i][1]).trim())) huecos.push(i);
  }
  huecos.forEach(function (i) {
    mayor++;
    h.getRange(i + 2, 5, 1, 1).setValues([["P-" + ("000" + mayor).slice(-3)]]);
  });
}

/** Anota los intentos rechazados en la pestaña Bloqueos, para ver quién sigue intentando enviar. */
function bloqueo_(libro, codigo) {
  try {
    var h = libro.getSheetByName("Bloqueos") || libro.insertSheet("Bloqueos");
    if (h.getLastRow() < 1) {
      h.getRange(1, 1, 1, 2).setValues([["Fecha y hora", "Ruta que intentó enviar"]]).setFontWeight("bold").setBackground("#e8eef8");
      h.setFrozenRows(1);
    }
    var ultima = h.getLastRow();
    if (ultima > 5000) h.deleteRows(2, ultima - 4000);
    h.getRange(h.getLastRow() + 1, 1, 1, 2).setValues([[new Date(), "'" + String(codigo).slice(0, 40)]]);
  } catch (e) {}
}

function salida_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
