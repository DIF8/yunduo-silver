$ErrorActionPreference = 'Stop'
Push-Location (Split-Path $PSScriptRoot -Parent)
try {
    node scripts/build.mjs
    if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
    $files = foreach ($name in 'Yunduo-Silver-Desktop','Yunduo-Silver-Web') {
        $zip = "dist/$name.zip"
        Compress-Archive -Path "dist/$name/*" -DestinationPath $zip -CompressionLevel Optimal -Force
        $sha = (Get-FileHash -LiteralPath $zip -Algorithm SHA256).Hash.ToLowerInvariant()
        "$sha  $name.zip"
    }
    if (Test-Path -LiteralPath 'dist/Yunduo-Silver-Preview.mp4') {
        $preview = (Get-FileHash -LiteralPath 'dist/Yunduo-Silver-Preview.mp4' -Algorithm SHA256).Hash.ToLowerInvariant()
        $files += "$preview  Yunduo-Silver-Preview.mp4"
    }
    $files | Set-Content -Encoding Ascii -Path 'dist/SHA256SUMS.txt'
    $files
} finally { Pop-Location }
