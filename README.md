# Isométrica Café

Set original de 28 ilustraciones isométricas (grilla de 30°) para contextos de cafetería, con una librería web para explorar y descargar cada pieza.

- `src/iso.js`: motor isométrico (cajas, cilindros, figuras humanas) y las 28 ilustraciones.
- `src/library.html`: plantilla de la librería (búsqueda, categorías, ficha, export SVG/PNG).
- `scripts/build.js`: genera `dist/svg/*.svg`, `dist/png/*-2048px.png`, `dist/contact-sheet.png` y `dist/index.html`.

```bash
node scripts/build.js
```

La marca "CAFÉ" y el sello del grano son placeholders genéricos: se reemplazan por activos oficiales con licencia.
