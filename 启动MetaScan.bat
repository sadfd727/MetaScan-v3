@echo off
chcp 65001 >nul
title MetaScan 智能体
cd /d "%~dp0"

echo ========================================
echo   MetaScan 代谢健康管理平台
echo ========================================
echo.

:: 检查端口 3001 是否已被占用
for /f "tokens=5" %%a in ('netstat -ano ^| findstr ":3001.*LISTENING" 2^>nul') do (
    echo 检测到已有服务器进程 PID=%%a，正在重启...
    taskkill /PID %%a /F >nul 2>&1
    timeout /t 1 /nobreak >nul
)

echo 正在启动服务器...
start "" http://localhost:3001
node server.mjs
pause