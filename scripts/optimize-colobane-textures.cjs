// Repack the simplified GLB with smaller embedded textures for browser use.
const fs = require('fs');
const sharp = require('sharp');
const [input, output] = process.argv.slice(2);
async function main() {
  const glb = fs.readFileSync(input);
  const jsonLength = glb.readUInt32LE(12);
  const doc = JSON.parse(glb.subarray(20, 20 + jsonLength).toString());
  const binary = glb.subarray(28 + jsonLength);
  const imageViews = new Map((doc.images || []).map(image => [image.bufferView, image]));
  const chunks = [];
  let offset = 0;
  for (let i = 0; i < doc.bufferViews.length; i++) {
    const view = doc.bufferViews[i];
    let data = binary.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    const image = imageViews.get(i);
    if (image) {
      const pipeline = sharp(data).resize(2048, 2048, { fit: 'inside', withoutEnlargement: true });
      const meta = await sharp(data).metadata();
      data = meta.hasAlpha ? await pipeline.png().toBuffer() : await pipeline.jpeg({quality: 88}).toBuffer();
      image.mimeType = meta.hasAlpha ? 'image/png' : 'image/jpeg';
    }
    const padding = (4 - offset % 4) % 4;
    if (padding) { chunks.push(Buffer.alloc(padding)); offset += padding; }
    view.byteOffset = offset; view.byteLength = data.length;
    chunks.push(data); offset += data.length;
  }
  const padding = (4 - offset % 4) % 4;
  if (padding) { chunks.push(Buffer.alloc(padding)); offset += padding; }
  doc.buffers[0].byteLength = offset;
  const json = Buffer.from(JSON.stringify(doc));
  const jsonPadded = Buffer.concat([json, Buffer.alloc((4-json.length%4)%4, 0x20)]);
  const bin = Buffer.concat(chunks);
  const header = Buffer.alloc(12), jsonHeader = Buffer.alloc(8), binHeader = Buffer.alloc(8);
  header.writeUInt32LE(0x46546c67,0); header.writeUInt32LE(2,4); header.writeUInt32LE(28+jsonPadded.length+bin.length,8);
  jsonHeader.writeUInt32LE(jsonPadded.length,0); jsonHeader.writeUInt32LE(0x4e4f534a,4);
  binHeader.writeUInt32LE(bin.length,0); binHeader.writeUInt32LE(0x004e4942,4);
  fs.writeFileSync(output, Buffer.concat([header,jsonHeader,jsonPadded,binHeader,bin]));
}
main().catch(error => { console.error(error); process.exitCode = 1; });
