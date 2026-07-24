$ErrorActionPreference = "Stop"

$ProjectDir = $PSScriptRoot
$NodeDir = Join-Path $ProjectDir ".node"
$NodeZip = Join-Path $ProjectDir "node.zip"
$NodeUrl = "https://nodejs.org/dist/v20.11.1/node-v20.11.1-win-x64.zip"
$NodeBinDir = Join-Path $NodeDir "node-v20.11.1-win-x64"
$NodeExe = Join-Path $NodeBinDir "node.exe"

function Test-CommandExists {
    param ($command)
    $oldPreference = $ErrorActionPreference
    $ErrorActionPreference = 'SilentlyContinue'
    try {
        if (Get-Command $command) { return $true }
    } catch { } finally { $ErrorActionPreference = $oldPreference }
    return $false
}

$HasNode = Test-CommandExists "node"
$HasNpm = Test-CommandExists "npm"

if (-not $HasNode -or -not $HasNpm) {
    Write-Host "Node.js not found on your system. Setting up a portable local environment..." -ForegroundColor Cyan
    
    if (-not (Test-Path $NodeExe)) {
        Write-Host "Downloading portable Node.js (approx 30MB)... Please wait." -ForegroundColor Yellow
        Invoke-WebRequest -Uri $NodeUrl -OutFile $NodeZip
        
        Write-Host "Extracting Node.js..." -ForegroundColor Yellow
        Expand-Archive -Path $NodeZip -DestinationPath $NodeDir -Force
        Remove-Item $NodeZip
    }
    
    $env:PATH = "$NodeBinDir;" + $env:PATH
    Write-Host "Portable environment ready." -ForegroundColor Green
}

Write-Host "Installing project dependencies (this may take a few minutes)..." -ForegroundColor Cyan
npm install

Write-Host "Starting Exam Planner..." -ForegroundColor Green
Start-Process "http://localhost:3000"
npm run dev
