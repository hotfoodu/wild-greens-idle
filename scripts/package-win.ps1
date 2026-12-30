# Windows PowerShell 5.1. Use explicit UTF-8 entry names and the Explorer ZIP handler.
[CmdletBinding()]
param(
    [Parameter(Mandatory)][string]$ContentRoot,
    [Parameter(Mandatory)][string]$ManifestPath,
    [Parameter(Mandatory)][string]$ZipPath,
    [Parameter(Mandatory)][string]$ExtractTo
)
$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
# .NET Framework checks the singleton to set ZIP flag 0x800 for UTF-8 names.
$utf8 = [Text.Encoding]::UTF8
$files = [IO.File]::ReadAllText($ManifestPath, $utf8) | ConvertFrom-Json
$stream = [IO.File]::Open($ZipPath, 'CreateNew', 'ReadWrite', 'None')
try {
    $archive = [IO.Compression.ZipArchive]::new($stream, 'Create', $true, $utf8)
    try {
        foreach ($file in $files) {
            $source = [IO.Path]::Combine($ContentRoot, $file.path)
            [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
                $archive, $source, $file.path, [IO.Compression.CompressionLevel]::Optimal
            )
        }
    } finally { $archive.Dispose() }
} finally { $stream.Dispose() }

$reader = [IO.Compression.ZipFile]::OpenRead($ZipPath)
try {
    if ($reader.Entries.Count -ne $files.Count) { throw 'Incorrect file count in ZIP' }
    for ($i = 0; $i -lt $files.Count; ++$i) {
        $entry = $reader.Entries[$i]
        if ($entry.FullName -cne $files[$i].path -or $entry.Length -ne $files[$i].bytes) {
            throw "Unexpected ZIP entry $($entry.FullName)"
        }
    }
} finally { $reader.Dispose() }

# Successful ZIP parsing alone does not prove Explorer can display or extract it.
$shell = New-Object -ComObject Shell.Application
$folder = $shell.NameSpace([string]$ZipPath)
if ($null -eq $folder -or $folder.Items().Count -eq 0 -or $null -eq $folder.ParseName('WildGreens.exe')) {
    throw 'Windows Explorer cannot see WildGreens.exe in the ZIP root'
}
$rootItems = $folder.Items().Count
$target = $shell.NameSpace([string]$ExtractTo)
if ($null -eq $target -or $target.Items().Count -ne 0) { throw 'Expected an empty extraction folder' }
# Silent, do not prompt for folder creation or overwrite, suppress error dialogs.
# The destination is a new temp folder. The caller verifies the complete content.
$target.CopyHere($folder.Items(), 0x614)
$timer = [Diagnostics.Stopwatch]::StartNew()
do {
    $complete = $true
    foreach ($file in $files) {
        $path = [IO.Path]::Combine($ExtractTo, $file.path)
        $info = [IO.FileInfo]::new($path)
        if (-not $info.Exists -or $info.Length -ne $file.bytes) {
            $complete = $false
            break
        }
    }
    if ($complete) { break }
    if ($timer.Elapsed.TotalSeconds -gt 150) { throw "Explorer extraction incomplete at $($file.path)" }
    Start-Sleep -Milliseconds 150
} while ($true)
Write-Output "Explorer opened $rootItems root items and extracted $($files.Count) files."
