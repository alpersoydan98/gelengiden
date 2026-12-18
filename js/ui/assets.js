// =========================================================================
// GORSEL VE MASKOT VARLIKLARI (GELENGI & MEVCUT TASARIM SVG'LERI)
// Tasarim guncellendiginde yalnizca bu dosya duzenlenerek degistirilebilir.
// =========================================================================
window.App = window.App || {};

window.App.ASSETS = {
  gelengiSVG: [
    '<svg viewBox="0 0 200 280" class="w-full h-full">',
    '  <path d="M74 228 Q50 236 42 246 Q42 252 62 249 L85 245 Z" fill="#8A5739"/>',
    '  <path d="M88 86 C68 118 68 188 78 242 L130 242 C136 205 135 152 126 118 C124 102 124 90 118 82 Z" fill="#8E5B3E"/>',
    '  <path d="M114 126 C125 146 130 185 128 232 L114 232 C115 190 110 155 106 132 Z" fill="#DFBDA4"/>',
    '  <ellipse cx="77" cy="166" rx="2.5" ry="4.5" fill="#B1876C" transform="rotate(-8 77 166)"/>',
    '  <ellipse cx="83" cy="178" rx="2.8" ry="5" fill="#B1876C"/>',
    '  <ellipse cx="76" cy="191" rx="2.5" ry="4.5" fill="#B1876C"/>',
    '  <ellipse cx="86" cy="196" rx="3" ry="5" fill="#B1876C"/>',
    '  <ellipse cx="80" cy="208" rx="2.8" ry="4.5" fill="#B1876C"/>',
    '  <ellipse cx="90" cy="216" rx="2.6" ry="4" fill="#B1876C"/>',
    '  <path d="M86 68 C88 46 124 44 134 62 C142 74 146 82 140 90 C134 98 118 102 98 96 Z" fill="#8E5B3E"/>',
    '  <path d="M100 84 C112 76 134 78 139 87 C137 98 118 102 103 95 Z" fill="#BC967B"/>',
    '  <circle cx="137" cy="79" r="2.5" fill="#593524"/>',
    '  <ellipse cx="122" cy="68" rx="5.5" ry="4.2" fill="#141414" transform="rotate(-15 122 68)"/>',
    '  <circle cx="123.5" cy="67" r="1.2" fill="#ffffff"/>',
    '  <path d="M104 106 C116 106 128 100 137 91 C141 93 139 102 128 110 C118 116 106 116 102 110 Z" fill="#8A5739"/>',
    '  <ellipse cx="124" cy="240" rx="18" ry="4.5" fill="#804E33"/>',
    '  <ellipse cx="122" cy="246" rx="19" ry="4.5" fill="#8A5739"/>',
    '  <polygon points="104,24 148,32 108,48 64,38" fill="#151515"/>',
    '  <path d="M82 40 L84 54 C96 60 116 58 124 51 L126 39 Z" fill="#222222"/>',
    '  <path d="M104 34 L73 46 L72 64" fill="none" stroke="#FFD000" stroke-width="3" stroke-linecap="round"/>',
    '  <polygon points="69,62 75,62 77,73 67,73" fill="#FFD000"/>',
    '</svg>'
  ].join('\n'),

  mukavemetImgSVG: [
    '<svg viewBox="0 0 200 220" class="w-full h-full" preserveAspectRatio="xMidYMid slice">',
    '  <rect width="200" height="105" fill="#EAE2C8"/>',
    '  <rect y="105" width="200" height="115" fill="#2A589C"/>',
    '  <polygon points="0,220 95,125 140,145 75,220" fill="#9299A5"/>',
    '  <polygon points="95,125 140,145 92,220 55,220" fill="#5D6B7D"/>',
    '  <line x1="95" y1="125" x2="55" y2="220" stroke="#CBD5E1" stroke-width="1.5"/>',
    '  <line x1="115" y1="135" x2="72" y2="220" stroke="#94A3B8" stroke-width="1"/>',
    '  <text x="100" y="24" text-anchor="middle" font-size="18" font-weight="900" fill="#5B1B24" font-family="sans-serif">CİSİMLERİN</text>',
    '  <text x="100" y="43" text-anchor="middle" font-size="18" font-weight="900" fill="#5B1B24" font-family="sans-serif">MUKAVEMETİ</text>',
    '  <text x="100" y="60" text-anchor="middle" font-size="9" font-style="italic" fill="#334155">6. Basımdan Çeviri</text>',
    '  <text x="100" y="79" text-anchor="middle" font-size="7.5" font-weight="700" fill="#1e293b">Ferdinand P. Beer &amp; E. Russell Johnston, Jr.</text>',
    '  <text x="100" y="90" text-anchor="middle" font-size="7.5" font-weight="700" fill="#1e293b">John T. Dewolf &amp; David F. Mazurek</text>',
    '  <polygon points="154,126 160,134 170,130 171,140 181,141 177,150 185,157 177,163 180,173 170,174 167,183 158,179 152,186 146,178 136,181 135,171 126,168 131,159 124,151 133,145 131,135 141,136 145,127" fill="#D93829"/>',
    '  <text x="155" y="154" text-anchor="middle" font-size="7.5" font-weight="900" fill="#fff">EKONOMİK</text>',
    '  <text x="155" y="164" text-anchor="middle" font-size="7.5" font-weight="900" fill="#fff">BASKI</text>',
    '  <text x="160" y="200" text-anchor="middle" font-size="6.5" fill="#fff">Çevirenler: Ayşe &amp; Özgün Soyuçok</text>',
    '</svg>'
  ].join('\n'),

  scannerImgSVG: [
    '<svg viewBox="0 0 200 200" class="w-full h-full" preserveAspectRatio="xMidYMid slice">',
    '  <rect width="200" height="200" fill="#1D4E9E"/>',
    '  <rect x="8" y="34" width="112" height="144" rx="4" fill="#D6C69F"/>',
    '  <rect x="26" y="42" width="76" height="16" fill="#222" opacity="0.1"/>',
    '  <text x="64" y="68" text-anchor="middle" font-size="7.5" font-weight="700" fill="#333">CR-Scan Ferret 3D Scanner</text>',
    '  <line x1="64" y1="88" x2="64" y2="145" stroke="#333" stroke-width="3"/>',
    '  <rect x="44" y="84" width="40" height="10" rx="2" fill="#333"/>',
    '  <line x1="64" y1="145" x2="48" y2="162" stroke="#333" stroke-width="2.5"/>',
    '  <line x1="64" y1="145" x2="80" y2="162" stroke="#333" stroke-width="2.5"/>',
    '  <rect x="92" y="14" width="102" height="26" rx="8" fill="#1E2025"/>',
    '  <circle cx="110" cy="27" r="6" fill="#0B0C0E" stroke="#3B4252" stroke-width="1.5"/>',
    '  <circle cx="144" cy="27" r="7" fill="#0B0C0E" stroke="#3B4252" stroke-width="1.5"/>',
    '  <circle cx="176" cy="27" r="6" fill="#0B0C0E" stroke="#3B4252" stroke-width="1.5"/>',
    '  <rect x="136" y="40" width="14" height="82" rx="4" fill="#17191C"/>',
    '  <path d="M143 122 L116 172 M143 122 L144 176 M143 122 L175 170" stroke="#181A1E" stroke-width="6" stroke-linecap="round"/>',
    '</svg>'
  ].join('\n'),

  arduinoImgSVG: [
    '<svg viewBox="0 0 200 180" class="w-full h-full" preserveAspectRatio="xMidYMid slice">',
    '  <rect width="200" height="180" fill="#EAE6DF"/>',
    '  <rect x="42" y="45" width="132" height="92" rx="4" fill="#0E6D86" transform="rotate(-6 108 91)"/>',
    '  <rect x="26" y="54" width="32" height="26" rx="2" fill="#B8C2CC" transform="rotate(-6 42 67)"/>',
    '  <rect x="28" y="106" width="24" height="20" rx="2" fill="#1F2937" transform="rotate(-6 40 116)"/>',
    '  <rect x="86" y="90" width="65" height="18" rx="2" fill="#111827" transform="rotate(-6 118 99)"/>',
    '  <text x="115" y="76" text-anchor="middle" font-size="11" font-weight="900" fill="#FFFFFF" transform="rotate(-6 115 76)">ARDUINO UNO</text>',
    '  <circle cx="88" cy="64" r="5" fill="#F8FAFC"/>',
    '  <path d="M0 10 C32 22 46 38 44 58 C42 74 20 82 0 76 Z" fill="#DDB89C"/>',
    '</svg>'
  ].join('\n'),

  kumpasImgSVG: [
    '<svg viewBox="0 0 200 180" class="w-full h-full" preserveAspectRatio="xMidYMid slice">',
    '  <rect width="200" height="180" fill="#D4B78B"/>',
    '  <line x1="0" y1="45" x2="200" y2="45" stroke="#C5A575" stroke-width="1"/>',
    '  <line x1="0" y1="115" x2="200" y2="115" stroke="#C5A575" stroke-width="1"/>',
    '  <rect x="52" y="10" width="34" height="165" fill="#A6ADB7" transform="rotate(-6 69 90)"/>',
    '  <polygon points="0,30 58,28 58,42 18,48" fill="#8C939E"/>',
    '  <polygon points="0,58 60,55 60,68 22,74" fill="#8C939E"/>',
    '  <rect x="34" y="48" width="96" height="58" rx="6" fill="#B8BEC7" stroke="#525864" stroke-width="2" transform="rotate(84 82 77)"/>',
    '  <rect x="52" y="56" width="54" height="32" rx="3" fill="#9CA89A" transform="rotate(84 79 72)"/>',
    '  <text x="79" y="77" text-anchor="middle" font-size="15" font-weight="800" fill="#182018" font-family="monospace" transform="rotate(84 79 72)">10.57</text>',
    '</svg>'
  ].join('\n'),

  monsterClosedSVG: [
    '<svg viewBox="0 0 320 220" class="w-full h-full" preserveAspectRatio="xMidYMid slice">',
    '  <rect width="320" height="220" fill="#CDB495"/>',
    '  <path d="M10 30 Q90 60 150 20 T290 40" fill="none" stroke="#18181b" stroke-width="4"/>',
    '  <polygon points="36,52 284,52 308,162 12,162" fill="#23252A"/>',
    '  <polygon points="12,162 308,162 302,174 18,174" fill="#15171A"/>',
    '  <polygon points="160,92 174,102 168,116 152,116 146,102" fill="#22C55E"/>',
    '  <polygon points="160,97 167,104 164,111 156,111 153,104" fill="#111827"/>',
    '</svg>'
  ].join('\n'),

  monsterOpenSVG: [
    '<svg viewBox="0 0 240 200" class="w-full h-full" preserveAspectRatio="xMidYMid slice">',
    '  <rect width="240" height="200" fill="#1F242D"/>',
    '  <rect x="26" y="10" width="188" height="112" rx="4" fill="#111827" stroke="#000" stroke-width="4"/>',
    '  <rect x="34" y="18" width="172" height="96" fill="#2A3E52"/>',
    '  <g fill="#E2E8F0" opacity="0.8">',
    '    <rect x="40" y="24" width="10" height="10" rx="1"/><rect x="56" y="24" width="10" height="10" rx="1"/><rect x="72" y="24" width="10" height="10" rx="1"/>',
    '    <rect x="40" y="40" width="10" height="10" rx="1"/><rect x="56" y="40" width="10" height="10" rx="1"/><rect x="72" y="40" width="10" height="10" rx="1"/>',
    '    <rect x="40" y="56" width="10" height="10" rx="1"/><rect x="56" y="56" width="10" height="10" rx="1"/>',
    '  </g>',
    '  <polygon points="26,122 214,122 232,190 8,190" fill="#18191C"/>',
    '  <polygon points="34,132 206,132 216,164 24,164" fill="#27272A" stroke="#EF4444" stroke-width="1"/>',
    '  <rect x="92" y="168" width="56" height="18" rx="2" fill="#27272A" stroke="#3F3F46"/>',
    '</svg>'
  ].join('\n'),

  recepAvatarSVG: [
    '<svg viewBox="0 0 100 100" class="w-full h-full">',
    '  <rect width="100" height="100" fill="#F3E6D8"/>',
    '  <ellipse cx="50" cy="54" rx="34" ry="42" fill="#D49B72"/>',
    '  <path d="M18 40 C20 12 80 12 82 40 L82 20 L18 20 Z" fill="#1B1410"/>',
    '  <path d="M18 58 C22 92 78 92 82 58 C78 74 64 82 50 82 C36 82 22 74 18 58 Z" fill="#231914"/>',
    '  <path d="M26 37 Q50 32 74 37" stroke="#18110E" stroke-width="5" fill="none" stroke-linecap="round"/>',
    '  <ellipse cx="36" cy="46" rx="5" ry="3.2" fill="#1B1410"/>',
    '  <ellipse cx="64" cy="46" rx="5" ry="3.2" fill="#1B1410"/>',
    '  <path d="M50 44 L47 60 L54 61" stroke="#A66D4B" stroke-width="2" fill="none"/>',
    '  <path d="M40 72 Q50 75 60 72" stroke="#8C4F3E" stroke-width="3" fill="none" stroke-linecap="round"/>',
    '</svg>'
  ].join('\n'),

  mountAll: function () {
    var A = window.App.ASSETS;
    document.querySelectorAll('[data-mascot]').forEach(function (el) { el.innerHTML = A.gelengiSVG; });
    document.querySelectorAll('[data-monster-closed]').forEach(function (el) { el.innerHTML = A.monsterClosedSVG; });
    document.querySelectorAll('[data-monster-open]').forEach(function (el) { el.innerHTML = A.monsterOpenSVG; });
    document.querySelectorAll('[data-recep-avatar]').forEach(function (el) {
      var badge = el.querySelector('span');
      el.innerHTML = A.recepAvatarSVG;
      if (badge) el.appendChild(badge);
    });
  }
};
