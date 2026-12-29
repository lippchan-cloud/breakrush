// 打包纯静态单页。字体许可随页面发布，不包含源录音、测试或开发工具。
import {readFileSync,writeFileSync,mkdirSync,rmSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
const text=path=>readFileSync('public/'+path,'utf8')
const embed=(path,mime)=>'data:'+mime+';base64,'+readFileSync('public/assets/'+path).toString('base64')
const css=text('style.css').replace(/url\(assets\/([^)]*)\)/g,(_,file)=>'url('+embed(file,file.endsWith('woff2')?'font/woff2':'image/webp')+')')
let js=['roster','engine','fighter','sound','view','app'].map(name=>text('src/'+name+'.js').replace(/^import .*$/gm,'').replace(/^export /gm,'')).join('\n;\n')
const scenery=['twilight','moon','neon'].map(n=>embed(n+'.webp','image/webp'))
const art=Array.from({length:32},(_,i)=>embed('f'+i+'.webp','image/webp'))
js='const images='+JSON.stringify(art)+',scenery='+JSON.stringify(scenery)+';\n'+js
 .replace("'assets/f'+id+'.webp'","images[id]").replace("'assets/t'+id+'.webp'","images[id]")
 .replace("'assets/'+stages[sceneIndex]+'.webp'","scenery[sceneIndex]").replace('assets/rush.mp3',embed('rush.mp3','audio/mpeg'))
let html=text('index.html').replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+css+'</style>').replace('<script type="module" src="src/app.js"></script>',()=>'<script type="module">'+js+'</script>')
const licenses=['ma-shan-zheng','anton'].map(file=>text('assets/'+file+'-LICENSE.txt')).join('\n')
html=html.replace('</body>',()=>'<template id="licenses">'+licenses.replaceAll('&','&amp;').replaceAll('<','&lt;')+'</template></body>')
if(html.includes('assets/'))throw Error('unpacked asset')
mkdirSync('dist/breakrush',{recursive:true})
writeFileSync('dist/breakrush/index.html',html)
rmSync('dist/breakrush.zip',{force:true})
if(process.platform!=='win32')execFileSync('zip',['-q','breakrush.zip','breakrush/index.html'],{cwd:'dist'})
console.log('dist/breakrush/index.html',Buffer.byteLength(html),'bytes')
