#!/usr/bin/env node
'use strict';
// Локальная утилита для доверенных рабочих каталогов. Хранилище поиска существует только во время вызова.
const fs = require('node:fs');
const path = require('node:path');
const usage = `Локальный поиск по одному проекту. Ничего не устанавливает.
  node project-search.cjs hits  КОРЕНЬ ПУТЬ "точный текст" [-i] [--all]
  node project-search.cjs notes КОРЕНЬ ФАЙЛ.md "начало слов" [--all]
  node project-search.cjs refs  КОРЕНЬ ФАЙЛ.ts ИМЯ [СТРОКА] [--ts путь/к/typescript.js]

Путь задавайте от корня проекта. Нужен только инструмент выбранного режима.
hits — буквальный поиск через rg с обычными исключениями. -i игнорирует регистр.
Для большой выдачи сузьте путь. --all показывает все координаты в той же области поиска.
notes — Node с node:sqlite и FTS5. Все начала слов должны встретиться в одной строке.
Видны до четырёх выдержек, включая первое и последнее совпадения. --all даёт полные строки.
Порядок строк не подтверждает актуальность. Сверяйте решения с исходником.
refs — tsconfig.json и установленный TypeScript доверенного проекта. Для другой рабочей копии
можно указать библиотеку той же версии из этого репозитория. Включены объявления и импорты.
Динамические связи и файлы за пределами поиска проверяйте отдельно.`;

