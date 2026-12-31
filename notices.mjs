import {cpSync,appendFileSync,readFileSync} from 'node:fs'
const notices=['inter','source-serif-4','lucide'].map(id=>readFileSync('licenses/'+id+'.txt','utf8')).join('\n\n')
appendFileSync('dist/index.html','\n<!-- Third-party notices\n'+notices.replaceAll('-->', '-- >')+'\n-->\n')

cpSync("docs/ai","dist/ai",{recursive:true})
