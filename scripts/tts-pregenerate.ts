/**
 * `pnpm tts:pregenerate` — speaks every fixed phrase ahead of time (docs/05 §6), so the first farmer
 * never waits for synthesis:
 * 1. The web app's prompts (src/ui/content/phrases.ts), through the same hash cache as live replies.
 * 2. The crop-choice replies (every reason) and the no-price reply for every crop, with the crop list
 *    from the database, so a live turn that says them finds them cached.
 * 3. The first-visit story (D40): every line spoken on its own (the farmer's lines in his own voice,
 *    D43) and trimmed of edge silence, joined with short pauses (longer between scenes), laid over a
 *    quiet background bed at least 15 dB below the voice (measured as integrated loudness), one MP3
 *    at a speech bitrate, uploaded to blob storage. Each line's start and end become the bubbles'
 *    cue times.
 * Writes src/ui/content/fixedAudio.generated.ts (commit it). Needs SARVAM_API_KEY,
 * BLOB_READ_WRITE_TOKEN and DATABASE_URL, and ffmpeg on the PATH for the story.
 * `--story-only` rebuilds only the story and keeps the phrases already listed: no database call.
 * The story also rewrites the landing page's loudness envelope (src/ui/landing/grain/storyEnvelope.generated.ts).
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
import type { FixedAudio, StoryCue } from "@/ui/content/fixedAudio";
import { FIXED_AUDIO } from "@/ui/content/fixedAudio.generated";
import { PHRASES, type PhraseId } from "@/ui/content/phrases";
import { STORY_BED_BELOW_DB, STORY_LINE_PAUSE_MS, STORY_LINES, STORY_MAX_MS, STORY_SCENE_PAUSE_MS } from "@/ui/content/story";

const OUT = path.resolve(import.meta.dirname, "../src/ui/content/fixedAudio.generated.ts");
const ENVELOPE_OUT = path.resolve(import.meta.dirname, "../src/ui/landing/grain/storyEnvelope.generated.ts");
const ENVELOPE_FPS = 25;
const STORY_FORMAT = `story-mp3-${config.audio.storyBitrateKbps}k-22050-pace${config.audio.storyPace}`;
/**
 * The bed: soft wind over the fields (brown noise, band-limited, with slow gusts) and a rare short
 * bird call, both synthesised here. A stand-in until a field recording from Samastipur is made.
 */
const BED = "bed-v1-wind-bird";
const REASONS: ChooseCropReason[] = ["need_crop", "not_understood", "not_understood_again", "not_yet", "help"];
const RATE = 22_050;
const TRIM = "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.04";

function run(cmd: string, args: string[]): { stdout: string; stderr: string } {
  const r = spawnSync(cmd, args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.status !== 0) throw new Error(`${cmd} failed: ${r.stderr?.slice(-500)}`);
  return { stdout: r.stdout, stderr: r.stderr };
}

const durationMs = (file: string) =>
  Math.round(Number(run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).stdout.trim()) * 1000);

/** Integrated loudness (EBU R128) of a file, in LUFS. */
function loudness(file: string): number {
  const { stderr } = run("ffmpeg", ["-nostats", "-i", file, "-af", "ebur128=framelog=quiet", "-f", "null", "-"]);
  const value = Number([...stderr.matchAll(/I:\s+(-?[\d.]+) LUFS/g)].at(-1)?.[1]);
  if (!Number.isFinite(value)) throw new Error(`no loudness reading for ${file}`);
  return value;
}

/**
 * The story hash covers both voices (the phone's and the farmer's, D43), the format, the pauses, the
 * bed and every line with its speaker.
 */
export function storyHash(voiceId: string): string {
  const shape = `${voiceId}:farmer=${config.audio.storyFarmerSpeaker}:${STORY_FORMAT}:pause${STORY_LINE_PAUSE_MS}/${STORY_SCENE_PAUSE_MS}:${BED}:-${STORY_BED_BELOW_DB}dB`;
  return speechHash(shape, STORY_LINES.map((l) => `${l.scene}|${l.who}|${l.spoken ?? l.text}`).join("\n"));
}

