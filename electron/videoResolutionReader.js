import { childElements, findChild, readUnsigned, trackTypeOf } from './ebml.js';
import { findBox, handlerTypeOf, readVideoTracks } from './videoContainer.js';

const MATROSKA_VIDEO_IDS = {
  video: 0xe0,
  pixelWidth: 0xb0,
  pixelHeight: 0xba,
  displayWidth: 0x54b0,
  displayHeight: 0x54ba,
  displayUnit: 0x54b2,
};

const MATROSKA_VIDEO_TRACK_TYPE = 1;
const MATROSKA_DISPLAY_UNIT_PIXELS = 0;
const MATROSKA_DISPLAY_UNIT_ASPECT_RATIO = 3;

const VIDEO_HANDLER = 'vide';
const TRACK_HEADER_VERSION_WITH_LONG_TIMES = 1;
const TRACK_FLAGS_LAST_BYTE = 3;
const TRACK_ENABLED_FLAG = 1;
const TRACK_WIDTH_OFFSET = 76;
const TRACK_WIDTH_OFFSET_WITH_LONG_TIMES = 88;
const TRACK_HEIGHT_DISTANCE = 4;
const TRACK_SIZE_FIELDS_BYTES = 8;

const areaOf = ({ width, height }) => width * height;

const largestResolution = (resolutions) =>
  resolutions
    .filter((resolution) => resolution && areaOf(resolution) > 0)
    .reduce((largest, resolution) => (!largest || areaOf(resolution) > areaOf(largest) ? resolution : largest), null);

const matroskaTrackResolution = (track) => {
  const video = findChild(track, MATROSKA_VIDEO_IDS.video);

  if (!video || trackTypeOf(track) !== MATROSKA_VIDEO_TRACK_TYPE) return null;

  const videoFields = childElements(video);
  const readField = (id) => readUnsigned(findChild(videoFields, id) ?? []);

  const storedSize = {
    width: readField(MATROSKA_VIDEO_IDS.pixelWidth),
    height: readField(MATROSKA_VIDEO_IDS.pixelHeight),
  };

  const displaySize = {
    width: readField(MATROSKA_VIDEO_IDS.displayWidth),
    height: readField(MATROSKA_VIDEO_IDS.displayHeight),
  };

  if (areaOf(displaySize) === 0) return storedSize;

  const sizeByDisplayUnit = {
    [MATROSKA_DISPLAY_UNIT_PIXELS]: () => displaySize,

    [MATROSKA_DISPLAY_UNIT_ASPECT_RATIO]: () => ({
      width: Math.round((storedSize.height * displaySize.width) / displaySize.height),
      height: storedSize.height,
    }),
  };

  return sizeByDisplayUnit[readField(MATROSKA_VIDEO_IDS.displayUnit)]?.() ?? storedSize;
};

const matroskaResolution = (tracks) => largestResolution(tracks.map(matroskaTrackResolution));

const trackHeaderResolution = (trackHeader) => {
  const widthOffset =
    trackHeader[0] === TRACK_HEADER_VERSION_WITH_LONG_TIMES ? TRACK_WIDTH_OFFSET_WITH_LONG_TIMES : TRACK_WIDTH_OFFSET;

  if (trackHeader.length < widthOffset + TRACK_SIZE_FIELDS_BYTES) return null;

  return {
    width: trackHeader.readUInt16BE(widthOffset),
    height: trackHeader.readUInt16BE(widthOffset + TRACK_HEIGHT_DISTANCE),
    isEnabled: Boolean(trackHeader[TRACK_FLAGS_LAST_BYTE] & TRACK_ENABLED_FLAG),
  };
};

const movieTrackResolution = (track) => {
  const trackHeader = findBox(track, 'tkhd');

  return trackHeader && handlerTypeOf(track) === VIDEO_HANDLER ? trackHeaderResolution(trackHeader) : null;
};

const movieResolution = (tracks) => {
  const resolutions = tracks.map(movieTrackResolution).filter(Boolean);

  const largestTrack =
    largestResolution(resolutions.filter(({ isEnabled }) => isEnabled)) ?? largestResolution(resolutions);

  return largestTrack && { width: largestTrack.width, height: largestTrack.height };
};

const RESOLUTION_BY_CONTAINER = {
  matroska: matroskaResolution,
  movie: movieResolution,
};

export const readVideoResolution = async (filePath) => {
  const { container, tracks } = await readVideoTracks(filePath);

  return RESOLUTION_BY_CONTAINER[container](tracks);
};
