@echo off
setlocal
cd /d "%~dp0"

set "OLLAMA_MODELS=C:\Users\Public\OllamaModels"
set "OLLAMA_MODEL=gemma4:e4b"

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js was not found. Please install Node.js 22 or newer for chibi-tts.
  pause
  exit /b 1
)
set "TTS_ENGINE=chibi"
for /f "usebackq delims=" %%I in (`powershell -NoProfile -ExecutionPolicy Bypass -Command "$file = if (Test-Path 'config.json') { 'config.json' } else { 'config.example.json' }; if (-not (Test-Path $file)) { 'chibi'; exit 0 }; $c = Get-Content -Raw -Encoding UTF8 $file | ConvertFrom-Json; if ($env:TTS_ENGINE) { $env:TTS_ENGINE } elseif ($c.tts -and $c.tts.engine) { [string]$c.tts.engine } else { 'chibi' }"`) do set "TTS_ENGINE=%%I"
if /I "%TTS_ENGINE%"=="chibi" goto :NeedNode22
if /I "%TTS_ENGINE%"=="chibi-tts" goto :NeedNode22
if /I "%TTS_ENGINE%"=="chibi_tts" goto :NeedNode22
goto :AfterNodeCheck
:NeedNode22
node -e "process.exit(Number(process.versions.node.split('.')[0]) >= 22 ? 0 : 1)"
if errorlevel 1 (
  echo chibi-tts needs Node.js 22 or newer. Install Node.js 22+, or set tts.engine to irodori-gradio.
  pause
  exit /b 1
)
:AfterNodeCheck
if not exist "node_modules\tiktok-live-connector" (
  echo Installing Node.js packages...
  call npm install --no-audit --no-fund
)
if not exist "node_modules\chibi-runtime" (
  echo Installing Node.js packages...
  call npm install --no-audit --no-fund
)
echo Starting local test...
node src/app.js --local-test
pause
