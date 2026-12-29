@echo off
title Crear EXE - Hotel Carmesi
color 0C
cd /d "%~dp0"

echo ==================================================
echo   Hotel Carmesi - Generador de ejecutable (.exe)
echo ==================================================
echo.

REM 0. Verificar que estamos en la carpeta extraida del proyecto
if not exist "package.json" goto :err_no_pkg

REM 1. Verificar Node.js y npm
where node >nul 2>&1
if errorlevel 1 goto :err_no_node

where npm >nul 2>&1
if errorlevel 1 goto :err_no_npm

echo Version de Node.js:
call node -v
echo Version de npm:
call npm -v
echo Carpeta: %cd%
echo.

REM 2. Instalar dependencias base del proyecto
if exist "node_modules\vite" goto :deps_ok

echo [1/5] Instalando dependencias del proyecto...
call npm install --no-audit --no-fund --legacy-peer-deps
if not errorlevel 1 goto :deps_ok

echo.
echo [AVISO] Reintentando instalacion con --force...
call npm install --no-audit --no-fund --force
if errorlevel 1 goto :err_npm_install

:deps_ok
echo [1/5] Dependencias listas.
echo.

REM 3. Compilar Vite con rutas relativas para Electron
echo [2/5] Compilando Hotel Carmesi...
call npx vite build --base=./
if errorlevel 1 goto :err_vite_build

if not exist "dist\index.html" goto :err_no_dist
echo [2/5] Compilacion completada.
echo.

REM 4. Preparar carpeta electron_app
echo [3/5] Preparando carpeta electron_app...
if not exist "electron_app" mkdir "electron_app"
if exist "electron_app\dist" rmdir /s /q "electron_app\dist"
xcopy /E /I /Y "dist" "electron_app\dist" >nul
if errorlevel 1 goto :err_copy_dist

node -e "const fs=require('fs');const pkg={name:'hotel-carmesi',productName:'Hotel Carmesi',version:'1.0.0',description:'Hotel Carmesi - Juego de terror 3D en primera persona',main:'main.cjs',type:'commonjs',author:'Hotel Carmesi',build:{appId:'com.hotelcarmesi.game',productName:'Hotel Carmesi',directories:{output:'release'},files:['main.cjs','dist/**/*'],win:{target:[{target:'portable',arch:['x64']}]}}};fs.writeFileSync('electron_app/package.json',JSON.stringify(pkg,null,2));const mainCode=['const { app, BrowserWindow } = require(\"electron\");','const path = require(\"path\");','','function createWindow() {','  const win = new BrowserWindow({','    width: 1280,','    height: 720,','    minWidth: 960,','    minHeight: 540,','    title: \"Hotel Carmesi\",','    backgroundColor: \"#060405\",','    autoHideMenuBar: true,','    webPreferences: {','      contextIsolation: true,','      nodeIntegration: false,','      webgl: true,','      backgroundThrottling: false','    }','  });','','  win.setMenuBarVisibility(false);','  win.loadFile(path.join(__dirname, \"dist\", \"index.html\"));','','  win.webContents.on(\"before-input-event\", (event, input) => {','    if (input.key === \"F11\" && input.type === \"keyDown\") {','      win.setFullScreen(win.isFullScreen() === false);','      event.preventDefault();','    }','  });','}','','app.commandLine.appendSwitch(\"autoplay-policy\", \"no-user-gesture-required\");','app.commandLine.appendSwitch(\"ignore-gpu-blocklist\");','','app.whenReady().then(() => {','  createWindow();','  app.on(\"activate\", () => {','    if (BrowserWindow.getAllWindows().length === 0) createWindow();','  });','});','','app.on(\"window-all-closed\", () => {','  if (process.platform !== \"darwin\") app.quit();','});'].join('\n');fs.writeFileSync('electron_app/main.cjs',mainCode,'utf8');"
if errorlevel 1 goto :err_gen_electron
echo [3/5] Archivos de Electron creados.
echo.

REM 5. Instalar Electron dentro de electron_app si falta
pushd "electron_app"
if exist "node_modules\electron" goto :electron_ok

echo [4/5] Instalando Electron y electron-builder...
call npm install --save-dev electron electron-builder --no-audit --no-fund --legacy-peer-deps
if not errorlevel 1 goto :electron_ok

echo [AVISO] Reintentando Electron con --force...
call npm install --save-dev electron electron-builder --no-audit --no-fund --force
if errorlevel 1 goto :err_electron_install

:electron_ok
echo [4/5] Electron listo.
echo.

REM 6. Generar el .exe portable para Windows
echo [5/5] Generando ejecutable portable para Windows...
if exist "release" rmdir /s /q "release"
call npx electron-builder --win portable --x64
if errorlevel 1 goto :err_builder
popd

set "EXE_FOUND="
for %%F in ("electron_app\release\*.exe") do set "EXE_FOUND=%%F"
if not defined EXE_FOUND goto :err_no_exe

copy /Y "%EXE_FOUND%" "HotelCarmesi.exe" >nul
echo.
echo ==================================================
echo   LISTO. Ejecutable creado correctamente:
echo   %~dp0HotelCarmesi.exe
echo ==================================================
echo.
echo Consejo: pulsa F11 dentro del juego para pantalla completa.
goto :end

:err_no_pkg
echo [ERROR] No se encontro package.json en: %cd%
echo Extrae el archivo .zip en una carpeta normal antes de ejecutar crear_exe.bat.
goto :end

:err_no_node
echo [ERROR] No se encontro Node.js instalado.
echo Instala Node.js 22 LTS desde https://nodejs.org y vuelve a intentarlo.
goto :end

:err_no_npm
echo [ERROR] No se encontro npm. Reinstala Node.js desde https://nodejs.org.
goto :end

:err_npm_install
echo.
echo [ERROR] Fallo npm install. Revisa el mensaje mostrado arriba.
echo Causas comunes: sin internet, antivirus bloqueando npm o Node.js muy antiguo.
goto :end

:err_vite_build
echo.
echo [ERROR] Fallo la compilacion de Vite. Revisa el error mostrado arriba.
goto :end

:err_no_dist
echo [ERROR] No se genero dist\index.html.
goto :end

:err_copy_dist
echo [ERROR] No se pudo copiar la carpeta dist a electron_app\dist.
goto :end

:err_gen_electron
echo [ERROR] No se pudieron generar los archivos de Electron.
goto :end

:err_electron_install
popd
echo.
echo [ERROR] Fallo la instalacion de Electron o electron-builder.
goto :end

:err_builder
popd
echo.
echo [ERROR] Fallo la creacion del archivo .exe con electron-builder.
goto :end

:err_no_exe
echo [AVISO] No se encontro ningun archivo .exe dentro de electron_app\release.
goto :end

:end
echo.
pause
