/**
 * Gera src-tauri/resources/minecraft-textures.json: nomes, tamanhos e
 * mudancas de caminho das texturas de cada versao do Minecraft. So guarda
 * nomes e medidas, nunca as imagens.
 *
 * Para incluir uma versao nova: acrescente em VERSIONS e rode
 *   node scripts/update-texture-catalog.mjs
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { dirname } from "node:path";
import { tmpdir } from "node:os";

const SOURCE = "https://raw.githubusercontent.com/InventivetalentDev/minecraft-assets";
const OUTPUT = new URL("../src-tauri/resources/minecraft-textures.json", import.meta.url);
const CACHE = `${tmpdir()}/pixel-crafting-catalog`;
const PARALLEL = 48;

/** id: usado no project.json, nunca mudar. source: ultima versao do grupo. format: https://minecraft.wiki/w/Pack_format */
const VERSIONS = [
  { id: "1.17", label: "1.17 - 1.17.1", source: "1.17.1", format: 7 },
  { id: "1.18", label: "1.18 - 1.18.2", source: "1.18.2", format: 8 },
  { id: "1.19", label: "1.19 - 1.19.2", source: "1.19.2", format: 9 },
  { id: "1.19.3", label: "1.19.3", source: "1.19.3", format: 12 },
  { id: "1.19.4", label: "1.19.4", source: "1.19.4", format: 13 },
  { id: "1.20", label: "1.20 - 1.20.1", source: "1.20.1", format: 15 },
  { id: "1.20.2", label: "1.20.2", source: "1.20.2", format: 18 },
  { id: "1.20.3", label: "1.20.3 - 1.20.4", source: "1.20.4", format: 22 },
  { id: "1.20.5", label: "1.20.5 - 1.20.6", source: "1.20.6", format: 32 },
  { id: "1.21", label: "1.21 - 1.21.1", source: "1.21.1", format: 34 },
  { id: "1.21.2", label: "1.21.2 - 1.21.3", source: "1.21.3", format: 42 },
  { id: "1.21.4", label: "1.21.4", source: "1.21.4", format: 46 },
  { id: "1.21.5", label: "1.21.5", source: "1.21.5", format: 55 },
  { id: "1.21.6", label: "1.21.6", source: "1.21.6", format: 63 },
  { id: "1.21.7", label: "1.21.7 - 1.21.8", source: "1.21.8", format: 64 },
  { id: "1.21.9", label: "1.21.9 - 1.21.10", source: "1.21.10", format: 69 },
  { id: "1.21.11", label: "1.21.11", source: "1.21.11", format: 75 },
  { id: "26.1", label: "26.1 - 26.1.2", source: "26.1.2", format: 84 },
  { id: "26.2", label: "26.2", source: "26.2", format: 88 },
  { id: "26.3", label: "26.3", source: "26.3", format: 97 },
  { id: "26.4", label: "26.4", source: "26.4", format: 104 },
];

/**
 * Mudancas de nome que o script nao consegue achar sozinho. As armaduras
 * "<material>_layer_N" sao convertidas pelo proprio app (core/minecraft).
 */
const MANUAL_RENAMES = {
  "block/chain": "block/iron_chain",
  "block/creaking_heart_active": "block/creaking_heart_awake",
  "block/creaking_heart_top_active": "block/creaking_heart_top_awake",
  "block/grass": "block/short_grass",
  "entity/alex": "entity/player/slim/alex",
  "entity/steve": "entity/player/wide/steve",
  "entity/chicken": "entity/chicken/temperate_chicken",
  "entity/armorstand/wood": "entity/armorstand/armorstand",
  "entity/elytra": "entity/equipment/wings/elytra",
  "entity/enchanting_table_book": "entity/enchantment/enchanting_table_book",
  "entity/end_gateway_beam": "entity/end_portal/end_gateway_beam",
  "entity/turtle/big_sea_turtle": "entity/turtle/turtle",
  "environment/end_flash": "environment/celestial/end_flash",
  "environment/sun": "environment/celestial/sun",
  "trims/color_palettes/*": "palettes/trim/*",
  "entity/cow/cow": "entity/cow/temperate_cow",
  "entity/pig/pig": "entity/pig/temperate_pig",
  "entity/pig/pig_saddle": "entity/equipment/pig_saddle/saddle",
  "entity/strider/strider_saddle": "entity/equipment/strider_saddle/saddle",
  "entity/sheep/sheep_fur": "entity/sheep/sheep_wool",
  "entity/horse/armor/horse_armor_diamond": "entity/equipment/horse_body/diamond",
  "entity/horse/armor/horse_armor_gold": "entity/equipment/horse_body/gold",
  "entity/horse/armor/horse_armor_iron": "entity/equipment/horse_body/iron",
  "entity/horse/armor/horse_armor_leather": "entity/equipment/horse_body/leather",
  "entity/wolf/wolf_armor": "entity/equipment/wolf_body/armadillo_scute",
  "entity/wolf/wolf_armor_overlay": "entity/equipment/wolf_body/armadillo_scute_overlay",
  "entity/llama/decor/*": "entity/equipment/llama_body/*",
  "item/chain": "item/iron_chain",
  "item/scute": "item/turtle_scute",
  "item/empty_armor_slot_*": "gui/sprites/container/slot/*",
  "item/empty_slot_*": "gui/sprites/container/slot/*",
  "misc/enchanted_glint_entity": "misc/enchanted_glint_armor",
  "models/armor/turtle_layer_1": "entity/equipment/humanoid/turtle_scute",
};

/** Pastas sem utilidade para quem desenha texturas. */
const IGNORED = /^(font|effect)\//;

