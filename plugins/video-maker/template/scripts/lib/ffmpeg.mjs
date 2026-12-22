import {spawnSync} from 'node:child_process';

/**
 * Run a binary synchronously; throw with stderr on failure.
 * @param {string} bin
 * @param {string[]} args
 * @param {{cwd?: string}} [options]
 * @returns {string} stdout
 */
export function run(bin, args, options = {}) {
  const result = spawnSync(bin, args, {encoding: 'utf8', maxBuffer: 1024 * 1024 * 256, ...options});
  if (result.error) {
    throw new Error(`${bin} failed to start: ${result.error.message}`);
  }
  if (result.status !== 0) {
    throw new Error(`${bin} exited ${result.status}: ${(result.stderr || '').slice(-2000)}`);
  }
  return result.stdout;
}

/**
 * Parse `--key value` pairs. Numeric strings become numbers.
 * @param {string[]} argv
 * @param {Record<string, string | number>} defaults
 */
export function parseArgs(argv, defaults) {
  const pairs = argv
    .map((token, i) => (token.startsWith('--') ? [token.slice(2), argv[i + 1]] : null))
    .filter((pair) => pair !== null && pair[1] !== undefined);
  const parsed = Object.fromEntries(
    pairs.map(([key, value]) => [key, value !== '' && !Number.isNaN(Number(value)) ? Number(value) : value]),
  );
  return {...defaults, ...parsed};
}

/**
 * Basic video metadata via ffprobe.
 * @param {string} input
 */
export function probe(input) {
  const json = JSON.parse(
    run('ffprobe', ['-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', input]),
  );
  const video = json.streams.find((s) => s.codec_type === 'video');
  if (!video) {
    throw new Error(`No video stream in ${input}`);
  }
  const [num, den] = String(video.r_frame_rate).split('/').map(Number);
  return {
    width: video.width,
    height: video.height,
    fps: den ? num / den : num,
    duration: Number(json.format.duration),
    frames: Number(video.nb_frames) || null,
    codec: video.codec_name,
    pixFmt: video.pix_fmt,
    hasAudio: json.streams.some((s) => s.codec_type === 'audio'),
  };
}

/** ffmpeg drawtext filter showing the timestamp (top-left). */
export const TIMESTAMP = "drawtext=text='%{pts\\:hms}':x=4:y=4:fontsize=14:fontcolor=yellow:box=1:boxcolor=black@0.6";
