@echo off
title Crear APK - Hotel Carmesi
color 0C
cd /d "%~dp0"

echo ==================================================
echo   Hotel Carmesi - Generador de APK para Android
echo ==================================================
echo.

REM 0. Verificar carpeta del proyecto extraida
if not exist "package.json" goto :err_no_pkg

REM 1. Verificar Node.js, npm y Java JDK
where node >nul 2>&1
if errorlevel 1 goto :err_no_node

where npm >nul 2>&1
if errorlevel 1 goto :err_no_npm

where java >nul 2>&1
if errorlevel 1 goto :err_no_java

echo Version de Node.js:
call node -v
echo Version de npm:
call npm -v
echo Version de Java:
call java -version
echo Carpeta: %cd%
echo.

REM 2. Detectar Android SDK o descargarlo automaticamente si falta
if defined ANDROID_HOME if exist "%ANDROID_HOME%\platforms" goto :sdk_ready
if defined ANDROID_SDK_ROOT if exist "%ANDROID_SDK_ROOT%\platforms" set "ANDROID_HOME=%ANDROID_SDK_ROOT%"
if defined ANDROID_HOME if exist "%ANDROID_HOME%\platforms" goto :sdk_ready
if exist "%LOCALAPPDATA%\Android\Sdk\platforms" set "ANDROID_HOME=%LOCALAPPDATA%\Android\Sdk"
if defined ANDROID_HOME if exist "%ANDROID_HOME%\platforms" goto :sdk_ready
if exist "C:\Android\Sdk\platforms" set "ANDROID_HOME=C:\Android\Sdk"
if defined ANDROID_HOME if exist "%ANDROID_HOME%\platforms" goto :sdk_ready
if exist "%USERPROFILE%\Android\Sdk\platforms" set "ANDROID_HOME=%USERPROFILE%\Android\Sdk"
if defined ANDROID_HOME if exist "%ANDROID_HOME%\platforms" goto :sdk_ready
if exist "%~dp0capacitor_app\android_sdk\cmdline-tools\latest\bin\sdkmanager.bat" set "ANDROID_HOME=%~dp0capacitor_app\android_sdk"
if defined ANDROID_HOME if exist "%ANDROID_HOME%\cmdline-tools\latest\bin\sdkmanager.bat" goto :sdk_ensure_pkgs

echo [AVISO] No se encontro Android SDK en el equipo.
echo Descargando Android Command-Line Tools oficial de Google...
echo Esto solo ocurre la primera vez y no requiere Android Studio.
echo.

if not exist "capacitor_app" mkdir "capacitor_app"
if not exist "capacitor_app\android_sdk" mkdir "capacitor_app\android_sdk"
set "SDK_ZIP=%~dp0capacitor_app\cmdline-tools.zip"
set "SDK_TMP=%~dp0capacitor_app\sdk_tmp"
set "ANDROID_HOME=%~dp0capacitor_app\android_sdk"

powershell -NoProfile -ExecutionPolicy Bypass -Command "[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -Uri 'https://dl.google.com/android/repository/commandlinetools-win-11076708_latest.zip' -OutFile '%SDK_ZIP%' -UseBasicParsing"
if errorlevel 1 goto :err_sdk_download

if exist "%SDK_TMP%" rmdir /s /q "%SDK_TMP%"
powershell -NoProfile -ExecutionPolicy Bypass -Command "Expand-Archive -Path '%SDK_ZIP%' -DestinationPath '%SDK_TMP%' -Force"
if errorlevel 1 goto :err_sdk_extract

if not exist "%ANDROID_HOME%\cmdline-tools" mkdir "%ANDROID_HOME%\cmdline-tools"
if exist "%ANDROID_HOME%\cmdline-tools\latest" rmdir /s /q "%ANDROID_HOME%\cmdline-tools\latest"
move "%SDK_TMP%\cmdline-tools" "%ANDROID_HOME%\cmdline-tools\latest" >nul
if errorlevel 1 goto :err_sdk_extract

del /Q "%SDK_ZIP%" >nul 2>&1
rmdir /s /q "%SDK_TMP%" >nul 2>&1
echo Command-Line Tools instalado en: %ANDROID_HOME%
echo.

:sdk_ensure_pkgs
set "ANDROID_SDK_ROOT=%ANDROID_HOME%"
set "SDKMANAGER=%ANDROID_HOME%\cmdline-tools\latest\bin\sdkmanager.bat"
if not exist "%SDKMANAGER%" goto :sdk_ready

