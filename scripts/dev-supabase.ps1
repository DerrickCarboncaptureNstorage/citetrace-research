param(
  [int]$Port = 3000,
  [switch]$PrepareOnly
)

$ErrorActionPreference = "Stop"

function Read-DotEnvValue {
  param(
    [string]$Path,
    [string]$Name
  )

  if (-not (Test-Path -LiteralPath $Path)) {
    return $null
  }

  foreach ($line in Get-Content -LiteralPath $Path) {
    $trimmed = $line.Trim()
    if (-not $trimmed -or $trimmed.StartsWith("#")) {
      continue
    }

    $separator = $trimmed.IndexOf("=")
    if ($separator -lt 1) {
      continue
    }

    $key = $trimmed.Substring(0, $separator).Trim()
    if ($key -ne $Name) {
      continue
    }

    $value = $trimmed.Substring($separator + 1).Trim()
    if (($value.StartsWith('"') -and $value.EndsWith('"')) -or ($value.StartsWith("'") -and $value.EndsWith("'"))) {
      $value = $value.Substring(1, $value.Length - 2)
    }

    return $value
  }

  return $null
}

function Write-CertificateAsPem {
  param(
    [System.Security.Cryptography.X509Certificates.X509Certificate2]$Certificate,
    [string]$Path
  )

  $base64 = [Convert]::ToBase64String(
    $Certificate.Export([System.Security.Cryptography.X509Certificates.X509ContentType]::Cert),
    [Base64FormattingOptions]::InsertLineBreaks
  )

  Add-Content -LiteralPath $Path -Value "-----BEGIN CERTIFICATE-----" -Encoding ascii
  Add-Content -LiteralPath $Path -Value $base64 -Encoding ascii
  Add-Content -LiteralPath $Path -Value "-----END CERTIFICATE-----" -Encoding ascii
}

$repoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
Set-Location -LiteralPath $repoRoot

$envPath = Join-Path $repoRoot ".env.local"
$supabaseUrl = $env:NEXT_PUBLIC_SUPABASE_URL
if (-not $supabaseUrl) {
  $supabaseUrl = Read-DotEnvValue -Path $envPath -Name "NEXT_PUBLIC_SUPABASE_URL"
}

if ($supabaseUrl) {
  $supabaseHost = ([Uri]$supabaseUrl).Host
  $cacheDir = Join-Path $repoRoot ".cache"
  New-Item -ItemType Directory -Path $cacheDir -Force | Out-Null
  $caBundlePath = Join-Path $cacheDir "supabase-ca-chain.pem"

  $tcp = $null
  $ssl = $null
  try {
    $tcp = [Net.Sockets.TcpClient]::new($supabaseHost, 443)
    $ssl = [Net.Security.SslStream]::new(
      $tcp.GetStream(),
      $false,
      ({ param($sender, $certificate, $chain, $sslPolicyErrors) $true })
    )
    $ssl.AuthenticateAsClient($supabaseHost)

    $leafCertificate = [Security.Cryptography.X509Certificates.X509Certificate2]::new($ssl.RemoteCertificate)
    $certificateChain = [Security.Cryptography.X509Certificates.X509Chain]::new()
    [void]$certificateChain.Build($leafCertificate)

    Remove-Item -LiteralPath $caBundlePath -ErrorAction SilentlyContinue
    foreach ($element in $certificateChain.ChainElements) {
      Write-CertificateAsPem -Certificate $element.Certificate -Path $caBundlePath
    }

    $env:NODE_EXTRA_CA_CERTS = $caBundlePath
    Write-Host "Prepared NODE_EXTRA_CA_CERTS for $supabaseHost"
    Write-Host "CA bundle: $caBundlePath"
  } finally {
    if ($ssl) {
      $ssl.Dispose()
    }
    if ($tcp) {
      $tcp.Dispose()
    }
  }
} else {
  Write-Warning "NEXT_PUBLIC_SUPABASE_URL was not found in the environment or .env.local. Starting without NODE_EXTRA_CA_CERTS."
}

if ($PrepareOnly) {
  Write-Host "PrepareOnly complete. Next.js was not started."
  exit 0
}

$bundledNode = Join-Path $repoRoot ".tools\node-v22.12.0-win-x64\node.exe"
$bundledNpmCli = Join-Path $repoRoot ".tools\node-v22.12.0-win-x64\node_modules\npm\bin\npm-cli.js"

if ((Test-Path -LiteralPath $bundledNode) -and (Test-Path -LiteralPath $bundledNpmCli)) {
  $env:PATH = (Split-Path -Parent $bundledNode) + [IO.Path]::PathSeparator + $env:PATH
  & $bundledNode $bundledNpmCli run dev -- -p $Port
  exit $LASTEXITCODE
}

Write-Warning "Bundled Node runtime was not found. Falling back to npm from PATH."
npm run dev -- -p $Port
exit $LASTEXITCODE
