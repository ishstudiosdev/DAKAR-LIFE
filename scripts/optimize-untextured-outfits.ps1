$inventory = Get-Content -LiteralPath '.local-data/vertex-pack/outfit-source-inventory.json' -Raw | ConvertFrom-Json
foreach ($item in $inventory) {
  $source = Join-Path 'C:\Users\ISH\Downloads' $item.untextured.name
  $target = Join-Path '.local-data\vertex-pack' ('outfit-' + $item.id + '-untextured-optimized.glb')
  Write-Output ('Processing ' + $item.id)
  & 'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe' -b --factory-startup --python-exit-code 1 -P scripts/blender-optimize-outfit.py -- $source $target | Out-Null
  if ($LASTEXITCODE -ne 0) { throw ('Failed to optimize ' + $item.id) }
}