echo Preparando licencias y plataforma Android SDK...
node -e "const fs=require('fs');const p='capacitor_app/android_sdk/licenses';fs.mkdirSync(p,{recursive:true});fs.writeFileSync(p+'/android-sdk-license','\n24333f8a63b6825ea9c5514f83c2829b004d1fee\n8933bad161af4178b1185d1a37fbf41ea5269c55\nd56f5187479451eabf01fb78af6dfcb131a6481e\n','ascii');"
if not exist "%ANDROID_HOME%\platform-tools\adb.exe" call "%SDKMANAGER%" --sdk_root="%ANDROID_HOME%" "platform-tools"
if errorlevel 1 goto :err_sdk_pkgs

:sdk_ready
set "ANDROID_SDK_ROOT=%ANDROID_HOME%"
echo Android SDK listo en: %ANDROID_HOME%
echo.

REM 3. Instalar dependencias base del proyecto si faltan
if exist "node_modules\vite" goto :deps_ok

echo [1/6] Instalando dependencias del proyecto...
call npm install --no-audit --no-fund --legacy-peer-deps
if not errorlevel 1 goto :deps_ok

echo.
echo [AVISO] Reintentando instalacion con --force...
call npm install --no-audit --no-fund --force
if errorlevel 1 goto :err_npm_install

:deps_ok
echo [1/6] Dependencias listas.
echo.

REM 4. Compilar Vite con rutas relativas para WebView de Android
echo [2/6] Compilando Hotel Carmesi...
call npx vite build --base=./
if errorlevel 1 goto :err_vite_build

if not exist "dist\index.html" goto :err_no_dist
echo [2/6] Compilacion completada.
echo.

REM 5. Preparar carpeta aislada capacitor_app
echo [3/6] Preparando entorno Capacitor...
if not exist "capacitor_app" mkdir "capacitor_app"
if exist "capacitor_app\dist" rmdir /s /q "capacitor_app\dist"
xcopy /E /I /Y "dist" "capacitor_app\dist" >nul
if errorlevel 1 goto :err_copy_dist

node -e "const fs=require('fs');const pkg={name:'hotel-carmesi-android',version:'1.0.0',private:true,description:'Hotel Carmesi - Juego de terror 3D para Android'};fs.writeFileSync('capacitor_app/package.json',JSON.stringify(pkg,null,2));const cfg={appId:'com.hotelcarmesi.game',appName:'Hotel Carmesi',webDir:'dist',backgroundColor:'#060405',server:{androidScheme:'https'}};fs.writeFileSync('capacitor_app/capacitor.config.json',JSON.stringify(cfg,null,2));"
if errorlevel 1 goto :err_gen_cap
echo [3/6] Archivos de Capacitor listos.
echo.

REM 6. Instalar Capacitor dentro de capacitor_app si falta
pushd "capacitor_app"
if exist "node_modules\@capacitor\android" goto :cap_ok

echo [4/6] Instalando Capacitor para Android...
call npm install @capacitor/core @capacitor/cli @capacitor/android --no-audit --no-fund --legacy-peer-deps
if not errorlevel 1 goto :cap_ok

echo [AVISO] Reintentando Capacitor con --force...
call npm install @capacitor/core @capacitor/cli @capacitor/android --no-audit --no-fund --force
if errorlevel 1 goto :err_cap_install

:cap_ok
echo [4/6] Capacitor listo.
echo.

REM 7. Crear y sincronizar proyecto nativo de Android en modo horizontal
echo [5/6] Sincronizando proyecto Android...
if exist "android" goto :sync_android
call npx cap add android
if errorlevel 1 goto :err_cap_add

:sync_android
call npx cap sync android
if errorlevel 1 goto :err_cap_sync

REM Instalar la version exacta de SDK Platform que pide Capacitor si usamos nuestro SDK portable
if not exist "%ANDROID_HOME%\cmdline-tools\latest\bin\sdkmanager.bat" goto :skip_sdk_ver
set "COMPILE_SDK=34"
if exist "android\variables.gradle" node -e "const fs=require('fs');const t=fs.readFileSync('android/variables.gradle','utf8');const m=t.match(/compileSdkVersion\s*=\s*(\d+)/);fs.writeFileSync('.compile_sdk.txt',m?m[1]:'34','ascii');"
if exist ".compile_sdk.txt" set /p COMPILE_SDK=<.compile_sdk.txt
if exist ".compile_sdk.txt" del /Q ".compile_sdk.txt" >nul 2>&1
echo Verificando plataforma Android API %COMPILE_SDK%...
if not exist "%ANDROID_HOME%\platforms\android-%COMPILE_SDK%" call "%ANDROID_HOME%\cmdline-tools\latest\bin\sdkmanager.bat" --sdk_root="%ANDROID_HOME%" "platforms;android-%COMPILE_SDK%" "build-tools;%COMPILE_SDK%.0.0"
if errorlevel 1 goto :err_sdk_pkgs_popd

