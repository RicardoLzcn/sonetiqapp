# SONETIQ para Windows y Mac

App de escritorio (Electron). La app completa está en `app/index.html`, que es el mismo archivo que la versión web.

## Estructura

- `app/index.html`: la app.
- `main.js`: la ventana, el menú (en Mac incluye Cmd+Q y Edición), los permisos de micrófono y de salida de audio, el aviso al cerrar con música sonando y la pantalla encendida mientras suena.
- `preload.js`: el puente mínimo entre la página y la app.
- `build/`: los iconos (`.ico` para Windows y `.icns` para Mac) y los permisos de Mac (`entitlements.mac.plist`).
- `installer/sonetiq.nsi`: el instalador de Windows.
- `tools-patch-exe.mjs`: pone el icono y la versión en `SONETIQ.exe`.

---

## Generar el DMG para Mac con chip M (sin tener una Mac)

GitHub lo genera en una de sus Mac en la nube. Solo necesitas una cuenta gratuita en github.com.

1. En github.com, pulsa **+ → New repository**. Ponle de nombre `sonetiq` y pulsa **Create repository**.
2. En el repositorio vacío, pulsa **uploading an existing file**. Arrastra **todo el contenido** de esta carpeta, incluida la carpeta `.github`, y pulsa **Commit changes**.
   - En Mac, la carpeta `.github` está oculta: en Finder pulsa **Cmd + Shift + .** para verla.
   - Si no se sube, créala a mano: pulsa **Add file → Create new file**, escribe como nombre `.github/workflows/mac-dmg.yml`, pega el contenido de ese archivo y pulsa **Commit**.
3. Abre la pestaña **Actions**, elige **DMG para Mac con chip M** y pulsa **Run workflow → Run workflow**.
4. Espera a que aparezca la marca verde (tarda unos minutos). Entra en esa ejecución y, abajo, en **Artifacts**, descarga **SONETIQ-Mac-chip-M**. Es un .zip que trae `SONETIQ-1.0.3-arm64.dmg`.
5. En la Mac, abre el DMG y arrastra SONETIQ a **Aplicaciones**.

Si el repositorio es público, GitHub no cobra estas compilaciones. Si es privado, usan los minutos incluidos en tu cuenta.

## Generar el DMG en una Mac

1. Instala Node.js (versión LTS) desde nodejs.org.
2. Descomprime este proyecto. Abre **Terminal**, escribe `cd ` (con un espacio al final), arrastra la carpeta del proyecto a la ventana y pulsa Enter.
3. Ejecuta:

   ```
   npm install
   npm run dist:mac
   ```

4. El DMG queda en `dist/SONETIQ-1.0.3-arm64.dmg` (para Mac con chip M).

Para Intel, más adelante: `npx electron-builder --mac dmg --x64`.

### Firma de Apple

Para que macOS abra la app sin bloquearla, tiene que estar firmada con un certificado **Developer ID Application** y, de preferencia, notarizada por Apple. El certificado se obtiene con una membresía del **Apple Developer Program**.

Sin certificado, el DMG se genera igual, pero la app sale sin firma y es probable que macOS no la deje abrir en una Mac con chip M.

**Con GitHub:** en el repositorio, entra en **Settings → Secrets and variables → Actions** y añade estos secretos. Al volver a lanzar la compilación, la app saldrá firmada; si añades los cinco, también notarizada.

| Secreto | Qué poner |
|---|---|
| `MAC_CERT_P12_BASE64` | Tu certificado Developer ID exportado como .p12 y convertido a base64 (en una Mac: `base64 -i certificado.p12 \| pbcopy`). |
| `MAC_CERT_PASSWORD` | La contraseña con la que exportaste el .p12. |
| `APPLE_ID` | El correo de tu cuenta de Apple Developer. |
| `APPLE_APP_SPECIFIC_PASSWORD` | Una contraseña de app, que se crea en appleid.apple.com. |
| `APPLE_TEAM_ID` | Tu Team ID, que aparece en developer.apple.com → Membership. |

**En una Mac:** si el certificado está instalado en el Llavero, la app se firma sola. Para notarizarla:

1. En `package.json` cambia `"notarize": false` por `"notarize": true`.
2. Antes de `npm run dist:mac`, ejecuta:

   ```
   export APPLE_ID="tu-correo@ejemplo.com"
   export APPLE_APP_SPECIFIC_PASSWORD="contraseña-de-app"
   export APPLE_TEAM_ID="TU_TEAM_ID"
   ```

---

## Generar el instalador de Windows

En Windows (Node.js 20 o más reciente y NSIS instalado desde nsis.sourceforge.io):

```
npm install
npx electron-builder --win --x64 --dir
node tools-patch-exe.mjs dist/win-unpacked/SONETIQ.exe build/icon.ico 1.0.3
makensis -DVERSION=1.0.3 installer/sonetiq.nsi
```

El instalador queda en `dist/SONETIQ-Setup-1.0.3.exe`. En Linux se hace con los mismos comandos; ahí `makensis` se instala con el paquete `nsis` de apt.

## Probar sin instalar

```
npm install
npm start
```

## Nueva versión

1. Cambia `version` en `package.json`.
2. Usa el mismo número en los comandos de arriba.
3. Reemplaza `app/index.html` si cambió la app.

## Datos del usuario

- **Windows:** `%APPDATA%\SONETIQ`
- **Mac:** `~/Library/Application Support/SONETIQ`

Desinstalar la app no borra estos datos.
