// Background music: the list of tracks and the document's choice. The music
// itself is composed in code with Web Audio (src/interactive/music.js): no
// audio files, no recordings, nothing to license. Off by default.
import { clamp, toNumber } from "../svg/utils.js";

/** The tracks, in the order the editor lists them. `bpm` is the tempo. */
export const musicTracks = [
  { id: "slow", bpm: 66, meaning: "Slow and calm: warm pads, a soft bass and a few bells", usage: "Guides, wellbeing, long presentations, reflective messages." },
  { id: "retro", bpm: 140, meaning: "8-bit: square-wave arpeggios and a chiptune melody, like an old console", usage: "Games, nostalgia, playful technical posts." },
  { id: "cheerful", bpm: 118, meaning: "Cheerful: bouncy bass, offbeat plucks, claps and a glockenspiel", usage: "Celebrations, launches, good news, social posts." },
  { id: "sad", bpm: 68, meaning: "Sad: slow minor piano arpeggios over a quiet string pad", usage: "Farewells, remembrance, sensitive announcements." },
  { id: "tutorial", bpm: 96, meaning: "Tutorial: light electric piano and a soft beat that stays in the background", usage: "How-tos, onboarding, step-by-step guides, product demos." },
  { id: "news", bpm: 112, meaning: "News: urgent pulsing strings, timpani hits and brass stabs", usage: "Announcements, bulletins, incidents and updates." },
  { id: "piano", bpm: 80, meaning: "Piano: a solo piano with a broken-chord accompaniment and a simple melody", usage: "Institutional messages, stories, emotional moments." },
  { id: "electronic", bpm: 112, meaning: "Electronic: a pumping synth pad, an arpeggio and a steady beat", usage: "Technology, innovation, data, product videos." },
  { id: "techno", bpm: 128, meaning: "Techno: four-on-the-floor kick, open hats and a squelchy synth line", usage: "Energetic reels, events, countdowns, fast montages." },
];
export const musicIds = musicTracks.map((track) => track.id);
export const DEFAULT_MUSIC_VOLUME = 0.4;

/**
 * The document's background music as `{ track, volume }`, or null when it has
 * none. `"music": "piano"` or `"music": { "track": "piano", "volume": 0.4 }`
 * turns it on; `"enabled": false` keeps the choice but mutes it.
 */
export function musicOptions(spec) {
  const settings = musicSettings(spec);
  const value = spec && spec.music;
  if (!settings || (value && typeof value === "object" && value.enabled === false)) return null;
  return settings;
}

/** The document's track and volume, whether its music is on or off; null without a track. */
export function musicSettings(spec) {
  const value = spec && spec.music;
  const object = value && typeof value === "object" && !Array.isArray(value) ? value : { track: value };
  if (!musicIds.includes(object.track)) return null;
  return { track: object.track, volume: clamp(toNumber(object.volume, DEFAULT_MUSIC_VOLUME), 0, 1) };
}