async function buildStory(fixed: ReturnType<typeof container.fixedAudio>): Promise<FixedAudio["story"]> {
  // Same lines, voices and format as the story already listed: keep it (and its cue times) as it is.
  if (FIXED_AUDIO.story && FIXED_AUDIO.story.hash === storyHash(fixed.voiceId)) {
    console.log("kept   story (unchanged)");
    return FIXED_AUDIO.story;
  }
  if (spawnSync("ffmpeg", ["-version"]).status !== 0) {
    console.warn("ffmpeg not found on PATH: the story audio was not built (the story still plays, silently).");
    return null;
  }
  const dir = mkdtempSync(path.join(tmpdir(), "story-"));
  try {
    // 1. Each line on its own, trimmed of the vendor's leading and trailing silence.
    const files: string[] = [];
    const durations: number[] = [];
    for (const [i, line] of STORY_LINES.entries()) {
      const raw = path.join(dir, `raw${i}.wav`);
      const tts = line.who === "farmer" ? fixed.storyFarmerTts : fixed.storyTts;
      writeFileSync(raw, (await tts.synthesize(line.spoken ?? line.text)).bytes);
      const trimmed = path.join(dir, `line${i}.wav`);
      run("ffmpeg", ["-v", "error", "-y", "-i", raw, "-af", `aresample=${RATE},aformat=channel_layouts=mono,${TRIM},areverse,${TRIM},areverse`, trimmed]);
      files.push(trimmed);
      durations.push(durationMs(trimmed));
    }

    // 2. The narration: lines joined with their pauses; each line's cue is where it starts.
    const pads = STORY_LINES.map((line, i) => {
      const next = STORY_LINES[i + 1];
      if (!next) return 0;
      return next.scene !== line.scene ? STORY_SCENE_PAUSE_MS : STORY_LINE_PAUSE_MS;
    });
    const lines: StoryCue[] = [];
    let t = 0;
    STORY_LINES.forEach((line, i) => {
      lines.push({ scene: line.scene, startMs: t, endMs: t + durations[i]! });
      t += durations[i]! + pads[i]!;
    });
    const totalMs = t;
    if (totalMs > STORY_MAX_MS) throw new Error(`the story runs ${totalMs} ms, over the ${STORY_MAX_MS} ms ceiling (docs/03)`);
    const voice = path.join(dir, "voice.wav");
    const padded = files.map((_, i) => `[${i}:a]${pads[i] ? `apad=pad_dur=${pads[i]! / 1000}` : "anull"}[s${i}]`);
    const concat = `${padded.join(";")};${files.map((_, i) => `[s${i}]`).join("")}concat=n=${files.length}:v=0:a=1[out]`;
    run("ffmpeg", ["-v", "error", "-y", ...files.flatMap((f) => ["-i", f]), "-filter_complex", concat, "-map", "[out]", "-ac", "1", "-ar", String(RATE), voice]);

    // 3. The bed, as long as the narration, with gentle fades, set STORY_BED_BELOW_DB under the voice.
    const seconds = (totalMs / 1000).toFixed(3);
    const fadeOut = Math.max(0, totalMs / 1000 - 1.5).toFixed(3);
    const bed = path.join(dir, "bed.wav");
    const wind = `anoisesrc=d=${seconds}:c=brown:r=${RATE}:a=0.6:s=7`;
    const bird = `aevalsrc=exprs=0.35*sin(2*PI*3300*t+40*sin(2*PI*12*t))*if(lt(mod(t\\,4.7)\\,0.18)\\,sin(PI*mod(t\\,4.7)/0.18)\\,0):s=${RATE}:d=${seconds}`;
    run("ffmpeg", [
      "-v", "error", "-y", "-f", "lavfi", "-i", wind, "-f", "lavfi", "-i", bird, "-filter_complex",
      `[0]highpass=f=90,lowpass=f=650,tremolo=f=0.15:d=0.45[w];[w][1]amix=inputs=2:normalize=0:weights=1 0.25,afade=t=in:d=1.2,afade=t=out:st=${fadeOut}:d=1.5[b]`,
      "-map", "[b]", "-ac", "1", "-ar", String(RATE), bed,
    ]);
    const voiceLufs = loudness(voice);
    const gainDb = voiceLufs - STORY_BED_BELOW_DB - loudness(bed);
    const quietBed = path.join(dir, "bed-quiet.wav");
    run("ffmpeg", ["-v", "error", "-y", "-i", bed, "-af", `volume=${gainDb.toFixed(2)}dB`, quietBed]);
    const bedBelowLu = Math.round((voiceLufs - loudness(quietBed)) * 10) / 10;
    if (bedBelowLu < 15) throw new Error(`the bed is only ${bedBelowLu} LU under the voice (docs/03: at least 15 dB)`);

    // 4. One file, voice over bed, so the two can never drift apart; MP3 at the speech bitrate.
    const mp3 = path.join(dir, "story.mp3");
    run("ffmpeg", [
      "-v", "error", "-y", "-i", voice, "-i", quietBed, "-filter_complex", "[0][1]amix=inputs=2:normalize=0:duration=first[m]", "-map", "[m]",
      "-ac", "1", "-ar", String(RATE), "-c:a", "libmp3lame", "-b:a", `${config.audio.storyBitrateKbps}k`, "-map_metadata", "-1", "-id3v2_version", "0", "-write_xing", "1", mp3,
    ]);
    const bytes = new Uint8Array(readFileSync(mp3));

    const sceneStartsMs = lines.filter((l, i) => i === 0 || lines[i - 1]!.scene !== l.scene).map((l) => l.startMs);
    const hash = storyHash(fixed.voiceId);
    writeEnvelope(mp3, path.join(dir, "envelope.raw"), hash);
    const url = await fixed.storyStore.put(`${hash}.mp3`, { bytes, mime: "audio/mpeg", extension: "mp3" });
    console.log(
      `story: ${(bytes.length / 1024).toFixed(1)} KB, ${(totalMs / 1000).toFixed(1)} s, scenes at ${sceneStartsMs.join(", ")} ms, ` +
        `bed ${bedBelowLu} LU under the voice (voice ${voiceLufs} LUFS)`,
    );
    return { hash, url, bytes: bytes.length, sceneStartsMs, lines, totalMs, bedBelowLu };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * The landing page's grain hops to the story's loudness while its mic plays (D44, D47): 25 values a
 * second, 0 to 1 (RMS of mono 8 kHz, scaled to the loudest moment, ^0.6 so quiet speech still moves
 * the grain). Written beside the audio on every rebuild, so the two always match by hash.
 */
function writeEnvelope(mp3: string, raw: string, storyHash: string) {
  const rate = 8000;
  run("ffmpeg", ["-v", "error", "-y", "-i", mp3, "-ac", "1", "-ar", String(rate), "-f", "s16le", raw]);
  const pcm = readFileSync(raw);
  const samples = new Int16Array(pcm.buffer, pcm.byteOffset, Math.floor(pcm.byteLength / 2));
  const step = rate / ENVELOPE_FPS;
  const rms: number[] = [];
  for (let at = 0; at < samples.length; at += step) {
    let sum = 0;
    const end = Math.min(samples.length, at + step);
    for (let i = at; i < end; i += 1) sum += (samples[i]! / 32768) ** 2;
    rms.push(Math.sqrt(sum / Math.max(1, end - at)));
  }
  const loudest = Math.max(...rms, 1e-9);
  const values = rms.map((v) => Math.round((v / loudest) ** 0.6 * 100) / 100);
  const source = [
    "// Generated by `pnpm tts:pregenerate` from the story audio (FIXED_AUDIO.story, hash below): its loudness,",
    `// ${ENVELOPE_FPS} values a second, 0 to 1 (RMS, mono 8 kHz, ^0.6). The landing page's grain hops to it while the`,
    "// story plays; if the hash stops matching, the page falls back to a steady level.",
    "export const STORY_ENVELOPE = {",
    `  storyHash: ${JSON.stringify(storyHash)},`,
    `  fps: ${ENVELOPE_FPS},`,
    `  values: [${values.join(",")}],`,
    "} as const;",
    "",
  ];
  writeFileSync(ENVELOPE_OUT, source.join("\n"));
  console.log(`wrote ${path.relative(process.cwd(), ENVELOPE_OUT)} (${values.length} values)`);
}

async function main() {
  const fixed = container.fixedAudio();
  const storyOnly = process.argv.includes("--story-only");

  let phrases: FixedAudio["phrases"] = { ...FIXED_AUDIO.phrases };
  if (!storyOnly) {
    phrases = {};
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
