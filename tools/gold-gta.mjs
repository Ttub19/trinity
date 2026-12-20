// Thai gold price as announced by the Gold Traders Association (สมาคมค้าทองคำ), for tools/snapshot.mjs.
// The association's home page carries the latest announcement in its HTML:
//   ทองคำแท่ง 96.5% รับซื้อ <buy> ขายออก <sell> · ทองรูปพรรณ 96.5% ฐานภาษี <tax> ขายออก <sell>
//   ประจำวันที่ DD/MM/YYYY(พ.ศ.) เวลา HH:MM (ครั้งที่ N) · เทียบกับประกาศก่อนหน้า <chg> · เทียบกับวันก่อนหน้า <chg>
// We fetch it once per snapshot (one request), keep the source and time, and show it with the source named.
// If the page layout changes, parseGta returns null and the snapshot keeps the previous gold price.
export const GTA_URL = 'https://www.goldtraders.or.th/';

const num = s => Number(String(s).replace(/,/g, ''));
const pageText = html => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');

export function parseGta(html){
  const s = pageText(String(html || ''));
  const N = '(-?[\\d,]+(?:\\.\\d+)?)';
  const bar = s.match(new RegExp('ทองคำแท่ง 96\\.5% รับซื้อ ' + N + ' ขายออก ' + N));
  const orn = s.match(new RegExp('ทองรูปพรรณ 96\\.5% ฐานภาษี ' + N + ' ขายออก ' + N));
  const when = s.match(/ประจำวันที่ (\d{1,2})\/(\d{1,2})\/(\d{4}) เวลา (\d{1,2}:\d{2}) \(ครั้งที่ (\d+)\)/);
  if (!bar || !orn || !when) return null;
  const last = s.match(new RegExp('เทียบกับประกาศก่อนหน้า ' + N)), day = s.match(new RegExp('เทียบกับวันก่อนหน้า ' + N));
  const y = +when[3] > 2400 ? +when[3] - 543 : +when[3];
  const g = {
    barBuy:num(bar[1]), barSell:num(bar[2]), ornTax:num(orn[1]), ornSell:num(orn[2]),
    barChgLast:last ? num(last[1]) : 0, barChgDay:day ? num(day[1]) : 0,
    date:`${y}-${when[2].padStart(2, '0')}-${when[1].padStart(2, '0')}`, time:when[4].padStart(5, '0'), no:+when[5]
  };
  /* a baht-weight of 96.5% gold has sold for 10,000 to 200,000 baht; anything else means we read the page wrong */
  const ok = [g.barBuy, g.barSell, g.ornTax, g.ornSell].every(n => Number.isFinite(n) && n > 10000 && n < 200000) && g.barSell >= g.barBuy;
  return ok ? g : null;
}

export async function fetchGta(){
  const res = await fetch(GTA_URL, {headers:{'User-Agent':'Mozilla/5.0 (trinity-demo snapshot)'}});
  if (!res.ok) throw new Error('สมาคมค้าทองคำ: HTTP ' + res.status);
  const g = parseGta(await res.text());
  if (!g) throw new Error('สมาคมค้าทองคำ: price not found on the page (layout changed?)');
  return {...g, source:'สมาคมค้าทองคำ', url:GTA_URL, fetchedAt:new Date().toISOString()};
}
