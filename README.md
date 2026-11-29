# Trinity 2.0 · อ่านหุ้นจากแบรนด์ที่ใช้ทุกวัน

เดโมสำหรับ Future Finance Innovation Hackathon 2026 โจทย์ Invest Like Gen Z

Trinity 2.0 เริ่มจากแบรนด์ที่คนใช้ทุกวัน 12 แบรนด์ (เช่น 7-Eleven → CPALL, AIS → ADVANC, Café Amazon → OR, K PLUS → KBANK, MK → M) กรองตามหมวดได้ แล้วแปลงบหุ้นเป็นภาษาคน ตรวจ 6 เรื่องก่อนตัดสินใจ มีตัวตรวจข่าว (ผ่านเมื่อตรงกันอย่างน้อย 80% จาก 2 แหล่งอิสระขึ้นไป) ถาม AI ได้ น้องฮูกเล่าหุ้นเป็นคลิปสั้นพร้อมเสียง และปัดคลิปไปด้านข้างเพื่อเปิดหน้าซื้อหุ้นจำลอง

ตัวเลขงบมาจากงบปี 2568 และข่าวที่เผยแพร่ พร้อมลิงก์ที่มา ราคาหุ้นและค่าธรรมเนียมในหน้าซื้อเป็นตัวเลขจำลอง ไม่มีการซื้อขายจริง ไม่ใช่คำแนะนำการลงทุน

## ไฟล์

| ไฟล์ | หน้าที่ |
| --- | --- |
| `index.html` | โครง HTML หลัก (แอปในกรอบมือถือ) และลิงก์ไปไฟล์ CSS/JS |
| `css/` | สไตล์แยกตามส่วน: tokens (สี), stage, shared, home, ipo (การ์ดหุ้น), reels, market-profile, polish |
| `js/` | โค้ดแยกตามหน้า เรียงตามเลขลำดับ: 02 ข้อมูลหุ้น, 04 มาสคอต+เสียง, 05 คลิปสั้น, 06 ซื้อจำลอง, 11 ตลาด, 12 โปรไฟล์, 13 หน้าแรก, 14 กองทุน, 15 บทวิเคราะห์, 16 การ์ดหุ้น, 17 AI, 18 แชต, 19 ตัวสลับหน้า/เหตุการณ์ |
| `worker/worker.js` | ตัวกลางบน Cloudflare Workers ที่เก็บ API key ของ Gemini |

## เชื่อม AI ฟรี (Gemini ผ่าน Cloudflare Worker)

ห้ามใส่ API key ลงในไฟล์ใดๆ ของ repo เพราะ repo นี้เป็น public ใครเปิดหน้าเว็บก็เห็น key ได้

1. ขอ API key ฟรีที่ https://aistudio.google.com/apikey (ใช้บัญชี Google ไม่ต้องผูกบัตร)
2. สมัคร Cloudflare ฟรีที่ https://dash.cloudflare.com แล้วไปที่ Workers & Pages → Create → Worker ตั้งชื่อ `trinity-ai`
3. กด Edit code แล้ววางโค้ดจาก `worker/worker.js` ทับทั้งหมด กด Deploy
4. ไปที่ Settings → Variables and Secrets ของ Worker แล้วเพิ่ม
   - `GEMINI_API_KEY` แบบ Secret ใส่ key จากข้อ 1
   - `ALLOWED_ORIGINS` แบบ Text ใส่ `https://ttub19.github.io` (ถ้าทดสอบในเครื่องเพิ่ม `,http://localhost:5500`)
   - `GEMINI_MODEL` ไม่ต้องใส่ก็ได้ ค่าเริ่มต้นคือ `gemini-flash-latest` ถ้าใช้ไม่ได้ ให้ดูชื่อโมเดลที่ฟรีในหน้า AI Studio
5. ก๊อป URL ของ Worker เช่น `https://trinity-ai.xxxx.workers.dev` ไปใส่ใน `js/17-ai.js` ที่บรรทัด

   ```js
   const AI_ENDPOINT = 'https://trinity-ai.xxxx.workers.dev';
   ```

6. commit และ push แล้วเปิดเว็บบน GitHub Pages ลองถาม AI ในแท็บ "ถาม AI"

ทดสอบ Worker จากเทอร์มินัลได้ด้วย

```bash
curl -X POST https://trinity-ai.xxxx.workers.dev \
  -H "Content-Type: application/json" \
  -H "Origin: https://ttub19.github.io" \
  -d '{"messages":[{"role":"user","content":"ทักทายสั้นๆ"}]}'
```

ข้อควรรู้
- free tier ของ Gemini มีจำกัดจำนวนครั้งต่อนาทีและต่อวัน ถ้าเกินจะได้ error 429 หน้าเว็บจะสลับไปใช้คำตอบที่เตรียมไว้
- ข้อมูลที่ส่งผ่าน free tier ทาง Google อาจนำไปปรับปรุงโมเดล อย่าส่งข้อมูลลูกค้าจริงผ่านช่องทางนี้
- เมื่อเปิดผ่านลิงก์บน claude.ai หน้าเว็บจะใช้ Claude แทน ไม่ต้องตั้งค่าอะไร

## เสียงของน้องฮูก

ใช้ระบบอ่านออกเสียงที่ติดมากับเครื่อง (Web Speech API) iPhone, iPad และ Android มีเสียงไทย ถ้าเครื่องไหนไม่มี จะแสดงซับแทน ต้องแตะปุ่ม "แตะเพื่อฟังน้องฮูก" ก่อนเสมอ เพราะเบราว์เซอร์ไม่อนุญาตให้เปิดเสียงเอง

## ลิขสิทธิ์

สงวนลิขสิทธิ์ © 2026 ธีรพล พูพวง (Teerapon Poopuang) เปิดให้ดูเพื่อการตัดสิน Trinity Hackathon 2026 เท่านั้น ห้ามคัดลอก ดัดแปลง หรือนำไปใช้โดยไม่ได้รับอนุญาต รายละเอียดอยู่ในไฟล์ [LICENSE](LICENSE)

สิ่งที่ไม่อยู่ใต้ลิขสิทธิ์นี้: ชื่อและโลโก้ Trinity, ชื่อและโลโก้ของบริษัทจดทะเบียน, ราคาหุ้น งบการเงิน รายชื่อผู้ถือหุ้น และข่าว (เป็นของแหล่งที่อ้างไว้ในแอป) และฟอนต์ Bai Jamjuree กับ IBM Plex Sans Thai (SIL Open Font License 1.1)
