# Brumaria 1.2 — Dioramas originales
Las cinco localidades tienen escenarios isométricos modelados y renderizados en Blender 4.3.2 por Estudio 171 para este juego. No se descargaron imágenes ni modelos ajenos. Puerto de Sal tiene muelle, barcas y grúa; Valdetrigo un molino y campos; Puentegris puente de piedra y mercado; Bosquealto serrería y bosque de coníferas; Peñalumbre cantera y mina. Las variantes muestran el huerto y la hambruna con cambios de vegetación, actividad y color de los materiales modelados, sin cambiar el motor. Escasez y recuperación tienen ajustes visuales leves; los mensajes precisan el estado del mundo.
## Reproducir
En la raíz, con Blender 4.3 y Python/Pillow:
1. `blender -b -t 8 --python-exit-code 1 --python brumaria_scene.py`
2. `blender -b valdetrigo-source.blend -t 8 --python-exit-code 1 --python refine.py`
3. `blender -b valdetrigo-refined.blend -t 8 --python-exit-code 1 --python roads.py`
4. `python build_regions.py`
5. Para cada clave puerto, puente, bosque, pena: `blender -b -t 8 --python-exit-code 1 --python regions.py -- CLAVE`.
6. Para cada una de las cuatro claves y valde, con su .blend (valde usa valdetrigo-final.blend), ejecutar `blender -b ARCHIVO.blend -t 8 --python-exit-code 1 --python variants.py -- CLAVE VARIANTE`, con garden, crisis, crisis-garden.
7. `python pack_art.py` optimiza a WebP, y `node art12-test.cjs --assets` prueba 50 combinaciones de estado.
Los archivos de escena y renders fuente son reproducibles; se publican las imágenes web comprimidas, no los .blend de desarrollo. Las pruebas de guardado anteriores siguen usando la clave estable.