async function download(path, headers) {
  const cached = `${CACHE}/${path}${headers ? ".head" : ""}`;
  if (existsSync(cached)) return readFileSync(cached);
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(`${SOURCE}/${path}`, { headers });
      if (!response.ok) throw new Error(`${response.status} ${path}`);
      const bytes = Buffer.from(await response.arrayBuffer());
      mkdirSync(dirname(cached), { recursive: true });
      writeFileSync(cached, bytes);
      return bytes;
    } catch (error) {
      if (attempt === 4) throw error;
    }
  }
}

async function mapParallel(items, run) {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await run(items[index]);
    }
  };
  await Promise.all(Array.from({ length: PARALLEL }, worker));
  return results;
}

async function listFiles(source) {
  const root = `${source}/assets/minecraft/textures`;
  const files = [];
  let folders = [""];
  while (folders.length > 0) {
    const lists = await mapParallel(folders, async (folder) => ({
      folder,
      ...JSON.parse(await download(`${root}/${folder}_list.json`)),
    }));
    folders = lists.flatMap(({ folder, directories }) => directories.map((name) => `${folder}${name}/`));
    files.push(...lists.flatMap(({ folder, files: names }) => names.map((name) => folder + name)));
  }
  return files.filter((file) => !IGNORED.test(file));
}

/** Largura e altura ficam nos bytes 16 a 23 de todo PNG. */
async function readSize(source, texture, isAnimated) {
  const head = await download(`${source}/assets/minecraft/textures/${texture}.png`, { Range: "bytes=0-31" });
  const [width, height] = [head.readUInt32BE(16), head.readUInt32BE(20)];
  // Animacoes empilham os quadros na vertical; o app desenha um quadro so.
  return [width, isAnimated ? Math.min(width, height) : height];
}

const topFolder = (path) => path.split("/")[0];

/** "cat/cat_black" e "cat/black_cat" tem as mesmas palavras de "cat/black". */
const nameWords = (path) => [...new Set(path.split("/").slice(1).join("_").split("_"))].sort().join(" ");

function manualRename(path) {
  for (const [from, to] of Object.entries(MANUAL_RENAMES)) {
    if (from === path) return to;
    if (from.endsWith("*") && path.startsWith(from.slice(0, -1))) return to.replace("*", path.slice(from.length - 1));
  }
  return null;
}

/** So conta como mudanca de nome se a pasta principal e o tamanho forem os mesmos. */
async function findRename(path, version, added) {
  const target = manualRename(path);
  const candidates = target
    ? added.filter((other) => other === target)
    : added.filter((other) => topFolder(other) === topFolder(path) && nameWords(other) === nameWords(path));
  if (candidates.length !== 1) return null;
  const [before, after] = await Promise.all([sizeAt(path, version - 1), sizeAt(candidates[0], version)]);
  return before.join() === after.join() ? candidates[0] : null;
}

function sizeAt(path, version) {
  const isAnimated = fileSets[version].has(`${path}.png.mcmeta`) && !path.startsWith("gui/");
  return readSize(VERSIONS[version].source, path, isAnimated);
}

/** Trechos de versoes em que a textura existe com o mesmo tamanho: [primeira, ultima, largura, altura]. */
async function findRanges(path) {
  const ranges = [];
  const split = async (first, last) => {
    const [start, end] = await Promise.all([sizeAt(path, first), sizeAt(path, last)]);
    if (start.join() === end.join()) return void ranges.push([first, last, ...start]);
    const middle = Math.floor((first + last) / 2);
    await split(first, middle);
    await split(middle + 1, last);
  };
  for (let first = 0; first < VERSIONS.length; first++) {
    if (!pathSets[first].has(path)) continue;
    let last = first;
    while (pathSets[last + 1]?.has(path)) last++;
    await split(first, last);
    first = last;
  }
  // A divisao pode separar trechos vizinhos iguais.
  return ranges.reduce((merged, range) => {
    const previous = merged.at(-1);
    if (previous && previous[1] + 1 === range[0] && previous.slice(2).join() === range.slice(2).join()) {
      previous[1] = range[1];
    } else merged.push(range);
    return merged;
  }, []);
}

const fileLists = [];
for (const { source } of VERSIONS) fileLists.push(await listFiles(source));

const pathSets = fileLists.map(
  (files) => new Set(files.filter((file) => file.endsWith(".png")).map((file) => file.slice(0, -4))),
);
const fileSets = fileLists.map((files) => new Set(files));
const renames = {};
const unmatched = [];
for (let i = 1; i < pathSets.length; i++) {
  const added = [...pathSets[i]].filter((path) => !pathSets[i - 1].has(path));
  for (const path of pathSets[i - 1]) {
    if (pathSets[i].has(path) || renames[path]) continue;
    const target = await findRename(path, i, added);
    if (target) renames[path] = target;
    else unmatched.push(`${VERSIONS[i].id}: ${path}`);
  }
}

const allPaths = [...new Set(pathSets.flatMap((set) => [...set]))].sort();
const entries = await mapParallel(allPaths, async (path) => [path, await findRanges(path)]);

const line = ([key, value]) => `    ${JSON.stringify(key)}: ${JSON.stringify(value)}`;
const versions = VERSIONS.map(({ id, label, format }) => `    ${JSON.stringify({ id, label, format })}`);
writeFileSync(
  OUTPUT,
  `{
  "versions": [\n${versions.join(",\n")}\n  ],
  "textures": {\n${entries.map(line).join(",\n")}\n  },
  "renames": {\n${Object.entries(renames).sort().map(line).join(",\n")}\n  }
}\n`,
);
if (process.argv.includes("--verbose")) console.log(unmatched.join("\n"));
console.log(`${entries.length} texturas, ${Object.keys(renames).length} renomeadas, ${unmatched.length} sem equivalente`);
