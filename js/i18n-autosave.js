/* Auto-save (ออมอัตโนมัติ) text, for 33-autosave.js. Loaded right after 31-i18n.js. */
Object.assign(I18N.th, {
  'as.title':'ออมอัตโนมัติ', 'as.sim':'จำลอง', 'as.hint':'ตั้งครั้งเดียว แอปซื้อจำลองให้ทุกรอบ ไม่ได้ตัดเงินจริง เหมาะกับการออมทีละน้อยแบบ DCA',
  'as.amt':'ออมรอบละ (บาท)', 'as.min':'ขั้นต่ำ {n} บาท', 'as.month':'ทุกเดือน', 'as.week':'ทุกสัปดาห์',
  'as.onDay':'วันที่', 'as.onWeekday':'ทุกวัน', 'as.start':'เริ่มออม (ซื้อรอบแรกวันนี้)',
  'as.wd':'อาทิตย์|จันทร์|อังคาร|พุธ|พฤหัสบดี|ศุกร์|เสาร์',
  'as.every':'{amt} บาท · {when}', 'as.whenM':'ทุกเดือน วันที่ {d}', 'as.whenW':'ทุกวัน{d}',
  'as.has':'มีแผนออมตัวนี้อยู่แล้ว', 'as.manage':'ดูแผนออมทั้งหมด',
  'as.badAmt':'ใส่จำนวนเงินตั้งแต่ {min} ถึง {max} บาท', 'as.started':'เริ่มออม {name} แล้ว ซื้อรอบแรกวันนี้',
  'as.startedNoMoney':'ตั้งแผนแล้ว แต่เงินจำลองไม่พอซื้อรอบแรก เติมเงินที่โปรไฟล์ได้',
  'as.listTitle':'แผนออมอัตโนมัติ', 'as.empty':'ยังไม่มีแผนออม เปิดการ์ดหุ้นหรือหน้ากองทุน แล้วกด "เริ่มออม"',
  'as.saved':'ออมไปแล้ว', 'as.rounds':'{n} รอบ', 'as.skipped':'ข้าม {n} รอบ (เงินจำลองไม่พอ)', 'as.next':'รอบถัดไป {d}',
  'as.streak':'ออมต่อเนื่อง {n} รอบ', 'as.cheer3':'ออมต่อเนื่องครบ 3 รอบแล้ว วินัยดีมาก', 'as.cheer6':'ครบ 6 รอบติด เก่งมาก ทำต่อไปเรื่อย ๆ', 'as.cheer12':'ครบ 12 รอบติด นี่แหละพลังของความสม่ำเสมอ',
  'as.simNext':'จำลองรอบถัดไป', 'as.simNextHint':'ปุ่มเดโม: ทำเหมือนเวลาผ่านไปถึงรอบถัดไป',
  'as.pause':'หยุดชั่วคราว', 'as.resume':'ออมต่อ', 'as.paused':'หยุดอยู่', 'as.del':'ลบแผน', 'as.delAsk':'ลบแผนออม {name}? ของที่ซื้อไปแล้วยังอยู่ในพอร์ต',
  'as.ran':'ออมอัตโนมัติ: ซื้อจำลอง {n} รอบ ({names})', 'as.ranSkip':'ออมอัตโนมัติ: ข้าม {n} รอบ เพราะเงินจำลองไม่พอ',
  'as.note':'ยอดออมนับจากเงินที่ใส่ ไม่ได้นับกำไรหรือขาดทุน ราคาที่ใช้ซื้อเป็นราคาเดโม',
  'as.entry':'ออมอัตโนมัติ', 'as.entrySub':'{n} แผน · ออมไปแล้ว {total} บาท', 'as.entrySub0':'ตั้งออมทุกเดือนหรือทุกสัปดาห์ เริ่ม 100 บาท',
  'as.unitShare':'หุ้น'
});
Object.assign(I18N.en, {
  'as.title':'Auto-save', 'as.sim':'Simulated', 'as.hint':'Set it once and the app makes a simulated buy every round. No real money is taken. Good for saving a little at a time (DCA).',
  'as.amt':'Each round (baht)', 'as.min':'At least {n} baht', 'as.month':'Monthly', 'as.week':'Weekly',
  'as.onDay':'On day', 'as.onWeekday':'Every', 'as.start':'Start saving (first buy today)',
  'as.wd':'Sunday|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday',
  'as.every':'{amt} baht · {when}', 'as.whenM':'monthly on day {d}', 'as.whenW':'every {d}',
  'as.has':'You already have a plan for this', 'as.manage':'See all saving plans',
  'as.badAmt':'Enter {min} to {max} baht', 'as.started':'Started saving into {name}. First buy done today.',
  'as.startedNoMoney':'Plan set, but there is not enough demo money for the first buy. Top up in Profile.',
  'as.listTitle':'Auto-save plans', 'as.empty':'No plans yet. Open a stock card or fund page and tap "Start saving".',
  'as.saved':'Saved so far', 'as.rounds':'{n} rounds', 'as.skipped':'{n} rounds skipped (not enough demo money)', 'as.next':'Next round {d}',
  'as.streak':'{n} rounds in a row', 'as.cheer3':'3 rounds in a row. Great habit!', 'as.cheer6':'6 in a row. Keep it going!', 'as.cheer12':'12 in a row. That is the power of steady saving.',
  'as.simNext':'Simulate next round', 'as.simNextHint':'Demo button: acts as if time passed to the next round',
  'as.pause':'Pause', 'as.resume':'Resume', 'as.paused':'Paused', 'as.del':'Delete plan', 'as.delAsk':'Delete the {name} plan? What you already bought stays in your portfolio.',
  'as.ran':'Auto-save: {n} simulated buys ({names})', 'as.ranSkip':'Auto-save: {n} rounds skipped, not enough demo money',
  'as.note':'"Saved" counts money put in, not gains or losses. Buys use demo prices.',
  'as.entry':'Auto-save', 'as.entrySub':'{n} plans · {total} baht saved', 'as.entrySub0':'Save monthly or weekly, from 100 baht',
  'as.unitShare':'shares'
});
