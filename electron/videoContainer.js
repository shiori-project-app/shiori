import fs from 'node:fs';
import { childElements, MATROSKA_IDS, MAX_ELEMENT_HEADER_BYTES, MAX_TRACKS_BYTES, readElementHeader } from './ebml.js';

const MATROSKA_SIGNATURE = Buffer.from([0x1a, 0x45, 0xdf, 0xa3]);

const BOX_HEADER_BYTES = 8;
const LARGE_BOX_HEADER_BYTES = 16;
const BOX_REACHES_END_OF_FILE = 0;
const BOX_HAS_LARGE_SIZE = 1;
const HANDLER_TYPE_START = 8;
const HANDLER_TYPE_END = 12;

const MAX_MOVIE_BOX_BYTES = 64 * 1024 * 1024;
const MAX_TOP_LEVEL_ITEMS = 64;

const readBytesAt = async (handle, position, count) => {
  const bytes = Buffer.alloc(count);
  const { bytesRead } = await handle.read(bytes, 0, count, position);

  return bytes.subarray(0, bytesRead);
};

const readBodyWithinFile = (handle, start, declaredSize, fileSize) =>
  readBytesAt(handle, start, Math.min(declaredSize, fileSize - start));

const findMatroskaTracks = async (handle, position, fileSize, itemsLeft) => {
  if (itemsLeft === 0 || position >= fileSize) return null;

  const header = readElementHeader(await readBytesAt(handle, position, MAX_ELEMENT_HEADER_BYTES), 0);

  if (!header || header.id === MATROSKA_IDS.cluster) return null;

  const start = position + header.headerLength;

  if (header.id === MATROSKA_IDS.segment) return findMatroskaTracks(handle, start, fileSize, itemsLeft - 1);
  if (header.size === null) return null;

  if (header.id === MATROSKA_IDS.tracks) {
    return header.size <= MAX_TRACKS_BYTES ? readBodyWithinFile(handle, start, header.size, fileSize) : null;
  }

  return findMatroskaTracks(handle, start + header.size, fileSize, itemsLeft - 1);
};

const readMatroskaTracks = async (handle, fileSize) => {
  const tracks = await findMatroskaTracks(handle, 0, fileSize, MAX_TOP_LEVEL_ITEMS);

  if (!tracks) return [];

  return childElements(tracks)
    .filter(({ id }) => id === MATROSKA_IDS.trackEntry)
    .map(({ data }) => childElements(data));
};

const readBoxHeader = (bytes) => {
  if (bytes.length < BOX_HEADER_BYTES) return null;

  const compactSize = bytes.readUInt32BE(0);
  const type = bytes.toString('latin1', 4, BOX_HEADER_BYTES);

  if (compactSize === BOX_REACHES_END_OF_FILE) return { type, size: null, headerLength: BOX_HEADER_BYTES };

  if (compactSize !== BOX_HAS_LARGE_SIZE) {
    return compactSize >= BOX_HEADER_BYTES ? { type, size: compactSize, headerLength: BOX_HEADER_BYTES } : null;
  }

  if (bytes.length < LARGE_BOX_HEADER_BYTES) return null;

  const largeSize = Number(bytes.readBigUInt64BE(BOX_HEADER_BYTES));

  return largeSize >= LARGE_BOX_HEADER_BYTES ? { type, size: largeSize, headerLength: LARGE_BOX_HEADER_BYTES } : null;
};

export const childBoxes = (bytes) => {
  const children = [];
  let offset = 0;

  while (offset < bytes.length) {
    const header = readBoxHeader(bytes.subarray(offset));

    if (!header) break;

    const end = header.size === null ? bytes.length : offset + header.size;

    children.push({ type: header.type, data: bytes.subarray(offset + header.headerLength, end) });
    offset = end;
  }

  return children;
};

export const findBox = (boxes, type) => boxes.find((box) => box.type === type)?.data;

export const handlerTypeOf = (track) => {
  const media = findBox(track, 'mdia');
  const handler = media && findBox(childBoxes(media), 'hdlr');

  return handler?.toString('latin1', HANDLER_TYPE_START, HANDLER_TYPE_END);
};

const findMovieBox = async (handle, position, fileSize, itemsLeft) => {
  if (itemsLeft === 0 || position >= fileSize) return null;

  const header = readBoxHeader(await readBytesAt(handle, position, LARGE_BOX_HEADER_BYTES));

  if (!header) return null;

  const end = header.size === null ? fileSize : position + header.size;

  if (header.type !== 'moov') return findMovieBox(handle, end, fileSize, itemsLeft - 1);

  const bodySize = end - position - header.headerLength;

  return bodySize <= MAX_MOVIE_BOX_BYTES
    ? readBodyWithinFile(handle, position + header.headerLength, bodySize, fileSize)
    : null;
};

const readMovieTracks = async (handle, fileSize) => {
  const movie = await findMovieBox(handle, 0, fileSize, MAX_TOP_LEVEL_ITEMS);

  if (!movie) return [];

  return childBoxes(movie)
    .filter(({ type }) => type === 'trak')
    .map(({ data }) => childBoxes(data));
};

export const readVideoTracks = async (filePath) => {
  const handle = await fs.promises.open(filePath, 'r');

  try {
    const { size } = await handle.stat();
    const signature = await readBytesAt(handle, 0, MATROSKA_SIGNATURE.length);

    if (signature.equals(MATROSKA_SIGNATURE))
      return { container: 'matroska', tracks: await readMatroskaTracks(handle, size) };

    return { container: 'movie', tracks: await readMovieTracks(handle, size) };
  } finally {
    await handle.close();
  }
};
