const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

async function convertIcons() {
  const svg192 = fs.readFileSync('icons/icon-192.svg');
  const svg512 = fs.readFileSync('icons/icon-512.svg');

  await sharp(svg192)
    .resize(192, 192)
    .png()
    .toFile('icons/icon-192.png');
  
  await sharp(svg512)
    .resize(512, 512)
    .png()
    .toFile('icons/icon-512.png');

  console.log('✅ PNG icons created: icon-192.png, icon-512.png');
}

convertIcons().catch(console.error);