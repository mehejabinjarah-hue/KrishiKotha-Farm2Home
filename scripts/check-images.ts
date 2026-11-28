import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const PUBLIC_DIR = path.join(ROOT, 'public');

function extractImagePaths(filePath: string): string[] {
  const content = fs.readFileSync(filePath, 'utf8');
  const matches =
    content.match(/\/(?:src\/assets\/)?images\/[a-zA-Z0-9._/-]+\.(?:jpg|jpeg|png|webp|svg)/g) ??
    [];
  const urls = content.match(/https?:\/\/[^\s'"]+\.(?:jpg|jpeg|png|webp)/gi) ?? [];
  return Array.from(new Set([...matches, ...urls]));
}

async function main() {
  const sources = [
    path.join(ROOT, 'supabase', '03_seed.sql'),
    path.join(ROOT, 'src', 'demo', 'sampleData.ts'),
  ];

  const allPaths = new Set<string>();
  for (const src of sources) {
    if (!fs.existsSync(src)) {
      console.error(`Missing source file: ${src}`);
      process.exit(1);
    }
    for (const img of extractImagePaths(src)) {
      allPaths.add(img);
    }
  }

  let broken = 0;
  let localCount = 0;
  let remoteCount = 0;

  for (const img of Array.from(allPaths).sort()) {
    if (img.startsWith('http://') || img.startsWith('https://')) {
      remoteCount += 1;
      try {
        const res = await fetch(img, { method: 'HEAD' });
        const ct = res.headers.get('content-type') || '';
        if (!res.ok || !ct.startsWith('image/')) {
          console.error(`❌ Broken remote image (${res.status}, ${ct}): ${img}`);
          broken += 1;
        }
      } catch (err) {
        console.error(`❌ Unreachable remote image: ${img}`, err);
        broken += 1;
      }
    } else {
      localCount += 1;
      const diskPath = img.startsWith('/src/')
        ? path.join(ROOT, img.replace(/^\//, ''))
        : path.join(PUBLIC_DIR, img.replace(/^\//, ''));
      if (!fs.existsSync(diskPath)) {
        console.error(`❌ Missing local image: ${img}`);
        broken += 1;
      } else {
        const stat = fs.statSync(diskPath);
        if (stat.size < 250) {
          console.error(`❌ Suspiciously small image (${stat.size} bytes): ${img}`);
          broken += 1;
        }
      }
    }
  }

  console.log(
    `Checked ${allPaths.size} unique image paths (${localCount} local, ${remoteCount} remote).`
  );
  if (broken > 0) {
    console.error(`Found ${broken} broken/missing image(s).`);
    process.exit(1);
  }
  console.log('✅ All referenced local images exist and are valid.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
