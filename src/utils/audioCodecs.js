const PLAYBACK_CHECK_TYPES = {
  aac: 'audio/mp4; codecs="mp4a.40.2"',
  ac3: 'audio/mp4; codecs="ac-3"',
  eac3: 'audio/mp4; codecs="ec-3"',
  dts: 'audio/mp4; codecs="dtsc"',
  truehd: 'audio/mp4; codecs="mlpa"',
  flac: 'audio/mp4; codecs="flac"',
  opus: 'audio/webm; codecs="opus"',
  vorbis: 'audio/webm; codecs="vorbis"',
  mp3: 'audio/mpeg',
};

const CODEC_NAMES = {
  ac3: 'Dolby Digital (AC-3)',
  eac3: 'Dolby Digital Plus (E-AC-3)',
  dts: 'DTS',
  truehd: 'Dolby TrueHD',
};

const CANNOT_PLAY = '';

export const canPlayAudioCodec = (codec, canPlayType) => {
  const checkType = PLAYBACK_CHECK_TYPES[codec];

  return !checkType || canPlayType(checkType) !== CANNOT_PLAY;
};

export const unplayableAudioCodec = (codecs, canPlayType) =>
  codecs.some((codec) => canPlayAudioCodec(codec, canPlayType)) ? null : (codecs[0] ?? null);

export const audioCodecName = (codec) => CODEC_NAMES[codec] ?? codec.toUpperCase();
