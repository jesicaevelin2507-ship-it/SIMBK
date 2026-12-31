import { chromium } from 'playwright';
import { mkdir, access } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const out = path.join(root, 'docs', 'screenshots');
await mkdir(out, { recursive: true });
const candidates = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe'
];
let executablePath = process.env.BROWSER_PATH;
if (!executablePath) for (const p of candidates) { try { await access(p); executablePath=p; break; } catch {} }
const browser = await chromium.launch({ headless:true, ...(executablePath ? {executablePath} : {}) });
const page = await browser.newPage({ viewport:{width:1280,height:800}, deviceScaleFactor:1 });
const errors=[];
page.on('pageerror', e=>errors.push(e.message));
async function settle() { await page.mouse.move(1250,65); await page.waitForTimeout(250); }
try {
  await page.goto(process.env.APP_URL || 'http://127.0.0.1:5173', {waitUntil:'networkidle'});
  await page.getByRole('heading',{name:'Dashboard Layanan BK'}).waitFor();
  await page.screenshot({path:path.join(out,'02_dashboard.png')});
  for (const [button,heading,file] of [
    ['Data Master','Data Master','03_data_master.png'],
    ['Kasus Siswa','Kasus Siswa','04_kasus_siswa.png'],
    ['Jadwal & Sesi','Jadwal & Sesi','05_jadwal_sesi.png'],
    ['Laporan BK','Laporan Hasil BK','06_laporan.png']
  ]) {
    await page.getByRole('button',{name:button,exact:true}).click();
    await page.getByRole('heading',{name:heading,exact:true,level:1}).waitFor();
    await settle();
    await page.screenshot({path:path.join(out,file)});
  }
  await page.getByRole('button',{name:'Kasus Siswa',exact:true}).click();
  await page.getByRole('button',{name:'Tambah Data'}).click();
  await page.getByRole('button',{name:'Simpan Data'}).click();
  await page.getByText('Wajib diisi.').first().waitFor();
  await page.screenshot({path:path.join(out,'07_validasi_error.png')});
  await page.getByRole('button',{name:'Tutup',exact:true}).click();
  await page.getByRole('button',{name:'Data Master',exact:true}).click();
  await page.getByRole('button',{name:'Tambah Data'}).click();
  let dialog=page.getByRole('dialog');
  let inputs=dialog.locator('.form-grid').first().locator('input');
  await inputs.nth(0).fill('UI-'+Date.now());
  await inputs.nth(1).fill('Siswa UI Uji');
  await dialog.getByRole('button',{name:'Simpan Data'}).click();
  let row=page.getByRole('row').filter({hasText:'Siswa UI Uji'});
  await row.waitFor();
  await row.getByTitle('Ubah').click();
  dialog=page.getByRole('dialog');
  await dialog.locator('.form-grid').first().locator('input').nth(1).fill('Siswa UI Diperbarui');
  await dialog.getByRole('button',{name:'Simpan Data'}).click();
  row=page.getByRole('row').filter({hasText:'Siswa UI Diperbarui'});
  await row.waitFor();
  await row.getByTitle('Arsipkan').click();
  await page.locator('.dialog').getByRole('button',{name:'Arsipkan',exact:true}).click();
  await row.waitFor({state:'hidden'});
  console.log(JSON.stringify({screenshots:6,uiCrud:'passed',pageErrors:errors},null,2));
  if(errors.length) process.exitCode=1;
} finally { await browser.close(); }
