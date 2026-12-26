# PixelCat 🐈‍⬛

Cuida a Mochi, un gatito negro que vive en un cuartito pixelado. Puedes ponerle otro nombre, darle croquetas, acariciarlo, jugar con él o dejarlo dormir bajo la luz de la luna.

[**Jugar en el navegador**](https://perrodevs.github.io/pixelcat/) · [**Ver la versión v1.0.0**](https://github.com/Perrodevs/pixelcat/releases/tag/v1.0.0)

![PixelCat de noche, con Mochi en su habitación y los botones de cuidado debajo](docs/pixelcat.png)

## Cómo se juega

- Alimentar baja el hambre. Las caricias y la pelota suben la felicidad y el cariño. Dormir recupera energía.
- Las estadísticas cambian poco a poco mientras la pestaña está visible. Al volver, tu gatito sigue esperándote con el mismo progreso.
- Cambia entre día y noche cuando quieras. El sonido retro viene apagado y se puede activar arriba.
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
