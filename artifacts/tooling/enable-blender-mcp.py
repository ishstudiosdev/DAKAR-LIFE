"""Enable the already-installed Blender bridge without changing the scene."""
import bpy
import addon_utils
import json
import os
import platform
import shutil
import traceback
from datetime import datetime
from pathlib import Path

ROOT = Path('C:/Users/mabaj/DAKAR-LIFE/artifacts/tooling')
ROOT.mkdir(parents=True, exist_ok=True)
report = {'time': datetime.now().isoformat(), 'blender': bpy.app.version_string, 'python': platform.python_version()}
try:
    prefs = Path(bpy.utils.user_resource('CONFIG')) / 'userpref.blend'
    if prefs.exists():
        backup = ROOT / ('blender-userpref-before-mcp-' + datetime.now().strftime('%Y%m%d-%H%M%S') + '.blend')
        shutil.copy2(prefs, backup)
        report['preferences_backup'] = str(backup)
    addon_utils.enable('blender_mcp', default_set=True, persistent=True)
    import blender_mcp
    bpy.context.scene.blendermcp_port = 9876
    bpy.context.scene.blendermcp_auto_start_server = True
    result = bpy.ops.blendermcp.start_server()
    bpy.ops.wm.save_userpref()
    report.update(addon_file=blender_mcp.__file__, addon_version=list(blender_mcp.bl_info['version']), protocol=blender_mcp.ADDON_PROTOCOL_VERSION,
                  enabled=bool(addon_utils.check('blender_mcp')[1]), running=bool(bpy.context.scene.blendermcp_server_running),
                  port=9876, start_result=list(result), scene=bpy.context.scene.name, objects=len(bpy.context.scene.objects), success=True)
except Exception:
    report.update(success=False, error=traceback.format_exc())
(ROOT / 'blender-mcp-startup.json').write_text(json.dumps(report, indent=2), encoding='utf-8')
print(json.dumps(report), flush=True)
