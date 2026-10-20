/** Local stdio MCP bridge for Blender Lab's TCP add-on (Blender 5.1+). */
const readline = require("node:readline");
const net = require("node:net");

const HOST = "127.0.0.1";
const PORT = 9876;
const SERVER = { name: "dakar-blender-lab", version: "1.0.0" };
const SCENE_INFO = "import bpy; result = {'scene': bpy.context.scene.name, 'file': bpy.data.filepath, 'objects': [{'name': o.name, 'type': o.type} for o in bpy.context.scene.objects]}";
const TOOLS = [
  {
    name: "blender_scene_info",
    description: "Read the currently open Blender scene, file path, and object names without modifying it.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false },
  },
  {
    name: "blender_execute_python",
    description: "Execute Python in the live Blender session. Assign a JSON-serializable dict to result. This can modify the scene; use only for requested changes.",
    inputSchema: {
      type: "object",
      properties: { code: { type: "string", description: "Blender Python code that assigns a dict named result." } },
      required: ["code"],
      additionalProperties: false,
    },
  },
];

function blenderRequest(code) {
  return new Promise((resolve, reject) => {
    const socket = net.createConnection({ host: HOST, port: PORT });
    let received = "";
    socket.setEncoding("utf8");
    socket.setTimeout(30000);
    socket.on("connect", () => socket.write(JSON.stringify({ type: "execute", code, strict_json: true }) + "\0"));
    socket.on("data", (chunk) => {
      received += chunk;
      const end = received.indexOf("\0");
      if (end < 0) return;
      socket.end();
      try { resolve(JSON.parse(received.slice(0, end))); } catch (error) { reject(error); }
    });
    socket.on("timeout", () => socket.destroy(new Error("Blender MCP socket timed out")));
    socket.on("error", reject);
  });
}

function reply(id, result) { process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id, result }) + "\n"); }
function error(id, code, message) { process.stdout.write(JSON.stringify({ jsonrpc: "2.0", id, error: { code, message } }) + "\n"); }

async function handle(message) {
  const { id, method, params = {} } = message;
  if (id === undefined) return;
  if (method === "initialize") {
    reply(id, { protocolVersion: params.protocolVersion || "2025-06-18", capabilities: { tools: {} }, serverInfo: SERVER });
  } else if (method === "ping") {
    reply(id, {});
  } else if (method === "tools/list") {
    reply(id, { tools: TOOLS });
  } else if (method === "tools/call") {
    const name = params.name;
    if (!TOOLS.some((tool) => tool.name === name)) return error(id, -32602, `Unknown tool: ${name}`);
    const code = name === "blender_scene_info" ? SCENE_INFO : params.arguments?.code;
    if (typeof code !== "string" || !code.trim()) return error(id, -32602, "Python code is required");
    try {
      const response = await blenderRequest(code);
      reply(id, {
        content: [{ type: "text", text: JSON.stringify(response.status === "ok" ? response.result : response) }],
        isError: response.status !== "ok",
      });
    } catch (cause) {
      reply(id, { content: [{ type: "text", text: `Blender connection failed: ${cause.message}` }], isError: true });
    }
  } else {
    error(id, -32601, `Method not found: ${method}`);
  }
}

const input = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
input.on("line", (line) => {
  try { void handle(JSON.parse(line)).catch((cause) => error(null, -32603, cause.message)); }
  catch (cause) { error(null, -32700, cause.message); }
});
