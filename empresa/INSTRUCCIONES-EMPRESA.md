# Control de repartos: recibir los reportes diarios y ver el panel

Tiempo estimado: 20 minutos, una sola vez. Solo se necesita una cuenta de Google.
Archivos que se usan: `Code.gs` y `Panel.html`.

## 1. Crear la hoja
1. Entra a https://accounts.google.com/signup y crea una cuenta de Google para la empresa (omite este paso si ya tienes una).
2. Entra a https://sheets.new para crear una hoja de cálculo nueva. Ponle de nombre **Control de repartos**.
3. Abre **Archivo > Configuración** y en **Zona horaria** elige la de Chile (Santiago). Guarda.

## 2. Pegar el programa
1. En la hoja, abre el menú **Extensiones > Apps Script**.
2. Borra todo lo que aparece, abre el archivo `Code.gs` y pega todo su contenido.
3. Toca **+** junto a "Archivos", elige **HTML** y ponle de nombre exactamente **Panel**. Borra lo que trae y pega todo el contenido de `Panel.html`.
4. Toca el ícono del disquete (**Guardar proyecto**).
5. Vuelve al archivo `Code.gs`, elige en la barra superior la función **configurar** y toca **Ejecutar**.
6. Google pide permisos: **Revisar permisos**, elige tu cuenta, **Avanzado**, **Ir a Control de repartos (no seguro)** y **Permitir**. Es normal: el programa es tuyo y solo puede ver esta hoja.
7. Vuelve a la hoja: ya existen las pestañas **Registros**, **Repartidores**, **Reportes**, **Diario**, **Mensual**, **Por repartidor** y **Motivos**.

## 3. Publicar la dirección de recepción y el panel
1. En Apps Script, toca **Implementar > Nueva implementación**.
2. En el engranaje elige **Aplicación web**.
3. **Ejecutar como:** Yo. **Quién tiene acceso:** Cualquier persona.
4. Toca **Implementar** y copia la **URL de la aplicación web** (termina en `/exec`).
5. Envía esa URL a quien administra la app. Se incluye en la versión que se instala en los teléfonos.
6. Esa misma URL, abierta en el navegador, es el **panel web** de la empresa. Guárdala en favoritos.

**Importante:** quien tenga esa URL puede ver el panel. Compártela solo con quien deba ver los resultados.

## 4. Dar de alta a cada repartidor
En la pestaña **Repartidores** escribe una fila por persona:

| Ruta | Nombre | RUT | Activo | ID |
|---|---|---|---|---|
| Ruta 25 | Ana Pérez | 12.345.678-5 | SI | (se llena sola) |

- **Ruta:** la ruta que maneja. Puede repetirse: si alguien se va, su reemplazo usa la misma ruta.
- **RUT:** el RUT de la persona, con dígito verificador. Se acepta con o sin puntos y guion (`12.345.678-5` o `123456785`) y la K en mayúscula o minúscula. Debe ser el RUT real: la app y la hoja revisan el dígito verificador.
- **Activo:** SI para que pueda enviar, NO para bloquearlo.
- **ID:** lo crea el programa. No lo toques ni lo copies a otra fila.
- Cada repartidor escribe su **ruta** y su **RUT** en la app, en **Mis datos y sueldo**.
- Mayúsculas, minúsculas y espacios no importan en la ruta: `ruta 25` y `RUTA25` son lo mismo.

## Hoja Membresía
La hoja **Membresía** la crea `configurar`. Define el nombre de la empresa que aparece en el panel, el estado (ACTIVA o SUSPENDIDA), una fecha de vencimiento opcional y un tope opcional de repartidores activos. Si la membresía está suspendida o vencida, la hoja rechaza los envíos y el panel no muestra datos. Ver `GUIA-PROVEEDOR.md`.

## Dar de baja a un repartidor (bloqueo)
1. En **Repartidores**, busca su fila y cambia **Activo** de SI a **NO**. Rige de inmediato, sin tocar nada más.
2. Desde ese momento, la hoja rechaza todo lo que envíe con ese RUT. La app le avisa "tu ruta o tu RUT no coinciden con los registrados, o tu acceso está desactivado".
3. Sus datos anteriores se conservan en **Registros** y **Reportes**, y siguen apareciendo en el panel con su nombre.
4. Los intentos rechazados quedan anotados en la pestaña **Bloqueos**, con fecha y hora.
5. Para devolverle el acceso, cambia **Activo** a SI.

## Cuando llega un reemplazo en la misma ruta
1. Deja la fila de quien se fue como está, con **Activo = NO**. Conserva su historial.
2. Agrega una fila nueva con la **misma ruta**, el nombre del reemplazo, su **RUT** y **SI**.
3. El reemplazo instala la app en su teléfono y escribe su ruta y su RUT.
4. En el panel aparecen por separado, cada uno con su nombre y sus totales, aunque tengan la misma ruta. Si ambos trabajaron el mismo día, no se mezclan ni se pisan.

## Seguridad
- **Máximo 10 intentos fallidos cada 10 minutos por ruta.** Después la hoja deja de responder a esa ruta hasta que pase el tiempo.
- El RUT no es un dato secreto: quien conozca la ruta y el RUT de un compañero podría enviar reportes a su nombre. Por eso la hoja limita los intentos y todo queda registrado. Si prefieres más seguridad, se puede volver al RUT o pedir ambos.
- El bloqueo corta el **envío**. La app seguirá funcionando en el teléfono de esa persona con sus propios datos, pero ya no llegará nada a la empresa.
- El bloqueo **no cierra el acceso al panel**. Quien tenga guardada la URL del panel puede seguir viéndolo. Si necesitas cortarlo, crea una **Nueva implementación** en Apps Script (cambia la URL) y los teléfonos tendrán que actualizar la dirección de envío en **Mis datos y sueldo**.
- Los RUT son datos personales: la hoja Repartidores debe compartirse solo con quien administra a los repartidores. El panel nunca muestra el RUT.

## 5. Cómo envía el repartidor
Al terminar su jornada, el repartidor toca **Enviar reporte del día** en la app. Si no hay internet, el reporte queda en espera y se envía solo cuando vuelve la conexión. Si corrige algo después, puede **reenviar**: el nuevo reporte reemplaza al anterior de ese día, sin duplicar datos.

## 6. Ver los resultados
**Panel web** (la URL del paso 3), con tres vistas:
- **Día:** totales del día, qué conductores enviaron su reporte y cuáles no, detalle de cada carga y motivos de devolución.
- **Mes:** totales del mes, por conductor y por día.
- **Conductor:** el historial de una persona.

**Hoja de Google** (para exportar o hacer cuentas propias):
- **Registros:** una fila por carga, con todos los datos.
- **Reportes:** quién envió su reporte y cuándo.
- **Bloqueos:** intentos de envío rechazados (solo la ruta; nunca se guarda el RUT que intentaron).
- **Diario**, **Mensual**, **Por repartidor** y **Motivos:** totales calculados solos. Los motivos son NH, BA, CX, CA, PC, DI, MR, RD y CM.

El panel y la hoja se abren desde el computador o desde el celular. No modifiques las pestañas de resultados ni los encabezados de **Registros**.

## Si cambias el programa o el panel
Cada vez que modifiques `Code.gs` o `Panel`, hay que hacer **Implementar > Administrar implementaciones > editar (lápiz) > Versión: Nueva versión > Implementar**. La URL se mantiene.
