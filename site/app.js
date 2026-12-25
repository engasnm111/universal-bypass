(function () {
  'use strict';

  const REPO_URL = 'https://github.com/engasnm111/universal-bypass';
  const RELEASES_LATEST_URL = `${REPO_URL}/releases/latest`;
  const RELEASE_USERSCRIPT_URL = `${RELEASES_LATEST_URL}/download/video-ad-skipper.user.js`;
  const RELEASE_JSON_URL = './release.json';
  const TAMPERMONKEY_CHROME_URL = 'https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo';
  const TAMPERMONKEY_EDGE_URL = 'https://microsoftedge.microsoft.com/addons/detail/tampermonkey/iikmkjmpaadaobahmlepeloendndfphd';
  const TAMPERMONKEY_FIREFOX_URL = 'https://addons.mozilla.org/en-US/firefox/addon/tampermonkey/';
  const PLAY_TITANIUM_URL = 'https://play.google.com/store/apps/details?id=com.jqssun.titanium';
  const PLAY_EDGE_CANARY_URL = 'https://play.google.com/store/apps/details?id=com.microsoft.emmx.canary';
  const PLAY_FIREFOX_ANDROID_URL = 'https://play.google.com/store/apps/details?id=org.mozilla.firefox';
  const PLAY_QUETTA_URL = 'https://play.google.com/store/apps/details?id=net.quetta.browser';
  const IOS_STAY_URL = 'https://apps.apple.com/app/id1591620171';
  const IOS_USERSCRIPTS_URL = 'https://apps.apple.com/app/id1463298887';
  const IOS_TAMPERMONKEY_URL = 'https://apps.apple.com/app/id6738342400';
  const FALLBACK_VERSION = 'v1.9.0';
  const FALLBACK_ZIP_URL = `${REPO_URL}/releases/download/${FALLBACK_VERSION}/universal-bypass-extension-${FALLBACK_VERSION}.zip`;

  const I18N = {
    th: {
      htmlLang: 'th',
      title: 'Universal Video Ad Skipper & Cleaner - ตัวช่วยติดตั้งแบบทีละขั้น',
      skipLink: 'ข้ามไปยังขั้นตอนติดตั้ง',
      navAria: 'ตัวควบคุมหลัก',
      navExcludeLabel: 'ยกเว้นเว็บ',
      langToggleAria: 'Switch language to English',
      themeToDark: 'มืด',
      themeToLight: 'สว่าง',
      themeToDarkAria: 'เปลี่ยนเป็นโหมดมืด',
      themeToLightAria: 'เปลี่ยนเป็นโหมดสว่าง',
      heroLine1: 'ดูหนัง อนิเมะ แบบ',
      morphWords: ['ไร้โฆษณา', 'ข้ามใน 0 วิ', 'ไม่มีป๊อปอัป', 'ฟรี โอเพนซอร์ส'],
      heroSubtitle: 'ทำงานคู่กับ uBlock หรือใช้เดี่ยวได้ ข้ามโฆษณาในตัวเล่นวิดีโอ ซ่อนแบนเนอร์เว็บพนัน และกันป๊อปอัป ฟรี โอเพนซอร์ส 100%',
      ctaPrimary: 'เริ่มติดตั้งเลย',
      ctaSecondary: 'ดูโค้ดบน GitHub',
      scrollCue: 'เลื่อนลงเพื่อติดตั้ง',
      card1Title: 'ข้ามโฆษณาก่อนเล่นใน 0 วิ',
      card2Title: 'ข้ามโฆษณาในตัวเล่นอัตโนมัติ',
      card3Title: 'ปลดล็อกหน้าจอบังคับปิด AdBlock',
      card4Title: 'ฟรี โอเพนซอร์ส ตรวจสอบได้',
      card5Title: 'ซ่อนแบนเนอร์เว็บพนันรอบจอ',
      card6Title: 'กันป๊อปอัปและแท็บโฆษณาเด้ง',
      card7Title: 'รองรับตัวเล่นวิดีโอแทบทุกเว็บ',
      card8Title: 'รองรับทั้งคอมและมือถือ',
      wizardHeading: 'ตัวช่วยติดตั้งแบบกดตามทีละขั้น',
      wizardSub: 'เลือกอุปกรณ์และวิธีที่ต้องการ แล้วทำตามขั้นตอนทีละคลิกจนเสร็จ',
      releaseLoading: 'กำลังตรวจเวอร์ชันล่าสุดจาก GitHub...',
      releaseReady: (tag) => `เวอร์ชันล่าสุด: ${tag} (พร้อมไฟล์ติดตั้งล่าสุด)`,
      releaseFallback: (tag) => `กำลังแสดงลิงก์ Release ล่าสุด (ค่าเริ่มต้น ${tag})`,
      platformLabel: '1. เลือกอุปกรณ์หรือเบราว์เซอร์ของคุณ',
      platformDesktopNote: 'คอมพิวเตอร์ (Windows / macOS / Linux)',
      platformEdgeNote: 'คอมพิวเตอร์ (Windows / macOS)',
      platformFirefoxNote: 'คอมพิวเตอร์และมือถือ (แนะนำวิธีที่ 1)',
      platformAndroidNote: 'Titanium / Edge Canary / Firefox / Quetta',
      platformIosNote: 'Stay / Userscripts (ฟรี) · Tampermonkey (เสียเงิน)',
      detectPrefix: 'ตรวจพบเบราว์เซอร์ของคุณ:',
      methodLabel: '2. เลือกวิธีติดตั้ง',
      methodLabelIos: '2. เลือกแอปตัวรันบน Safari (iOS / iPadOS)',
      tabUserscriptTitle: 'วิธีที่ 1: Tampermonkey',
      tabUserscriptDesc: '2 คลิก เร็วสุด อัปเดตอัตโนมัติตาม Release ใหม่',
      tabExtensionTitle: 'วิธีที่ 2: Extension ZIP',
      tabExtensionDesc: 'ไม่ต้องลง Tampermonkey รองรับตัวเล่นซ้อนหลายชั้นครบที่สุด',
      tabIosStayTitle: 'Stay for Safari',
      tabIosStayBadge: 'ฟรี · แนะนำ',
      tabIosStayDesc: 'ฟรีสำหรับฟีเจอร์หลัก วางลิงก์ติดตั้งง่ายสุด ไม่ต้องจัดการไฟล์',
      tabIosUserscriptsTitle: 'Userscripts',
      tabIosUserscriptsBadge: 'ฟรี 100%',
      tabIosUserscriptsDesc: 'ฟรีและโอเพนซอร์สทั้งหมด เก็บสคริปต์เป็นไฟล์ในแอป Files',
      tabIosTampermonkeyTitle: 'Tampermonkey for Safari',
      tabIosTampermonkeyBadge: 'เสียเงินซื้อแอป',
      tabIosTampermonkeyDesc: 'แอปเสียเงินบน App Store เหมาะสำหรับคนที่ซื้อไว้แล้ว อัปเดตอัตโนมัติ',
      progressText: (cur, total) => `ขั้นที่ ${cur} จาก ${total}`,
      progressDone: 'ติดตั้งครบทุกขั้นแล้ว',
      prevBtn: 'ย้อนกลับ',
      nextBtn: 'ขั้นถัดไป',
      finishBtn: 'ทำครบแล้ว',
      restartBtn: 'เริ่มดูขั้นตอนใหม่',
      copyBtn: 'คัดลอก',
      copiedBtn: 'คัดลอกแล้ว',
      copyFail: 'คัดลอกไม่สำเร็จ กรุณาเลือกข้อความแล้วกด Ctrl+C',
      aboutHeading: 'ต่างจากตัวบล็อกโฆษณาทั่วไปอย่างไร',
      aboutLead: 'uBlock Origin และตัวบล็อกทั่วไปซ่อนแบนเนอร์บนหน้าเว็บได้ดี แต่หลายเว็บดูหนังและอนิเมะฝังคลิปโฆษณาไว้ในตัวเล่นวิดีโอโดยตรง ตัวช่วยนี้ทำงานเสริมเพื่อให้กดเล่นแล้วข้ามได้ทันที',
      features: [
        'ข้ามโฆษณาก่อนเล่นแบบต่อเนื่องอัตโนมัติ ไม่ต้องรอเวลานับถอยหลัง',
        'ซ่อนแบนเนอร์เว็บพนันและป้ายโฆษณารอบตัวเล่นวิดีโอให้ดูสบายตา',
        'กันป๊อปอัปและแท็บโฆษณาเด้งเมื่อกดเล่นวิดีโอ โดยไม่กระทบปุ่มปกติหรือลิงก์ดาวน์โหลด',
        'ปลดล็อกหน้าจอบังคับปิดตัวบล็อกโฆษณาบนหลายเว็บไซต์',
        'ทำงานเบาไม่กินเครื่อง และไม่กดปุ่มกรอหรือข้ามอินโทรของวิดีโอหลัก',
      ],
      ossHeading: 'โอเพนซอร์สและความเป็นส่วนตัว',
      ossFacts: [
        'ใช้งานฟรี 100% ภายใต้สัญญาอนุญาต MIT',
        'ทำงานในเครื่องของคุณทั้งหมด ไม่มีการเก็บประวัติหรือส่งข้อมูลออก',
        'ไม่โหลดโฆษณาหรือสคริปต์แปลกปลอมเข้ามาเพิ่ม',
        'อัปเดตเวอร์ชันใหม่อัตโนมัติเมื่อติดตั้งผ่าน Tampermonkey',
      ],
      linkRepo: 'หน้าหลักโปรเจกต์บน GitHub',
      linkSource: 'ดูซอร์สโค้ดทั้งหมด',
      linkReleases: 'ดาวน์โหลดเวอร์ชันล่าสุด (Releases)',
      linkIssues: 'แจ้งเว็บที่ยังมีโฆษณา / เปิด Issue',
      readmeHref: `${REPO_URL}/blob/main/README.th.md`,
      doneHeading: 'พร้อมใช้งานแล้ว',
      doneBody: 'เปิดหรือรีเฟรชหน้าเว็บดูหนัง อนิเมะ หรือวิดีโอที่ต้องการได้ทันที หากต้องการยกเว้นบางเว็บไซต์ สามารถคลิกไอคอนส่วนขยายบนแถบเครื่องมือหรือกด Alt+Shift+E (สำหรับ Userscript) ได้ตลอดเวลา',
      doneNote: 'หากพบเว็บที่โฆษณายังไม่ถูกข้าม หรือเว็บที่ทำงานผิดปกติ สามารถส่งลิงก์แจ้งปัญหาได้ที่ GitHub Issues',
      doneCta: 'แจ้งปัญหาหรือเสนอปรับปรุง',
      excludeHeading: 'วิธียกเว้นเว็บไซต์ (Exclude Site)',
      excludeSub: 'หากต้องการข้ามการทำงานบนบางเว็บไซต์ สามารถตั้งค่าได้ครบทั้ง Extension, Userscript, Tampermonkey และแอปบน Safari',
      excludeCards: [
        {
          badge: 'Extension',
          title: 'Extension Popup (Chrome / Edge / Brave / Opera / Android)',
          steps: [
            'คลิกไอคอน Universal Ad Skipper บนแถบเครื่องมือ (ปักหมุดไว้เพื่อให้กดง่าย)',
            'กดปุ่ม "ยกเว้นเว็บไซต์นี้" เพื่อข้ามโดเมนปัจจุบันทันที ระบบจะรีโหลดหน้าให้อัตโนมัติ',
            'พิมพ์เพิ่มโดเมนเองในช่องด้านล่างได้ เช่น example.com หรือ *.example.com (ครอบคลุมทุก subdomain)',
            'สลับสวิตช์ "การทำงานทั้งระบบ" ด้านบนหากต้องการหยุดชั่วคราวทุกเว็บไซต์ (ไอคอนจะแสดงป้าย OFF)',
          ],
        },
        {
          badge: 'Userscript',
          title: 'คีย์ลัดในตัว Userscript (คอมพิวเตอร์)',
          steps: [
            'เปิดหน้าเว็บที่ต้องการยกเว้น แล้วกดคีย์ลัด Alt + Shift + E บนคีย์บอร์ด',
            'ระบบจะบันทึกสถานะลง localStorage ของเว็บนั้น แสดงข้อความยืนยัน และรีโหลดหน้าให้อัตโนมัติ',
            'กด Alt + Shift + E ซ้ำเมื่อต้องการเปิดใช้งานกลับคืน (ใช้ได้โดยไม่ต้องแก้โค้ด)',
            'หรือเปิด DevTools Console แล้วรัน __universalAdSkipper.toggle() / .exclude() / .include()',
          ],
        },
        {
          badge: 'Tampermonkey',
          title: 'Tampermonkey (คอมพิวเตอร์ / Android / iOS)',
          steps: [
            'คลิกไอคอน Tampermonkey แล้วปิดสวิตช์สคริปต์ Universal Video Ad Skipper & Cleaner บนเว็บนั้น',
            'หรือเปิด Dashboard ของ Tampermonkey → เลือกสคริปต์ → แท็บ Settings',
            'เลื่อนลงไปที่หัวข้อ Includes/Excludes → User excludes แล้วกด Add...',
            'ใส่รูปแบบ URL เช่น *://example.com/* หรือ *://*.example.com/* แล้วกด Save',
          ],
        },
        {
          badge: 'iOS Safari',
          title: 'Stay for Safari (iOS / iPadOS)',
          steps: [
            'เปิดหน้าเว็บที่ต้องการยกเว้นใน Safari แล้วแตะปุ่มส่วนขยาย (Aa หรือไอคอนจิ๊กซอว์) ในแถบที่อยู่',
            'เลือก Stay แล้วปิดสวิตช์สคริปต์สำหรับเว็บไซต์นั้น',
            'หรือเปิดแอป Stay → เลือกสคริปต์นี้ → เพิ่ม *://example.com/* ในช่อง Exclude / Match rules แล้วบันทึก',
          ],
        },
        {
          badge: 'iOS Safari',
          title: 'Userscripts for Safari (iOS / iPadOS)',
          steps: [
            'เปิดไฟล์ video-ad-skipper.user.js ในแอป Userscripts หรือผ่านแอป Files',
            'เพิ่มบรรทัด // @exclude      *://example.com/* ไว้เหนือบรรทัด // ==/UserScript== แล้วบันทึก',
            'หรือแตะปุ่มส่วนขยายใน Safari → Userscripts เพื่อปิดสคริปต์เฉพาะเว็บไซต์ที่เปิดอยู่',
          ],
        },
      ],
    },
    en: {
      htmlLang: 'en',
      title: 'Universal Video Ad Skipper & Cleaner - Quick Install Wizard',
      skipLink: 'Skip to install wizard',
      navAria: 'Primary controls',
      navExcludeLabel: 'Exclude sites',
      langToggleAria: 'เปลี่ยนภาษาเป็นภาษาไทย',
      themeToDark: 'Dark',
      themeToLight: 'Light',
      themeToDarkAria: 'Switch to dark mode',
      themeToLightAria: 'Switch to light mode',
      heroLine1: 'Watch streaming video',
      morphWords: ['ad-free', '0s skip', 'no popups', 'open source'],
      heroSubtitle: 'Use standalone or alongside uBlock. Skips in-player pre-roll video ads, hides gambling banners, and blocks popups. Free and open source.',
      ctaPrimary: 'Start install wizard',
      ctaSecondary: 'View on GitHub',
      scrollCue: 'Scroll to install',
      card1Title: 'Skip pre-roll video ads in 0s',
      card2Title: 'Auto-skip in-player video ads',
      card3Title: 'Bypass adblock warning screens',
      card4Title: 'Free & open source',
      card5Title: 'Hide gambling banner rails',
      card6Title: 'Block popups and redirect tabs',
      card7Title: 'Works on embedded video players',
      card8Title: 'Desktop, Android & iOS ready',
      wizardHeading: 'Click-by-click install wizard',
      wizardSub: 'Pick your browser and install method, then follow each step until done.',
      releaseLoading: 'Checking latest release on GitHub...',
      releaseReady: (tag) => `Latest release: ${tag} (assets ready)`,
      releaseFallback: (tag) => `Using latest release links (fallback ${tag})`,
      platformLabel: '1. Choose your device or browser',
      platformDesktopNote: 'Desktop (Windows / macOS / Linux)',
      platformEdgeNote: 'Desktop (Windows / macOS)',
      platformFirefoxNote: 'Desktop & Mobile (Method 1 recommended)',
      platformAndroidNote: 'Titanium / Edge Canary / Firefox / Quetta',
      platformIosNote: 'Stay / Userscripts (Free) · Tampermonkey (Paid)',
      detectPrefix: 'Detected browser:',
      methodLabel: '2. Choose install method',
      methodLabelIos: '2. Choose a Safari runner app (iOS / iPadOS)',
      tabUserscriptTitle: 'Method 1: Tampermonkey',
      tabUserscriptDesc: '2 clicks, fastest setup, auto-updates on new releases',
      tabExtensionTitle: 'Method 2: Extension ZIP',
      tabExtensionDesc: 'No Tampermonkey required, best coverage for nested players',
      tabIosStayTitle: 'Stay for Safari',
      tabIosStayBadge: 'Free · Best pick',
      tabIosStayDesc: 'Free core features, paste link to install, no file juggling',
      tabIosUserscriptsTitle: 'Userscripts',
      tabIosUserscriptsBadge: '100% Free',
      tabIosUserscriptsDesc: 'Completely free and open source, file-based via Files app',
      tabIosTampermonkeyTitle: 'Tampermonkey for Safari',
      tabIosTampermonkeyBadge: 'Paid app',
      tabIosTampermonkeyDesc: 'Paid download on App Store, best if you already own it',
      progressText: (cur, total) => `Step ${cur} of ${total}`,
      progressDone: 'All steps completed',
      prevBtn: 'Previous',
      nextBtn: 'Next step',
      finishBtn: 'Mark done',
      restartBtn: 'Start over',
      copyBtn: 'Copy',
      copiedBtn: 'Copied',
      copyFail: 'Copy failed. Select the text and press Ctrl+C.',
      aboutHeading: 'Why pair this with your ad blocker',
      aboutLead: 'uBlock Origin and standard ad blockers hide page banners well, yet many streaming sites place video ads directly inside the player. This helper skips those ads automatically right when you press play.',
      features: [
        'Skips sequential pre-roll video ads automatically without waiting for countdown timers.',
        'Hides gambling banners and distracting ad strips around the video player.',
        'Blocks popups and redirect tabs when clicking video players while keeping normal buttons and downloads working.',
        'Removes anti-adblock warning walls on supported streaming sites.',
        'Lightweight in the background and leaves seek and skip-intro buttons alone.',
      ],
      ossHeading: 'Open source and privacy',
      ossFacts: [
        '100% free and open source under the MIT License.',
        'Runs entirely on your device with no tracking or data collection.',
        'Does not inject external ads or tracking scripts.',
        'Auto-updates automatically when installed via Tampermonkey.',
      ],
      linkRepo: 'GitHub repository',
      linkSource: 'Browse source code',
      linkReleases: 'Latest releases & downloads',
      linkIssues: 'Report a site / Open Issue',
      readmeHref: `${REPO_URL}/blob/main/README.md`,
      doneHeading: 'Ready to use',
      doneBody: 'Open or refresh any video streaming page. To exclude a site later, click the extension toolbar icon or press Alt+Shift+E (Userscript).',
      doneNote: 'If a site still shows pre-roll ads or behaves unexpectedly, open a GitHub Issue with the page link.',
      doneCta: 'Open GitHub Issues',
      excludeHeading: 'Excluding sites (whitelist)',
      excludeSub: 'Skip specific websites across the Extension popup, built-in Userscript shortcut, Tampermonkey, and Safari runners.',
      excludeCards: [
        {
          badge: 'Extension',
          title: 'Extension Popup (Chrome / Edge / Brave / Opera / Android)',
          steps: [
            'Click the Universal Ad Skipper toolbar icon (pin it for quick access).',
            'Click "Exclude this site" to disable it on the current hostname and reload automatically.',
            'Add custom hosts below such as example.com or *.example.com (covers all subdomains).',
            'Use the top Global protection switch to pause across all sites (badge shows OFF).',
          ],
        },
        {
          badge: 'Userscript',
          title: 'Built-in Userscript shortcut (Desktop)',
          steps: [
            'Open the site you want to skip and press Alt + Shift + E.',
            'Exclusion is saved in that origin localStorage with a brief toast and automatic reload.',
            'Press Alt + Shift + E again to re-enable immediately without editing the script.',
            'Or run __universalAdSkipper.toggle(), .exclude(), or .include() in DevTools Console.',
          ],
        },
        {
          badge: 'Tampermonkey',
          title: 'Tampermonkey (Desktop / Android / iOS)',
          steps: [
            'Click the Tampermonkey icon and toggle off Universal Video Ad Skipper & Cleaner for the current site.',
            'Or open the Tampermonkey Dashboard → select the script → Settings tab.',
            'Under Includes/Excludes → User excludes, click Add...',
            'Enter a pattern like *://example.com/* or *://*.example.com/* and save.',
          ],
        },
        {
          badge: 'iOS Safari',
          title: 'Stay for Safari (iOS / iPadOS)',
          steps: [
            'On the target site in Safari, tap the extensions button (Aa or puzzle icon) in the address bar.',
            'Select Stay and disable the script for that site.',
            'Or open the Stay app → open this script → add *://example.com/* to its Exclude rules and save.',
          ],
        },
        {
          badge: 'iOS Safari',
          title: 'Userscripts for Safari (iOS / iPadOS)',
          steps: [
            'Open video-ad-skipper.user.js in the Userscripts editor or via the Files app.',
            'Add // @exclude      *://example.com/* above // ==/UserScript== and save.',
            'Alternatively, toggle off the extension for the current site from Safari extensions menu.',
          ],
        },
      ],
    },
  };

  function getSteps(state) {
    const { lang, platform, method, releaseTag, zipUrl } = state;
    const isTh = lang === 'th';
    const isEdge = platform === 'edge';
    const isFirefox = platform === 'firefox';
    const isAndroid = platform === 'android';
    const extUrl = isEdge ? 'edge://extensions' : 'chrome://extensions';
    const tmUrl = isEdge ? TAMPERMONKEY_EDGE_URL : (isFirefox ? TAMPERMONKEY_FIREFOX_URL : TAMPERMONKEY_CHROME_URL);
    const zipName = `universal-bypass-extension-${releaseTag}.zip`;

    if (platform === 'ios') {
      if (method === 'ios-userscripts') {
        return [
          {
            title: isTh ? 'ดาวน์โหลดแอป Userscripts (ฟรี 100% โอเพนซอร์ส)' : 'Install Userscripts (100% Free & Open Source)',
            body: isTh
              ? 'กดปุ่มด้านล่างเพื่อติดตั้งแอป Userscripts จาก App Store (ฟรีทั้งหมด ไม่มีค่าใช้จ่ายแอบแฝง)'
              : 'Install Userscripts from the App Store. It is completely free and open source.',
            cta: { label: isTh ? 'ดาวน์โหลด Userscripts (App Store · ฟรี)' : 'Get Userscripts (App Store · Free)', href: IOS_USERSCRIPTS_URL },
          },
          {
            title: isTh ? 'เลือกโฟลเดอร์และเปิดสิทธิ์ใน Safari' : 'Set folder and enable Safari extension',
            body: isTh
              ? 'เปิดแอป Userscripts แล้วกด Set Userscripts Directory เพื่อเลือกโฟลเดอร์เก็บสคริปต์ (เช่น บน iPhone หรือ iCloud Drive) จากนั้นไปที่ การตั้งค่า (Settings) → Apps → Safari → ส่วนขยาย (Extensions) → Userscripts แล้วเปิดใช้งานและเลือกอนุญาตทุกเว็บไซต์'
              : 'Open Userscripts and tap Set Userscripts Directory (On My iPhone or iCloud Drive). Then enable Settings → Apps → Safari → Extensions → Userscripts and set All Websites to Allow.',
            note: {
              type: 'warning',
              text: isTh
                ? 'สำคัญมาก: การเปิดสวิตช์แค่ในหน้า Manage Extensions ของ Safari ยังไม่พอ ต้องเข้าไปตั้ง All Websites / Other Websites → Allow ในหน้า Settings → Apps → Safari → Extensions เพื่อให้ทำงานในตัวเล่นวิดีโอ (iframe ข้ามโดเมน) จากนั้นปัดปิดแอป Safari แล้วเปิดใหม่ 1 ครั้ง'
                : 'Important: toggling Userscripts on inside Safari Manage Extensions is not enough. Set All Websites / Other Websites → Allow in Settings → Apps → Safari → Extensions so cross-origin video iframes work, then force-close and reopen Safari once.',
            },
          },
          {
            title: isTh ? 'ดาวน์โหลดไฟล์สคริปต์แล้วย้ายเข้าโฟลเดอร์' : 'Download script and move it into the folder',
            body: isTh
              ? 'เปิดลิงก์ด้านล่างใน Safari เพื่อดาวน์โหลดไฟล์ video-ad-skipper.user.js จากนั้นเปิดแอป Files ย้ายไฟล์จาก Downloads ไปไว้ในโฟลเดอร์ที่ตั้งค่าไว้ในข้อ 2'
              : 'Download video-ad-skipper.user.js in Safari, then open the Files app and move it from Downloads into the directory you picked in step 2.',
            cta: { label: isTh ? 'ดาวน์โหลด video-ad-skipper.user.js' : 'Download video-ad-skipper.user.js', href: RELEASE_USERSCRIPT_URL },
            copyText: RELEASE_USERSCRIPT_URL,
          },
          {
            title: isTh ? 'เปิดดูวิดีโอผ่าน Safari ได้เลย' : 'Watch in Safari',
            body: isTh
              ? 'เปิดหรือรีเฟรชหน้าเว็บดูวิดีโอใน Safari หากขึ้นถามสิทธิ์ให้กดอนุญาตเสมอ (Always Allow) เมื่อมีเวอร์ชันใหม่ให้ดาวน์โหลดไฟล์ทับในโฟลเดอร์เดิม'
              : 'Open or refresh your video page in Safari and tap Always Allow if prompted. When a new release ships, re-download and replace the file in that folder.',
            note: {
              type: 'success',
              text: isTh
                ? 'ใช้งานฟรี 100% และไม่มีโฆษณาหรือการเก็บข้อมูล'
                : '100% free with zero tracking or ads.',
            },
          },
        ];
      }

      if (method === 'ios-tampermonkey') {
        return [
          {
            title: isTh ? 'ดาวน์โหลด Tampermonkey for Safari (แอปเสียเงิน)' : 'Install Tampermonkey for Safari (Paid app)',
            body: isTh
              ? 'แอปนี้เหมาะสำหรับคนที่ซื้อ Tampermonkey บน App Store ไว้แล้ว หรือต้องการใช้อินเทอร์เฟซแบบเดียวกับบนคอมพร้อมอัปเดตอัตโนมัติ'
              : 'Best if you already own Tampermonkey on the App Store or want the familiar desktop interface with automatic updates.',
            cta: { label: isTh ? 'เปิด Tampermonkey บน App Store (เสียเงิน)' : 'Get Tampermonkey (App Store · Paid)', href: IOS_TAMPERMONKEY_URL },
            note: {
              type: 'warning',
              text: isTh
                ? 'แจ้งให้ทราบ: Tampermonkey for Safari เป็นแอปเสียเงินซื้อบน App Store หากต้องการใช้งานฟรีแนะนำเลือกแท็บ Stay for Safari หรือ Userscripts แทน'
                : 'Paid app notice: Tampermonkey for Safari is a paid download on the App Store. Pick Stay for Safari or Userscripts if you want a free option.',
            },
          },
          {
            title: isTh ? 'เปิดสิทธิ์ใน Settings → Apps → Safari → Extensions' : 'Enable in Settings → Apps → Safari → Extensions',
            body: isTh
              ? 'ไปที่ การตั้งค่า (Settings) → Apps → Safari → ส่วนขยาย (Extensions) → Tampermonkey เปิดสวิตช์ใช้งานและเลือก All Websites / Other Websites → Allow (อนุญาต)'
              : 'Open Settings → Apps → Safari → Extensions → Tampermonkey, turn it on, and set All Websites / Other Websites → Allow.',
            note: {
              type: 'warning',
              text: isTh
                ? 'สำคัญมาก: การเปิดสวิตช์แค่ในหน้า Manage Extensions ของ Safari ยังไม่พอ ต้องตั้ง All Websites → Allow ใน Settings เพื่อไม่ให้ Safari บล็อกสคริปต์ในตัวเล่นวิดีโอ (iframe ข้ามโดเมน) จากนั้นปัดปิด Safari แล้วเปิดใหม่ 1 ครั้ง'
                : 'Important: toggling Tampermonkey inside Safari Manage Extensions is not enough. Set All Websites → Allow in Settings so cross-origin video iframes work, then force-close and reopen Safari once.',
            },
          },
          {
            title: isTh ? 'ติดตั้งสคริปต์และกด Install' : 'Open the link and tap Install',
            body: isTh
              ? 'กดปุ่มด้านล่างใน Safari แล้วกด Install ในหน้า Tampermonkey (หรือคัดลอกลิงก์ไปวางใน Utilities → Install from URL)'
              : 'Tap below in Safari and tap Install in Tampermonkey (or paste the link via Utilities → Install from URL).',
            cta: { label: isTh ? 'ติดตั้ง video-ad-skipper.user.js' : 'Install video-ad-skipper.user.js', href: RELEASE_USERSCRIPT_URL },
            copyText: RELEASE_USERSCRIPT_URL,
          },
          {
            title: isTh ? 'เปิดดูวิดีโอผ่าน Safari ได้เลย' : 'Watch in Safari',
            body: isTh
              ? 'รีเฟรชหน้าเว็บดูวิดีโอใน Safari ได้ทันที หากขึ้นถามสิทธิ์ให้กด Always Allow ระบบจะอัปเดตอัตโนมัติเมื่อออก Release ใหม่'
              : 'Refresh your video page in Safari and tap Always Allow if prompted. New releases update automatically.',
            note: {
              type: 'success',
              text: isTh
                ? 'อัปเดตสคริปต์อัตโนมัติตาม GitHub Release ล่าสุด'
                : 'Updates automatically when a new GitHub Release is published.',
            },
          },
        ];
      }

      return [
        {
          title: isTh ? 'ดาวน์โหลด Stay for Safari (ฟรี · แนะนำ)' : 'Install Stay for Safari (Free · Recommended)',
          body: isTh
            ? 'กดปุ่มด้านล่างเพื่อดาวน์โหลด Stay for Safari จาก App Store ใช้ฟีเจอร์หลักได้ฟรี ไม่จำเป็นต้องซื้อ Pro'
            : 'Download Stay for Safari from the App Store. The free tier covers everything needed here; Pro is optional.',
          cta: { label: isTh ? 'ดาวน์โหลด Stay for Safari (App Store · ฟรี)' : 'Get Stay for Safari (App Store · Free)', href: IOS_STAY_URL },
          note: {
            type: 'info',
            text: isTh
              ? 'Chrome และ Edge บน iOS ไม่รองรับส่วนขยาย ต้องเปิดดูผ่าน Safari เท่านั้น'
              : 'Chrome and Edge on iOS cannot load extensions. Use Safari instead.',
          },
        },
        {
          title: isTh ? 'เปิดสิทธิ์ใน Settings → Apps → Safari → Extensions' : 'Enable in Settings → Apps → Safari → Extensions',
          body: isTh
            ? 'ไปที่ การตั้งค่า (Settings) → Apps → Safari → ส่วนขยาย (Extensions) → Stay เปิดสวิตช์ใช้งานและเลือก All Websites / Other Websites → Allow (อนุญาต)'
            : 'Open Settings → Apps → Safari → Extensions → Stay, switch it on, and set All Websites / Other Websites → Allow.',
          note: {
            type: 'warning',
            text: isTh
              ? 'สำคัญมาก: การเปิดสวิตช์แค่ในหน้า Manage Extensions ของ Safari จะยังปล่อยให้ Safari บล็อกสคริปต์ในตัวเล่นวิดีโอ (iframe ข้ามโดเมน) ต้องตั้ง All Websites / Other Websites → Allow ในหน้า Settings แล้วปัดปิดแอป Safari เปิดใหม่ 1 ครั้ง'
              : 'Important: enabling Stay inside Safari Manage Extensions alone leaves cross-origin video iframes blocked. Set All Websites / Other Websites → Allow in Settings, then force-close and reopen Safari once.',
          },
        },
        {
          title: isTh ? 'เพิ่มสคริปต์จากลิงก์ในแอป Stay' : 'Add the script URL in Stay',
          body: isTh
            ? 'คัดลอกลิงก์ด้านล่าง เปิดแอป Stay กดเครื่องหมาย + → Link / From URL แล้ววางลิงก์เพื่อกดติดตั้ง (หรือลองกดปุ่มเปิดลิงก์ใน Safari โดยตรง)'
            : 'Copy the URL below, open Stay, tap + → Link / From URL, and paste it to install (or tap the button below in Safari).',
          cta: { label: isTh ? 'เปิดลิงก์ video-ad-skipper.user.js' : 'Open video-ad-skipper.user.js', href: RELEASE_USERSCRIPT_URL },
          copyText: RELEASE_USERSCRIPT_URL,
        },
        {
          title: isTh ? 'เปิดดูวิดีโอผ่าน Safari ได้เลย' : 'Watch in Safari',
          body: isTh
            ? 'เปิดหรือรีเฟรชหน้าเว็บดูวิดีโอใน Safari หากขึ้นถามสิทธิ์ให้กดอนุญาตเสมอ (Always Allow)'
            : 'Open or refresh your video page in Safari and tap Always Allow when prompted.',
          note: {
            type: 'success',
            text: isTh
              ? 'ใช้ฟรีสำหรับฟีเจอร์หลักและรองรับการอัปเดตผ่านลิงก์ในแอป Stay (ไม่ต้องซื้อ Pro ก็ใช้งานได้ครบ)'
              : 'Free core tier works cleanly and supports updating from the script link inside Stay.',
          },
        },
      ];
    }

    if (method === 'userscript') {
      if (isFirefox) {
        return [
          {
            title: isTh ? 'ติดตั้ง Tampermonkey สำหรับ Firefox' : 'Install Tampermonkey for Firefox',
            body: isTh
              ? 'กดปุ่มด้านล่างเพื่อติดตั้งส่วนขยาย Tampermonkey จาก Firefox Add-ons (ถ้ามีอยู่แล้วกดขั้นถัดไปได้เลย)'
              : 'Install Tampermonkey from Firefox Add-ons. Skip ahead if you already have it.',
            cta: { label: isTh ? 'ติดตั้ง Tampermonkey (Firefox Add-ons)' : 'Get Tampermonkey (Firefox Add-ons)', href: TAMPERMONKEY_FIREFOX_URL },
          },
          {
            title: isTh ? 'กดลิงก์ติดตั้งสคริปต์ (2 คลิกจบ)' : 'Open the userscript installer link',
            body: isTh
              ? 'กดปุ่มด้านล่าง แล้วกดปุ่ม Install ในแท็บ Tampermonkey ที่เปิดขึ้นมา ตัวสคริปต์จะอัปเดตอัตโนมัติเมื่อมีเวอร์ชันใหม่'
              : 'Click below, then click Install in the Tampermonkey tab. Updates arrive automatically on new releases.',
            cta: { label: isTh ? 'ติดตั้ง video-ad-skipper.user.js' : 'Install video-ad-skipper.user.js', href: RELEASE_USERSCRIPT_URL },
          },
          {
            title: isTh ? 'พร้อมใช้งานทันที' : 'Ready to use',
            body: isTh
              ? 'รีเฟรชหน้าเว็บดูวิดีโอได้เลย บน Firefox ไม่ต้องเปิดโหมดนักพัฒนาเพิ่ม'
              : 'Refresh your video page and start watching. No extra developer toggle is needed on Firefox.',
            note: {
              type: 'success',
              text: isTh
                ? 'ใช้ได้ทั้ง Firefox บนคอมพิวเตอร์และ Firefox for Android (ต้องลง Tampermonkey ในแอปก่อน)'
                : 'Works on both Firefox desktop and Firefox for Android (install Tampermonkey inside the app first).',
            },
          },
        ];
      }

      if (isAndroid) {
        return [
          {
            title: isTh ? 'ติดตั้งเบราว์เซอร์ที่รองรับส่วนขยายจาก Google Play' : 'Install an extension-capable browser from Google Play',
            body: isTh
              ? 'Chrome และ Edge รุ่นปกติบน Android ลงส่วนขยายไม่ได้ แนะนำเลือกติดตั้งแอปใดแอปหนึ่งด้านล่างจาก Google Play'
              : 'Stock Chrome and Edge on Android do not support extensions. Install one of these browsers from Google Play.',
            links: [
              { label: 'Titanium Browser (Google Play)', href: PLAY_TITANIUM_URL },
              { label: 'Edge Canary (Google Play)', href: PLAY_EDGE_CANARY_URL, secondary: true },
              { label: 'Firefox (Google Play)', href: PLAY_FIREFOX_ANDROID_URL, secondary: true },
              { label: 'Quetta Browser (Google Play)', href: PLAY_QUETTA_URL, secondary: true },
            ],
          },
          {
            title: isTh ? 'ติดตั้ง Tampermonkey ในเบราว์เซอร์ที่เลือก' : 'Install Tampermonkey inside that browser',
            body: isTh
              ? 'เปิดแอปเบราว์เซอร์ที่เพิ่งลง แล้วเลือกกดลิงก์ติดตั้ง Tampermonkey ให้ตรงกับเบราว์เซอร์ของคุณ'
              : 'Open the browser you just installed, then install Tampermonkey from its matching store.',
            links: [
              { label: isTh ? 'Tampermonkey (Titanium / Quetta)' : 'Tampermonkey (Titanium / Quetta)', href: TAMPERMONKEY_CHROME_URL },
              { label: isTh ? 'Tampermonkey (Edge Canary)' : 'Tampermonkey (Edge Canary)', href: TAMPERMONKEY_EDGE_URL, secondary: true },
              { label: isTh ? 'Tampermonkey (Firefox)' : 'Tampermonkey (Firefox)', href: TAMPERMONKEY_FIREFOX_URL, secondary: true },
            ],
            note: {
              type: 'warning',
              text: isTh
                ? 'บนเบราว์เซอร์ตระกูล Chrome/Edge หากใช้ Tampermonkey 5.3+ ให้เปิด Developer mode และ Allow User Scripts ในหน้าส่วนขยายด้วย'
                : 'On Chromium-based browsers with Tampermonkey 5.3+, turn on Developer mode and Allow User Scripts in extension details.',
            },
          },
          {
            title: isTh ? 'กดลิงก์ติดตั้งสคริปต์แล้วกด Install' : 'Open the 1-click link and tap Install',
            body: isTh
              ? 'แตะปุ่มด้านล่างเพื่อให้ Tampermonkey เปิดหน้าติดตั้งอัตโนมัติ จากนั้นกด Install แล้วรีเฟรชหน้าเว็บดูวิดีโอ'
              : 'Tap below to open the Tampermonkey installer, tap Install, and refresh your video page.',
            cta: { label: isTh ? 'ติดตั้ง video-ad-skipper.user.js' : 'Install video-ad-skipper.user.js', href: RELEASE_USERSCRIPT_URL },
            note: {
              type: 'success',
              text: isTh
                ? 'สคริปต์จะอัปเดตเวอร์ชันใหม่ให้อัตโนมัติเมื่อมีการออก Release ใหม่'
                : 'Updates install automatically whenever a new release is published.',
            },
          },
        ];
      }

      return [
        {
          title: isTh ? 'ติดตั้งส่วนขยาย Tampermonkey' : 'Install Tampermonkey',
          body: isTh
            ? `กดปุ่มด้านล่างเพื่อติดตั้ง Tampermonkey สำหรับ ${isEdge ? 'Microsoft Edge' : 'Chrome / Brave / Opera'} (ถ้ามีอยู่แล้วกดขั้นถัดไปได้เลย)`
            : `Install Tampermonkey for ${isEdge ? 'Microsoft Edge' : 'Chrome / Brave / Opera'}. Skip ahead if it is already installed.`,
          cta: {
            label: isTh
              ? `ติดตั้ง Tampermonkey (${isEdge ? 'Edge Add-ons' : 'Chrome Web Store'})`
              : `Get Tampermonkey (${isEdge ? 'Edge Add-ons' : 'Chrome Web Store'})`,
            href: tmUrl,
          },
        },
        {
          title: isTh ? 'กดลิงก์ติดตั้งสคริปต์ (2 คลิกจบ)' : 'Open the userscript installer link',
          body: isTh
            ? 'กดปุ่มด้านล่างแล้วกดปุ่ม Install ในแท็บ Tampermonkey ที่เด้งขึ้นมา ตัวสคริปต์จะอัปเดตอัตโนมัติเมื่อมีเวอร์ชันใหม่'
            : 'Click below, then click Install in the Tampermonkey tab. Updates arrive automatically on new releases.',
          cta: { label: isTh ? 'ติดตั้ง video-ad-skipper.user.js' : 'Install video-ad-skipper.user.js', href: RELEASE_USERSCRIPT_URL },
        },
        {
          title: isTh ? 'ตรวจสอบสิทธิ์ Tampermonkey 5.3+ (กรณีสคริปต์ไม่ทำงาน)' : 'Check Tampermonkey 5.3+ setting (if needed)',
          body: isTh
            ? `ถ้าติดตั้งแล้วโฆษณายังไม่ถูกข้าม ให้เปิด ${extUrl} เปิดสวิตช์ Developer mode และเปิด Allow User Scripts ในรายละเอียดของ Tampermonkey`
            : `If the script does not run, open ${extUrl}, toggle Developer mode on, and enable Allow User Scripts inside Tampermonkey details.`,
          copyText: extUrl,
          note: {
            type: 'success',
            text: isTh
              ? 'หากสคริปต์ทำงานปกติอยู่แล้ว ไม่ต้องตั้งค่าเพิ่ม รีเฟรชหน้าเว็บดูวิดีโอได้เลย'
              : 'If it already runs, no extra toggle is needed. Refresh your video page.',
          },
        },
      ];
    }

    // Extension ZIP method
    if (isFirefox) {
      return [
        {
          title: isTh ? 'ดาวน์โหลดไฟล์ส่วนขยาย (.zip)' : 'Download the extension ZIP',
          body: isTh
            ? `กดดาวน์โหลด ${zipName} จากเวอร์ชันล่าสุด`
            : `Download ${zipName} from the latest release.`,
          cta: { label: isTh ? `ดาวน์โหลด ${zipName}` : `Download ${zipName}`, href: zipUrl },
          note: {
            type: 'warning',
            text: isTh
              ? 'ข้อจำกัดของ Firefox: การโหลดไฟล์ ZIP แบบไม่ผ่านสโตร์จะอยู่ได้ชั่วคราวจนกว่าจะปิดเบราว์เซอร์ แนะนำใช้วิธีที่ 1 (Tampermonkey) เพื่อให้ใช้งานถาวรและอัปเดตอัตโนมัติ'
              : 'Firefox only keeps unsigned ZIP add-ons temporarily until you close the browser. Method 1 (Tampermonkey) is recommended for permanent use and auto-updates.',
          },
        },
        {
          title: isTh ? 'แตกไฟล์ ZIP ออกเป็นโฟลเดอร์' : 'Extract the ZIP file',
          body: isTh
            ? 'แตกไฟล์ ZIP ลงในโฟลเดอร์ที่หาง่าย ข้างในต้องเห็นไฟล์ manifest.json โดยตรง'
            : 'Extract the ZIP into a folder and confirm manifest.json sits directly inside.',
        },
        {
          title: isTh ? 'เปิดหน้า about:debugging ใน Firefox' : 'Open about:debugging in Firefox',
          body: isTh
            ? 'คัดลอกที่อยู่ด้านล่างไปวางในแถบ URL ของ Firefox เพื่อเปิดหน้าโหลดส่วนขยายชั่วคราว'
            : 'Copy and paste the URL below into the Firefox address bar.',
          copyText: 'about:debugging#/runtime/this-firefox',
        },
        {
          title: isTh ? 'กด Load Temporary Add-on... แล้วเลือก manifest.json' : 'Click Load Temporary Add-on and pick manifest.json',
          body: isTh
            ? 'กดปุ่ม Load Temporary Add-on... แล้วเลือกไฟล์ manifest.json ในโฟลเดอร์ที่แตกไว้ จากนั้นรีเฟรชหน้าเว็บดูวิดีโอ'
            : 'Click Load Temporary Add-on..., select manifest.json from the extracted folder, and refresh your video page.',
        },
      ];
    }

    if (isAndroid) {
      return [
        {
          title: isTh ? 'ติดตั้งเบราว์เซอร์ที่รองรับไฟล์ส่วนขยายจาก Google Play' : 'Install an extension-capable browser from Google Play',
          body: isTh
            ? 'เลือกติดตั้งแอปใดแอปหนึ่งด้านล่างจาก Google Play (Chrome และ Edge รุ่นปกติบน Android ไม่รองรับการโหลดไฟล์ส่วนขยาย)'
            : 'Install one of these browsers from Google Play. Stock Chrome and Edge on Android cannot load unpacked extensions.',
          links: [
            { label: 'Titanium Browser (Google Play)', href: PLAY_TITANIUM_URL },
            { label: 'Edge Canary (Google Play)', href: PLAY_EDGE_CANARY_URL, secondary: true },
            { label: 'Quetta Browser (Google Play)', href: PLAY_QUETTA_URL, secondary: true },
          ],
        },
        {
          title: isTh ? 'ดาวน์โหลดไฟล์ ZIP เวอร์ชันล่าสุด' : 'Download the latest extension ZIP',
          body: isTh
            ? `เปิดลิงก์นี้ในเบราว์เซอร์ที่เลือก แล้วดาวน์โหลดไฟล์ ${zipName}`
            : `Download ${zipName} inside your chosen browser.`,
          cta: { label: isTh ? `ดาวน์โหลด ${zipName}` : `Download ${zipName}`, href: zipUrl },
        },
        {
          title: isTh ? 'แตกไฟล์ ZIP ออกเป็นโฟลเดอร์' : 'Extract the ZIP file to a folder',
          body: isTh
            ? 'เปิดแอปจัดการไฟล์แล้วแตกไฟล์ ZIP ให้เรียบร้อย ข้างในต้องเห็นไฟล์ manifest.json โดยตรง'
            : 'Extract the archive in your file manager and confirm manifest.json is directly inside the folder.',
          note: {
            type: 'warning',
            text: isTh
              ? 'การเลือกไฟล์ .zip โดยตรงจะไม่ทำงาน ต้องแตกไฟล์ก่อนเสมอ'
              : 'Selecting the .zip file directly will not work. Extract it first.',
          },
        },
        {
          title: isTh ? 'เปิดหน้าส่วนขยายและกด Load unpacked' : 'Open extensions page and tap Load unpacked',
          body: isTh
            ? 'เปิดหน้าส่วนขยาย (ใช้ edge://extensions หากใช้ Edge Canary) เปิดสวิตช์ Developer mode แล้วกด Load unpacked เลือกโฟลเดอร์ที่มี manifest.json'
            : 'Open the extensions page (use edge://extensions on Edge Canary), enable Developer mode, tap Load unpacked, and pick the folder containing manifest.json.',
          copyText: 'chrome://extensions',
          note: {
            type: 'info',
            text: isTh
              ? 'บางแอปบนมือถืออาจล้างส่วนขยายที่โหลดเองเมื่อปิดแอป หากหายสามารถกดโหลดโฟลเดอร์เดิมซ้ำได้'
              : 'Some mobile browsers clear unpacked extensions after restart. You can reload the same folder if needed.',
          },
        },
      ];
    }

    return [
      {
        title: isTh ? 'ดาวน์โหลดไฟล์ส่วนขยาย (.zip)' : 'Download the extension ZIP',
        body: isTh
          ? `กดปุ่มด้านล่างเพื่อดาวน์โหลด ${zipName} จาก GitHub Release ล่าสุด`
          : `Click below to download ${zipName} from the latest GitHub Release.`,
        cta: { label: isTh ? `ดาวน์โหลด ${zipName}` : `Download ${zipName}`, href: zipUrl },
      },
      {
        title: isTh ? 'แตกไฟล์ ZIP ไว้ในโฟลเดอร์ถาวร' : 'Extract the ZIP to a permanent folder',
        body: isTh
          ? 'คลิกขวาที่ไฟล์ ZIP แล้วกด Extract All แนะนำวางไว้ในโฟลเดอร์ที่จะไม่ลบหรือย้าย ข้างในต้องเห็นไฟล์ manifest.json โดยตรง'
          : 'Extract the ZIP to a folder you will keep. Confirm manifest.json sits directly inside the extracted folder.',
        note: {
          type: 'warning',
          text: isTh
            ? 'อย่าลบโฟลเดอร์หลังโหลดเข้าเบราว์เซอร์ และอย่าเลือกไฟล์ .zip โดยตรง'
            : 'Do not delete the extracted folder after loading, and do not select the .zip file itself.',
        },
      },
      {
        title: isTh ? `เปิด ${extUrl} และเปิด Developer mode` : `Open ${extUrl} and enable Developer mode`,
        body: isTh
          ? `คัดลอกลิงก์ด้านล่างไปวางในแถบ URL ของ ${isEdge ? 'Microsoft Edge' : 'Chrome / Brave / Opera'} แล้วกดเปิดสวิตช์ Developer mode`
          : `Copy the URL below into the ${isEdge ? 'Microsoft Edge' : 'Chrome / Brave / Opera'} address bar and toggle Developer mode on.`,
        copyText: extUrl,
      },
      {
        title: isTh ? 'กด Load unpacked แล้วเลือกโฟลเดอร์' : 'Click Load unpacked and select the folder',
        body: isTh
          ? 'กดปุ่ม Load unpacked (โหลดส่วนขยายที่แตกไฟล์แล้ว) แล้วเลือกโฟลเดอร์ที่มี manifest.json จากนั้นเปิดหรือรีเฟรชหน้าเว็บดูวิดีโอได้ทันที'
          : 'Click Load unpacked, select the extracted folder containing manifest.json, and refresh your video page. Done.',
        note: {
          type: 'success',
          text: isTh
            ? 'เสร็จเรียบร้อย ไม่ต้องตั้งค่าอะไรเพิ่มเติม เปิดดูวิดีโอได้เลย'
            : 'All set. No extra setup is needed, just watch your videos.',
        },
      },
    ];
  }

  function detectPlatform() {
    const ua = navigator.userAgent || '';
    if (/iPhone|iPad|iPod/i.test(ua)) {
      return { platform: 'ios', name: /iPad/i.test(ua) ? 'iPadOS (Safari)' : 'iOS (Safari)' };
    }
    if (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1) {
      return { platform: 'ios', name: 'iPadOS (Safari)' };
    }
    if (/Android/i.test(ua)) {
      return { platform: 'android', name: /Firefox\//i.test(ua) ? 'Firefox (Android)' : 'Android' };
    }
    if (/Firefox\//i.test(ua)) return { platform: 'firefox', name: 'Firefox' };
    if (/Edg\//i.test(ua)) return { platform: 'edge', name: 'Microsoft Edge' };
    if (/OPR\//i.test(ua)) return { platform: 'chrome', name: 'Opera' };
    if (navigator.brave && typeof navigator.brave.isBrave === 'function') return { platform: 'chrome', name: 'Brave' };
    if (/Chrome\//i.test(ua)) return { platform: 'chrome', name: 'Chrome' };
    return { platform: 'chrome', name: 'Chromium Browser' };
  }

  const detected = detectPlatform();
  const params = new URLSearchParams(window.location.search);
  const urlLang = params.get('lang');
  const savedLang = (() => {
    try { return localStorage.getItem('ub_lang'); } catch (e) { return null; }
  })();
  const initialLang = (urlLang === 'en' || urlLang === 'th') ? urlLang : (savedLang === 'en' || savedLang === 'th' ? savedLang : 'th');

  const savedTheme = (() => {
    try { return localStorage.getItem('ub_theme'); } catch (e) { return null; }
  })();
  const initialTheme = (savedTheme === 'dark' || savedTheme === 'light') ? savedTheme : 'dark';

  const state = {
    lang: initialLang,
    theme: initialTheme,
    platform: detected.platform,
    method: detected.platform === 'ios' ? 'ios-stay' : 'userscript',
    stepIndex: 0,
    completed: false,
    releaseTag: FALLBACK_VERSION,
    zipUrl: FALLBACK_ZIP_URL,
    releaseState: 'ready',
  };

  function el(id) {
    return document.getElementById(id);
  }

  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute('data-theme', theme);
    try { localStorage.setItem('ub_theme', theme); } catch (e) { }
    const t = I18N[state.lang];
    const btn = el('theme-toggle');
    const label = el('theme-label');
    if (btn && label) {
      const isDark = theme === 'dark';
      btn.setAttribute('aria-pressed', String(isDark));
      label.textContent = isDark ? t.themeToLight : t.themeToDark;
      btn.setAttribute('aria-label', isDark ? t.themeToLightAria : t.themeToDarkAria);
    }
    if (morphController) morphController.updateTheme();
  }

  function copyTextToClipboard(text, btn) {
    const t = I18N[state.lang];
    const markCopied = () => {
      btn.textContent = t.copiedBtn;
      btn.classList.add('is-copied');
      setTimeout(() => {
        btn.textContent = t.copyBtn;
        btn.classList.remove('is-copied');
      }, 2000);
    };

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(markCopied).catch(() => fallbackCopy(text, markCopied));
    } else {
      fallbackCopy(text, markCopied);
    }

    function fallbackCopy(val, onOk) {
      const ta = document.createElement('textarea');
      ta.value = val;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        document.execCommand('copy');
        onOk();
      } catch (e) {
        btn.textContent = t.copyFail;
      } finally {
        document.body.removeChild(ta);
      }
    }
  }

  function renderReleaseStatus() {
    const node = el('release-status');
    const orbitVer = el('orbit-version');
    const t = I18N[state.lang];
    if (orbitVer) orbitVer.textContent = state.releaseTag;
    if (!node) return;
    node.classList.remove('is-ready', 'is-fallback');
    if (state.releaseState === 'loading') {
      node.textContent = t.releaseLoading;
    } else if (state.releaseState === 'ready') {
      node.textContent = t.releaseReady(state.releaseTag);
      node.classList.add('is-ready');
    } else {
      node.textContent = t.releaseFallback(state.releaseTag);
      node.classList.add('is-fallback');
    }
  }

  function syncMethodTabsUi() {
    const t = I18N[state.lang];
    const isIos = state.platform === 'ios';
    const tabGroup = document.querySelector('.method-tabs');
    if (isIos) {
      if (!state.method.startsWith('ios-')) state.method = 'ios-stay';
      if (tabGroup) tabGroup.classList.add('is-three-col');
      el('method-label').textContent = t.methodLabelIos;
    } else {
      if (state.method.startsWith('ios-')) state.method = 'userscript';
      if (tabGroup) tabGroup.classList.remove('is-three-col');
      el('method-label').textContent = t.methodLabel;
    }

    document.querySelectorAll('.method-tab[data-method]').forEach((tab) => {
      const visible = isIos ? tab.dataset.scope === 'ios' : tab.dataset.scope !== 'ios';
      tab.hidden = !visible;
      const active = visible && tab.dataset.method === state.method;
      tab.setAttribute('aria-selected', String(active));
      tab.setAttribute('tabindex', active ? '0' : '-1');
    });
  }

  function renderStepPanel() {
    const t = I18N[state.lang];
    const steps = getSteps(state);
    const total = steps.length;
    if (state.stepIndex >= total) state.stepIndex = total - 1;

    const stepNav = el('step-nav');
    stepNav.innerHTML = '';
    steps.forEach((_, idx) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'step-pill';
      btn.textContent = String(idx + 1);
      btn.setAttribute('aria-label', t.progressText(idx + 1, total));
      if (state.completed || idx < state.stepIndex) {
        btn.classList.add('is-done');
      }
      if (!state.completed && idx === state.stepIndex) {
        btn.setAttribute('aria-current', 'step');
      }
      btn.addEventListener('click', () => {
        state.completed = false;
        state.stepIndex = idx;
        renderStepPanel();
      });
      stepNav.appendChild(btn);
    });

    const pct = state.completed ? 100 : Math.round(((state.stepIndex + 1) / total) * 100);
    el('progress-fill').style.width = `${pct}%`;
    el('progress-bar').setAttribute('aria-valuenow', String(pct));
    el('progress-text').textContent = state.completed ? t.progressDone : t.progressText(state.stepIndex + 1, total);

    const panel = el('step-panel');
    panel.setAttribute('aria-labelledby', `tab-${state.method}`);
    panel.classList.remove('is-entering');
    panel.innerHTML = '';
    void panel.offsetWidth;
    panel.classList.add('is-entering');

    if (state.completed) {
      const h = document.createElement('h3');
      h.className = 'step-heading';
      h.textContent = t.doneHeading;
      panel.appendChild(h);

      const p = document.createElement('p');
      p.className = 'step-body';
      p.textContent = t.doneBody;
      panel.appendChild(p);

      const note = document.createElement('div');
      note.className = 'step-note is-success';
      note.textContent = t.doneNote;
      panel.appendChild(note);

      const row = document.createElement('div');
      row.className = 'step-action-row';
      const issueLink = document.createElement('a');
      issueLink.className = 'action-btn';
      issueLink.href = `${REPO_URL}/issues`;
      issueLink.target = '_blank';
      issueLink.rel = 'noopener noreferrer';
      issueLink.textContent = t.doneCta;
      row.appendChild(issueLink);
      panel.appendChild(row);
    } else {
      const step = steps[state.stepIndex];
      const h = document.createElement('h3');
      h.className = 'step-heading';
      h.textContent = step.title;
      panel.appendChild(h);

      const p = document.createElement('p');
      p.className = 'step-body';
      p.textContent = step.body;
      panel.appendChild(p);

      if (step.links && step.links.length > 0) {
        const row = document.createElement('div');
        row.className = 'step-action-row';
        step.links.forEach((item) => {
          const link = document.createElement('a');
          link.className = item.secondary ? 'action-btn is-secondary' : 'action-btn';
          link.href = item.href;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          link.textContent = item.label;
          row.appendChild(link);
        });
        panel.appendChild(row);
      } else if (step.cta) {
        const row = document.createElement('div');
        row.className = 'step-action-row';
        const link = document.createElement('a');
        link.className = 'action-btn';
        link.href = step.cta.href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        link.textContent = step.cta.label;
        row.appendChild(link);
        panel.appendChild(row);
      }

      if (step.copyText) {
        const box = document.createElement('div');
        box.className = 'copy-box';
        const code = document.createElement('code');
        code.className = 'copy-code';
        code.textContent = step.copyText;
        const copyBtn = document.createElement('button');
        copyBtn.type = 'button';
        copyBtn.className = 'copy-btn';
        copyBtn.textContent = t.copyBtn;
        copyBtn.addEventListener('click', () => copyTextToClipboard(step.copyText, copyBtn));
        box.appendChild(code);
        box.appendChild(copyBtn);
        panel.appendChild(box);
      }

      if (step.note) {
        const note = document.createElement('div');
        note.className = 'step-note';
        if (step.note.type === 'warning') note.classList.add('is-warning');
        if (step.note.type === 'success') note.classList.add('is-success');
        note.textContent = step.note.text;
        panel.appendChild(note);
      }
    }

    const prevBtn = el('prev-step');
    const nextBtn = el('next-step');
    prevBtn.textContent = t.prevBtn;
    prevBtn.disabled = !state.completed && state.stepIndex === 0;

    if (state.completed) {
      nextBtn.textContent = t.restartBtn;
    } else if (state.stepIndex === total - 1) {
      nextBtn.textContent = t.finishBtn;
    } else {
      nextBtn.textContent = t.nextBtn;
    }
  }

  function renderLanguage() {
    const t = I18N[state.lang];
    document.documentElement.lang = t.htmlLang;
    document.title = t.title;
    el('skip-link').textContent = t.skipLink;
    el('primary-nav').setAttribute('aria-label', t.navAria);
    const navExcludeLabel = el('nav-exclude-label');
    if (navExcludeLabel) navExcludeLabel.textContent = t.navExcludeLabel;
    el('lang-toggle').setAttribute('aria-label', t.langToggleAria);
    el('lang-label').textContent = state.lang === 'th' ? 'TH / EN' : 'EN / ไทย';

    el('hero-line-1').textContent = t.heroLine1;
    el('hero-subtitle').textContent = t.heroSubtitle;
    el('cta-primary').textContent = t.ctaPrimary;
    el('cta-secondary').textContent = t.ctaSecondary;
    el('scroll-cue-label').textContent = t.scrollCue;

    document.querySelectorAll('[data-i18n]').forEach((node) => {
      const key = node.getAttribute('data-i18n');
      if (key && typeof t[key] === 'string') node.textContent = t[key];
    });

    el('wizard-heading').textContent = t.wizardHeading;
    el('wizard-sub').textContent = t.wizardSub;
    el('platform-label').textContent = t.platformLabel;
    el('method-label').textContent = t.methodLabel;
    el('tab-userscript-title').textContent = t.tabUserscriptTitle;
    el('tab-userscript-desc').textContent = t.tabUserscriptDesc;
    el('tab-extension-title').textContent = t.tabExtensionTitle;
    el('tab-extension-desc').textContent = t.tabExtensionDesc;
    el('tab-ios-stay-title').textContent = t.tabIosStayTitle;
    el('tab-ios-stay-badge').textContent = t.tabIosStayBadge;
    el('tab-ios-stay-desc').textContent = t.tabIosStayDesc;
    el('tab-ios-userscripts-title').textContent = t.tabIosUserscriptsTitle;
    el('tab-ios-userscripts-badge').textContent = t.tabIosUserscriptsBadge;
    el('tab-ios-userscripts-desc').textContent = t.tabIosUserscriptsDesc;
    el('tab-ios-tampermonkey-title').textContent = t.tabIosTampermonkeyTitle;
    el('tab-ios-tampermonkey-badge').textContent = t.tabIosTampermonkeyBadge;
    el('tab-ios-tampermonkey-desc').textContent = t.tabIosTampermonkeyDesc;
    el('detect-note').textContent = `${t.detectPrefix} ${detected.name}`;

    el('about-heading').textContent = t.aboutHeading;
    el('about-lead').textContent = t.aboutLead;
    const excludeHeading = el('exclude-heading');
    const excludeSub = el('exclude-sub');
    const excludeCards = el('exclude-cards');
    if (excludeHeading) excludeHeading.textContent = t.excludeHeading;
    if (excludeSub) excludeSub.textContent = t.excludeSub;
    if (excludeCards) {
      excludeCards.innerHTML = '';
      t.excludeCards.forEach((card) => {
        const article = document.createElement('article');
        article.className = 'exclude-card';

        const head = document.createElement('div');
        head.className = 'exclude-card-head';
        const badge = document.createElement('span');
        badge.className = 'exclude-badge';
        badge.textContent = card.badge;
        const h3 = document.createElement('h3');
        h3.className = 'exclude-card-title';
        h3.textContent = card.title;
        head.appendChild(badge);
        head.appendChild(h3);

        const ol = document.createElement('ol');
        ol.className = 'exclude-steps';
        card.steps.forEach((stepText) => {
          const li = document.createElement('li');
          li.textContent = stepText;
          ol.appendChild(li);
        });

        article.appendChild(head);
        article.appendChild(ol);
        excludeCards.appendChild(article);
      });
    }
    const fl = el('feature-list');
    fl.innerHTML = '';
    t.features.forEach((text) => {
      const li = document.createElement('li');
      li.textContent = text;
      fl.appendChild(li);
    });

    el('oss-heading').textContent = t.ossHeading;
    const of = el('oss-facts');
    of.innerHTML = '';
    t.ossFacts.forEach((text) => {
      const li = document.createElement('li');
      li.textContent = text;
      of.appendChild(li);
    });

    el('link-repo').textContent = t.linkRepo;
    el('link-source').textContent = t.linkSource;
    el('link-releases').textContent = t.linkReleases;
    el('link-issues').textContent = t.linkIssues;
    el('footer-readme').href = t.readmeHref;

    renderReleaseStatus();
    syncMethodTabsUi();
    applyTheme(state.theme);
    renderStepPanel();

    if (morphController) morphController.setWords(t.morphWords);
  }

  function bindControls() {
    el('lang-toggle').addEventListener('click', () => {
      state.lang = state.lang === 'th' ? 'en' : 'th';
      try { localStorage.setItem('ub_lang', state.lang); } catch (e) { }
      renderLanguage();
    });

    el('theme-toggle').addEventListener('click', () => {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
    });

    const platformBtns = Array.from(document.querySelectorAll('.choice-btn[data-platform]'));
    const syncPlatformUi = () => {
      platformBtns.forEach((b) => {
        b.setAttribute('aria-pressed', String(b.dataset.platform === state.platform));
      });
    };
    syncPlatformUi();
    platformBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.platform = btn.dataset.platform;
        state.stepIndex = 0;
        state.completed = false;
        syncPlatformUi();
        syncMethodTabsUi();
        renderStepPanel();
      });
    });

    const methodTabs = Array.from(document.querySelectorAll('.method-tab[data-method]'));
    const selectMethod = (method, focusTab = false) => {
      state.method = method;
      state.stepIndex = 0;
      state.completed = false;
      syncMethodTabsUi();
      if (focusTab) {
        const activeTab = methodTabs.find((tab) => !tab.hidden && tab.dataset.method === method);
        if (activeTab) activeTab.focus();
      }
      renderStepPanel();
    };
    syncMethodTabsUi();
    methodTabs.forEach((tab) => {
      tab.addEventListener('click', () => selectMethod(tab.dataset.method, false));
      tab.addEventListener('keydown', (e) => {
        const visibleTabs = methodTabs.filter((item) => !item.hidden);
        const visibleIdx = visibleTabs.indexOf(tab);
        if (visibleIdx === -1) return;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          selectMethod(visibleTabs[(visibleIdx + 1) % visibleTabs.length].dataset.method, true);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          selectMethod(visibleTabs[(visibleIdx - 1 + visibleTabs.length) % visibleTabs.length].dataset.method, true);
        } else if (e.key === 'Home') {
          e.preventDefault();
          selectMethod(visibleTabs[0].dataset.method, true);
        } else if (e.key === 'End') {
          e.preventDefault();
          selectMethod(visibleTabs[visibleTabs.length - 1].dataset.method, true);
        }
      });
    });

    el('prev-step').addEventListener('click', () => {
      if (state.completed) {
        state.completed = false;
        state.stepIndex = getSteps(state).length - 1;
      } else if (state.stepIndex > 0) {
        state.stepIndex -= 1;
      }
      renderStepPanel();
    });

    el('next-step').addEventListener('click', () => {
      const total = getSteps(state).length;
      if (state.completed) {
        state.completed = false;
        state.stepIndex = 0;
      } else if (state.stepIndex < total - 1) {
        state.stepIndex += 1;
      } else {
        state.completed = true;
      }
      renderStepPanel();
    });
  }

  async function fetchLatestRelease() {
    try {
      const res = await fetch(RELEASE_JSON_URL, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (data && typeof data.tag === 'string' && data.tag) {
        state.releaseTag = data.tag;
      }
      if (data && typeof data.zipUrl === 'string' && data.zipUrl) {
        state.zipUrl = data.zipUrl;
      }
      state.releaseState = 'ready';
    } catch (e) {
      state.releaseTag = FALLBACK_VERSION;
      state.zipUrl = FALLBACK_ZIP_URL;
      state.releaseState = 'ready';
    }
    renderReleaseStatus();
    renderStepPanel();
  }

  /* Smooth 3D card burst, scroll fly-past scatter, pointer tilt, and 3D depth-field canvas */
  function setupHeroMotion() {
    const track = document.querySelector('.hero-track');
    const stage = document.querySelector('.hero-stage');
    if (!track || !stage) return;

    const orbitCards = Array.from(document.querySelectorAll('.orbit-card'));
    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      orbitCards.forEach((c) => c.style.setProperty('--enter', '1'));
      return;
    }

    const startTime = performance.now();
    let targetPx = 0;
    let targetPy = 0;
    let curPx = 0;
    let curPy = 0;
    let curScroll = 0;
    let lastScroll = 0;

    // 3D depth-field background particles
    const depthCanvas = el('depth-canvas');
    const depthCtx = depthCanvas ? depthCanvas.getContext('2d') : null;
    let dw = 1280;
    let dh = 720;
    let dpr = Math.min(2, window.devicePixelRatio || 1);
    const stars = Array.from({ length: 46 }, () => ({
      x: (Math.random() - 0.5) * 1.9,
      y: (Math.random() - 0.5) * 1.5,
      z: 0.2 + Math.random() * 1.8,
      size: 1 + Math.random() * 2.2,
      hue: Math.random() > 0.4 ? 'cyan' : 'violet',
    }));

    const resizeDepth = () => {
      if (!depthCanvas || !depthCtx) return;
      const rect = stage.getBoundingClientRect();
      dw = Math.max(320, Math.round(rect.width));
      dh = Math.max(400, Math.round(rect.height));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      depthCanvas.width = dw * dpr;
      depthCanvas.height = dh * dpr;
      depthCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeDepth();
    window.addEventListener('resize', resizeDepth, { passive: true });

    const drawDepth = (scrollVel) => {
      if (!depthCtx || window.innerWidth < 768) return;
      depthCtx.clearRect(0, 0, dw, dh);
      const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
      const speed = 0.0022 + Math.abs(scrollVel) * 0.28 + curScroll * 0.008;
      const cx = dw / 2 - curPx * 38;
      const cy = dh / 2 - curPy * 26;

      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        s.z -= speed;
        if (s.z <= 0.12) {
          s.x = (Math.random() - 0.5) * 1.9;
          s.y = (Math.random() - 0.5) * 1.5;
          s.z = 2.0;
        }
        const perspective = 1 / s.z;
        const sx = cx + s.x * (dw * 0.46) * perspective;
        const sy = cy + s.y * (dh * 0.46) * perspective;
        if (sx < -20 || sx > dw + 20 || sy < -20 || sy > dh + 20) continue;

        const r = Math.min(4.2, s.size * perspective * 0.9);
        const alpha = Math.min(isDark ? 0.46 : 0.26, (1 - s.z / 2.0) * (isDark ? 0.55 : 0.34));
        depthCtx.globalAlpha = Math.max(0.03, alpha);
        depthCtx.fillStyle = s.hue === 'cyan'
          ? (isDark ? '#38BDF8' : '#0284C7')
          : (isDark ? '#818CF8' : '#6366F1');
        depthCtx.beginPath();
        depthCtx.arc(sx, sy, r, 0, Math.PI * 2);
        depthCtx.fill();
      }
      depthCtx.globalAlpha = 1;
    };

    // Per-card interactive cursor 3D tilt + holographic specular sheen
    orbitCards.forEach((card) => {
      card.addEventListener('pointermove', (e) => {
        const rect = card.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width;
        const ny = (e.clientY - rect.top) / rect.height;
        card.style.setProperty('--card-rx', `${((0.5 - ny) * 26).toFixed(2)}deg`);
        card.style.setProperty('--card-ry', `${((nx - 0.5) * 26).toFixed(2)}deg`);
        card.style.setProperty('--mx', `${(nx * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(ny * 100).toFixed(1)}%`);
      });
      card.addEventListener('pointerleave', () => {
        card.style.setProperty('--card-rx', '0deg');
        card.style.setProperty('--card-ry', '0deg');
        card.style.setProperty('--mx', '50%');
        card.style.setProperty('--my', '50%');
      });
    });

    // Subtle 3D hover tilt on wizard controls and OSS panel
    document.querySelectorAll('.choice-btn, .method-tab, .oss-panel').forEach((node) => {
      node.addEventListener('pointermove', (e) => {
        if (window.innerWidth < 960) return;
        const rect = node.getBoundingClientRect();
        const nx = (e.clientX - rect.left) / rect.width - 0.5;
        const ny = (e.clientY - rect.top) / rect.height - 0.5;
        node.style.setProperty('--tilt-rx', `${(-ny * 6).toFixed(2)}deg`);
        node.style.setProperty('--tilt-ry', `${(nx * 6).toFixed(2)}deg`);
      });
      node.addEventListener('pointerleave', () => {
        node.style.setProperty('--tilt-rx', '0deg');
        node.style.setProperty('--tilt-ry', '0deg');
      });
    });

    // Cycle active browser chip inside Multi-Browser card
    const browserChips = Array.from(document.querySelectorAll('#browser-cycle .browser-chip'));
    if (browserChips.length > 0) {
      let activeIdx = 0;
      setInterval(() => {
        browserChips.forEach((c, i) => c.classList.toggle('is-active', i === activeIdx));
        activeIdx = (activeIdx + 1) % browserChips.length;
      }, 1700);
    }

    const onPointerMove = (e) => {
      if (window.innerWidth < 1120) return;
      targetPx = (e.clientX / window.innerWidth) * 2 - 1;
      targetPy = (e.clientY / window.innerHeight) * 2 - 1;
    };

    const tick = (now) => {
      const rect = track.getBoundingClientRect();
      const maxScroll = Math.max(1, track.offsetHeight - window.innerHeight);
      const rawScroll = window.innerWidth < 1120 ? 0 : Math.min(1, Math.max(0, -rect.top / maxScroll));
      curScroll += (rawScroll - curScroll) * 0.14;
      const scrollVel = curScroll - lastScroll;
      lastScroll = curScroll;

      curPx += (targetPx - curPx) * 0.08;
      curPy += (targetPy - curPy) * 0.08;

      stage.style.setProperty('--scroll-p', curScroll.toFixed(4));
      stage.style.setProperty('--px', curPx.toFixed(4));
      stage.style.setProperty('--py', curPy.toFixed(4));

      // Smooth staggered 3D burst-in entry (ease-out quint) without locking CSS transform
      const elapsed = now - startTime;
      const hideAfterScroll = curScroll >= 0.72;
      orbitCards.forEach((card) => {
        const delay = Number(card.dataset.enterDelay || 0);
        const t = Math.min(1, Math.max(0, (elapsed - delay) / 1150));
        const eased = 1 - Math.pow(1 - t, 4);
        card.style.setProperty('--enter', eased.toFixed(4));
        card.classList.toggle('is-hidden-scroll', hideAfterScroll);
      });

      drawDepth(scrollVel);
      requestAnimationFrame(tick);
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    requestAnimationFrame(tick);
  }

  function setupScrollReveals() {
    const nodes = Array.from(document.querySelectorAll('.reveal-3d'));
    if (nodes.length === 0) return;

    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion || typeof IntersectionObserver !== 'function') {
      nodes.forEach((n) => n.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -30px 0px' });

    nodes.forEach((n) => observer.observe(n));
  }

  /* HiDPI Particle-Morphing Kinetic Headline Canvas */
  function createMorphController() {
    const canvas = el('morph-canvas');
    const staticEl = el('morph-static');
    const srEl = el('morph-sr');
    if (!canvas) return null;

    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduceMotion) {
      return {
        setWords(words) {
          if (words[0]) {
            staticEl.textContent = words[0];
            srEl.textContent = words[0];
          }
        },
        updateTheme() {},
      };
    }

    const ctx = canvas.getContext('2d');
    const off = document.createElement('canvas');
    const offCtx = off.getContext('2d', { willReadFrequently: true });

    let words = I18N[state.lang].morphWords;
    let wordIdx = 0;
    let width = 560;
    let height = 100;
    let dpr = Math.min(2, window.devicePixelRatio || 1);
    let particles = [];
    let phase = 'hold'; // 'hold' -> 'morph'
    let phaseTime = performance.now();
    let palette = { text: '#0369A1', particleA: '#0284C7', particleB: '#6366F1' };
    let fontLoaded = false;

    const readPalette = () => {
      const dark = document.documentElement.getAttribute('data-theme') === 'dark';
      palette = dark
        ? { text: '#38BDF8', particleA: '#38BDF8', particleB: '#A78BFA' }
        : { text: '#0369A1', particleA: '#0284C7', particleB: '#4F46E5' };
    };

    const resize = () => {
      const rect = canvas.parentElement.getBoundingClientRect();
      width = Math.max(240, Math.round(rect.width));
      height = Math.max(64, Math.round(rect.height));
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      off.width = width;
      off.height = height;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const getFontSpec = () => {
      const size = Math.max(30, Math.min(58, Math.round(width * 0.115)));
      return `700 ${size}px 'Google Sans', 'Anuphan', sans-serif`;
    };

    const sampleWord = (word) => {
      offCtx.clearRect(0, 0, width, height);
      offCtx.fillStyle = '#000';
      offCtx.font = getFontSpec();
      offCtx.textAlign = 'center';
      offCtx.textBaseline = 'middle';
      offCtx.fillText(word, width / 2, height / 2 + 2);

      const img = offCtx.getImageData(0, 0, width, height).data;
      const step = width < 380 ? 4 : 5;
      const pts = [];
      for (let y = 0; y < height; y += step) {
        for (let x = 0; x < width; x += step) {
          if (img[(y * width + x) * 4 + 3] > 110) {
            pts.push({ x, y });
          }
        }
      }
      // Cap particle count for 60fps mobile smoothness
      const maxPts = 380;
      if (pts.length > maxPts) {
        const stride = pts.length / maxPts;
        const sampled = [];
        for (let i = 0; i < maxPts; i++) sampled.push(pts[Math.floor(i * stride)]);
        return sampled;
      }
      return pts;
    };

    const morphTo = (word, scatter = true) => {
      const targets = sampleWord(word);
      srEl.textContent = word;
      staticEl.textContent = word;

      const count = Math.max(targets.length, particles.length);
      const next = [];
      for (let i = 0; i < count; i++) {
        const target = targets[i % targets.length];
        const prev = particles[i] || {
          x: width / 2 + (Math.random() - 0.5) * 180,
          y: height / 2 + (Math.random() - 0.5) * 60,
          vx: 0,
          vy: 0,
          r: 1.4 + Math.random() * 1.4,
          colorPick: Math.random(),
        };
        if (scatter) {
          prev.vx += (Math.random() - 0.5) * 12;
          prev.vy += (Math.random() - 0.5) * 9;
        }
        prev.tx = target.x;
        prev.ty = target.y;
        prev.active = i < targets.length;
        next.push(prev);
      }
      particles = next.slice(0, Math.max(targets.length, 220));
      phase = 'morph';
      phaseTime = performance.now();
    };

    const draw = (now) => {
      ctx.clearRect(0, 0, width, height);

      const elapsed = now - phaseTime;
      const word = words[wordIdx];

      if (phase === 'morph') {
        let settledCount = 0;
        for (let i = 0; i < particles.length; i++) {
          const p = particles[i];
          const dx = p.tx - p.x;
          const dy = p.ty - p.y;
          p.vx = (p.vx + dx * 0.14) * 0.72;
          p.vy = (p.vy + dy * 0.14) * 0.72;
          p.x += p.vx;
          p.y += p.vy;
          if (Math.abs(dx) < 1.2 && Math.abs(dy) < 1.2) settledCount++;

          const alpha = p.active ? Math.min(1, 0.35 + (elapsed / 420) * 0.65) : Math.max(0, 0.5 - elapsed / 450);
          if (alpha <= 0.02) continue;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = p.colorPick > 0.38 ? palette.particleA : palette.particleB;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fill();
        }

        // Blend crisp text glyph cleanly once particles arrive so Thai vowels/tone marks are razor-sharp
        if (elapsed > 380) {
          const textAlpha = Math.min(1, (elapsed - 380) / 340);
          ctx.globalAlpha = textAlpha;
          ctx.fillStyle = palette.text;
          ctx.font = getFontSpec();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(word, width / 2, height / 2 + 2);
        }

        if (elapsed > 780 || (elapsed > 580 && settledCount > particles.length * 0.9)) {
          phase = 'hold';
          phaseTime = now;
        }
      } else {
        ctx.globalAlpha = 1;
        ctx.fillStyle = palette.text;
        ctx.font = getFontSpec();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(word, width / 2, height / 2 + 2);

        if (elapsed > 2300) {
          wordIdx = (wordIdx + 1) % words.length;
          morphTo(words[wordIdx], true);
        }
      }

      ctx.globalAlpha = 1;
      requestAnimationFrame(draw);
    };

    const start = () => {
      if (fontLoaded) return;
      fontLoaded = true;
      readPalette();
      resize();
      // Start with an explosive intro assembly
      particles = Array.from({ length: 280 }, () => ({
        x: width / 2 + (Math.random() - 0.5) * width * 0.9,
        y: height / 2 + (Math.random() - 0.5) * height * 1.9,
        vx: 0,
        vy: 0,
        tx: width / 2,
        ty: height / 2,
        r: 1.5 + Math.random() * 1.5,
        colorPick: Math.random(),
        active: true,
      }));
      morphTo(words[wordIdx], false);
      requestAnimationFrame(draw);
    };

    let resizeTimer = null;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        resize();
        morphTo(words[wordIdx], false);
      }, 160);
    });

    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(start).catch(start);
      setTimeout(start, 1200);
    } else {
      start();
    }

    return {
      setWords(nextWords) {
        words = nextWords;
        wordIdx = 0;
        if (fontLoaded) morphTo(words[0], true);
      },
      updateTheme() {
        readPalette();
      },
    };
  }

  let morphController = null;
  bindControls();
  morphController = createMorphController();
  renderLanguage();
  setupHeroMotion();
  setupScrollReveals();
  fetchLatestRelease();
})();
