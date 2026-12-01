@echo off
cd /d "%~dp0"
set "APP=Desktop\bin\Release\net10.0-windows\CoDriverBuilder.exe"
if not exist "%APP%" (
  echo Przygotowuje aplikacje Windows...
  dotnet build "Desktop\CoDriverBuilder.csproj" --configuration Release
  if errorlevel 1 (
    echo.
    echo Budowanie nie powiodlo sie. Sprawdz instalacje .NET 10 Desktop Runtime i polaczenie wymagane do pierwszego pobrania WebView2 SDK.
    pause
    exit /b 1
  )
)
start "" "%APP%"