:skip_sdk_ver
REM Configurar orientacion horizontal para jugar comodo en movil y tablet
node -e "const fs=require('fs');const p='android/app/src/main/AndroidManifest.xml';if(fs.existsSync(p)){let x=fs.readFileSync(p,'utf8');if(x.indexOf('screenOrientation')===-1){x=x.replace('<activity ','<activity android:screenOrientation=\"sensorLandscape\" ');fs.writeFileSync(p,x,'utf8');}}"

REM Escribir android/local.properties con la ruta del SDK
node -e "const fs=require('fs');const sdk=(process.env.ANDROID_HOME||'').replace(/\\/g,'/').replace(/:/g,'\\:');fs.writeFileSync('android/local.properties','sdk.dir='+sdk+'\n','utf8');"
echo [5/6] Proyecto Android configurado.
echo.

REM 8. Compilar APK con Gradle
echo [6/6] Compilando APK con Gradle...
pushd "android"
call gradlew.bat assembleDebug
if errorlevel 1 goto :err_gradle
popd
popd

if not exist "capacitor_app\android\app\build\outputs\apk\debug\app-debug.apk" goto :err_no_apk

copy /Y "capacitor_app\android\app\build\outputs\apk\debug\app-debug.apk" "HotelCarmesi.apk" >nul
echo.
echo ==================================================
echo   LISTO. APK creado correctamente:
echo   %~dp0HotelCarmesi.apk
echo ==================================================
echo.
echo Copialo a tu movil o tablet Android e instalalo.
echo En Android puede pedir permitir instalar apps de fuentes desconocidas.
goto :end

:err_no_pkg
echo [ERROR] No se encontro package.json en: %cd%
echo Extrae el archivo .zip en una carpeta normal antes de ejecutar crear_apk.bat.
goto :end

:err_no_node
echo [ERROR] No se encontro Node.js instalado.
echo Instala Node.js 22 LTS desde https://nodejs.org y vuelve a intentarlo.
goto :end

:err_no_npm
echo [ERROR] No se encontro npm. Reinstala Node.js desde https://nodejs.org.
goto :end

:err_no_java
echo [ERROR] No se encontro Java JDK instalado.
echo Instala Java JDK 17 o 21 desde https://adoptium.net y vuelve a intentarlo.
goto :end

:err_sdk_download
echo.
echo [ERROR] No se pudo descargar Android Command-Line Tools desde Google.
echo Verifica tu conexion a internet o instala Android Studio manualmente.
goto :end

:err_sdk_extract
echo.
echo [ERROR] No se pudo descomprimir Android Command-Line Tools.
goto :end

:err_sdk_pkgs
echo.
echo [ERROR] No se pudieron instalar los paquetes del Android SDK.
goto :end

:err_sdk_pkgs_popd
popd
echo.
echo [ERROR] No se pudo instalar la plataforma Android SDK requerida por Capacitor.
goto :end

:err_npm_install
echo.
echo [ERROR] Fallo npm install. Revisa el error mostrado arriba.
goto :end

:err_vite_build
echo.
echo [ERROR] Fallo la compilacion de Vite. Revisa el error mostrado arriba.
goto :end

:err_no_dist
echo [ERROR] No se genero dist\index.html.
goto :end

:err_copy_dist
echo [ERROR] No se pudo copiar la carpeta dist a capacitor_app\dist.
goto :end

:err_gen_cap
echo [ERROR] No se pudieron generar los archivos de Capacitor.
goto :end

:err_cap_install
popd
echo.
echo [ERROR] Fallo la instalacion de Capacitor para Android.
goto :end

:err_cap_add
popd
echo.
echo [ERROR] Fallo npx cap add android.
goto :end

:err_cap_sync
popd
echo.
echo [ERROR] Fallo npx cap sync android.
goto :end

:err_gradle
popd
popd
echo.
echo [ERROR] Fallo Gradle al compilar el APK. Revisa el mensaje mostrado arriba.
echo Verifica que tengas Java JDK 17 o 21 instalado.
goto :end

:err_no_apk
echo [AVISO] Gradle termino pero no se encontro app-debug.apk.
goto :end

:end
echo.
pause
