/**
 * Request building for ElevenLabs Music (POST /v1/music). Self-contained for Node type stripping.
 */

export const MUSIC_MODEL = 'music_v2_5';
const MIN_SECONDS = 3;
const MAX_SECONDS = 600;

export interface MusicRequest {
  prompt: string;
  /** Track length in seconds (3–600). */
  seconds?: number;
  /** Backsound under narration must have no vocals: default true. */
  instrumental?: boolean;
  model?: string;
}
// Note: the API rejects `seed` together with `prompt` (seed only works with composition_plan), so it is not exposed.

export interface MusicPreset {
  id: string;
  prompt: string;
  use: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** JSON body for /v1/music. Validates length and prompt. */
export function musicRequestBody(request: MusicRequest): Record<string, unknown> {
  const prompt = request.prompt.trim();
  if (prompt === '') {
    throw new Error('Music prompt is empty');
  }
  if (request.seconds !== undefined && (!Number.isFinite(request.seconds) || request.seconds < MIN_SECONDS || request.seconds > MAX_SECONDS)) {
    throw new Error(`Music length must be between ${MIN_SECONDS} and ${MAX_SECONDS} seconds (got ${request.seconds})`);
  }
  return {
    prompt,
    model_id: request.model ?? MUSIC_MODEL,
    force_instrumental: request.instrumental ?? true,
    ...(request.seconds !== undefined ? {music_length_ms: Math.round(request.seconds * 1000)} : {}),
  };
}

/** Validate src/audio/music-prompts.json: `[{id, prompt, use}]`. */
export function parseMusicPresets(input: unknown): MusicPreset[] {
  if (!Array.isArray(input) || input.length === 0) {
    throw new Error('Music presets must be a non-empty array of {id, prompt, use}');
  }
  return input.map((item: unknown, i): MusicPreset => {
    if (!isRecord(item) || typeof item.id !== 'string' || typeof item.prompt !== 'string' || typeof item.use !== 'string') {
      throw new Error(`Preset ${i}: needs string "id", "prompt" and "use"`);
    }
    if (!/^[a-zA-Z0-9_-]+$/.test(item.id) || item.prompt.trim() === '') {
      throw new Error(`Preset ${i}: invalid id or empty prompt`);
    }
    return {id: item.id, prompt: item.prompt.trim(), use: item.use};
  });
}
