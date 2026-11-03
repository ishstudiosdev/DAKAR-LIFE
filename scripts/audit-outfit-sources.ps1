# Inventory originals without modifying or copying the user's source files.
$inputRoot='C:\Users\ISH\Downloads'
$pairs=@(
 @('wax','Meshy_AI_african_wax_print_puf_1029192108_image-to-3d-texture.glb','Meshy_AI_african_wax_print_puf_1029192116_generate.glb'),
 @('sunflower','Meshy_AI_ankara_sunflower_wax__1029191945_image-to-3d-texture.glb','Meshy_AI_ankara_sunflower_wax__1029191952_generate.glb'),
 @('beige','Meshy_AI_beige_belted_flared_d_1029192129_image-to-3d-texture.glb','Meshy_AI_beige_belted_flared_d_1029192146_generate.glb'),
 @('jumpsuit','Meshy_AI_brown_wide_leg_jumpsu_1029192037_image-to-3d-texture.glb','Meshy_AI_brown_wide_leg_jumpsu_1029192043_generate.glb'),
 @('burgundy','Meshy_AI_burgundy_velvet_cutou_1029192055_image-to-3d-texture.glb','Meshy_AI_burgundy_velvet_cutou_1029192101_generate.glb'),
 @('leopard','Meshy_AI_leopard_print_bodycon_1029192023_image-to-3d-texture.glb','Meshy_AI_leopard_print_bodycon_1029192030_generate.glb'),
 @('navy','Meshy_AI_navy_tank_and_joggers_1029192005_image-to-3d-texture.glb','Meshy_AI_navy_tank_and_joggers_1029192015_generate.glb'),
 @('jilbab','Meshy_AI_olive_jilbab_khimar_o_1029192156_image-to-3d-texture.glb','Meshy_AI_olive_jilbab_khimar_o_1029193148_generate.glb'),
 @('shopkeeper-a','Meshy_AI_senegalese_shopkeeper_1029191911_image-to-3d-texture.glb','Meshy_AI_senegalese_shopkeeper_1029191921_generate.glb'),
 @('shopkeeper-b','Meshy_AI_senegalese_shopkeeper_1029191930_image-to-3d-texture.glb','Meshy_AI_senegalese_shopkeeper_1029191935_generate.glb')
)
$inventory=@(foreach($item in $pairs){
 $files=@(foreach($name in @($item[1],$item[2])){
  $path=Join-Path $inputRoot $name
  if(-not (Test-Path -LiteralPath $path -PathType Leaf)){throw "Missing source: $path"}
  $f=Get-Item -LiteralPath $path
  [ordered]@{name=$name;bytes=$f.Length;sha256=(Get-FileHash -LiteralPath $path -Algorithm SHA256).Hash.ToLowerInvariant()}
 })
 $optimized=Join-Path '.local-data\vertex-pack' ('outfit-'+$item[0]+'-optimized.glb')
 if(-not (Test-Path -LiteralPath $optimized -PathType Leaf)){throw "Missing optimized outfit: $optimized"}
 [ordered]@{id=$item[0];textured=$files[0];untextured=$files[1];optimizedBytes=(Get-Item -LiteralPath $optimized).Length}
})
$baselinePath='.local-data\vertex-pack\outfit-source-inventory.json'
if(Test-Path -LiteralPath $baselinePath -PathType Leaf){
 # Windows PowerShell 5 returns the JSON array as one pipeline object;
 # explicitly enumerate it so filtering works in both PowerShell versions.
 $parsed=Get-Content -LiteralPath $baselinePath -Raw | ConvertFrom-Json
 $baseline=@(foreach($entry in $parsed){$entry})
 foreach($item in $inventory){
  $previous=@($baseline | Where-Object {$_.id -eq $item.id})
  if($previous.Count -ne 1){throw "Invalid baseline for outfit: $($item.id)"}
  foreach($kind in @('textured','untextured')){
   $current=$item[$kind];$saved=$previous[0].$kind
   if($current.name -ne $saved.name -or $current.bytes -ne $saved.bytes -or $current.sha256 -ne $saved.sha256){throw "Source changed: $($item.id) $kind ($($current.name))"}
  }
 }
 if($baseline.Count -ne $inventory.Count){throw 'Baseline outfit count differs from current inventory'}
 Write-Output "Verified $($inventory.Count) outfit pairs against their saved checksums and found all optimized files."
}else{
 $inventory | ConvertTo-Json -Depth 5 | Set-Content -Encoding utf8 -LiteralPath $baselinePath
 Write-Output "Saved initial checksums for $($inventory.Count) outfit pairs and found all optimized files."
}
