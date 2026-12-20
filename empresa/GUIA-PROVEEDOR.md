# Guía del proveedor: membresía por empresa

Cada empresa cliente tiene **su propia hoja de Google**, con su propio programa, su propia dirección de envío y sus propios repartidores. Los datos de una empresa nunca se mezclan con los de otra. La app es la misma para todas: cada repartidor escribe la dirección de su empresa.

## Quién es dueño de cada hoja
Recomendado: **las hojas están en tu cuenta de Google**, una por empresa. Así tú controlas la membresía desde la hoja **Membresía** y la empresa no puede cambiarla.

- La empresa recibe solo la **dirección del panel** (y la dirección de envío para sus repartidores).
- Cuando quiere agregar o dar de baja a un repartidor, te lo pide a ti y tú editas la hoja **Repartidores**. Con 1 a 3 empresas es manejable.
- Si le das acceso de editor a la hoja, esa persona puede abrir el programa y cambiar la membresía. Dáselo solo a una empresa de confianza, y con un contrato que lo prohíba.

## Dar de alta una empresa nueva
1. Crea una hoja nueva en tu Google Drive con el nombre de la empresa (ej. `Repartos - Transportes Sur`).
2. Sigue `INSTRUCCIONES-EMPRESA.md`: pegar `Code.gs` y `Panel.html`, ejecutar `configurar` y publicar como aplicación web (ejecutar como tú, acceso para cualquiera con el enlace).
3. En la pestaña **Membresía** completa:
   - **Empresa:** el nombre que verá en el título del panel.
   - **Estado:** ACTIVA.
   - **Vence:** el último día pagado (ej. `31/01/2027`).
   - **Máx. repartidores activos:** los que incluye su plan, o déjalo vacío para sin límite.
4. En **Repartidores** carga la nómina: ruta, nombre, RUT y Activo = SI.
5. Entrega a la empresa: la dirección del panel. Entrega a los repartidores: la dirección de envío (la misma dirección que termina en `/exec`), su ruta y la instalación de la app.

## Cobro mensual
- Cada mes, cuando te pagan, cambia **Vence** al último día del nuevo período. No necesitas tocar nada más.
- Si no pagan, al pasar la fecha de **Vence** la hoja suspende sola. También puedes suspender a mano con **Estado = SUSPENDIDA**.
- Cuando está suspendida:
  - Los envíos de los repartidores se rechazan. La app guarda el reporte y lo manda apenas se reactive, sin que se pierda ninguno.
  - El panel muestra un aviso de membresía suspendida y no muestra datos.
  - Los datos ya guardados no se borran.
- Para reactivar: Estado = ACTIVA y una nueva fecha en **Vence**.
- Si el plan tiene tope, los repartidores activos que superen el tope (por orden de fila en **Repartidores**) no pueden enviar y la app les avisa.

## Si una empresa se va
- Antes de borrar su hoja, entrégale una copia de sus datos (Archivo > Descargar > Excel).
- Elimina su hoja y su implementación cuando termine el plazo acordado.

## Pendientes y advertencias
- **Datos personales:** las hojas guardan RUT y nombres de trabajadores. Prepara un contrato de servicio con la empresa que diga qué datos guardas, para qué, cuánto tiempo y que ellos son responsables de sus trabajadores. Consúltalo con un abogado, porque la ley chilena de protección de datos personales cambió recientemente.
- **Panel sin clave:** quien tenga la dirección del panel puede verlo. Se puede agregar una clave de acceso por empresa.
- **Límites de Google:** Apps Script tiene cuotas diarias. Con unos pocos cientos de repartidores en total alcanza, pero revísalo si creces mucho.
- **Cobro automático y un panel central** para ver todas las empresas juntas requieren una plataforma propia con servidor, que es un proyecto más grande.
