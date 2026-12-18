$port = 8080
$rootDir = [System.IO.Path]::GetFullPath($PSScriptRoot)

$ip = "127.0.0.1"
try {
    $ip = [System.Net.NetworkInformation.NetworkInterface]::GetAllNetworkInterfaces() |
        Where-Object { $_.OperationalStatus -eq 'Up' -and $_.NetworkInterfaceType -ne 'Loopback' } |
        ForEach-Object { $_.GetIPProperties().UnicastAddresses } |
        Where-Object { $_.Address.AddressFamily -eq 'InterNetwork' } |
        Select-Object -ExpandProperty Address -First 1
    if (-not $ip) { $ip = "127.0.0.1" } else { $ip = $ip.IPAddressToString }
} catch {
    $ip = "127.0.0.1"
}

$url = "http://$($ip):$port"

Write-Host ""
Write-Host " ================================================================" -ForegroundColor Green
Write-Host "   GELENGIDEN KAMPUSTE - YEREL TEST SUNUCUSU" -ForegroundColor Yellow
Write-Host " ================================================================" -ForegroundColor Green
Write-Host "  Tarayicidan acin: $url" -ForegroundColor Cyan
Write-Host "  Durdurmak icin Ctrl + C yapin." -ForegroundColor Gray
Write-Host " ================================================================" -ForegroundColor Green
Write-Host ""

$mimeTypes = @{
    ".html" = "text/html; charset=utf-8"
    ".css"  = "text/css; charset=utf-8"
    ".js"   = "application/javascript; charset=utf-8"
    ".json" = "application/json; charset=utf-8"
    ".svg"  = "image/svg+xml"
    ".png"  = "image/png"
    ".jpg"  = "image/jpeg"
}

$listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Any, $port)
$listener.Start()

while ($listener.Server.IsBound) {
    try {
        $client = $listener.AcceptTcpClient()
        $stream = $client.GetStream()
        $reader = [System.IO.StreamReader]::new($stream)
        $requestLine = $reader.ReadLine()

        while ($true) {
            $hdr = $reader.ReadLine()
            if ([string]::IsNullOrEmpty($hdr)) { break }
        }

        $reqPath = "/index.html"
        if ($requestLine -match '^[A-Z]+\s+([^\s\?]+)') {
            $reqPath = $Matches[1]
        }
        if ($reqPath -eq "/") { $reqPath = "/index.html" }

        $safeRel = $reqPath.TrimStart('/').Replace('/', [System.IO.Path]::DirectorySeparatorChar)
        $fullPath = [System.IO.Path]::GetFullPath((Join-Path $rootDir $safeRel))

        if ($fullPath.StartsWith($rootDir) -and (Test-Path $fullPath -PathType Leaf)) {
            $ext = [System.IO.Path]::GetExtension($fullPath).ToLower()
            $contentType = if ($mimeTypes.ContainsKey($ext)) { $mimeTypes[$ext] } else { "application/octet-stream" }
            $bytes = [System.IO.File]::ReadAllBytes($fullPath)
            $header = "HTTP/1.1 200 OK`r`nContent-Type: $contentType`r`nContent-Length: $($bytes.Length)`r`nConnection: close`r`n`r`n"
            $headerBytes = [System.Text.Encoding]::UTF8.GetBytes($header)
            $stream.Write($headerBytes, 0, $headerBytes.Length)
            $stream.Write($bytes, 0, $bytes.Length)
        } else {
            $notFound = [System.Text.Encoding]::UTF8.GetBytes("404 Not Found")
            $header = "HTTP/1.1 404 Not Found`r`nContent-Length: $($notFound.Length)`r`nConnection: close`r`n`r`n"
            $headerBytes = [System.Text.Encoding]::UTF8.GetBytes($header)
            $stream.Write($headerBytes, 0, $headerBytes.Length)
            $stream.Write($notFound, 0, $notFound.Length)
        }
        $stream.Flush()
        $client.Close()
    } catch {
        # ignore client disconnects
    }
}
