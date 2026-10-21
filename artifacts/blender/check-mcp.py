"""Check the configured local Blender MCP server using the MCP protocol."""
import asyncio
import json
import os
from mcp import ClientSession, StdioServerParameters
from mcp.client.stdio import stdio_client


async def main():
    env = dict(os.environ, BLENDER_HOST="127.0.0.1", BLENDER_PORT="9876",
               DISABLE_TELEMETRY="true", PYTHONUTF8="1",
               BLENDERMCP_ADDONS_DIR="C:/Users/mabaj/AppData/Local/Packages/BlenderFoundation.Blender_ppwjx1n5r4v9t/LocalCache/Roaming/Blender Foundation/Blender/5.2/scripts/addons")
    params = StdioServerParameters(
        command="C:/Users/mabaj/.local/bin/uvx.exe",
        args=["--offline", "--python", "C:/Users/mabaj/AppData/Local/Programs/Python/Python313/python.exe", "mcp-for-blender==2.2.0"],
        env=env,
    )
    async with stdio_client(params) as (read, write):
        async with ClientSession(read, write) as session:
            await session.initialize()
            listed = await session.list_tools()
            print(json.dumps({"tool_count": len(listed.tools), "scene_tools": [t.name for t in listed.tools if "scene" in t.name]}, indent=2), flush=True)
            response = await session.call_tool("get_scene_info", {})
            print(response.model_dump_json(indent=2), flush=True)


asyncio.run(main())
