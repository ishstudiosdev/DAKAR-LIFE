$items=@(
@('wax','Meshy_AI_african_wax_print_puf_1029192108_image-to-3d-texture.glb'),
@('sunflower','Meshy_AI_ankara_sunflower_wax__1029191945_image-to-3d-texture.glb'),
@('beige','Meshy_AI_beige_belted_flared_d_1029192129_image-to-3d-texture.glb'),
@('jumpsuit','Meshy_AI_brown_wide_leg_jumpsu_1029192037_image-to-3d-texture.glb'),
@('burgundy','Meshy_AI_burgundy_velvet_cutou_1029192055_image-to-3d-texture.glb'),
@('leopard','Meshy_AI_leopard_print_bodycon_1029192023_image-to-3d-texture.glb'),
@('navy','Meshy_AI_navy_tank_and_joggers_1029192005_image-to-3d-texture.glb'),
@('jilbab','Meshy_AI_olive_jilbab_khimar_o_1029192156_image-to-3d-texture.glb'),
@('shopkeeper-a','Meshy_AI_senegalese_shopkeeper_1029191911_image-to-3d-texture.glb'),
@('shopkeeper-b','Meshy_AI_senegalese_shopkeeper_1029191930_image-to-3d-texture.glb'))
foreach($item in $items){
 $src=Join-Path 'C:\Users\ISH\Downloads' $item[1]; $dst=Join-Path '.local-data\vertex-pack' ('outfit-'+$item[0]+'-optimized.glb')
 Write-Output ('PROCESS '+$item[0]); & 'C:\Program Files\Blender Foundation\Blender 5.2\blender.exe' -b --factory-startup --python-exit-code 1 -P scripts/blender-optimize-outfit.py -- $src $dst
 if($LASTEXITCODE -ne 0){throw ('Failed '+$item[0])}
}
