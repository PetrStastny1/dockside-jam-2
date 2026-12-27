// Negative controls: the release certificate must catch reversal even if a
// planner lies about gear, and must not confuse a safe ramp with an open sea.
import assert from 'node:assert/strict';import fs from 'node:fs';
import {geometryCertificate,geometrySweep} from './geometry-proof.mjs';import {w,spec} from './geometry-masks.mjs';
const a=JSON.parse(fs.readFileSync('three-forward-atlas.json')),legacy=JSON.parse(fs.readFileSync('three-atlas.json')),k='w0/0/d00',q=a[k][0],bytes=()=>Buffer.from(q.data??legacy[k][q.ref].data,'base64');
const good=geometryCertificate(k,bytes().toString('base64'));assert.ok(good.valid);
let b=bytes();b.writeInt8(-1,13);assert.equal(geometryCertificate(k,b.toString('base64')).valid,false,'reverse gear');
b=bytes();const {from}=spec(k,0n);b.writeInt16BE(Math.round(from.x*2000),7);b.writeInt16BE(Math.round((from.z+.06)*2000),9);b.writeInt16BE(0,11);b.writeInt8(1,13);assert.equal(geometryCertificate(k,b.toString('base64')).valid,false,'false forward gear, actual backwards chassis');
const rigid=(p,ob=null,d=w.A)=>geometrySweep(p,p,ob,d);
assert.equal(rigid({x:w.A.x,z:w.EDGE-.2,yaw:0}),true);
assert.equal(rigid({x:w.A.x+.53,z:w.EDGE-.2,yaw:0}),false,'corner outside ramp');
assert.equal(rigid({x:w.A.x+.56,z:w.A.z+.55,yaw:0}),false,'deck edge');
assert.equal(rigid({x:w.A.x,z:w.A.z-.39,yaw:0}),false,'deck cabin bound');
const o={x:0,z:1,yaw:0};assert.equal(rigid({...o,x:.49},o),false,'parked body overlap');
assert.equal(rigid({...o,x:.52},o),true,'clear parked body');
console.log('Forward swept geometry negative controls passed.');
