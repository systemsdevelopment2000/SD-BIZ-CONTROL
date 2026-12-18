import {readFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'
import './core.mjs'
const targets=Object.keys(JSON.parse(readFileSync('.sd-core/manifest.json')).files)
const paths=new Set(execFileSync('git',['ls-files','-z'],{encoding:'utf8'}).split('\0'))
const ignored=new Set(execFileSync('git',['check-ignore','-z','--stdin'],{input:targets.join('\0')+'\0',encoding:'utf8'}).split('\0'))
for(const path of targets)assert.ok(!paths.has(path)&&ignored.has(path),'Archivo compartido fuera del aislamiento: '+path)
console.log('El índice público excluye todos los archivos de SD-CORE')
