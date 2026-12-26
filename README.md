# PixelCat 🐈‍⬛

Cuida a Mochi, un gatito negro en una consola de bolsillo. Puedes ponerle otro nombre, darle croquetas, acariciarlo, jugar con él o dejarlo dormir bajo la luz de la luna.

[**Jugar en el navegador**](https://perrodevs.github.io/pixelcat/) · [**Ver la versión v1.0.0**](https://github.com/Perrodevs/pixelcat/releases/tag/v1.0.0)

![PixelCat de bolsillo](docs/pixelcat.png)

## Cómo se juega

- Alimentar baja el hambre. Las caricias y la pelota suben la felicidad y el cariño. Dormir recupera energía.
- Las estadísticas cambian poco a poco mientras la pestaña está visible. Al volver, tu gatito sigue esperándote con el mismo progreso.
- Elegir recorre las opciones, OK confirma y Volver cierra el menú. También puedes tocar los iconos o usar flechas, Enter y Escape.
- La estrella abre las estadísticas y el gato abre la tienda. En Ajustes puedes cambiar el nombre, activar el sonido, alternar día y noche o volver a la habitación a color.
- La partida se guarda en este navegador con LocalStorage.

## Ejecutar en local

Necesitas Node.js 20.19+ de la rama 20 o Node.js 22.12+.

```sh
npm ci
npm run dev
```

`npm run build` genera el sitio estático en `dist/`. Usa `npm run preview` para probar ese build.

## Arte y licencia

Código, sprites, habitación e iconos originales de poshoDEV bajo la [licencia MIT](LICENSE). Los sonidos se sintetizan en el navegador. PixelCat usa React, TypeScript y Vite y se publica en GitHub Pages.

Día 05 de **30 Days, 30 Projects**.

## Accesorios

Empiezas con dos monedas, incluso si ya tenías una partida. Cada cuidado que mejora al menos un indicador te da una moneda. El lazo cuesta 3, el brote 6 y la corona 10. Pulsa un accesorio para comprarlo y ponérselo a tu gato. Puedes quitarlo y volver a usarlo gratis. El saldo y las compras se guardan en este navegador.

Ejecuta `npm test` para comprobar las reglas de cuidado, las compras y la compatibilidad con partidas anteriores.
Tipografía Pixelify Sans bajo SIL Open Font License 1.1. Consulta public/Pixelify-LICENSE.txt.

## Club Pixel

Pulsa OK tres veces para incubar el huevo. Las partidas anteriores conservan su gato. Toca el rayo para entrar al club. Usa Elegir para avanzar, OK para abrir y Volver para salir. Toca 1/2 para pasar de página.

- **Juegos.** Cinco rondas por partida. Cada acierto da una moneda y tres puntos de felicidad. Con tres aciertos ganas la partida. En Atrapa peces, Elegir mueve a la derecha y OK a la izquierda. En Memoria recuerda los cinco símbolos, cambia con Elegir y confirma cada uno con OK.
- **Mi gatito.** Los cuidados útiles dan un punto de experiencia. Los juegos con aciertos dan uno o dos. A los 6, 18 y 60 puntos llega a cachorro, adulto y abuelito. Al llegar a adulto se habilita Naranja. Las victorias desbloquean cinco variantes más. Comparten nombre, personalidad y progreso. Los rasgos y animaciones se ven en el jardín LCD.
- **Personalizar.** Combina siete carcasas, cuatro llaveros, pegatinas y cuatro tintes. El indicador de batería muestra la energía del gato.
- **Álbum.** Guarda la escena capturada al abrir el club. Las ocho últimas fotos se conservan en el navegador junto con los hitos.
- **Reloj y clima.** La hora local controla el sol. El clima es simulado con estaciones del hemisferio norte. Puedes fijarlo manualmente. Cada 15 minutos de ausencia se aplica un paso, hasta ocho por visita. Cada nuevo día de visita da tres monedas y el cumpleaños da diez en total. Puedes activar la vibración en navegadores compatibles.
- **Apagar.** Toca la pantalla u OK para volver. El reloj sigue funcionando.

En iPhone abre el sitio publicado en Safari y usa Compartir → Añadir a pantalla de inicio. El icono abre la web. No requiere App Store. El almacenamiento del acceso directo puede ser independiente de Safari.
