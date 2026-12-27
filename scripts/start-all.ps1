param([string]$DbUsername = "root", [string]$DbPassword = "root")
. "$PSScriptRoot\env.ps1"
$root = Resolve-Path "$PSScriptRoot\.."
$services = @(
    @{ Name = "discovery-server"; Port = 8761; Wait = 10 },
    @{ Name = "product-service";  Port = 8081; Wait = 5 },
    @{ Name = "user-service";     Port = 8082; Wait = 5 },
    @{ Name = "payment-service";  Port = 8084; Wait = 5 },
    @{ Name = "order-service";    Port = 8083; Wait = 5 },
    @{ Name = "api-gateway";      Port = 8080; Wait = 3 }
)
foreach ($svc in $services) {
    $dir = Join-Path $root $svc.Name
    $jar = Get-ChildItem (Join-Path $dir "target\*.jar") -ErrorAction SilentlyContinue | Where-Object { $_.Name -notmatch "original" } | Select-Object -First 1
    $cmd = if ($jar) { ". '$PSScriptRoot\env.ps1'; `$env:DB_USERNAME='$DbUsername'; `$env:DB_PASSWORD='$DbPassword'; Set-Location '$dir'; java -jar '$($jar.FullName)'" } else { ". '$PSScriptRoot\env.ps1'; `$env:DB_USERNAME='$DbUsername'; `$env:DB_PASSWORD='$DbPassword'; Set-Location '$dir'; Invoke-Mvn spring-boot:run" }
    Start-Process powershell -ArgumentList "-NoExit", "-Command", $cmd
    Start-Sleep -Seconds $svc.Wait
}
