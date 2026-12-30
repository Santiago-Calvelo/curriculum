# Santiago Calvelo Falduti · Arquitectura en sección

## Idea

Un edificio de tres niveles se abre para mostrar el trabajo que suele quedar oculto en un sistema. Los pisos son una analogía, no una reproducción de las instalaciones de una empresa. Un mazo de conducciones naranja une los tres ambientes. La misma tinta señala la posición del lector y las partes que se pueden inspeccionar.

La escala cambia con cada caso. En el primer piso se ve cómo avanza un pedido en producción. Después se pasa por los controles de acceso de un evento. Por último, la cámara baja a la placa de una computadora para explicar por qué importa lo que hace una aplicación cuando nadie la usa. Cada parada da acceso a las decisiones técnicas y distingue el trabajo individual del trabajo en equipo.

## Composición

Comparé dos portadas. La primera planteaba una planta cenital con tres escenas independientes.

```
                   nombre
      fábrica     accesos      equipo
                   índice
```

La descarté porque convertía los casos en tres opciones equivalentes y le quitaba peso a la experiencia profesional. En la versión elegida, el nombre se compone a la izquierda como una firma grande. La vista de conjunto explica qué se va a recorrer. En vertical, la maqueta y la firma comparten el ancho de la pantalla en dos alturas.

```
marca              navegación             idioma / CV

Santiago                        fábrica
Calvelo                     ┌───────────┐
Falduti                     │  accesos  │
                            └───────────┘
rol                            hardware

↓ recorrido                         control de vista
```

## Recorrido en ascensor

Un gesto recorre un piso. La rueda, el teclado o el dedo inician un viaje de 1,5 segundos que siempre termina en un proyecto. Si el lector sigue girando la rueda, cada piso conserva una pausa breve. Después del último, la página se desplaza como cualquier otra. La botonera del margen lleva a cualquier piso; si no es contiguo, la imagen se funde para no atravesar los intermedios. Se descartaron el carrusel giratorio, que rompía la torre, y la grilla, que perdía el recorrido.

De Scroll World se toman los tramos independientes con fotogramas compartidos y la carga por cercanía. La posición del scroll solo elige el piso; la página queda quieta y el viaje se reproduce como un video normal. Buscar cuadro por cuadro resultaba entrecortado en Firefox. Cada viaje tiene un archivo de ida y otro de vuelta (`to-sage.mp4`, `back-sage.mp4`), de 90 cuadros a 60 por segundo. De noche, la misma maqueta se ilumina desde adentro y se guarda en `assets/world/night`.

### Sumar un proyecto al final

1. Agregar sus textos en `src/es.mjs` y `src/en.mjs`, y sus tecnologías en `stack`, en `src/template.mjs`. La botonera, el menú y el recorrido se completan solos.
2. Modelar el piso y sumarlo a `FLOORS` y `HEIGHTS` en `studio/model.py`. Extender las posiciones de cámara y el límite de fotogramas en `studio/render.py`, y la toma cercana en `studio/details.py`.
3. Renderizar el viaje nuevo, de día y con `--night`, y agregar el identificador en `studio/encode.mjs`. Los viajes anteriores no cambian si la portada mantiene los tres pisos destacados.
4. Para verlo en el visor 3D, sumar su capa en `studio/export.py` y sus ángulos en `assets/viewer.js`.

## Materiales y tipografía

- Papel gris claro `#F7F7F5`, tinta `#1B1B1B`, grafito `#565956`, aluminio `#BCBFBE`, naranja de señalización `#FA5015`.
- Space Grotesk variable en títulos y lectura. El trazo horizontal de la g en Santiago se alinea con los cantos de las losas.
- IBM Plex Mono en horas, números de piso y referencias. Se reservan las mayúsculas para siglas y datos cortos.
- La luz, los metales y la rugosidad de los planos pertenecen a la maqueta. La página se mantiene sobria. Cada marcador corresponde a una posición real.

## Fuentes de diseño y tecnología

- [El caso de Emons de Blue World Studio](https://www.blueworld.studio/en/cases/emons) motivó separar el recorrido de las vistas de lectura.
- [La arquitectura del Centre Pompidou](https://www.centrepompidou.fr/en/centre-pompidou-is-transforming-itself/an-iconic-architecture) inspira las instalaciones expuestas y el uso funcional del color.
- [Scroll World de oso95](https://github.com/oso95/scroll-world/blob/main/skills/scroll-world/SKILL.md) aporta la toma continua, el control por desplazamiento y la comprobación de las uniones. Se adapta su motor de reproducción a un modelo local de Blender, con una sola trayectoria y fotogramas compartidos. No se instala la habilidad ni se ejecutan sus comandos para servicios externos.
- [Rendimiento del video en la web](https://web.dev/learn/performance/video-performance) y [control del tiempo de reproducción](https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/currentTime) guían la carga de imágenes y la reproducción a demanda.
- [Space Grotesk](https://github.com/floriankarsten/space-grotesk) e [IBM Plex](https://github.com/IBM/plex) se sirven como archivos WOFF2 locales bajo sus licencias OFL.
