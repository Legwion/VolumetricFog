@echo off
echo Restaurando configuracion de respaldo de Perlin Noise...
echo.

REM Crear respaldo del estado actual
copy "src\app\app.component.ts" "src\app\app.component.current.ts" > nul
echo [✓] Respaldo del estado actual creado

REM Restaurar desde backup si existe
if exist "src\app\app.component.backup.ts" (
    copy "src\app\app.component.backup.ts" "src\app\app.component.ts" > nul
    echo [✓] Configuracion restaurada desde backup
) else (
    echo [!] No se encontro archivo de backup
)

echo.
echo Configuracion de respaldo aplicada:
echo - Densidad: 8 (minDensityThreshold)
echo - Grid: 0.4 (baseGridSize)  
echo - Escala Y: 3.0 (baseScaleY)
echo - Tamaño: 60x24x15
echo - Opacidad: 0.2
echo.
echo Para aplicar los cambios, reinicia el servidor (Ctrl+C y npm start)
pause
