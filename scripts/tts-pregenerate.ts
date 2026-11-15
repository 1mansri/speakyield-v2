/**
 * `pnpm tts:pregenerate` — speaks every fixed phrase ahead of time (docs/05 §6), so the first farmer
 * never waits for synthesis:
 * 1. The web app's prompts (src/ui/content/phrases.ts), through the same hash cache as live replies.
 * 2. The crop-choice replies (every reason) and the no-price reply for every crop, with the crop list
 *    from the database, so a live turn that says them finds them cached.
 * 3. The first-visit story: each scene as WAV, joined with short pauses by ffmpeg into one MP3 at a
 *    speech bitrate (the story budget is 150 KB with its drawings, docs/03), uploaded to blob storage.
 * Writes src/ui/content/fixedAudio.generated.ts (commit it). Needs SARVAM_API_KEY,
 * BLOB_READ_WRITE_TOKEN and DATABASE_URL, and ffmpeg on the PATH for the story.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { speechHash } from "@/adapters/tts/cachedTts";
import { config } from "@/composition/config";
import { container } from "@/composition/container";
import { renderChooseCrop } from "@/core/replies/chooseCropReply";
import { renderPrice } from "@/core/replies/priceReply";
import type { ChooseCropReason } from "@/core/replies/turnResponse";
import type { FixedAudio } from "@/ui/content/fixedAudio";
import { PHRASES, type PhraseId } from "@/ui/content/phrases";
import { STORY_PAUSE_MS, STORY_SCENES } from "@/ui/content/story";

const OUT = path.resolve(import.meta.dirname, "../src/ui/content/fixedAudio.generated.ts");
const STORY_FORMAT = `story-mp3-${config.audio.storyBitrateKbps}k-22050-pace${config.audio.storyPace}`;
const REASONS: ChooseCropReason[] = ["need_crop", "not_understood", "not_understood_again", "not_yet", "help"];

function run(cmd: string, args: string[]): string {
  const r = spawnSync(cmd, args, { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`${cmd} failed: ${r.stderr?.slice(-500)}`);
  return r.stdout;
}

/** The story hash covers the voice, the format, the pause and every scene's text. */
export function storyHash(voiceId: string): string {
  return speechHash(`${voiceId}:${STORY_FORMAT}:pause${STORY_PAUSE_MS}`, STORY_SCENES.join("\n"));
}

async function buildStory(fixed: ReturnType<typeof container.fixedAudio>): Promise<FixedAudio["story"]> {
  if (spawnSync("ffmpeg", ["-version"]).status !== 0) {
    console.warn("ffmpeg not found on PATH: the story audio was not built (the story still plays, silently).");
    return null;
  }
  const dir = mkdtempSync(path.join(tmpdir(), "story-"));
  try {
    const files: string[] = [];
    const durations: number[] = [];
    for (const [i, text] of STORY_SCENES.entries()) {
      const wav = await fixed.storyTts.synthesize(text);
      const file = path.join(dir, `scene${i}.wav`);
      writeFileSync(file, wav.bytes);
      files.push(file);
      durations.push(Math.round(Number(run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).trim()) * 1000));
    }
    const pad = STORY_PAUSE_MS / 1000;
    const inputs = files.flatMap((f) => ["-i", f]);
    const padded = files.map((_, i) => `[${i}:a]aresample=22050,aformat=channel_layouts=mono${i < files.length - 1 ? `,apad=pad_dur=${pad}` : ""}[s${i}]`);
    const filter = `${padded.join(";")};${files.map((_, i) => `[s${i}]`).join("")}concat=n=${files.length}:v=0:a=1[out]`;
    const mp3 = path.join(dir, "story.mp3");
    run("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex", filter, "-map", "[out]", "-ac", "1", "-ar", "22050", "-c:a", "libmp3lame", "-b:a", `${config.audio.storyBitrateKbps}k`, "-map_metadata", "-1", "-id3v2_version", "0", "-write_xing", "1", mp3]);
    const bytes = new Uint8Array(readFileSync(mp3));

    const sceneStartsMs: number[] = [];
    let t = 0;
    for (const d of durations) {
      sceneStartsMs.push(t);
      t += d + STORY_PAUSE_MS;
    }
    const totalMs = t - STORY_PAUSE_MS;
    const hash = storyHash(fixed.voiceId);
    const url = await fixed.storyStore.put(`${hash}.mp3`, { bytes, mime: "audio/mpeg", extension: "mp3" });
    console.log(`story: ${(bytes.length / 1024).toFixed(1)} KB, ${(totalMs / 1000).toFixed(1)} s, scenes at ${sceneStartsMs.join(", ")} ms`);
    return { hash, url, bytes: bytes.length, sceneStartsMs, totalMs };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

async function main() {
  const fixed = container.fixedAudio();

  const phrases: FixedAudio["phrases"] = {};
  for (const id of Object.keys(PHRASES) as PhraseId[]) {
    const r = await fixed.speech.speak(PHRASES[id]);
    phrases[id] = { hash: speechHash(fixed.voiceId, PHRASES[id]), url: r.url };
    console.log(`${r.cached ? "cached" : "made  "} ${id}`);
  }

  const crops = await container.crops();
  const replies = [
    ...REASONS.map((reason) => renderChooseCrop(reason, crops).speech),
    ...crops.map((c) => renderPrice({ crop: { id: 0, slug: c.slug, nameHi: c.nameHi, unitDisplay: "kg" }, quote: null, today: "2000-01-01", staleAfterDays: 3 }).speech),
  ];
  for (const text of replies) {
    const r = await fixed.speech.speak(text);
    console.log(`${r.cached ? "cached" : "made  "} reply: ${text.slice(0, 40)}…`);
  }

  const story = await buildStory(fixed);

  const manifest: FixedAudio = { voiceId: fixed.voiceId, phrases, story };
  writeFileSync(
    OUT,
    `// Generated by \`pnpm tts:pregenerate\`. Do not edit by hand; re-run the script after changing\n` +
      `// src/ui/content/phrases.ts, src/ui/content/story.ts or the voice in src/composition/config.ts.\n` +
      `import type { FixedAudio } from "./fixedAudio";\n\n` +
      `export const FIXED_AUDIO: FixedAudio = ${JSON.stringify(manifest, null, 2)};\n`,
  );
  console.log(`wrote ${path.relative(process.cwd(), OUT)}`);
  process.exit(0);
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(import.meta.filename)) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? `${error.name}: ${error.message}` : error);
    process.exit(1);
  });
}
