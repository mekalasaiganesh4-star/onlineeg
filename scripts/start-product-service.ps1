param([string]$DbUsername = "root", [string]$DbPassword = "root")
. "$PSScriptRoot\env.ps1"
$env:DB_USERNAME = $DbUsername; $env:DB_PASSWORD = $DbPassword; $env:EUREKA_ENABLED = "false"
Set-Location "$PSScriptRoot\..\product-service"
$jar = Get-ChildItem "target\*.jar" -ErrorAction SilentlyContinue | Where-Object { $_.Name -notmatch "original" } | Select-Object -First 1
if ($jar) { java -jar $jar.FullName } else { Invoke-Mvn spring-boot:run }
