import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readAudioCodecs } from '../../electron/audioCodecReader.js';
import { box, element, handlerBox, UNKNOWN_SIZE } from '../fixtures/containerBytes.js';

const MATROSKA_ID = {
  ebml: [0x1a, 0x45, 0xdf, 0xa3],
  segment: [0x18, 0x53, 0x80, 0x67],
  tracks: [0x16, 0x54, 0xae, 0x6b],
  cluster: [0x1f, 0x43, 0xb6, 0x75],
  trackEntry: [0xae],
  trackType: [0x83],
  codecId: [0x86],
};

const VIDEO_TRACK_TYPE = 1;
const AUDIO_TRACK_TYPE = 2;
const SUBTITLE_TRACK_TYPE = 0x11;

const matroskaTrack = (trackType, codecId) =>
  element(
    MATROSKA_ID.trackEntry,
    element(MATROSKA_ID.trackType, [trackType]),
    ...(codecId ? [element(MATROSKA_ID.codecId, Buffer.from(codecId, 'latin1'))] : []),
  );

const matroskaFile = (...tracks) =>
  Buffer.concat([
    element(MATROSKA_ID.ebml, Buffer.alloc(4)),
    Buffer.from(MATROSKA_ID.segment),
    UNKNOWN_SIZE,
    element(MATROSKA_ID.tracks, ...tracks),
    element(MATROSKA_ID.cluster, Buffer.alloc(32)),
  ]);

const sampleDescriptionBox = (sampleEntryType) => {
  const header = Buffer.alloc(8);

  header.writeUInt32BE(1, 4);

  return box('stsd', header, box(sampleEntryType, Buffer.alloc(28)));
};

const movieTrack = (handlerType, sampleEntryType) =>
  box(
    'trak',
    box('tkhd', Buffer.alloc(84)),
    box(
      'mdia',
      handlerBox(handlerType),
      box('minf', box('stbl', sampleDescriptionBox(sampleEntryType), box('stts', Buffer.alloc(8)))),
    ),
  );

const movieFile = (...tracks) =>
  Buffer.concat([box('ftyp', Buffer.from('isom')), box('moov', ...tracks), box('mdat', Buffer.alloc(32))]);

describe('readAudioCodecs', () => {
  let testFolder;

  const audioCodecsOf = (bytes) => {
    const filePath = path.join(testFolder, 'video.bin');

    fs.writeFileSync(filePath, bytes);

    return readAudioCodecs(filePath);
  };

  beforeEach(() => {
    testFolder = fs.mkdtempSync(path.join(os.tmpdir(), 'shiori-audio-codecs-'));
  });

  afterEach(() => {
    fs.rmSync(testFolder, { recursive: true, force: true });
  });

  describe('Matroska', () => {
    it('names each audio track’s codec and skips video and subtitle tracks', async () => {
      const file = matroskaFile(
        matroskaTrack(VIDEO_TRACK_TYPE, 'V_MPEG4/ISO/AVC'),
        matroskaTrack(AUDIO_TRACK_TYPE, 'A_EAC3'),
        matroskaTrack(AUDIO_TRACK_TYPE, 'A_AAC'),
        matroskaTrack(SUBTITLE_TRACK_TYPE, 'S_TEXT/ASS'),
      );

      expect(await audioCodecsOf(file)).toEqual(['eac3', 'aac']);
    });

    it.each([
      ['A_AC3', 'ac3'],
      ['A_AC3/BSID9', 'ac3'],
      ['A_DTS/MA', 'dts'],
      ['A_TRUEHD', 'truehd'],
      ['A_AAC/MPEG4/LC', 'aac'],
      ['A_FLAC', 'flac'],
      ['A_OPUS', 'opus'],
      ['A_VORBIS', 'vorbis'],
      ['A_MPEG/L3', 'mp3'],
      ['A_SOMETHING_NEW', 'unknown'],
    ])('reads %s as %s', async (codecId, codec) => {
      expect(await audioCodecsOf(matroskaFile(matroskaTrack(AUDIO_TRACK_TYPE, codecId)))).toEqual([codec]);
    });

    it('calls an audio track without a codec unknown', async () => {
      expect(await audioCodecsOf(matroskaFile(matroskaTrack(AUDIO_TRACK_TYPE)))).toEqual(['unknown']);
    });

    it('returns nothing for a file without audio', async () => {
      expect(await audioCodecsOf(matroskaFile(matroskaTrack(VIDEO_TRACK_TYPE, 'V_MPEG4/ISO/AVC')))).toEqual([]);
    });
  });

  describe('MP4 and MOV', () => {
    it('names each sound track’s codec and skips the video track', async () => {
      const file = movieFile(movieTrack('vide', 'avc1'), movieTrack('soun', 'ec-3'), movieTrack('soun', 'mp4a'));

      expect(await audioCodecsOf(file)).toEqual(['eac3', 'aac']);
    });

    it.each([
      ['ac-3', 'ac3'],
      ['dtsh', 'dts'],
      ['mlpa', 'truehd'],
      ['fLaC', 'flac'],
      ['Opus', 'opus'],
      ['.mp3', 'mp3'],
      ['enca', 'unknown'],
    ])('reads a %s sample entry as %s', async (sampleEntryType, codec) => {
      expect(await audioCodecsOf(movieFile(movieTrack('soun', sampleEntryType)))).toEqual([codec]);
    });

    it('calls a sound track without a sample description unknown', async () => {
      const trackWithoutDescription = box('trak', box('mdia', handlerBox('soun')));

      expect(await audioCodecsOf(movieFile(trackWithoutDescription))).toEqual(['unknown']);
    });
  });

  it.each([
    ['an empty file', Buffer.alloc(0)],
    ['text', Buffer.from('this is not a video at all, just some words in a file')],
    ['zeroes', Buffer.alloc(4096)],
  ])('returns nothing for %s', async (_name, bytes) => {
    expect(await audioCodecsOf(bytes)).toEqual([]);
  });
});
