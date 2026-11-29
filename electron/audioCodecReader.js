import { findChild, MATROSKA_IDS, trackTypeOf } from './ebml.js';
import { childBoxes, findBox, handlerTypeOf, readVideoTracks } from './videoContainer.js';

const MATROSKA_AUDIO_TRACK_TYPE = 2;

const MATROSKA_CODEC_PREFIXES = [
  ['A_AAC', 'aac'],
  ['A_AC3', 'ac3'],
  ['A_EAC3', 'eac3'],
  ['A_DTS', 'dts'],
  ['A_TRUEHD', 'truehd'],
  ['A_FLAC', 'flac'],
  ['A_OPUS', 'opus'],
  ['A_VORBIS', 'vorbis'],
  ['A_MPEG/L3', 'mp3'],
];

const MOVIE_SAMPLE_ENTRY_CODECS = {
  mp4a: 'aac',
  'ac-3': 'ac3',
  'ec-3': 'eac3',
  dtsc: 'dts',
  dtsh: 'dts',
  dtsl: 'dts',
  dtse: 'dts',
  dtsx: 'dts',
  mlpa: 'truehd',
  fLaC: 'flac',
  Opus: 'opus',
  '.mp3': 'mp3',
};

const SOUND_HANDLER = 'soun';
const SAMPLE_DESCRIPTION_HEADER_BYTES = 8;
const UNKNOWN_CODEC = 'unknown';

const matroskaCodecName = (codecId) =>
  MATROSKA_CODEC_PREFIXES.find(([prefix]) => codecId.startsWith(prefix))?.[1] ?? UNKNOWN_CODEC;

const matroskaAudioCodec = (track) => {
  if (trackTypeOf(track) !== MATROSKA_AUDIO_TRACK_TYPE) return null;

  return matroskaCodecName(findChild(track, MATROSKA_IDS.codecId)?.toString('latin1') ?? '');
};

const sampleDescriptionOf = (track) =>
  ['minf', 'stbl', 'stsd'].reduce(
    (parent, type) => parent && findBox(childBoxes(parent), type),
    findBox(track, 'mdia'),
  );

const movieAudioCodec = (track) => {
  if (handlerTypeOf(track) !== SOUND_HANDLER) return null;

  const sampleDescription = sampleDescriptionOf(track);

  const firstSampleEntry =
    sampleDescription && childBoxes(sampleDescription.subarray(SAMPLE_DESCRIPTION_HEADER_BYTES))[0];

  return MOVIE_SAMPLE_ENTRY_CODECS[firstSampleEntry?.type] ?? UNKNOWN_CODEC;
};

const AUDIO_CODEC_BY_CONTAINER = {
  matroska: matroskaAudioCodec,
  movie: movieAudioCodec,
};

export const readAudioCodecs = async (filePath) => {
  const { container, tracks } = await readVideoTracks(filePath);

  return tracks.map(AUDIO_CODEC_BY_CONTAINER[container]).filter(Boolean);
};