function ensure(ok, message) {
  if (!ok) throw new Error(message);
}
function local(root, file) {
  const rel = path.relative(root, file);
  return rel && !path.isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + path.sep);
}
function selectedFile(root, input) {
  const full = fs.realpathSync(path.resolve(root, input));
  ensure(local(root, full) && fs.statSync(full).isFile(), 'Нужен файл внутри выбранного проекта.');
  return full;
}
function hits(root, input, literal, opts) {
  ensure(opts.every(s=>['-i','--all'].includes(s)),usage);
  ensure(!/[\r\n\x00]/.test(literal) && literal.trim(), 'Задайте непустой текст в одну строку.');
  const target = fs.realpathSync(path.resolve(root,input));
  ensure(target === root || local(root,target), 'Искать можно только внутри выбранного проекта.');
  const stat = fs.statSync(target);
  ensure(stat.isDirectory() || stat.isFile(),'Нужен каталог или файл.');
  // One pass. Do not return file content, even for very long lines. NUL separates path and position.
  const flags = ['--no-config','--no-follow','--color=never','--no-heading','--with-filename',
    '--null','-n','-o','--replace','','-F'];
  if (opts.includes('-i')) flags.push('-i');
  const result=require('node:child_process').spawnSync('rg',
    [...flags,'--',literal,'./'+path.relative(root,target)],{
      cwd:root,encoding:'utf8',maxBuffer:16*1024*1024,timeout:20000,windowsHide:true
    });
  if(result.error?.code==='ENOENT') throw new Error('rg недоступен. Используйте обычный поиск.');
  ensure(!result.error, 'Поиск прерван по ошибке или лимиту. Сузьте каталог или запрос.');
  ensure([0,1].includes(result.status) && !result.stderr.trim(),
    'Поиск неполный. Проверьте доступ к файлам. '+result.stderr.slice(0,240));
  if(result.status===1) return console.log('Совпадений в области поиска rg нет.');
  const files=new Map(), data=result.stdout;
  let pos=0, total=0;
  while(pos<data.length) {
    const sep=data.indexOf('\0',pos), end=data.indexOf('\n',sep+1);
    ensure(sep>=pos && end>sep && data[end-1]===':', 'Неверный формат вывода rg.');
    const name=data.slice(pos,sep).replace(/^\.\//,''), line=Number(data.slice(sep+1,end-1));
    ensure(!/[\u0000-\u001f\u007f-\u009f\ufffd]/.test(name) && Number.isSafeInteger(line) && line>0,
      'Не удалось однозначно прочитать путь или номер строки. Используйте обычный поиск.');
    if(!files.has(name)) files.set(name,new Set());
    const rows=files.get(name);
    if(!rows.has(line)) { rows.add(line); total++; }
    pos=end+1;
  }
  ensure(total>0,'Пустой ответ rg. Повторите поиск напрямую.');
  function ranges(rows) {
    let first,last;
    const chunks=[], emit=()=>chunks.push(first===last ? String(first) : first+'-'+last);
    for(const n of rows) {
      if(last===undefined) first=n;
      else if(n!==last+1) {emit();first=n;}
      last=n;
    }
    emit(); return chunks.join(',');
  }
  const pairs=[...files].sort(([a],[b])=>a<b?-1:a>b?1:0);
  const detail=pairs.map(([f,rows])=>f+' | '+ranges(rows)).join('\n');
  const counts=pairs.map(([f,rows])=>f+' | '+rows.size).join('\n');
  const head='rg · строк — '+total+' · файлов — '+files.size+'. ';
  if(opts.includes('--all') || detail.length<=3400)
    return console.log(head+'Номера строк по файлам.\n'+detail);
  const more=' Сузьте путь или добавьте --all для всех координат.';
  if(counts.length<=3400) return console.log(head+'Число строк по файлам.'+more+'\n'+counts);
  const dirs=new Map();
  for(const [file,rows] of pairs) {
    const folder=path.dirname(file);
    dirs.set(folder,(dirs.get(folder)||0)+rows.size);
  }
  const list=[...dirs].sort((a,b)=>b[1]-a[1]);
  let rows='', shown=0;
  for(const item of list) {
    const row='\n'+item.join(' | ');
    if(rows && rows.length+row.length>3400) break;
    rows+=row; shown++;
  }
  console.log(head+'Строки по каталогам без вложений ('+shown+' из '+list.length+').'+more+rows);
}

function notes(file, query, options) {
  ensure(/\.md$/i.test(file), 'Выберите один Markdown-файл.');
  ensure(!options.length || (options.length === 1 && options[0] === '--all'), usage);
  const words = [...new Set(query.normalize('NFC').match(/[\p{L}\p{N}]+/gu) || [])];
  ensure(words.length && words.length <= 20, 'Запрос должен содержать от 1 до 20 слов.');
  const expr = words.map(w => '"' + w + '"*').join(' AND ');
  const {DatabaseSync} = require('node:sqlite');
  const db = new DatabaseSync(':memory:');
  try {
    db.exec("PRAGMA temp_store=MEMORY; CREATE VIRTUAL TABLE notes USING fts5(line,tokenize='unicode61 remove_diacritics 0'); BEGIN;");
    const add = db.prepare('INSERT INTO notes(rowid,line) VALUES(?,?)');
    const lines = fs.readFileSync(file, 'utf8').normalize('NFC').split(/\r?\n/);
    lines.forEach((line, i) => { if (line.trim()) add.run(i + 1, line); });
    db.exec('COMMIT');
    const matches = db.prepare("SELECT rowid n,snippet(notes,0,'','','…',32) part FROM notes WHERE notes MATCH ? ORDER BY rank,rowid DESC").all(expr);
    if (!matches.length) return console.log('Совпадений в одной строке нет. Попробуйте более короткую основу слова.');
    const first = matches.reduce((a,b) => a.n < b.n ? a : b);
    const last = matches.reduce((a,b) => a.n > b.n ? a : b);
    const visible = options.length || matches.length <= 4 ? matches :
      [last, first, ...matches.filter(m => m !== first && m !== last).slice(0, 2)];
    console.log(`Совпавших строк — ${matches.length}. Показано — ${visible.length}.`);
    for (const hit of visible.sort((a,b) => b.n-a.n)) {
      const clean = s => s.replace(/[\u0000-\u001f\u007f-\u009f]/g,' ').trim();
      const line = clean(lines[hit.n-1]), part = clean(hit.part);
      // A distant search term can leave a decision at the start of its line out of the excerpt.
      const at = part.startsWith('…') && !line.startsWith('…') ?
        line.indexOf(part.slice(1).replace(/…$/, '')) : 0;
      const excerpt = at > 120 || at < 0 ? line.slice(0,120) + ' ' + part :
        at ? line.slice(0,at) + part.slice(1) : part;
      const text = options.length || line.length < 320 ? line :
        excerpt.length > 540 ? excerpt.slice(0,540)+'…' : excerpt;
      console.log(hit.n + ' | ' + text);
    }
  } finally { db.close(); }
}
function refs(root, file, name, args) {
  ensure(/\.[cm]?[jt]sx?$/i.test(file), 'Укажите файл исходного кода TypeScript или JavaScript.');
  const row = /^\d+$/.test(args[0] || '') ? Number(args.shift()) : undefined;
  ensure(!args.length || (args.length === 2 && args[0] === '--ts'), usage);
  const lib = args[1] ? path.resolve(args[1]) : path.join(root, 'node_modules/typescript/lib/typescript.js');
  ensure(path.basename(lib) === 'typescript.js' && fs.existsSync(lib), 'Не найден локальный TypeScript. Ничего не установлено. См. --help.');
  const config = selectedFile(root, 'tsconfig.json');
  const ts = require(lib);
  const cfg = ts.getParsedCommandLineOfConfigFile(config, {noEmit:true,plugins:[]}, {
    ...ts.sys, onUnRecoverableConfigFileDiagnostic(d) {throw new Error('Ошибка tsconfig.json TS' + d.code);}
  });
  ensure(cfg && !cfg.errors.length, 'Проверьте tsconfig.json. Коды ошибок: ' + (cfg?.errors || []).map(d=>d.code).join(', '));
  const cache = new Map();
  const service = ts.createLanguageService({
    ...ts.sys,
    getCurrentDirectory: () => root,
    getScriptFileNames: () => cfg.fileNames,
    getScriptVersion: () => '0',
    getCompilationSettings: () => cfg.options,
    getProjectReferences: () => cfg.projectReferences,
    getDefaultLibFileName: o => ts.getDefaultLibFilePath(o),
    useCaseSensitiveFileNames: () => ts.sys.useCaseSensitiveFileNames,
    getScriptSnapshot(f) {
      if (!cache.has(f)) {
        const s=ts.sys.readFile(f);
        cache.set(f,s===undefined ? undefined : ts.ScriptSnapshot.fromString(s));
      }
      return cache.get(f);
    }
  });
  try {
    const program = service.getProgram();
    const source = program?.getSourceFile(file);
    ensure(source,'Файл не входит в выбранный проект TypeScript.');
    const points = [];
    function walk(n) {
      if (ts.isIdentifier(n) && n.text === name) {
        const pos = n.getStart(source), line = source.getLineAndCharacterOfPosition(pos).line + 1;
        if (row !== undefined ? line === row : n.parent.name === n && !ts.isPropertyAccessExpression(n.parent))
          points.push({pos,line});
      }
      ts.forEachChild(n, walk);
    }
    walk(source);
    ensure(points.length, 'Идентификатор не найден. Укажите точное имя и строку.');
    ensure(points.length === 1, 'Неоднозначно. Уточните место по строке. Найдено: '+points.map(p=>p.line).join(', '));
    const groups = service.findReferences(file, points[0].pos) || [];
    const hits = new Map();
    let outside = 0;
    for (const group of groups) for (const ref of group.references) {
      if (!local(root,ref.fileName) || ref.fileName.includes('/node_modules/')) { outside++; continue; }
      const doc = program.getSourceFile(ref.fileName);
      ensure(doc,'Для части ссылок не удалось получить координаты.');
      const p = doc.getLineAndCharacterOfPosition(ref.textSpan.start);
      const rel = path.relative(root,ref.fileName);
      if (!hits.has(rel)) hits.set(rel,new Set());
      hits.get(rel).add((p.line+1)+':'+(p.character+1));
    }
    ensure(hits.size, 'Статические ссылки не найдены. Проверьте конфигурацию и импорты.');
    const count = [...hits.values()].reduce((a,v)=>a+v.size,0);
    console.log(`TypeScript ${ts.version}. Позиций: ${count}. Файлов: ${hits.size}. Внешних ссылок пропущено: ${outside}.`);
    for (const key of [...hits.keys()].sort()) console.log(key+' | '+[...hits.get(key)].sort((a,b)=>parseInt(a)-parseInt(b)).join(' '));
  } finally {service.dispose();}
}
try {
  const [mode,dir,input,query,...opts] = process.argv.slice(2);
  if (!mode || ['--help','-h'].includes(mode)) console.log(usage);
  else {
    ensure(dir && input && query && ['hits','notes','refs'].includes(mode),usage);
    const root = fs.realpathSync(dir);
    if (mode === 'hits') hits(root,input,query,opts);
    else if (mode === 'notes') notes(selectedFile(root,input),query,opts);
    else refs(root,selectedFile(root,input),query,opts);
  }
} catch (e) {console.error('Ошибка. ' + e.message);process.exitCode = 1;}
