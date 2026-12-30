@echo off
chcp 65001 >nul
title Minuto 90+3 - Otimizacao Total (100%% API)
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  if exist "C:\Program Files\nodejs\node.exe" (
    set "PATH=C:\Program Files\nodejs;%PATH%"
  )
)

where node >nul 2>nul
if errorlevel 1 (
  echo [ERRO] Node.js nao encontrado no PATH nem em C:\Program Files\nodejs.
  pause
  exit /b 1
)

node scripts\otimizar_projeto.js
if errorlevel 1 (
  echo [ERRO] Algo falhou durante a otimizacao.
  pause
  exit /b 1
)
pause
