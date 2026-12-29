const fs=require('fs')
const notices=['three','cinzel','barlow'].map(n=>fs.readFileSync('licenses/'+n+'.txt','utf8')).join('\n')
let html=fs.readFileSync('index.html','utf8')
fs.writeFileSync('index.html',html+'\n<!--\n'+notices+'\n-->')
