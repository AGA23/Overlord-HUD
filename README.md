# Overlord RP Engine

Stage privado para Chub. Integra HUD, registro persistente por mensaje, recuperación selectiva, rango de aventurero (N/A al inicio), caja de bromas y retratos PNG. No hay módulo de invocación.

## Uso
- Añade el Stage a un chat nuevo o existente. El estado empieza vacío; no se inventa la historia anterior.
- Activa tu Lorebook de Overlord en Chub. En Ajustes del HUD, puedes importar el mismo JSON para recuperar fichas de NPCs por nombre de forma adicional. El SDK no expone el Lorebook global del chat directamente.
- Carga un PNG desde Ajustes: ainz.png, albedo.png, etc. O coloca imágenes autorizadas en public/portraits/ y vuelve a desplegar. Momon/Momonga usan ainz.png.
- Las cargas del navegador se conservan localmente si el iframe permite almacenamiento. No se envían claves API, imágenes personales ni el Lorebook a servicios externos desde el Stage.
- La memoria de la partida se guarda en messageState de Chub, no en el Lorebook. Los estados de ramas se restauran por separado. El modelo emite un delta JSON, el Stage lo valida y lo retira del mensaje mediante modifiedMessage. Si falla la extracción, se conserva la memoria previa y se muestra un aviso.
- El narrador sigue siendo responsable de la exactitud semántica de los hechos. El Stage valida estructura, evita duplicados básicos y protege eventos históricos contra cambios; no garantiza ausencia de alucinaciones.
- En Ajustes puedes exportar una copia JSON de la memoria. No hay importación de snapshots todavía.

## Desarrollo
Node 21.7.1 (plantilla original), Yarn.
```
yarn install --frozen-lockfile
yarn build
yarn dev
yarn tsc src/MemoryEngine.ts --target ES2020 --module ES2020 --outDir .memory-test --skipLibCheck
node tests/memory.test.mjs
```
Para probar en Chub local: yarn dev --host --mode staging y configura Staging URL.

## Despliegue
GitHub Actions compila y ejecuta las pruebas antes de subir a Chub. Usa el secreto de proyecto CHUB_AUTH_TOKEN obtenido en https://chub.ai/my_stages?active=tokens (no una clave de chat). Si ya existe un Stage, configura STAGE_ID como secreto o extension_id en public/chub_meta.yaml. El flujo crea uno si no hay ID y registra ese ID para futuras actualizaciones. El Stage conserva visibilidad PRIVATE. Los errores HTTP se muestran sin revelar credenciales.
