# Santiago Calvelo Falduti · Una ciudad de proyectos

## Idea

Cada proyecto es un edificio de una ciudad en miniatura. CEARCA es una fábrica con techo en dientes de sierra, SAGE un recinto con escenario y molinetes, y NAVI un laboratorio cuya cubierta es una placa de computadora. La cuarta manzana es una plaza con el Obelisco y lleva a «Sobre mí». Los edificios son una analogía, no una reproducción de las instalaciones de una empresa.

El naranja de la identidad aparece en colectivos, señalización y conductos, y une las manzanas. Los edificios del fondo quedan en tonos bajos para que se distingan los proyectos.

## Composición

```
marca              navegación             idioma / CV

Santiago                   CEARCA
Calvelo                         ╲        SAGE
Falduti                    ◇ ciudad ◇
                      NAVI              Sobre mí
rol

↓ recorrido            lugar y hora           ver en 3D
```

Los rótulos quedan fuera de los edificios y se unen a su manzana con una línea. En vertical, la firma y la ciudad comparten el ancho de la pantalla en dos alturas.

## Recorrido

La página se desplaza de forma nativa y la cámara acompaña esa posición, sin retener la rueda ni saltar entre proyectos. Al acercarse, la manzana elegida se eleva y el resto de la ciudad se atenúa. Se puede entrar desde el edificio, el mapa, la línea de paradas o el visor 3D. Los enlaces `#cearca`, `#sage`, `#navi` y `#about` se pueden compartir.

En celular el texto está arriba de la ciudad, no al lado. Por eso queda fijo y se funde con el siguiente, sin pasar por debajo de la maqueta. Mientras no hay texto, la ciudad crece y ocupa ese espacio.

Hay un tramo por proyecto (`scroll-cearca.mp4`, `scroll-sage.mp4`, `scroll-navi.mp4`), de 91 cuadros y con un cuadro clave cada seis para poder retroceder. Cada uno tiene versión para celular (`-m`) y para la noche (`assets/world/night`). Cuando la cámara se detiene se muestra una imagen de mayor calidad.

### Sumar un proyecto

1. Crear `src/projects/<id>.json` con `title`, `stack`, `order` y los textos en `es` y `en`. Los archivos existentes sirven de ejemplo. La compilación avisa si falta un dato.
2. Ejecutar `npm run build`. El mapa, el índice, el recorrido y el visor 3D reciben una manzana nueva, con un edificio generado por `src/neighborhood.mjs`. No hace falta volver a renderizar.

### Cambiar la ciudad

1. Modelar en `studio/city.py` y `studio/streets.py`. La cámara y las luces están en `studio/camera.py`.
2. Renderizar los fotogramas y las cuatro imágenes fijas, de día y con `--night`:

```
blender -b --factory-startup --python studio/camera.py -- --name city --end 270 --resume
blender -b --factory-startup --python studio/camera.py -- --name city-stills --frames 0,90,180,270 --size 1664
```

   Con `--night`, usar los nombres `city-night` y `city-stills-night`. Las tomas cercanas de cada caso salen de `studio/details.py`.

3. Ejecutar `node studio/encode.mjs` (y `node studio/encode.mjs details` para las tomas cercanas), exportar el visor con `studio/export.py` y compilar con `npm run build`.

## Materiales y tipografía

- Papel gris claro `#F7F7F5`, tinta `#1B1B1B`, grafito `#565956`, aluminio `#BCBFBE`, naranja de señalización `#FA5015`.
- Space Grotesk variable en títulos y lectura. El trazo horizontal de la g en Santiago se alinea con el borde de la maqueta.
- IBM Plex Mono en horas, números de proyecto y referencias. Se reservan las mayúsculas para siglas y datos cortos.
- La luz, los metales y la rugosidad de los planos pertenecen a la maqueta. La página se mantiene sobria. Cada marcador corresponde a una posición real.

## Fuentes de diseño y tecnología

- [El caso de Emons de Blue World Studio](https://www.blueworld.studio/en/cases/emons) motivó separar el recorrido de las vistas de lectura.
- [La arquitectura del Centre Pompidou](https://www.centrepompidou.fr/en/centre-pompidou-is-transforming-itself/an-iconic-architecture) inspira las instalaciones expuestas y el uso funcional del color.
- [Scroll World de oso95](https://github.com/oso95/scroll-world/blob/main/skills/scroll-world/SKILL.md) aporta la toma continua, el control por desplazamiento y la comprobación de las uniones. Se adapta su motor de reproducción a un modelo local de Blender, con una sola trayectoria y fotogramas compartidos entre tramos. No se instala la habilidad ni se ejecutan sus comandos para servicios externos.
- [Rendimiento del video en la web](https://web.dev/learn/performance/video-performance) y [control del tiempo de reproducción](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/currentTime) guían la carga de imágenes y la reproducción a demanda.
- [Space Grotesk](https://github.com/floriankarsten/space-grotesk) e [IBM Plex](https://github.com/IBM/plex) se sirven como archivos WOFF2 locales bajo sus licencias OFL.
