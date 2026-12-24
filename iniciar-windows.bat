@echo off
chcp 65001 > nul
title F-NOTAS - Servidor Local Windows

echo ======================================================================
echo             F-NOTAS - Inicializador Automático no Windows
echo ======================================================================
echo.

:: 1. Verificar se o Node.js está instalado
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERRO] Node.js não foi encontrado no sistema!
    echo.
    echo Para executar o F-NOTAS, por favor instale o Node.js (versão 20 ou superior):
    echo Acesse: https://nodejs.org/ (baixe a versão LTS recomendada)
    echo.
    pause
    exit /b 1
)

echo [OK] Node.js detectado:
node -v
echo.

:: 2. Verificar arquivo de configuração .env
if not exist ".env" (
    echo [INFO] Criando arquivo de ambiente .env a partir do .env.example...
    copy ".env.example" ".env" > nul
    echo [AVISO] O arquivo .env foi criado.
    echo Se você tiver uma chave Gemini API, abra o arquivo .env e preencha GEMINI_API_KEY.
    echo (Se não tiver, o aplicativo usará o modo de fallback inteligente de demonstração).
    echo.
)

:: 3. Verificar dependências instaladas
if not exist "node_modules\" (
    echo [INFO] Instalando dependências do projeto (npm install)...
    echo Isso pode levar de 1 a 2 minutos na primeira vez...
    call npm install
    if %errorlevel% neq 0 (
        echo [ERRO] Falha ao instalar dependências. Verifique sua conexão com a internet.
        pause
        exit /b 1
    )
    echo [OK] Dependências instaladas com sucesso!
    echo.
)

:: 4. Informar IPs de Acesso
echo ======================================================================
echo              Iniciando o servidor F-NOTAS...
echo ======================================================================
echo.
echo * Para usar no COMPUTADOR:
echo   Abra no seu navegador: http://localhost:3000
echo.
echo * Para usar no CELULAR (mesma rede Wi-Fi):
echo   Abra o navegador do celular e digite: http://SEU_IP_LOCAL:3000
echo   (Exemplo: http://192.168.1.50:3000 - descubra seu IP executando 'ipconfig')
echo.
echo Pressione Ctrl+C para encerrar o servidor quando desejar.
echo ======================================================================
echo.

call npm run dev

if %errorlevel% neq 0 (
    echo.
    echo [AVISO] O servidor foi encerrado com erro.
    pause
)
