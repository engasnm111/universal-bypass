<div align="center">
  <img src="assets/logo.png" alt="Universal Video Ad Skipper &amp; Cleaner Logo" width="128" height="128" />
  <h1>Universal Video Ad Skipper &amp; Cleaner</h1>
  <p><a href="README.md">English</a> | <strong>ภาษาไทย</strong></p>
  <p>
    <a href="https://github.com/engasnm111/universal-bypass/actions/workflows/ci.yml"><img src="https://github.com/engasnm111/universal-bypass/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
    <a href="https://github.com/engasnm111/universal-bypass/releases/latest"><img src="https://img.shields.io/github/v/release/engasnm111/universal-bypass" alt="Latest Release" /></a>
    <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License: MIT" /></a>
  </p>
  <p>ส่วนขยายเบราว์เซอร์ (Manifest V3) และสคริปต์ Tampermonkey สำหรับข้ามโฆษณาวิดีโอ pre-roll บายพาสหน้าต่างบังคับปิดตัวบล็อกโฆษณา ดักคำขอโฆษณา HTML/VAST ซ่อนแบนเนอร์เว็บพนัน และบล็อกป๊อปอัปบนเว็บสตรีมมิ่ง</p>
</div>

## Quick Use — เริ่มใช้งานแบบเร็ว

