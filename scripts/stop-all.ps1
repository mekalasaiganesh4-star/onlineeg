param([switch]$IncludeDb)
foreach ($p in @(8080, 8081, 8082, 8083, 8084, 8761)) {
    Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue | ForEach-Object { Stop-Process -Id $_.OwningProcess -Force -ErrorAction SilentlyContinue }
}
if ($IncludeDb) { Get-Process mariadbd -ErrorAction SilentlyContinue | Stop-Process -Force }
