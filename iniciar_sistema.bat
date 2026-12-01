@echo off
title Sistema de Ponto & Folha Semanal
cd /d "%~dp0"

echo ========================================================
echo   INICIANDO SISTEMA DE FECHAMENTO DE PONTO & FOLHA
echo ========================================================
echo.
echo Abrindo o sistema no navegador...
start http://localhost:3001

echo.
echo Servidor rodando em http://localhost:3001
echo Para encerrar o sistema, basta fechar esta janela.
echo.
node server.js
pause
