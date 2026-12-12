import assert from 'node:assert/strict';
import {existsSync, readFileSync} from 'node:fs';
import test from 'node:test';
import {VERSION, ERA_COUNT, STAGE_ORDER, createProgress, getBlueprintRequirement} from '../src/campaign.mjs';
import {CITY_BY_ID, TYPES, eraText, typeText, stageLockText} from '../src/engine.mjs';
import {sceneryName} from '../src/scenery.mjs';

const root = new URL('../', import.meta.url);
const read = file => readFileSync(new URL(file, root), 'utf8');
const site = 'https://wanzhengyan.github.io/Ramparts-of-China/';
const pages = ['index.html', 'play.html'];

test('both entry points load the same release and every dependency from a project subdirectory', () => {
  for (const page of pages) {
    const html = read(page);
    assert.ok(html.includes('rel="canonical" href="'+site+(page==='index.html' ? '' : page)+'"'));
    const {imports} = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]);
    const entry = html.match(/<script type="module" src="([^"]+)"/)[1];
    assert.ok(entry.endsWith('?v='+VERSION));
    assert.ok(html.includes('stylesheet" href="./src/'+(page==='index.html'?'home':'style')+'.css?v='+VERSION+'"'));
    const seen = new Set([entry.split('?')[0]]);
    for (const module of seen) {
      for (const [,name] of read(module).matchAll(/from ['"]\.\/([^'"]+\.mjs)['"]/g)) {
        const key = './src/'+name;
        assert.equal(imports[key], key+'?v='+VERSION, page+' imports '+key);
        seen.add(key);
      }
    }
    for (const path of Object.keys(imports)) assert.ok(seen.has(path), 'unused mapping '+path);
    for (const [,path] of html.matchAll(/(?:src|href)="(\.\/[^"?#]+)[^"]*"/g)) {
      assert.ok(existsSync(new URL(path,root)),path);
    }
  }
  assert.ok(read('index.html').includes('data-version>v'+VERSION+'<'));
  assert.ok(read('CHANGELOG.md').includes('## v'+VERSION+' '));
});

test('browser tabs, phone shortcut and web manifest use correctly sized gatehouse PNGs', () => {
  const checkPng = (path,size) => {
    const data = readFileSync(new URL(path,root));
    assert.equal(data.toString('hex',0,8),'89504e470d0a1a0a');
    assert.deepEqual([data.readUInt32BE(16),data.readUInt32BE(20)],[size,size]);
  };
  for (const page of pages) {
    const html = read(page);
    for (const size of [16,32,180]) {
      const name = size===180 ? 'apple-touch-icon' : 'favicon-'+size;
      const file = './assets/'+name+'.png';
      assert.ok(html.includes('sizes="'+size+'x'+size+'" href="'+file+'?v='+VERSION+'"'));
      checkPng(file,size);
    }
    assert.ok(html.includes('rel="manifest" href="./site.webmanifest?v='+VERSION+'"'));
  }
  const manifest = JSON.parse(read('site.webmanifest'));
  assert.equal(manifest.start_url,'./');
  assert.deepEqual(manifest.icons.map(i=>i.sizes),['192x192','512x512']);
  for(const {src,sizes} of manifest.icons) checkPng(src,parseInt(sizes,10));
});

test('guide matches the live landscapes, names and requirements of all blueprints', () => {
  const guide = read('docs/gameplay.md');
  for(let i=0;i<ERA_COUNT;i++) {
    const {name,fort} = eraText(i);
    assert.ok(guide.includes(`| ${name} | ${fort} | ${sceneryName(i,'en')} |`),name);
  }
  for(const type of Object.keys(TYPES)) {
    const {cityId,era} = getBlueprintRequirement(type);
    const stage = cityId ? eraText(era).name+' · '+CITY_BY_ID[cityId].name.en : 'Starter';
    const line = guide.split('\n').find(row => row.startsWith('| '+stage+' | '));
    assert.ok(line?.split('|')[2].trim().split(' · ').includes(typeText(type).name), type);
  }
});

test('project documentation links to one official site and existing local files', () => {
  for (const file of ['README.md','COPYRIGHT.md','CHANGELOG.md','docs/gameplay.md','docs/balance.md']) {
    const body = read(file);
    for (const [,link] of body.matchAll(/\]\(([^)]+)\)/g)) {
      const url = new URL(link,new URL(file,root));
      if(url.protocol==='file:') assert.ok(existsSync(url),file+' links to '+url);
      else if(!['github.com','localhost'].includes(url.hostname)) assert.ok(link.startsWith(site),link);
    }
  }
});

test('campaign and game use the same bilingual city and era prerequisites', () => {
  const progress = createProgress();
  for (let i=0;i<STAGE_ORDER.length;i++) {
    const {cityId,era} = STAGE_ORDER[i];
    for (const lang of ['en','zh']) {
      const hint = stageLockText(progress,cityId,era,lang);
      if(i===0) assert.equal(hint,'');
      else {
        const previous = STAGE_ORDER[i-1];
        assert.ok(hint.includes(previous.era===era?CITY_BY_ID[previous.cityId].name[lang]:eraText(era-1,lang).name),hint);
      }
    }
  }
});
