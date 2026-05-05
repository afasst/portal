# Script de Upload Automático - Portal AFA SST
# Instrução: Salve este arquivo e Execute no PowerShell

$repoUrl = "https://github.com/afasst/afa-sst-portal.git"
$userEmail = "afa@afasst.com.br"
$userName = "AFA SST (Amonique)"

Clear-Host
Write-Host "🚀 Iniciando Processo de Upload para GitHub..." -ForegroundColor Cyan

# 1. Verificar se o Git está instalado
if (!(Get-Command git -ErrorAction SilentlyContinue)) {
    Write-Host "❌ Erro: O software Git não foi encontrado no seu computador." -ForegroundColor Red
    Write-Host "Por favor, baixe e instale em: https://git-scm.com/download/win" -ForegroundColor Yellow
    Pause
    exit
}

# 2. Configurar Identidade
Write-Host "📦 Configurando Identidade..." -ForegroundColor Gray
git config user.email $userEmail
git config user.name $userName

# 3. Inicializar Repositório (se necessário)
if (!(Test-Path .git)) {
    Write-Host "🌱 Inicializando repositório Git..." -ForegroundColor Gray
    git init
}

# 4. Adicionar arquivos e Commit
Write-Host "🔍 Adicionando arquivos..." -ForegroundColor Gray
git add .
git commit -m "feat: Estrutura Premium PGR, Wizard NR1 e suporte Educação/Creche"

# 5. Configurar Remote e Push
Write-Host "🌍 Conectando ao GitHub..." -ForegroundColor Gray
git branch -M main
git remote remove origin 2>$null
git remote add origin $repoUrl

Write-Host "📤 Enviando para o GitHub (Pode ser que abra uma janela de login)..." -ForegroundColor Green
git push -u origin main

Write-Host "✅ Processo concluído com sucesso!" -ForegroundColor Green
Pause
