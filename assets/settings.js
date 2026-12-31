/* SOZLAMA sahifasi: balans va risk, xabarlar (Telegram va shu qurilma), til, hisob (parol, ikki bosqichli himoya, foydalanuvchilar). Hammasi serverda saqlanadi (RPC «prefs»), faqat ovoz va bildirishnoma — shu qurilmada. */
(() => {
 'use strict';
 const A = window.APP, { S, T, $, esc, put, txt, LS, rpc, errT, dhm, dur, lot } = A; let tg = null, us = null, a2 = '', ask = null, pt = 0;
 const say = (e, m, bad) => { e.textContent = m; e.classList.toggle('bad', !!bad); };
 async function save(o, el) { try { S.cfg = (await rpc('prefs', o)).cfg; render(); if (el) say(el, T('Saqlandi.')); } catch (e) { render(); if (el) say(el, errT(e), 1); } }

 function render() {
  const c = S.cfg, me = S.me; if (!me) return; const on = document.activeElement;
  if (on !== $('bal')) $('bal').value = c.bal || ''; $('acct').value = c.acct; for (const b of $('risk').children) b.setAttribute('aria-pressed', String(+b.dataset.r === c.risk));
  const l = lot(3600, 3590); if (l && !$('bals').textContent) say($('bals'), T('Masalan, SL 100 pips boʻlsa: {0} lot, xavf {1}%.', l.l.toFixed(2), l.pc >= 10 ? Math.round(l.pc) : +l.pc.toFixed(1)));
  for (const k of ['dt', 'sk', 'ai', 'zn']) $('c-' + k).checked = !!c[k]; $('c-snd').checked = S.snd; $('c-ntf').checked = S.ntf && 'Notification' in window && Notification.permission === 'granted';
  if (tg) { txt($('tgs'), !tg.on ? T('Serverda Telegram bot ulanmagan.') : tg.err ? T('Telegram bot hozir ishlamayapti.') : tg.n ? T('Telegram ulangan: @{0}', tg.bot) : T('Telegram ulanmagan. Tugmani bosing va ochilgan botda «Start» ni bosing.')); $('tgl').hidden = !tg.on || tg.n > 0; $('tgu').hidden = !tg.n; } for (const k of ['dt', 'sk', 'ai', 'zn']) $('c-' + k).closest('.chk').classList.toggle('off', !!tg && !tg.n);
  for (const b of $('lang').children) b.setAttribute('aria-pressed', String(b.dataset.l === I18N.lang));
  txt($('sys'), S.d ? T('Versiya {0} · narx: {1}', A.V, S.d.src || '—') + (S.d.hb == null ? '' : ' · ' + T('robot {0} oldin tekshirdi', dur(S.d.hb))) : T('Versiya {0}', A.V));
  txt($('who'), me.email); txt($('role'), me.role === 'owner' ? T('sayt egasi') : T('foydalanuvchi')); if (!$('out').dataset.ok) txt($('out'), T('Chiqish'));
  $('pwe').value = me.email; txt($('a2s'), a2 === 'on' ? T('Kalitni Authenticator ilovasiga qoʻshing va ilova koʻrsatgan 6 xonali kodni kiriting.') : a2 === 'off' ? T('Oʻchirish uchun ilovadagi kodni kiriting.') : me.totp ? T('Yoqilgan: kirishda ilovadagi kod ham soʻraladi.') : T('Oʻchiq. Yoqilsa, parolni bilgan odam ham kodsiz kira olmaydi.'));
  $('a2f').hidden = !a2; $('a2k').hidden = a2 !== 'on'; txt($('a2b'), a2 ? T('Bekor qilish') : me.totp ? T('Oʻchirish') : T('Yoqish')); $('d-us').hidden = me.role !== 'owner';
  if (us) put($('ulist'), us.map(u => `<li><span><b>${esc(u.email)}</b><small>${u.role === 'owner' ? T('sayt egasi') : u.seen ? T('oxirgi kirish {0}', dhm(u.seen)) : T('hali kirmagan')}</small></span>${u.role === 'owner' ? '' : `<button type="button" class="q dg" data-rm="${esc(u.email)}">${T('Olib tashlash')}</button>`}</li>`).join(''));
 }
 async function status() { try { tg = await rpc('tg_status'); } catch (e) { } render(); }
 async function users() { if (!S.me || S.me.role !== 'owner') return; try { us = (await rpc('users')).users; render(); } catch (e) { say($('ums'), errT(e), 1); } }
 A.VIEW.set = { open: f => { if (f) { say($('bals'), ''); say($('apm'), ''); say($('ums'), ''); say($('ntfs'), ''); } status(); if ($('d-us').open) users(); }, render, close: () => { a2 = ''; clearInterval(pt); pt = 0; } };

 // balans va risk
 $('bal').addEventListener('change', () => { const v = +$('bal').value; if (!(v > 0)) return say($('bals'), T('Balansni kiriting.'), 1); save({ bal: v }, $('bals')); });
 $('acct').addEventListener('change', () => save({ acct: $('acct').value }, $('bals')));
 $('risk').addEventListener('click', e => { const b = e.target.closest('[data-r]'); if (b) save({ risk: +b.dataset.r }, $('bals')); });
 // xabarlar
 for (const k of ['dt', 'sk', 'ai', 'zn']) $('c-' + k).addEventListener('change', e => save({ [k]: e.target.checked }));
 $('tgl').addEventListener('click', async () => { const w = window.open('', '_blank'); try { const r = await rpc('tg_link'); if (w) { w.opener = null; w.location = r.link; } else location.href = r.link; clearInterval(pt); let n = 0; pt = setInterval(async () => { await status(); if ((tg && tg.n) || ++n > 40) { clearInterval(pt); pt = 0; } }, 3e3); } catch (e) { if (w) w.close(); $('tgs')._x = null; say($('tgs'), errT(e), 1); } });
 const twice = (b, t, f) => { if (b.dataset.ok) { delete b.dataset.ok; clearTimeout(b._t); return f(); } b.dataset.ok = 1; const o = b.textContent; b._x = null; b.textContent = t; b._t = setTimeout(() => { delete b.dataset.ok; b.textContent = o; }, 4e3); };
 $('tgu').addEventListener('click', e => twice(e.currentTarget, T('Rostdan uzilsinmi?'), async () => { try { await rpc('tg_unlink'); } catch (x) { } $('tgu').textContent = T('Uzish'); status(); }));
 $('c-snd').addEventListener('change', e => { S.snd = e.target.checked; LS.set('snd', S.snd); A.beep(); });
 $('c-ntf').addEventListener('change', async e => { const v = e.target.checked; S.ntf = false; if (v) { if (!('Notification' in window)) say($('ntfs'), T('Bu brauzer bildirishnomani qoʻllamaydi.'), 1); else { let p = Notification.permission; if (p === 'default') p = await Notification.requestPermission(); if (p === 'granted') { S.ntf = true; say($('ntfs'), ''); } else say($('ntfs'), T('Brauzer sozlamasida bildirishnoma bloklangan.'), 1); } } LS.set('ntf', S.ntf); render(); });
 // til va oʻrnatish
 $('lang').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (!b || !I18N.set(b.dataset.l)) return; for (const x of document.querySelectorAll('#bals,#apm,#ums,#ntfs')) x.textContent = ''; A.render(); save({ lang: b.dataset.l }); });
 addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; $('inst').hidden = false; }); $('inst').addEventListener('click', async () => { if (!ask) return; ask.prompt(); try { await ask.userChoice; } catch (e) { } ask = null; $('inst').hidden = true; });
 // hisob
 $('out').addEventListener('click', e => twice(e.currentTarget, T('Rostdan chiqasizmi?'), async () => { try { await rpc('logout'); } catch (x) { } location.replace(location.pathname); }));
 $('pwf').addEventListener('submit', async e => { e.preventDefault(); if ($('apn').value.length < 8) return say($('apm'), T(A.ERR.weak), 1); try { await rpc('passwd', { old: $('apo').value, password: $('apn').value }); $('apo').value = $('apn').value = ''; say($('apm'), T('Parol oʻzgartirildi. Boshqa qurilmalar qayta kirishi kerak.')); } catch (x) { say($('apm'), x && x.err === 'creds' ? T('Hozirgi parol notoʻgʻri.') : errT(x), 1); } });
 $('a2b').addEventListener('click', async () => {
  $('a2r').hidden = true; if (a2) { a2 = ''; return render(); } $('a2c').value = ''; if (S.me.totp) { a2 = 'off'; render(); return $('a2c').focus(); }
  try { const r = await rpc('totp_init'); $('a2k').innerHTML = `<b class="n">${esc(r.secret.replace(/(.{4})/g, '$1 ').trim())}</b> <a class="btn" href="${esc(r.uri)}">${T('Ilovada ochish')}</a>`; a2 = 'on'; render(); $('a2c').focus(); } catch (e) { $('a2s')._x = null; say($('a2s'), errT(e), 1); }
 });
 $('a2f').addEventListener('submit', async e => { e.preventDefault(); try { const r = await rpc(a2 === 'off' ? 'totp_off' : 'totp_on', { code: $('a2c').value.trim() }); S.me.totp = !!r.totp; a2 = ''; if (r.codes) { $('a2r').hidden = false; $('a2r').textContent = T('Tiklash kodlari — faqat hozir koʻrinadi, yozib qoʻying (telefon yoʻqolsa, shular bilan kirasiz):') + '\n' + r.codes.join('   '); } $('a2s').classList.remove('bad'); render(); } catch (x) { $('a2s')._x = null; say($('a2s'), errT(x), 1); } });
 $('d-us').addEventListener('toggle', () => { if ($('d-us').open) users(); });
 $('uf').addEventListener('submit', async e => { e.preventDefault(); const v = $('uinv').value.trim().toLowerCase(); try { const r = await rpc('invite', { email: v }); $('uinv').value = ''; $('ums').classList.remove('bad'); $('ums').innerHTML = `${T('{0} uchun havola (7 kun). Shu odamga yuboring:', esc(v))} <input readonly class="lnk" value="${esc(r.link)}">`; $('ums').querySelector('input').addEventListener('focus', x => x.target.select()); users(); } catch (x) { say($('ums'), errT(x), 1); } });
 $('ulist').addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (b) twice(b, T('Rostdanmi?'), async () => { try { await rpc('remove', { email: b.dataset.rm }); $('ulist')._h = null; users(); } catch (x) { say($('ums'), errT(x), 1); } }); });
})();
