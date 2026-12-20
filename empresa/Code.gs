/**
 * Control de repartos: recepción de datos en Google Sheets.
 * Pasos: pega este código en Extensiones > Apps Script, ejecuta "configurar" una vez
 * y luego Implementar > Nueva implementación > Aplicación web (ver INSTRUCCIONES).
 */
var SIGLAS = ["NH", "BA", "CX", "CA", "PC", "DI", "MR", "RD", "CM"];
var ENCABEZADO = ["Enviado", "Código", "Repartidor", "ID", "Fecha", "Hora", "Día", "Transporte", "Ruta",
  "Cargados", "Entregados", "Devoluciones"].concat(SIGLAS).concat(["Mes"]);
var DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
var VEHICULOS = ["Furgón", "Moto", "Camioneta", "Auto"];

function configurar() {
  var libro = SpreadsheetApp.getActiveSpreadsheet();
  var reg = hoja_(libro, "Registros");
  reg.getRange(1, 1, 1, ENCABEZADO.length).setValues([ENCABEZADO]).setFontWeight("bold").setBackground("#e8eef8");
  reg.setFrozenRows(1);
  [2, 4, 22].forEach(function (c) { reg.getRange(1, c, reg.getMaxRows(), 1).setNumberFormat("@"); });
  reg.getRange(2, 5, reg.getMaxRows() - 1, 1).setNumberFormat("dd/mm/yyyy");
  reg.getRange(2, 1, reg.getMaxRows() - 1, 1).setNumberFormat("dd/mm/yyyy hh:mm");

  var rep = hoja_(libro, "Repartidores");
  if (rep.getLastRow() < 1) {
    rep.getRange(1, 1, 3, 3).setValues([["Código", "Nombre", "Activo"], ["R-001", "Nombre de ejemplo", "SI"], ["R-002", "Otro repartidor", "SI"]]);
  }
  rep.getRange(1, 1, 1, 3).setFontWeight("bold").setBackground("#e8eef8");
  rep.getRange(2, 1, rep.getMaxRows() - 1, 1).setNumberFormat("@");
  rep.setFrozenRows(1);
  rep.getRange(2, 3, rep.getMaxRows() - 1, 1).setDataValidation(
    SpreadsheetApp.newDataValidation().requireValueInList(["SI", "NO"], true).build());

  var sumas = "count(D), sum(J), sum(K), sum(L) ";
  var etiquetas = "count(D) 'Cargas', sum(J) 'Cargados', sum(K) 'Entregados', sum(L) 'Devoluciones'";
  formula_(libro, "Diario", "=QUERY(Registros!A1:V,\"select E, " + sumas + "where E is not null group by E order by E desc label E 'Fecha', " + etiquetas + "\",1)");
  formula_(libro, "Mensual", "=QUERY(Registros!A1:V,\"select V, " + sumas + "where V is not null group by V order by V desc label V 'Mes', " + etiquetas + "\",1)");
  formula_(libro, "Por repartidor", "=QUERY(Registros!A1:V,\"select C, V, " + sumas + "where C is not null group by C, V order by V desc, C label C 'Repartidor', V 'Mes', " + etiquetas + "\",1)");
  var cols = "M,N,O,P,Q,R,S,T,U".split(",").map(function (c, i) { return "sum(" + c + ") '" + SIGLAS[i] + "'"; }).join(", ");
  formula_(libro, "Motivos", "=QUERY(Registros!A1:V,\"select V, " + "sum(M), sum(N), sum(O), sum(P), sum(Q), sum(R), sum(S), sum(T), sum(U) where V is not null group by V order by V desc label V 'Mes', " + cols + "\",1)");

  var sobra = libro.getSheetByName("Hoja 1") || libro.getSheetByName("Sheet1");
  if (sobra && libro.getSheets().length > 1 && sobra.getLastRow() === 0) libro.deleteSheet(sobra);
}

function hoja_(libro, nombre) { return libro.getSheetByName(nombre) || libro.insertSheet(nombre); }
function formula_(libro, nombre, f) { var h = hoja_(libro, nombre); h.getRange("A1").setFormula(f); h.setFrozenRows(1); }

function doGet() { return salida_({ ok: true, mensaje: "Control de repartos activo" }); }

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
    var d = JSON.parse(e.postData.contents);
    var libro = SpreadsheetApp.getActiveSpreadsheet();
    var nombre = repartidor_(libro, String(d.codigo || "").trim());
    if (!nombre) return salida_({ ok: false, error: "codigo" });
    if (d.accion === "probar") return salida_({ ok: true, nombre: nombre });
    var reg = libro.getSheetByName("Registros");
    var id = String(d.id || (d.registro && d.registro.id) || "");
    if (!id) return salida_({ ok: false, error: "datos" });
    var fila = buscar_(reg, String(d.codigo).trim(), id);
    if (d.accion === "borrar") {
      if (fila) reg.deleteRow(fila);
      return salida_({ ok: true });
    }
    if (d.accion !== "guardar") return salida_({ ok: false, error: "accion" });
    var r = d.registro, p = /^(\d{4})-(\d\d)-(\d\d)$/.exec(String(r.fecha));
    if (!p || VEHICULOS.indexOf(r.veh) < 0) return salida_({ ok: false, error: "datos" });
    var fecha = new Date(+p[1], +p[2] - 1, +p[3]);
    var n = function (v) { v = Math.round(Number(v) || 0); return v < 0 ? 0 : v; };
    var cargados = n(r.cargados), entregados = n(r.entregados);
    var linea = [new Date(), String(d.codigo).trim(), nombre, id, fecha, String(r.hora || ""), DIAS[fecha.getDay()],
      r.veh, String(r.ruta || "").slice(0, 80), cargados, entregados, Math.max(0, cargados - entregados)]
      .concat(SIGLAS.map(function (s) { return n((r.mot || {})[s]); }))
      .concat([p[1] + "-" + p[2]]);
    if (!fila) fila = Math.max(reg.getLastRow(), 1) + 1;
    reg.getRange(fila, 1, 1, linea.length).setValues([linea]);
    return salida_({ ok: true });
  } catch (err) {
    return salida_({ ok: false, error: "servidor" });
  } finally {
    lock.releaseLock();
  }
}

function repartidor_(libro, codigo) {
  if (!codigo) return null;
  var h = libro.getSheetByName("Repartidores");
  if (!h || h.getLastRow() < 2) return null;
  var v = h.getRange(2, 1, h.getLastRow() - 1, 3).getValues();
  for (var i = 0; i < v.length; i++) {
    if (String(v[i][0]).trim() === codigo && String(v[i][2]).trim().toUpperCase() === "SI") return String(v[i][1]) || codigo;
  }
  return null;
}

function buscar_(reg, codigo, id) {
  var ultima = reg.getLastRow();
  if (ultima < 2) return 0;
  var v = reg.getRange(2, 2, ultima - 1, 3).getValues();
  for (var i = 0; i < v.length; i++) if (String(v[i][0]) === codigo && String(v[i][2]) === id) return i + 2;
  return 0;
}

function salida_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
