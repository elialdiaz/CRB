# Control de repartos: recibir los datos de todos los repartidores

Tiempo estimado: 15 minutos, una sola vez. Solo se necesita una cuenta de Google.

## 1. Crear la hoja
1. Entra a https://accounts.google.com/signup y crea una cuenta de Google para la empresa (omite este paso si ya tienes una).
2. Entra a https://sheets.new para crear una hoja de cálculo nueva. Ponle de nombre **Control de repartos**.

## 2. Pegar el programa
1. En la hoja, abre el menú **Extensiones > Apps Script**.
2. Borra todo lo que aparece, abre el archivo `Code.gs` y pega todo su contenido.
3. Toca el ícono del disquete (**Guardar**).
4. En la barra superior elige la función **configurar** y toca **Ejecutar**.
5. Google pide permisos: **Revisar permisos**, elige tu cuenta, **Avanzado**, **Ir a Control de repartos (no seguro)** y **Permitir**. Es normal: el programa es tuyo y solo puede ver esta hoja.
6. Vuelve a la hoja: ya existen las pestañas **Registros**, **Repartidores**, **Diario**, **Mensual**, **Por repartidor** y **Motivos**.

## 3. Publicar la dirección de recepción
1. En Apps Script, toca **Implementar > Nueva implementación**.
2. En el engranaje elige **Aplicación web**.
3. **Ejecutar como:** Yo. **Quién tiene acceso:** Cualquier persona.
4. Toca **Implementar** y copia la **URL de la aplicación web** (termina en `/exec`).
5. Envía esa URL a quien administra la app. Se incluye en la versión que se instala en los teléfonos.

## 4. Dar un código a cada repartidor
En la pestaña **Repartidores** escribe una fila por persona:

| Código | Nombre | Activo |
|---|---|---|
| R-001 | Ana Pérez | SI |

- El código es lo único que identifica al repartidor: entrégalo en privado y no lo repitas.
- Para dar de baja a alguien, cambia **Activo** a NO. Sus datos anteriores se conservan, pero la app deja de enviar.
- Cada repartidor escribe su código en la app, en **Mis datos y sueldo**.

## 5. Ver los resultados
- **Registros:** una fila por carga, con todos los datos.
- **Diario:** totales por fecha.
- **Mensual:** totales por mes.
- **Por repartidor:** totales por persona y por mes.
- **Motivos:** cuántas devoluciones hubo de cada tipo (NH, BA, CX, CA, PC, DI, MR, RD, CM) por mes.

Se abre desde el computador o desde la app de Google Sheets en el celular. No modifiques las pestañas de resultados ni los encabezados de **Registros**.

## Si cambias el programa o la dirección
Cada vez que modifiques `Code.gs`, hay que hacer **Implementar > Administrar implementaciones > editar > Nueva versión**. La URL se mantiene.
