"""Enable the installed MCP bridge without changing or saving scene content."""
import addon_utils
import bpy

addon_utils.enable("blender_mcp", default_set=True, persistent=True)
bpy.context.scene.blendermcp_port = 9876
bpy.context.scene.blendermcp_auto_start_server = True
bpy.ops.blendermcp.start_server()
bpy.ops.wm.save_userpref()
print("DAKAR LIFE: Blender MCP bridge enabled on 127.0.0.1:9876", flush=True)
