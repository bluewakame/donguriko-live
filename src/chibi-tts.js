// chibi-tts（npm: chibi-runtime）で日本語を読み上げる。
// CPU と WebAssembly だけで動き、GPU も API キーもいらない。
// 初回だけ Hugging Face からモデル約10MBを取り、runtime/chibi-models/ に保存する。
// Node にはブラウザの Cache Storage が無いので、2回目以降は保存したファイルを使う。

import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { dirname, isAbsolute, join } from "node:path";
import { pathToFileURL } from "node:url";
import { fetchModel } from "chibi-runtime";

export const CHIBI_ENGINE_NAMES = new Set(["chibi", "chibi-tts", "chibi_tts"]);
export const CHIBI_VOICES = ["mio", "yamato"];
export const CHIBI_SAMPLE_RATE = 24000;

const MODEL_FILES = [
  { name: "chibi-tts", relativePath: join("chibi-tts", "chibi-runtime", "chibi-tts-int4.gguf") },
  { name: "chibi-yomi", relativePath: join("chibi-yomi", "chibi-runtime", "chibi-yomi-int4.gguf") }
];
const WORDS_FILE = { name: "chibi-yomi:words", relativePath: join("chibi-yomi", "words.tsv") };

let speakerPromise = null;
let speakQueue = Promise.resolve();

export function isChibiEngine(engine) {
  return CHIBI_ENGINE_NAMES.has(String(engine ?? "").toLowerCase());
}

export function normalizeChibiVoice(voice) {
  const value = String(voice ?? "mio").trim().toLowerCase();
  if (!CHIBI_VOICES.includes(value)) {
    throw new Error(`chibi-tts の声は ${CHIBI_VOICES.join(" / ")} です（指定: ${voice}）`);
  }
  return value;
}

export function chibiCacheDir(root, tts = {}) {
  const configured = tts.chibi?.cacheDir;
  if (!configured) return join(root, "runtime", "chibi-models");
  return isAbsolute(configured) ? configured : join(root, configured);
}

export function assertChibiNodeVersion() {
  const major = Number(process.versions.node.split(".")[0]);
  if (!Number.isInteger(major) || major < 22) {
    throw new Error(`chibi-tts には Node.js 22 以上が必要です（今: ${process.versions.node}）。Irodori-TTS を使う場合は config.json の tts.engine を irodori-gradio にしてください。`);
  }
}

// WASM の合成器は1本しかないので、読み上げは必ず1件ずつにする。
function enqueueSpeak(task) {
  const run = speakQueue.then(task, task);
  speakQueue = run.then(() => {}, () => {});
  return run;
}

async function writeCachedFile(filePath, bytes) {
  await mkdir(dirname(filePath), { recursive: true });
  const tmpPath = `${filePath}.${process.pid}.tmp`;
  await writeFile(tmpPath, bytes);
  await rename(tmpPath, filePath);
}

async function cacheLooksComplete(cacheDir) {
  return [...MODEL_FILES, WORDS_FILE].every((file) => existsSync(join(cacheDir, file.relativePath)));
}

async function downloadModels(cacheDir, { hub } = {}) {
  console.log("[chibi-tts] 音声モデル（約10MB）をダウンロードします...");
  for (const file of MODEL_FILES) {
    const bytes = await fetchModel(file.name, { hub });
    await writeCachedFile(join(cacheDir, file.relativePath), bytes);
    console.log(`[chibi-tts] 保存しました: ${file.relativePath} (${bytes.length} bytes)`);
  }
  const words = await fetchModel(WORDS_FILE.name, { hub });
  await writeCachedFile(join(cacheDir, WORDS_FILE.relativePath), words);
  console.log(`[chibi-tts] 保存しました: ${WORDS_FILE.relativePath} (${words.length} bytes)`);
}

async function loadSpeaker(cacheDir, { hub } = {}) {
  assertChibiNodeVersion();
  const { load } = await import("chibi-runtime/tts");
  if (!(await cacheLooksComplete(cacheDir))) {
    await downloadModels(cacheDir, { hub });
  }
  const base = pathToFileURL(cacheDir).href;
  try {
    const speaker = await load("chibi-tts", { base });
    console.log(`[chibi-tts] 準備完了（声: ${speaker.voices.join(", ")} / ${speaker.sampleRate}Hz）`);
    return speaker;
  } catch (error) {
    console.warn(`[chibi-tts] 保存済みモデルの読み込みに失敗したので、取り直します: ${error.message}`);
    await rm(cacheDir, { recursive: true, force: true });
    await downloadModels(cacheDir, { hub });
    const speaker = await load("chibi-tts", { base: pathToFileURL(cacheDir).href });
    console.log(`[chibi-tts] 準備完了（声: ${speaker.voices.join(", ")} / ${speaker.sampleRate}Hz）`);
    return speaker;
  }
}

export async function ensureChibiSpeaker(root, tts = {}) {
  if (!speakerPromise) {
    const cacheDir = chibiCacheDir(root, tts);
    speakerPromise = loadSpeaker(cacheDir, { hub: tts.chibi?.hub }).catch((error) => {
      speakerPromise = null;
      throw error;
    });
  }
  return speakerPromise;
}

export function encodeWavPcm16Mono(samples, sampleRate) {
  const dataSize = samples.length * 2;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataSize, 40);
  for (let i = 0; i < samples.length; i += 1) {
    const clipped = Math.max(-1, Math.min(1, samples[i]));
    const value = clipped < 0 ? Math.round(clipped * 0x8000) : Math.round(clipped * 0x7fff);
    buffer.writeInt16LE(value, 44 + i * 2);
  }
  return buffer;
}

export async function synthesizeChibiWav(root, tts, text, wavPath) {
  const voice = normalizeChibiVoice(tts.chibi?.voice ?? tts.voice ?? tts.speaker ?? "mio");
  const speed = Number(tts.chibi?.speed ?? tts.speed ?? 1);
  if (!Number.isFinite(speed) || speed < 0.5 || speed > 2) {
    throw new Error(`chibi-tts の speed は 0.5〜2.0 です（指定: ${tts.chibi?.speed ?? tts.speed}）`);
  }
  const speech = String(text ?? "").trim();
  if (!speech) throw new Error("chibi-tts に渡す文が空です。");

  return enqueueSpeak(async () => {
    const speaker = await ensureChibiSpeaker(root, tts);
    let spoken;
    try {
      spoken = speaker.speak(speech, { voice, speed });
    } catch (error) {
      throw new Error(`chibi-tts の合成に失敗しました: ${error.message}`);
    }
    if (!spoken?.audio?.length) {
      throw new Error("chibi-tts が音声を返しませんでした。");
    }
    const sampleRate = spoken.sampleRate || speaker.sampleRate || CHIBI_SAMPLE_RATE;
    await writeFile(wavPath, encodeWavPcm16Mono(spoken.audio, sampleRate));
    return wavPath;
  });
}

export async function inspectCachedModels(root, tts = {}) {
  const cacheDir = chibiCacheDir(root, tts);
  const files = [];
  for (const file of [...MODEL_FILES, WORDS_FILE]) {
    const path = join(cacheDir, file.relativePath);
    files.push({
      path,
      exists: existsSync(path),
      bytes: existsSync(path) ? (await readFile(path)).length : 0
    });
  }
  return { cacheDir, files };
}
