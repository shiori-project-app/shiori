import { describe, expect, it } from 'vitest';
import { audioCodecName, canPlayAudioCodec, unplayableAudioCodec } from '@/utils/audioCodecs';

const DOLBY_AND_DTS = ['ac-3', 'ec-3', 'dtsc', 'mlpa'];

const canPlayLikeElectron = (type) => (DOLBY_AND_DTS.some((codec) => type.includes(`"${codec}"`)) ? '' : 'probably');

describe('canPlayAudioCodec', () => {
  it.each(['aac', 'flac', 'opus', 'vorbis', 'mp3'])('plays %s', (codec) => {
    expect(canPlayAudioCodec(codec, canPlayLikeElectron)).toBe(true);
  });

  it.each(['ac3', 'eac3', 'dts', 'truehd'])('can’t play %s', (codec) => {
    expect(canPlayAudioCodec(codec, canPlayLikeElectron)).toBe(false);
  });

  it('assumes a codec it can’t check plays, rather than warn without cause', () => {
    expect(canPlayAudioCodec('unknown', () => '')).toBe(true);
  });

  it('follows the browser, so a build that gains Dolby support stops warning', () => {
    expect(canPlayAudioCodec('eac3', () => 'maybe')).toBe(true);
  });
});

describe('unplayableAudioCodec', () => {
  it('names the codec when no audio track can play', () => {
    expect(unplayableAudioCodec(['eac3'], canPlayLikeElectron)).toBe('eac3');
  });

  it('names the first track when every track is unplayable', () => {
    expect(unplayableAudioCodec(['dts', 'ac3'], canPlayLikeElectron)).toBe('dts');
  });

  it('is null when any track can play', () => {
    expect(unplayableAudioCodec(['eac3', 'aac'], canPlayLikeElectron)).toBeNull();
  });

  it('is null for a file without audio', () => {
    expect(unplayableAudioCodec([], canPlayLikeElectron)).toBeNull();
  });
});

describe('audioCodecName', () => {
  it('spells out Dolby and DTS formats', () => {
    expect(audioCodecName('eac3')).toBe('Dolby Digital Plus (E-AC-3)');
    expect(audioCodecName('dts')).toBe('DTS');
  });

  it('uses the short name for others', () => {
    expect(audioCodecName('opus')).toBe('OPUS');
  });
});
