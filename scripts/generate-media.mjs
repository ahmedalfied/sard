import fs from 'node:fs';
import path from 'node:path';

const outDir = path.resolve('public/media');
fs.mkdirSync(outDir, { recursive: true });

const sampleRate = 44100;

function writeWav(filename, duration, notes) {
  const frames = Math.floor(sampleRate * duration);
  const dataSize = frames * 2 * 2;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(2, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 4, 28);
  buffer.writeUInt16LE(4, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  const noteStep = duration / notes.length;
  for (let i = 0; i < frames; i++) {
    const t = i / sampleRate;
    const noteIndex = Math.min(notes.length - 1, Math.floor(t / noteStep));
    const localT = t - noteIndex * noteStep;
    const freq = notes[noteIndex];
    const attack = Math.min(1, localT / 1.8);
    const release = Math.min(1, (noteStep - localT) / 1.4);
    const envelope = Math.max(0, Math.min(attack, release));
    const pad =
      Math.sin(2 * Math.PI * freq * t) * 0.16 +
      Math.sin(2 * Math.PI * freq * 1.5 * t) * 0.045 +
      Math.sin(2 * Math.PI * freq * 0.5 * t) * 0.08;
    const shimmer = Math.sin(2 * Math.PI * (freq * 2.01) * t) * 0.016 * (0.5 + 0.5 * Math.sin(t * 0.9));
    const pulse = Math.sin(2 * Math.PI * 0.12 * t) * 0.012;
    const left = (pad + shimmer + pulse) * envelope;
    const right = (pad * 0.97 + shimmer * 0.85 + pulse) * envelope;
    buffer.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(left * 32767))), 44 + i * 4);
    buffer.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(right * 32767))), 44 + i * 4 + 2);
  }
  fs.writeFileSync(path.join(outDir, filename), buffer);
  console.log(`${filename}: ${(buffer.length / 1024 / 1024).toFixed(2)} MB`);
}

writeWav('midnight-drive.wav', 32, [110, 130.81, 146.83, 164.81, 130.81, 110, 98, 130.81]);
writeWav('soft-focus.wav', 28, [174.61, 196, 220, 246.94, 220, 196, 174.61, 146.83]);
writeWav('night-notes.wav', 22, [130.81, 155.56, 174.61, 196, 174.61, 155.56]);

function writePlaceholder(name, megabytes) {
  const size = Math.round(megabytes * 1024 * 1024);
  const fd = fs.openSync(path.join(outDir, name), 'w');
  fs.writeSync(fd, Buffer.from(`Sard demo asset: ${name}\nThis is a placeholder binary used to demonstrate downloads.\n`));
  fs.ftruncateSync(fd, size);
  fs.closeSync(fd);
  console.log(`${name}: ${megabytes} MB`);
}

writePlaceholder('sard-desktop-2.4.1.exe', 7.4);
writePlaceholder('sard-mobile-2.4.1.apk', 4.2);
writePlaceholder('project-archive.7z', 3.6);
writePlaceholder('press-photos.zip', 2.1);
