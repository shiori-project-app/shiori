export const UNKNOWN_SIZE = Buffer.from([0x01, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff, 0xff]);

export const sizeField = (size) => {
  const bytes = Buffer.alloc(8);

  bytes.writeBigUInt64BE(BigInt(size));
  bytes[0] = 0x01;

  return bytes;
};

export const element = (id, ...contents) => {
  const body = Buffer.concat(contents.map((content) => Buffer.from(content)));

  return Buffer.concat([Buffer.from(id), sizeField(body.length), body]);
};

export const box = (type, ...contents) => {
  const body = Buffer.concat(contents);
  const header = Buffer.alloc(8);

  header.writeUInt32BE(body.length + 8);
  header.write(type, 4, 'latin1');

  return Buffer.concat([header, body]);
};

export const handlerBox = (handlerType) => {
  const body = Buffer.alloc(24);

  body.write(handlerType, 8, 'latin1');

  return box('hdlr', body);
};
