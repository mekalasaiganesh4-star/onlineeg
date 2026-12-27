# Adds local portable tools (JDK 21, Maven, MariaDB/MySQL) to this session if needed
$toolsDir = "C:\Users\Mekal\tools"

if (-not (Get-Command java -ErrorAction SilentlyContinue) -and (Test-Path "$toolsDir\jdk21\bin\java.exe")) {
    $env:JAVA_HOME = "$toolsDir\jdk21"
    $env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
}
if (-not (Get-Command mvn -ErrorAction SilentlyContinue) -and (Test-Path "$toolsDir\maven\bin\mvn.cmd")) {
    $env:MAVEN_HOME = "$toolsDir\maven"
}
if (-not (Get-Command mariadb -ErrorAction SilentlyContinue) -and (Test-Path "$toolsDir\mariadb\bin\mariadb.exe")) {
    $env:PATH = "$toolsDir\mariadb\bin;$env:PATH"
}

function Invoke-Mvn {
    param([Parameter(ValueFromRemainingArguments = $true)][string[]]$ArgsList)
    if (Get-Command mvn -ErrorAction SilentlyContinue) { & mvn @ArgsList; return }
    $m2 = "$toolsDir\maven"
    $javaExe = if ($env:JAVA_HOME) { "$env:JAVA_HOME\bin\java.exe" } else { "java" }
    $cp = (Get-ChildItem "$m2\boot\*.jar" | Select-Object -ExpandProperty FullName) -join ";"
    & $javaExe -classpath $cp "-Dclassworlds.conf=$m2\bin\m2.conf" "-Dmaven.home=$m2" "-Dmaven.multiModuleProjectDirectory=$((Get-Location).Path)" org.codehaus.plexus.classworlds.launcher.Launcher @ArgsList
}
