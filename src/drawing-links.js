'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {decode,validId,randomUUID}=require('./storage');
const PORTAL='#uct-portal:';

function validRow(row) {
  return validId(row?.root) && row.portals && typeof row.portals === 'object' && Object.values(row.portals).every(validId);
}
// null means damaged. A newer format is not damage and must never be replaced.
function parse(raw) {
  let data;
  try { data = JSON.parse(raw); } catch { return null; }
  if (data?.version > 1) throw Error('지원하지 않는 공간별 그림 연결입니다. 원본을 보호합니다.');
  if (data?.version !== 1 || !data.canvases || typeof data.canvases !== 'object') return null;
  if (!Object.values(data.canvases).every(validRow)) return null;
  data.archived = Array.isArray(data.archived) ? data.archived.filter(validRow) : [];
  return data;
}

// The register alone decides which drawing a Canvas path uses. The ID inside a Canvas
// file is only a hint for paths the register does not know: copies and external moves.
class DrawingLinks {
  constructor(plugin) {
    this.plugin = plugin;
    this.path = '.canvas-drawing/spaces.json';
    this.data = {version:1, canvases:{}, archived:[]};
    this.savedRaw = null;
    this.queue = Promise.resolve();
  }
  get vault() { return this.plugin.app.vault; }
  fileExists(filePath) { return !!this.vault.getAbstractFileByPath(filePath); }

  async load() {
    const adapter = this.vault.adapter, backup = this.path + '.bak';
    for (const source of [this.path, backup]) {
      if (!await adapter.exists(source)) continue;
      const raw = await adapter.read(source), data = parse(raw);
      if (data) {
        this.data = data; this.savedRaw = raw; this.recovered = source === backup;
        return;
      }
      await adapter.write(this.path + '.damaged-' + randomUUID(), raw);
      this.damaged = true;
    }
  }
  // Runs after the vault has listed its files, because missing files are archived here.
  async start() {
    if (this.damaged && !this.recovered) { await this.rebuild(); this.recovered = true; }
    const missing = Object.keys(this.data.canvases).filter(p => !this.fileExists(p));
    if (missing.length || this.recovered) await this.change(() => missing.forEach(p => this.archive(p)));
  }
  save() {
    const raw = JSON.stringify(this.data, null, 2), adapter = this.vault.adapter;
    const work = this.queue.catch(() => {}).then(async () => {
      if (this.savedRaw) await adapter.write(this.path + '.bak', this.savedRaw);
      await adapter.write(this.path, raw);
      this.savedRaw = raw;
    });
    this.queue = work;
    return work;
  }
  async change(edit) {
    const before = structuredClone(this.data);
    edit();
    try { await this.save(); } catch (error) { this.data = before; throw error; }
  }

  linked(filePath) { return this.data.canvases[filePath]?.root || null; }
  drawingFor(filePath, hint) { return this.linked(filePath) || hint || null; }
  // True when another existing Canvas owns this drawing, so this one needs its own copy.
  usedElsewhere(id, filePath, sourcePath) {
    const linked = this.linked(filePath) === id;
    if (linked && sourcePath === filePath) return false;
    const other = Object.entries(this.data.canvases).some(([p, row]) => p !== filePath && row.root === id && this.fileExists(p));
    if (other || linked) return other;
    return sourcePath !== filePath && this.fileExists(sourcePath) && !this.linked(sourcePath);
  }
  async link(filePath, id) {
    if (this.linked(filePath) === id) return;
    await this.change(() => {
      const moved = Object.keys(this.data.canvases).filter(p => p !== filePath && this.linked(p) === id && !this.fileExists(p));
      for (const p of [filePath, ...moved]) this.archive(p);
      // A restored or externally moved Canvas takes back its portal drawings too.
      const index = this.data.archived.findLastIndex(row => row.root === id);
      const portals = index < 0 ? {} : this.data.archived.splice(index, 1)[0].portals;
      this.data.canvases[filePath] = {root:id, portals};
    });
  }
  archive(filePath) {
    const row = this.data.canvases[filePath];
    if (!row) return;
    delete this.data.canvases[filePath];
    this.data.archived.push({path:filePath, ...row});
  }
  // Drawing documents are kept, so restoring the Canvas can link them again.
  async forget(deletedPath) {
    const gone = Object.keys(this.data.canvases).filter(p => p === deletedPath || p.startsWith(deletedPath + '/'));
    if (gone.length) await this.change(() => gone.forEach(p => this.archive(p)));
  }

  async rebuild() {
    const roots = new Map(), portals = new Map();
    const add = (map, key, doc) => map.set(key, [...(map.get(key) || []), doc].sort((a, b) => b.revision - a.revision));
    const root = this.plugin.store.root;
    for (const name of fs.existsSync(root) ? fs.readdirSync(root) : []) {
      if (!/^[a-f0-9-]{36}\.json$/.test(name)) continue;
      let doc;
      try { doc = decode(fs.readFileSync(path.join(root, name), 'utf8'), name.slice(0, -5)); }
      catch (error) { console.warn('Canvas Drawing: 연결 복구에서 읽지 못한 그림', name, error); continue; }
      const [source, portal] = doc.sourcePath.split(PORTAL);
      add(portal ? portals : roots, portal || source, doc);
    }
    for (const file of this.vault.getFiles().filter(f => f.extension === 'canvas')) {
      let canvas;
      try { canvas = JSON.parse(await this.vault.read(file)); }
      catch (error) { console.warn('Canvas Drawing: 연결 복구에서 읽지 못한 Canvas', file.path, error); continue; }
      const own = roots.get(file.path) || [], hint = canvas?.canvasDrawing?.id;
      const chosen = own.find(doc => doc.id === hint) || own[0];
      if (!chosen) continue; // Its own ID will link it when it is opened.
      const row = {root:chosen.id, portals:{}};
      for (const id of Object.keys(canvas.canvasPortal?.portals || {})) if (portals.has(id)) row.portals[id] = portals.get(id)[0].id;
      this.data.canvases[file.path] = row;
    }
  }
}
module.exports = {DrawingLinks};
