# ASECOR — sitio web

Web estática en HTML, CSS y JavaScript. GitHub Pages aloja el sitio y Pages CMS edita los ficheros JSON mediante commits.

## Desarrollo
- main: producción y edición editorial habitual.
- develop: cambios técnicos para revisar mediante pull request.
- Servir los archivos por HTTP (por ejemplo, python -m http.server 8000), no mediante file://.
- Verificar inicio, páginas originales, navegación móvil y páginas adicionales antes de fusionar.

## CMS
- .pages.yml define los formularios.
- content/originales/ contiene las páginas originales.
- content/paginas.json contiene páginas adicionales con slug único, título, resumen, texto, imagen, publicada y orden.
- content/imagenes.json controla tamaño y alineación.
- assets/uploads/ contiene imágenes y PDF.

Las rutas de medios se normalizan para funcionar bajo /asecor-web/ y en un dominio propio. El intérprete admite párrafos, encabezados, listas, enlaces, énfasis, código en línea, tablas sencillas e imágenes independientes; no admite HTML arbitrario ni todo Markdown.

No guardar información privada, ni siquiera en páginas marcadas como no publicadas: el repositorio es público.

## Publicación
Mantener las rutas relativas; comprobar el dominio y HTTPS desde Settings > Pages al finalizar. El código del CMS se mantiene independiente del alojamiento.

La fecha del pie utiliza Last-Modified de los JSON publicados, cuando el servidor facilita esa cabecera; no representa la fecha del último commit.

Pruebas unitarias: `node tests/cms.test.cjs` (sin dependencias). Las pruebas usan un DOM simulado; no sustituyen las pruebas de navegador.

## Nuevas secciones
- `content/actualidad.json`: noticias, actividades y agenda.
- `content/descargas.json`: documentos PDF públicos.
- `content/ajustes.json`: identificación general de la asociación.
Las listas comienzan vacías, sin inventar contenido institucional. Las páginas originales y sus campos se conservan.

## Menú jerárquico
En Pages CMS, Menú y submenús: identificador único, título, destino (archivo HTML original o slug de página adicional), padre (vacío = principal), orden y visibilidad. El enlace abre la página y la flecha despliega hijos. No existe límite de niveles predeterminado. Contacto es fijo al final; las páginas adicionales sin configuración explícita se añaden antes de Contacto. Los ciclos y padres inexistentes se corrigen a nivel principal. Ocultar una entrada oculta sus descendientes, no protege el contenido público.
