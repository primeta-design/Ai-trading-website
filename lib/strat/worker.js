'use strict';
// Alohida oqim: uzun tarixda hamma strategiyalarni sinash (asosiy server sekinlashmasin)
const { parentPort } = require('worker_threads'), S = require('./index');
parentPort.on('message', m => { try { parentPort.postMessage({ id: m.id, ok: true, r: S.evaluate(m.B, m.o) }); } catch (e) { parentPort.postMessage({ id: m.id, ok: false, err: String((e && e.message) || e) }); } });
