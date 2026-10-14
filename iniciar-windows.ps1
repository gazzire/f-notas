# ======================================================================
#             F-NOTAS - Inicializador PowerShell no Windows
# ======================================================================

Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host "            F-NOTAS - Inicializador Automático no Windows" -ForegroundColor Cyan
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host ""

# 1. Verificar Node.js
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Host "[ERRO] Node.js não foi encontrado no sistema!" -ForegroundColor Red
    Write-Host "Por favor instale o Node.js versão 20 ou superior em: https://nodejs.org/" -ForegroundColor Yellow
    Read-Host "Pressione Enter para sair..."
    exit 1
}

$nodeVersion = node -v
Write-Host "[OK] Node.js detectado: $nodeVersion" -ForegroundColor Green
Write-Host ""

# 2. Verificar .env
if (-not (Test-Path ".env")) {
    Write-Host "[INFO] Criando arquivo .env a partir de .env.example..." -ForegroundColor Yellow
    Copy-Item ".env.example" ".env"
    Write-Host "[AVISO] Arquivo .env gerado. Caso possua uma chave GEMINI_API_KEY, adicione-a no .env." -ForegroundColor Yellow
    Write-Host ""
}

# 3. Verificar node_modules
if (-not (Test-Path "node_modules")) {
    Write-Host "[INFO] Instalando dependências (npm install)..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[ERRO] Falha ao instalar dependências." -ForegroundColor Red
        Read-Host "Pressione Enter para sair..."
        exit 1
    }
    Write-Host "[OK] Dependências instaladas com sucesso!" -ForegroundColor Green
    Write-Host ""
}

# 4. Descobrir IP local da máquina
$localIP = (Get-NetIPAddress -AddressFamily IPv4 -InterfaceAlias "Wi-Fi*", "Ethernet*" -ErrorAction SilentlyContinue | Where-Object { $_.IPAddress -notlike "127.*" -and $_.IPAddress -notlike "169.254.*" } | Select-Object -First 1).IPAddress
if (-not $localIP) {
    $localIP = "SEU_IP_LOCAL"
}

Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host "              Iniciando o servidor F-NOTAS..." -ForegroundColor Cyan
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "💻 Acesso no COMPUTADOR:" -ForegroundColor Green
Write-Host "   http://localhost:3000" -ForegroundColor White
Write-Host ""
Write-Host "📱 Acesso no CELULAR (mesma rede Wi-Fi):" -ForegroundColor Green
Write-Host "   http://${localIP}:3000" -ForegroundColor White
Write-Host ""
Write-Host "Pressione Ctrl+C para encerrar o servidor." -ForegroundColor Gray
Write-Host "======================================================================" -ForegroundColor Cyan
Write-Host ""

npm run dev
