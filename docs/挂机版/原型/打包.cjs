/* global __dirname, console, process */
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');

if (process.argv.length !== 3 || !/\.html$/i.test(process.argv[2])) {
  console.error('用法  node 打包.cjs "D:\\导出\\奇记.html"');
  process.exit(1);
}
const output = path.resolve(process.argv[2]);
if (fs.existsSync(output)) throw new Error('为保护源文件和已有导出，请改用新文件名 ' + output);

let html = read('index.html');
function embed(tag, content) {
  if (!html.includes(tag)) throw new Error('index.html 缺少 ' + tag);
  html = html.replace(tag, () => content);
}
for (const file of ['state.js', 'fx.js', 'app.js']) {
  const js = read(file).replace(/<\/script/gi, '<\\/script');
  embed('<script src="' + file + '"></script>', '<script>\n' + js + '\n</script>');
}

// 大图的 base64 可能超出 CSS 变量长度限制。在浏览器里解码一次，变量只保存短的 Blob URL。
const images = new Map();
const css = read('style.css').replace(/url\(\s*(['"]?)(?:\.\/)?assets\/([\w.-]+\.png)\1\s*\)/gi,
  (_, quote, name) => {
    if (!images.has(name)) images.set(name, '--offline-png-' + images.size);
    return 'var(' + images.get(name) + ')';
  });
if (css.includes('assets/')) throw new Error('style.css 中存在未打包的资源');

const loader = [
  '<script>',
  '(() => {',
  '  function image(key, data) {',
  '    const raw = atob(data);',
  '    const bytes = new Uint8Array(raw.length);',
  '    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);',
  '    const url = URL.createObjectURL(new Blob([bytes], { type: "image/png" }));',
  '    document.documentElement.style.setProperty(key, "url(" + url + ")");',
  '  }'
];
for (const [name, key] of images) {
  const data = fs.readFileSync(path.join(__dirname, 'assets', name), 'base64');
  loader.push('  image("' + key + '", "' + data + '");');
}
loader.push('  document.currentScript.remove();', '})();', '</script>');
embed('<link rel="stylesheet" href="style.css">', '<style>\n' + css + '\n</style>\n' + loader.join('\n'));

fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, html, { encoding: 'utf8', flag: 'wx' });
console.log('已导出 ' + output + '，内嵌 ' + images.size + ' 张 PNG。');
