# Run from the repository root: powershell -NoProfile -File tests/Test-BitRadix.ps1
# The C# version of tests/bits.test.mjs. The same test source also runs on .NET:
#   dotnet run --project tests/BitRadix.Tests.csproj
$ErrorActionPreference = 'Stop'
$files = '../csharp/BitRadix.cs', 'BitRadixTests.cs'
$sources = $files | ForEach-Object { Get-Content -Raw -Encoding UTF8 -LiteralPath (Join-Path $PSScriptRoot $_) }
Add-Type -TypeDefinition ($sources -join "`n") -ReferencedAssemblies System.Numerics, System.Core
[RadianN.Cheatsheat.BitRadixTests]::Run()