[![Open Install Wizard](https://img.shields.io/badge/Open-Install_Wizard-0369A1)](https://engasnm111.github.io/universal-bypass/)
[![Install Userscript](https://img.shields.io/badge/Install-Userscript_1--Click-brightgreen)](https://github.com/engasnm111/universal-bypass/releases/latest/download/video-ad-skipper.user.js)
[![Download Extension ZIP](https://img.shields.io/badge/Download-Extension_ZIP-blue)](https://github.com/engasnm111/universal-bypass/releases/latest)

**หน้าเว็บตัวช่วยติดตั้งแบบกดตามทีละคลิก:** [engasnm111.github.io/universal-bypass](https://engasnm111.github.io/universal-bypass/) (ตรวจจับเบราว์เซอร์ให้อัตโนมัติ)

### วิธีที่ 1: ติดตั้ง 2 คลิกผ่าน Tampermonkey (เร็วสุด อัปเดตอัตโนมัติตาม GitHub Release ล่าสุด)

1. ติดตั้ง Tampermonkey บน [Chrome / Brave / Opera](https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo), [Microsoft Edge](https://microsoftedge.microsoft.com/addons/detail/tampermonkey/iikmkjmpaadaobahmlepeloendndfphd) หรือ [Firefox](https://addons.mozilla.org/en-US/firefox/addon/tampermonkey/)
2. กดลิงก์ [ติดตั้ง video-ad-skipper.user.js](https://github.com/engasnm111/universal-bypass/releases/latest/download/video-ad-skipper.user.js)
3. กดปุ่ม **Install** ในแท็บ Tampermonkey เสร็จแล้ว

> สำหรับ Tampermonkey 5.3+ (Chrome/Edge/Brave/Opera) หากสคริปต์ไม่ทำงาน ให้เปิด **Developer mode** (`chrome://extensions` หรือ `edge://extensions`) และเปิด **Allow User Scripts** ในหน้ารายละเอียดของส่วนขยาย Tampermonkey ส่วน Firefox ไม่ต้องเปิดโหมดนี้เพิ่ม

<details>
<summary>ติดตั้งแบบคัดลอกโค้ดวางเอง</summary>

1. เปิด Dashboard ของ Tampermonkey แล้วกดสร้างสคริปต์ใหม่ (`+`)
2. ลบโค้ดตัวอย่างทั้งหมด แล้ววางเนื้อหาจาก [`userscript/video-ad-skipper.user.js`](userscript/video-ad-skipper.user.js)
3. ตรวจว่าบรรทัดสุดท้ายคือ `})();` แล้วบันทึก

</details>

### วิธีที่ 2: ติดตั้งเป็นส่วนขยายเบราว์เซอร์ (ไม่ต้องใช้ Tampermonkey รองรับ iframe ครบที่สุด)

1. เปิดหน้า [Release ล่าสุด](https://github.com/engasnm111/universal-bypass/releases/latest) แล้วกดดาวน์โหลด `universal-bypass-extension-vX.Y.Z.zip`
2. คลิกขวาที่ไฟล์ ZIP แล้วกด **Extract All** แตกไฟล์ไว้ในโฟลเดอร์ถาวร
3. เปิด `chrome://extensions` (Chrome/Brave) หรือ `edge://extensions` (Edge) แล้วเปิดสวิตช์ **Developer mode**
4. กด **Load unpacked** แล้วเลือกโฟลเดอร์ที่แตกออกมาซึ่งมีไฟล์ `manifest.json` อยู่ด้านใน (ไม่ใช่เลือกไฟล์ `.zip`) เสร็จแล้ว

### วิธีที่ 3: Android (เบราว์เซอร์ที่รองรับส่วนขยาย)

1. Chrome และ Edge รุ่นปกติบน Android ลงส่วนขยายไม่ได้ แนะนำติดตั้งแอปใดแอปหนึ่งจาก Google Play: [Titanium Browser](https://play.google.com/store/apps/details?id=com.jqssun.titanium), [Microsoft Edge Canary](https://play.google.com/store/apps/details?id=com.microsoft.emmx.canary), [Firefox](https://play.google.com/store/apps/details?id=org.mozilla.firefox) หรือ [Quetta Browser](https://play.google.com/store/apps/details?id=net.quetta.browser)
2. ติดตั้ง Tampermonkey ในแอปนั้นแล้วกดลิงก์ติดตั้งสคริปต์ด้านบน (ใช้ได้ครบทั้ง 4 แอป รวมถึง Firefox บนมือถือ) หรือแตกไฟล์ `.zip` จาก Release แล้วกด **Load unpacked** ใน `chrome://extensions` (`edge://extensions` สำหรับ Edge Canary) โดยเปิด **Developer mode**
3. บางเบราว์เซอร์บนมือถืออาจล้างส่วนขยายที่โหลดเองเมื่อปิดแอป หากเน้นใช้งานถาวรแนะนำวิธีที่ 1 (Tampermonkey)

### วิธีที่ 4: iOS / iPadOS (Safari)

> บน iPhone และ iPad เบราว์เซอร์ Chrome และ Edge ไม่รองรับส่วนขยาย ต้องใช้งานผ่าน **Safari** คู่กับแอปด้านล่าง
>
> **สำคัญมาก:** การเปิดสวิตช์แค่ในเมนู **Manage Extensions** ของ Safari ยังไม่เพียงพอสำหรับตัวเล่นวิดีโอใน iframe ข้ามโดเมน ต้องเข้าไปที่ **การตั้งค่า (Settings) → Apps → Safari → ส่วนขยาย (Extensions) → [ชื่อแอป] → All Websites / Other Websites → Allow (อนุญาต)** แล้วปัดปิดแอป Safari เปิดใหม่ 1 ครั้ง

- **Stay for Safari (ฟรีในฟีเจอร์หลัก · แนะนำ)** ([App Store](https://apps.apple.com/app/id1591620171))
  1. ดาวน์โหลด **Stay for Safari** จาก App Store (ใช้เวอร์ชันฟรีได้เลย ไม่ต้องซื้อ Pro)
  2. เปิดสิทธิ์ที่ **การตั้งค่า (Settings) → Safari → ส่วนขยาย (Extensions) → Stay** แล้วเลือกอนุญาตทุกเว็บไซต์
  3. เปิดแอป Stay กด **+ → Link / From URL** แล้ววางลิงก์ `https://github.com/engasnm111/universal-bypass/releases/latest/download/video-ad-skipper.user.js`
  4. เปิดดูวิดีโอผ่าน **Safari** (หากขึ้นถามสิทธิ์ให้กด **อนุญาตเสมอ / Always Allow**)
- **Userscripts (ฟรี 100% · โอเพนซอร์ส)** ([App Store](https://apps.apple.com/app/id1463298887))
  1. ดาวน์โหลด **Userscripts** จาก App Store
  2. เปิดแอปแล้วเลือกโฟลเดอร์เก็บสคริปต์ (**Set Userscripts Directory**) จากนั้นเปิดสิทธิ์ที่ **Settings → Safari → Extensions → Userscripts** (อนุญาตทุกเว็บไซต์)
  3. ดาวน์โหลด [video-ad-skipper.user.js](https://github.com/engasnm111/universal-bypass/releases/latest/download/video-ad-skipper.user.js) ใน Safari แล้วเปิดแอป **Files** ย้ายไฟล์จาก **Downloads** เข้าโฟลเดอร์ที่ตั้งไว้
  4. เปิดดูวิดีโอผ่าน **Safari** (เมื่อมีเวอร์ชันใหม่ให้ดาวน์โหลดไฟล์ทับอีกครั้ง)
- **Tampermonkey for Safari (เสียเงินซื้อแอปบน App Store)** ([App Store](https://apps.apple.com/app/id6738342400))
  1. แจ้งให้ทราบ: **Tampermonkey for Safari เป็นแอปเสียเงินบน App Store** หากต้องการใช้งานฟรีแนะนำ **Stay** หรือ **Userscripts** ด้านบน
  2. เปิดสิทธิ์ที่ **Settings → Safari → Extensions → Tampermonkey** แล้วอนุญาตทุกเว็บไซต์
  3. กดลิงก์ [video-ad-skipper.user.js](https://github.com/engasnm111/universal-bypass/releases/latest/download/video-ad-skipper.user.js) ใน Safari แล้วกด **Install** (อัปเดตอัตโนมัติตาม Release ใหม่)

**วิธีใช้งาน:** เปิดหรือรีเฟรชหน้าเว็บดูวิดีโอ ระบบทำงานอัตโนมัติทันที หากต้องการยกเว้นบางเว็บไซต์ สามารถคลิกไอคอนส่วนขยายบนแถบเครื่องมือหรือกด `Alt+Shift+E` (สำหรับ Userscript) ได้ตลอดเวลา

## การยกเว้นเว็บไซต์ (Exclude Site)

สามารถข้ามการทำงานเฉพาะเว็บไซต์ได้ครบทุกช่องทาง (ดูคู่มือออนไลน์ได้ที่ [engasnm111.github.io/universal-bypass/#exclude-guide](https://engasnm111.github.io/universal-bypass/#exclude-guide)):

### 1. Extension Popup (Chrome / Edge / Brave / Opera / Android)

1. คลิกไอคอน **Universal Video Ad Skipper & Cleaner** บนแถบเครื่องมือ (แนะนำปักหมุดไว้เพื่อให้กดง่าย)
2. กดปุ่ม **ยกเว้นเว็บไซต์นี้** เพื่อยกเว้นโดเมนปัจจุบันและรีโหลดแท็บให้อัตโนมัติ
3. พิมพ์เพิ่มโดเมนเองในรายการได้ทั้งแบบตรงตัว (`example.com`) และแบบครอบคลุมทุก subdomain (`*.example.com`) พร้อมปุ่มลบทีละรายการและ **ล้างทั้งหมด**
4. สลับสวิตช์ **การทำงานทั้งระบบ** ด้านบนเพื่อหยุดชั่วคราวทุกเว็บไซต์ (ไอคอนจะแสดงป้าย `OFF` เมื่อหยุดหรืออยู่ในเว็บที่ยกเว้น)

### 2. คีย์ลัดในตัว Userscript (คอมพิวเตอร์)

- กดปุ่ม **`Alt + Shift + E`** บนหน้าเว็บที่ต้องการยกเว้นหรือเปิดใช้งานกลับ (เก็บค่าใน `localStorage` ของโดเมนนั้น) ระบบจะแสดงข้อความยืนยันสั้นๆ และรีโหลดหน้าให้อัตโนมัติ
- หรือเปิด DevTools Console แล้วเรียก `__universalAdSkipper.toggle()`, `__universalAdSkipper.exclude()`, `__universalAdSkipper.include()` หรือ `__universalAdSkipper.isExcluded()`

### 3. Tampermonkey (คอมพิวเตอร์ / Android / iOS)

1. คลิกไอคอน Tampermonkey แล้วปิดสวิตช์ **Universal Video Ad Skipper & Cleaner** บนเว็บไซต์ปัจจุบัน
2. หรือเปิด **Dashboard → เลือกสคริปต์ → Settings → Includes/Excludes → User excludes** กด **Add...** แล้วเพิ่ม `*://example.com/*` (หรือ `*://*.example.com/*`) แล้วบันทึก

### 4. Stay for Safari (iOS / iPadOS)

1. เปิดเว็บที่ต้องการยกเว้นใน Safari แตะปุ่มส่วนขยาย (`Aa` หรือไอคอนจิ๊กซอว์) ในแถบที่อยู่ เลือก **Stay** แล้วปิดสวิตช์สคริปต์สำหรับเว็บนั้น
2. หรือเปิดแอป **Stay** → เลือกสคริปต์นี้ → เพิ่ม `*://example.com/*` ในกฎ Exclude แล้วบันทึก

### 5. Userscripts for Safari (iOS / iPadOS)

1. เปิดไฟล์ `video-ad-skipper.user.js` ในตัวแก้ไขของแอป **Userscripts** หรือผ่านแอป **Files**
2. เพิ่มบรรทัด `// @exclude      *://example.com/*` ไว้เหนือ `// ==/UserScript==` แล้วบันทึก
3. หรือปิดส่วนขยายเฉพาะเว็บไซต์ปัจจุบันผ่านเมนูส่วนขยายของ Safari

## คุณสมบัติหลัก

- ข้ามโฆษณาวิดีโอ pre-roll ทันทีด้วยการลบ ad schedule จำลองคำตอบ VAST/VMAP ปลดล็อกปุ่มนับถอยหลังที่ถูก `disabled` และเร่งคลิปโฆษณาสั้นที่ 16x
- รองรับ **Exclude Site** และ **หยุดทำงานทั้งระบบ** ในตัว: ส่วนขยายมี Toolbar Popup ที่ใช้ `chrome.scripting` `excludeMatches` ข้ามทั้ง CSS/JS และ Userscript มีคีย์ลัด `Alt+Shift+E` / `localStorage` โดยคง `@grant none` เพื่อรองรับ iOS Safari และ Firefox
- จำกัดการทำงานบนตัวเล่นวิดีโอหลักเฉพาะตอนกำลังเล่นโฆษณา (`.ad-showing`) ตรวจการมองเห็นของปุ่มอย่างเข้มงวด และปกป้องลิงก์ same-origin รวมถึง subdomain ของบริการส่งข้อความ
- ทำงานใน `MAIN` world ครอบคลุมทุก iframe ซ้อน (`all_frames: true` และ `match_about_blank: true` ในส่วนขยาย) ตั้งแต่ `document_start`
- ปิดหน้าต่างแบนเนอร์คั่นก่อนเล่นวิดีโอ (`#banners`) และปุ่มปิดแบนเนอร์ลอยได้แม้ `<video>` ยังไม่ถูกสร้าง
- ดักคำขอ `fetch` และ `XMLHttpRequest` สำหรับชิ้นส่วนแบนเนอร์ `/ads/player-*.html` คำขอ VAST/VMAP API โฆษณาวิดีโอ และสคริปต์ตรวจจับ AdBlock โดยตอบกลับ `200 OK` แบบว่าง
- บายพาสระบบ DeBlocker และ Anti-DevTools ด้วยการล็อกแฟล็ก สร้าง element หลอก จำลองตัวตรวจจับ DevTools และล้างโมดัลกับคลาสเบลอหน้าจอ
- ซ่อนแถบแบนเนอร์ซ้าย-ขวา-บน-ล่าง กล่องโปรโมชันใต้ตัวเล่น และกรอบแบนเนอร์คงที่ โดยไม่กระทบกรอบ player facade
- ตรวจสอบลิงก์โฆษณาและลิงก์ย่อที่ hostname แทนการใช้ substring ของ URL ตรวจซ้ำเมื่อลิงก์ดักคลิกที่ถูกนำกลับมาใช้เปลี่ยน `href` หรือ `display` และบล็อก `window.open` ที่ชี้ไปยังโดเมนโฆษณา
- ไม่คลิกปุ่มบนหน้าที่ไม่มี `<video>` และเว้นลิงก์ช่วยการเข้าถึง (`Skip to content`) รวมถึงปุ่มกรอหรือข้ามช่วงเนื้อหา (`Skip forward`, `Skip backward`, `Skip Intro`)
- มีทั้งส่วนขยาย Manifest V3 และ userscript ที่สร้างจากโค้ดต้นฉบับชุดเดียวกัน

## รูปแบบตัวเล่นและโฆษณาที่รองรับ

| รูปแบบระบบ | ลักษณะโฆษณา | วิธีจัดการ |
| :--- | :--- | :--- |
| ตัวเล่นที่ห่อด้วยคิวโฆษณาหลายคลิป | โมดัลแบนเนอร์คั่นก่อนเล่น คลิปสปอนเซอร์ MP4 หลายคลิปต่อเนื่อง เลเยอร์ดักคลิก (`#click`) ที่นำกลับมาใช้ซ้ำ ปุ่ม `#skip` ที่ติด `disabled` | ปิดโมดัล `#banners` ก่อน `<video>` โหลด ซ่อน `#click` ใหม่ทุกครั้งที่เปลี่ยน `href` หรือ `display` ปลดล็อกและคลิก `#skip` เร่งคลิปโฆษณา และตรวจซ้ำใน 80ms |
| JWPlayer แบบ VAST / Preroll | คอนฟิก `advertising`, `adschedule`, `schedule`, แท็ก VAST XML และอีเวนต์ `adPlay` | ครอบ `window.jwplayer` ด้วย `Proxy` ลบคอนฟิกโฆษณาใน `setup()` สั่ง `complete` เมื่อเป็นแหล่งโฆษณา และเรียก `skipAd()` เมื่อเกิดอีเวนต์โฆษณา |
| ตัวเล่นมาตรฐาน VAST / VMAP | คำขอที่มี path segment หรือ query key ของ VAST/VMAP/ad-tag | ตอบกลับ `<VAST version="3.0"></VAST>` หรือ `Document` ตาม `responseType` โดยปล่อยคำขอ `arraybuffer` และ `blob` ผ่านตามปกติ |
| ตัวโหลดช่องแบนเนอร์ HTML แบบไดนามิก | คำขอ `fetch` หรือ XHR ไปยัง `/ads/player-*.html` เพื่อเติมแบนเนอร์รอบตัวเล่น | ตอบกลับ HTML ว่างสถานะ `200 OK` เพื่อให้สคริปต์ของหน้าเว็บลบช่องโฆษณาออกเอง ร่วมกับกฎ CSS |
| API โฆษณา JSON และแฟล็ก preroll | ตัวแปรเปิดคิวเพลย์ลิสต์โฆษณาและ endpoint โฆษณาวิดีโอ | ล็อก `PLAYER_PRE_PLAYLIST_ENABLED` เป็น `false` และคืน `{}` สำหรับ endpoint ที่ตรงเงื่อนไข |
| แถบแบนเนอร์ลอย กล่องโปรโมชัน และกรอบโฆษณาคงที่ | แถบซ้าย-ขวา-ล่าง ตารางแบนเนอร์บน-ล่าง กล่องโปรโมชันใต้ตัวเล่น และแบนเนอร์เว็บพนัน | ซ่อนด้วย CSS และยุบกรอบ wrapper เฉพาะกรณีที่ทุกลิงก์ภายในเป็นโฆษณาและไม่มีข้อความปกติอยู่ด้านนอก |
| ระบบบังคับปิด AdBlock / Anti-DevTools | โมดัลเบลอหน้าจอของ `mdpDeBlocker` การยิง probe `adsbygoogle.js` และการตรวจจับ `devtoolsDetector` | ล็อก `mdpDeBlockerDestroyer` เป็น `true` สร้าง `#mdp-deblocker-ads` จำลอง `devtoolsDetector` ตอบ probe หลอก และล้างโมดัลเบลอ |
| ตัวเล่น HLS โดยตรงที่ไม่มีโฆษณา | โหลดสตรีมหลักผ่าน facade หรือ iframe ซ้อนพร้อมปุ่มกรอและข้ามอินโทร | ไม่ซ่อน container ของ facade และไม่คลิกปุ่มควบคุมการเล่นหรือ skip link |
| ตัวเล่นวิดีโอ HTML5 แบบสตรีมมิ่งทั่วไป (`MGP` / `flashvars_*`, `Fluid Player`, `KVS/KT Player`, `Video.js`, `Plyr`) | คอนฟิก `flashvars` ที่มีคีย์ VAST/roll/pause/popunder แฟล็ก `prPuShown`/`puShown` SDK `BetterJsPop` ปลั๊กอินโฆษณา ป้ายโฆษณาตอนหยุดเล่น wrapper แบบ camelCase และปุ่มข้ามเฉพาะตัวเล่น | ครอบ `fluidPlayer`, `kt_player`, `MGP.createPlayer`, `videojs` และ `Plyr` ล้างคีย์โฆษณาโดยเก็บสตรีมวิดีโอหลักไว้ ล็อก `prPuShown`/`puShown` จำลอง `BetterJsPop` คลิกปุ่มข้าม และลบป้ายโฆษณาตอนหยุดเล่น |
| เซิร์ฟเวอร์เครือข่ายโฆษณาและป๊อปอันเดอร์โดเมนหมุนเวียน | endpoint เครือข่ายโฆษณาที่ไม่มีคำว่า `vast` ใน path `window.open` แบบไม่ตั้งใจ การสั่ง `<a>.click()` แบบซ่อน และลิงก์ดักคลิกโปร่งใส | จำลองคำตอบ `fetch`/XHR ของเครือข่ายโฆษณาตาม URL, `Accept` และ `responseType` บล็อกป๊อปอัปโดเมนโฆษณาทุกหน้า และบล็อกป๊อปอันเดอร์โดเมนหมุนเวียนบนหน้าวิดีโอโดยไม่กระทบปุ่มปกติ ลิงก์ดาวน์โหลด same-origin และเว็บ auth/share/payment ที่อนุญาต |

## การพัฒนาและทดสอบ

ต้องใช้ Node.js 22 ขึ้นไป (ไม่มี dependency ภายนอก)

```bash
npm run sync        # สร้าง userscript/video-ad-skipper.user.js จาก extension/
npm run check:sync  # ตรวจสอบว่า extension/ และ userscript/ ตรงกัน
npm test            # รันชุดทดสอบ unit และ DOM simulation ของทั้งสองฝั่ง
npm run verify      # รัน check:sync และ test
npm run package     # สร้างไฟล์ zip, สำเนา userscript และ SHA256SUMS.txt ใน dist/
```

GitHub Actions จะรัน `check:sync`, `test`, `package` และ `unzip -t` ทุกครั้งที่ push หรือเปิด PR เข้า `dev` และ `main` เมื่อ push tag `vX.Y.Z` ที่ตรงกับเวอร์ชันใน `extension/manifest.json` ระบบจะสร้าง GitHub Release พร้อมแนบไฟล์ zip, userscript และ checksum ให้อัตโนมัติ

## โครงสร้างโปรเจกต์

```text
universal-bypass/
├── .github/workflows/
│   ├── ci.yml                       # ตรวจสอบ sync, release notes, ทดสอบ และตรวจความสมบูรณ์ของไฟล์ zip
│   ├── pages.yml                    # Deploy หน้าเว็บตัวช่วยติดตั้งขึ้น GitHub Pages
│   └── release.yml                  # สร้าง GitHub Release อัตโนมัติเมื่อ push tag v*.*.*
├── assets/
│   └── logo.png                     # โลโก้โปรเจกต์และ README (512x512 RGBA)
├── site/                            # หน้าเว็บตัวช่วยติดตั้งแบบ Wizard บน GitHub Pages (TH/EN)
│   ├── index.html
│   ├── styles.css
│   ├── app.js
│   ├── logo.png
│   └── favicon.png
├── extension/                       # ส่วนขยายเบราว์เซอร์ Manifest V3
│   ├── manifest.json                # ไฟล์ตั้งค่าส่วนขยาย (permissions, background, popup)
│   ├── background.js                # ลงทะเบียน content script แบบไดนามิกและป้าย OFF
│   ├── exclude-utils.js             # ตัวช่วยจัดการและตรวจสอบรายการโดเมนที่ยกเว้น
│   ├── popup.html                   # หน้าต่าง Popup ของส่วนขยาย (TH/EN)
│   ├── popup.css                    # สไตล์ Popup (dark/light)
│   ├── popup.js                     # สวิตช์ทั้งระบบ ปุ่มยกเว้นเว็บปัจจุบัน และรายการยกเว้น
│   ├── content.js                   # สคริปต์หลักสำหรับข้ามโฆษณา ดักคำขอ และล้างหน้าเว็บ
│   ├── styles.css                   # กฎ CSS สำหรับซ่อนเลเยอร์และแบนเนอร์โฆษณา
│   └── icons/                       # ไอคอนส่วนขยาย (16, 48, 128)
├── scripts/
│   ├── release-notes.mjs            # สร้างรายละเอียด GitHub Release ตามมาตรฐาน
│   ├── sync-userscript.mjs          # สร้าง userscript จากโค้ดใน extension/
│   └── package-extension.mjs        # บรรจุไฟล์ zip และสร้าง SHA256SUMS.txt
├── tests/
│   └── engine.test.mjs              # ชุดทดสอบ unit, network mock, DOM, site และ release notes
├── userscript/
│   └── video-ad-skipper.user.js     # ไฟล์ userscript ที่สร้างอัตโนมัติ
├── AGENTS.md                        # กฎ release และการปกปิดชื่อเว็บใน repository
├── RELEASE_NOTES.md                 # บันทึก Highlights ของแต่ละเวอร์ชัน
├── package.json                     # สคริปต์ npm แบบไร้ dependency
├── LICENSE                          # สัญญาอนุญาต MIT
├── README.md                        # เอกสารภาษาอังกฤษ (ค่าเริ่มต้น)
└── README.th.md                     # เอกสารภาษาไทย
```

## หลักการทำงาน

1. **ทำงานใน `MAIN` world ตั้งแต่ต้น:** `styles.css` และ `content.js` ทำงานที่ `document_start` ในบริบท JavaScript หลักของทุกเฟรมก่อนสคริปต์ตัวเล่นเริ่มทำงาน
2. **Global hooks:** ล็อก `mdpDeBlockerDestroyer`, `PLAYER_PRE_PLAYLIST_ENABLED`, `prPuShown` และ `puShown` จำลอง `devtoolsDetector` และ `BetterJsPop` สร้าง `#mdp-deblocker-ads` ล้างคีย์โฆษณาใน `flashvars`/`flashvars_*` และครอบ `window.jwplayer`, `window.fluidPlayer`, `window.kt_player`, `window.MGP.createPlayer`, `window.videojs` และ `window.Plyr` ด้วย `Proxy`
3. **ดักคำขอเครือข่าย:** ครอบ `window.fetch` และ `XMLHttpRequest` เพื่อคืนคำตอบว่าง `200 OK` สำหรับชิ้นส่วนแบนเนอร์ HTML โพรบตรวจจับ AdBlock แท็ก VAST/VMAP API โฆษณา และเซิร์ฟเวอร์เครือข่ายโฆษณาวิดีโอหลัก โดยจัดรูปแบบข้อมูลตาม `responseType`
4. **ล้างโฆษณาแบบประหยัดทรัพยากร:** หยุดสแกนเมื่อแท็บถูกซ่อน (`document.hidden`) ใช้ `MutationObserver` สแกนเฉพาะตอน DOM เปลี่ยน เก็บสถานะลิงก์ด้วย `WeakMap`/`WeakSet` อ่าน `<video>` ผ่าน `getElementsByTagName` รวม selector เป็นคำสั่งเดียว ปิดโมดัล `#banners` ลบป้ายโฆษณาตอนหยุดเล่นกับ iframe โฆษณา ตรวจจับ container แบบ camelCase โดยเว้น `ad-free`/`no-ads` คลิกปุ่มข้าม และเร่งคลิปโฆษณาที่มี `duration` จำกัด
5. **บล็อกป๊อปอัปและป๊อปอันเดอร์อัจฉริยะ:** ใช้ hostname matcher แบบ cache คู่กับ fast path สำหรับ relative URL เพื่อบล็อกโดเมนโฆษณา/พนันทุกหน้า และเพิ่มการ์ดหน้าวิดีโอสกัด `window.open` แปลกปลอม `<a>.click()` ที่ไม่ติด DOM และลิงก์โปร่งใสดักคลิก โดยไม่พังปุ่มปกติ ลิงก์ดาวน์โหลด same-origin หรือเว็บ auth/share/payment ที่อนุญาต

## สัญญาอนุญาต

เผยแพร่ภายใต้ [MIT License](LICENSE)
