/* أيقونات خطية موحّدة لواجهة SASTV (رسم أصلي، 24×24) */
(function () {
  var P = {
    quran: '<path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5Z"/><path d="M12 6.5v13"/><path d="M6 9h3M6 12h3M15 9h3M15 12h3"/>',
    beads: '<circle cx="12" cy="4" r="1.6"/><circle cx="17.2" cy="6.2" r="1.6"/><circle cx="19.3" cy="11.4" r="1.6"/><circle cx="6.8" cy="6.2" r="1.6"/><circle cx="4.7" cy="11.4" r="1.6"/><circle cx="6.8" cy="16.4" r="1.6"/><circle cx="17.2" cy="16.4" r="1.6"/><path d="M12 18.2v3.3M10.4 21.5h3.2"/>',
    crescent: '<path d="M19 14.5A8 8 0 1 1 9.5 5a6.5 6.5 0 0 0 9.5 9.5Z"/><path d="m17 3 .7 1.6 1.6.7-1.6.7L17 7.6l-.7-1.6-1.6-.7 1.6-.7Z"/>',
    gamepad: '<path d="M7 8h10a4 4 0 0 1 4 4v2.5a2.5 2.5 0 0 1-4.4 1.6L15 14H9l-1.6 2.1A2.5 2.5 0 0 1 3 14.5V12a4 4 0 0 1 4-4Z"/><path d="M8 10.5v3M6.5 12h3"/><circle cx="15.5" cy="11" r=".6"/><circle cx="17" cy="12.8" r=".6"/>',
    ball: '<circle cx="12" cy="12" r="8.5"/><path d="m12 8.2 3.2 2.3-1.2 3.8h-4l-1.2-3.8Z"/><path d="M12 8.2V3.6M15.2 10.5l4.3-1.4M14 14.3l2.7 3.6M10 14.3l-2.7 3.6M8.8 10.5 4.5 9.1"/>',
    apps: '<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>',
    sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9M4 12h5M13 12h7"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/><circle cx="11" cy="12" r="2"/>',
    sunrise: '<path d="M3 18h18M6 18a6 6 0 0 1 12 0"/><path d="M12 3v4M5 8l1.8 1.8M19 8l-1.8 1.8M8.5 5.5 12 3l3.5 2.5"/><path d="M3 21h18"/>',
    moon: '<path d="M20 14.5A8.5 8.5 0 1 1 9.5 4 7 7 0 0 0 20 14.5Z"/>',
    mosque: '<path d="M7 20v-6a5 5 0 0 1 10 0v6"/><path d="M12 9V6.5M12 4.5v.01"/><path d="M3 20V10.5M3 9l.01 0M21 20V10.5M21 9l.01 0"/><path d="M2 20h20M10.5 20v-3a1.5 1.5 0 0 1 3 0v3"/>',
    bed: '<path d="M3 19V6M21 19v-5a3 3 0 0 0-3-3h-7v8M3 16h18"/><circle cx="7" cy="12" r="2"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4Z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8.5 20h7M9.5 17h5"/>',
    xo: '<path d="M9 3v18M15 3v18M3 9h18M3 15h18" opacity=".55"/><path d="m4.5 4.5 3 3m0-3-3 3"/><circle cx="18" cy="18" r="1.8"/>',
    cards: '<rect x="3.5" y="6" width="10" height="14" rx="2" transform="rotate(-8 8.5 13)"/><rect x="10.5" y="4" width="10" height="14" rx="2" transform="rotate(8 15.5 11)"/><path d="m15.5 9.5 1 2-1 2-1-2Z"/>',
    pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21Z"/><circle cx="12" cy="10" r="2.3"/>',
    compass: '<circle cx="12" cy="12" r="8.5"/><path d="m15 9-1.8 4.2L9 15l1.8-4.2Z"/>',
    sunhalf: '<path d="M4 17h16M7 17a5 5 0 0 1 10 0"/><path d="M12 7V5M6.3 9.3 5 8M17.7 9.3 19 8"/>',
    hdmi: '<rect x="3" y="8" width="18" height="8" rx="1.5"/><path d="M6 16l1.5 2h9L18 16M7 11h10"/>',
    antenna: '<rect x="3" y="8" width="18" height="12" rx="2"/><path d="m8 3 4 5 4-5M7 20v1M17 20v1"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7"/>',
    speaker: '<path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4Z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
    bell: '<path d="M6.5 16V11a5.5 5.5 0 0 1 11 0v5l1.5 2H5Z"/><path d="M10 20.5a2 2 0 0 0 4 0"/>',
    hourglass: '<path d="M7 3h10M7 21h10M8 3c0 5 8 5 8 9s-8 4-8 9M16 3c0 5-8 5-8 9s8 4 8 9"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    image: '<rect x="3.5" y="5" width="17" height="14" rx="2"/><circle cx="9" cy="10" r="1.6"/><path d="m4 17 5-4.5 3.5 3 3-2.5 4.5 4"/>',
    city: '<path d="M3 20h18M5 20V9h5v11M10 20V4h6v16M16 20v-8h3v8"/><path d="M7 12h1M7 15h1M12.5 7h1M12.5 10h1M12.5 13h1"/>',
    sparkle: '<path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8Z"/><path d="m18.5 15 .7 1.8 1.8.7-1.8.7-.7 1.8-.7-1.8-1.8-.7 1.8-.7Z"/>',
    cloud: '<path d="M7 18h10a4 4 0 0 0 .4-8A5.5 5.5 0 0 0 6.6 11 3.5 3.5 0 0 0 7 18Z"/>',
    shuffle: '<path d="M3 7h3.5c4 0 6.5 10 11 10H21M3 17h3.5c1.7 0 3-1.7 4.2-3.8M13.3 9.8C14.5 8.1 15.8 7 17.5 7H21"/><path d="m18.5 4.5 2.5 2.5-2.5 2.5M18.5 14.5l2.5 2.5-2.5 2.5"/>',
    play: '<path d="M8 5.5v13l10.5-6.5Z"/>',
    tv: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M12 17v4"/>',
    phone: '<rect x="7" y="3" width="10" height="18" rx="2.2"/><path d="M11 18h2"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.01"/>',
    back: '<path d="M14 6l6 6-6 6M20 12H5"/>',
    download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M5 19h14"/>',
    star: '<path d="m12 3.5 2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8L3.5 9.7l5.9-.9Z"/>',
    check: '<circle cx="12" cy="12" r="8.5"/><path d="m8 12.2 2.7 2.7L16.2 9.4"/>',
    globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.3 2.4 3.4 5.2 3.4 8.5s-1.1 6.1-3.4 8.5c-2.3-2.4-3.4-5.2-3.4-8.5S9.7 5.9 12 3.5Z"/>',
    calc: '<rect x="5" y="3" width="14" height="18" rx="2.5"/><path d="M8 7h8M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>',
    quote: '<path d="M10 7H6.5A1.5 1.5 0 0 0 5 8.5V12h5V7ZM10 12c0 3-1.5 4.5-4 5M19 7h-3.5A1.5 1.5 0 0 0 14 8.5V12h5V7ZM19 12c0 3-1.5 4.5-4 5"/>',
    heart: '<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20Z"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5M12 14.5v2.5"/>',
    coin: '<ellipse cx="12" cy="7" rx="7" ry="3"/><path d="M5 7v5c0 1.7 3.1 3 7 3s7-1.3 7-3V7M5 12v5c0 1.7 3.1 3 7 3s7-1.3 7-3v-5"/>',
    moon2: '<path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z"/>',
    save: '<path d="M5 4h11l3 3v13H5z"/><path d="M8 4v5h7V4M8 20v-6h8v6"/>'
  };
  window.icon = function (name, cls) {
    return '<svg class="icn' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (P[name] || P.star) + '</svg>';
  };
  // أيقونات الطقس المتحركة (رسم أصلي). الحركة بالـ CSS (تدوير وإزاحة وشفافية) فهي خفيفة حتى على التلفزيونات الضعيفة
  var CLOUD = 'M20 46h26a10 10 0 0 0 1.5-19.9A14 14 0 0 0 20.6 24 11 11 0 0 0 20 46Z';
  function cloud(cls, fill, dx, dy, sc) {
    return '<g class="' + cls + '" transform="translate(' + (dx || 0) + ' ' + (dy || 0) + ') scale(' + (sc || 1) + ')"><path d="' + CLOUD + '" fill="' + fill + '"/></g>';
  }
  function sun(cx, cy, r) {
    var rays = '';
    for (var i = 0; i < 8; i++) { var a = i * Math.PI / 4, x1 = cx + Math.cos(a) * (r + 4), y1 = cy + Math.sin(a) * (r + 4), x2 = cx + Math.cos(a) * (r + 9), y2 = cy + Math.sin(a) * (r + 9); rays += '<path d="M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + 'L' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '"/>'; }
    return '<g class="wx-rays" style="transform-origin:' + cx + 'px ' + cy + 'px" stroke="#FFC94A" stroke-width="3" stroke-linecap="round">' + rays + '</g><circle class="wx-sun" style="transform-origin:' + cx + 'px ' + cy + 'px" cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="#FFC94A"/>';
  }
  function moon(cx, cy, r) {
    return '<path class="wx-moon" d="M' + (cx + r * .35) + ' ' + (cy - r) + 'A' + r + ' ' + r + ' 0 1 0 ' + (cx + r) + ' ' + (cy + r * .35) + 'A' + (r * .78) + ' ' + (r * .78) + ' 0 0 1 ' + (cx + r * .35) + ' ' + (cy - r) + 'Z" fill="#F5E6B8"/>';
  }
  function star(x, y, d, s) { return '<path class="wx-star" style="animation-delay:' + d + 's;transform-origin:' + x + 'px ' + y + 'px" d="M' + x + ' ' + (y - s) + 'L' + (x + s * .3) + ' ' + (y - s * .3) + 'L' + (x + s) + ' ' + y + 'L' + (x + s * .3) + ' ' + (y + s * .3) + 'L' + x + ' ' + (y + s) + 'L' + (x - s * .3) + ' ' + (y + s * .3) + 'L' + (x - s) + ' ' + y + 'L' + (x - s * .3) + ' ' + (y - s * .3) + 'Z" fill="#FFF4D6"/>'; }
  function drops(color, n) {
    var o = '';
    for (var i = 0; i < n; i++) o += '<path class="wx-drop" style="animation-delay:' + (i * .33).toFixed(2) + 's" d="M' + (24 + i * 8) + ' 50l-2.5 7" stroke="' + color + '" stroke-width="3" stroke-linecap="round"/>';
    return o;
  }
  window.wxIcon = function (w, night) {
    var g = '';
    if (w === 'clear') g = night ? moon(30, 30, 15) + star(50, 16, 0, 4) + star(48, 40, 1.2, 3) + star(14, 48, .6, 2.6) : sun(32, 32, 11);
    else if (w === 'partly') g = (night ? moon(22, 20, 11) + star(52, 12, .4, 3) : sun(22, 20, 9)) + cloud('wx-drift', '#E6EDF5', 12, 14, .78);
    else if (w === 'cloudy') g = cloud('wx-drift2', '#9AA8B9', 18, -6, .7) + cloud('wx-drift', '#E6EDF5', 0, 6, .9);
    else if (w === 'rain') g = cloud('wx-drift', '#C9D3DF', 0, -4, 1) + drops('#7CC4FF', 3);
    else if (w === 'storm') g = cloud('wx-drift', '#8F9BAB', 0, -4, 1) + '<path class="wx-bolt" d="M34 40l-7 11h6l-3 9 10-13h-6l3-7Z" fill="#FFD34D"/>' + drops('#7CC4FF', 2);
    else if (w === 'dust') g = '<g fill="none" stroke="#D9B27A" stroke-width="3.2" stroke-linecap="round"><path class="wx-wind" d="M8 22c10-4 18 4 28 0s14-2 20 0"/><path class="wx-wind w2" d="M6 34c10-4 18 4 28 0s16-2 24 0"/><path class="wx-wind w3" d="M10 46c10-4 18 4 26 0s12-2 18 0"/></g><circle class="wx-grain" cx="50" cy="28" r="1.8" fill="#E8C792"/><circle class="wx-grain g2" cx="18" cy="40" r="1.6" fill="#E8C792"/>';
    else if (w === 'fog') g = '<g stroke="#C9D3DF" stroke-width="3.4" stroke-linecap="round"><path class="wx-fog" d="M10 22h40"/><path class="wx-fog f2" d="M6 32h48"/><path class="wx-fog" d="M12 42h38"/><path class="wx-fog f2" d="M8 52h44"/></g>';
    else g = night ? moon(30, 30, 15) : sun(32, 32, 11);
    return '<svg class="wxi wx-' + (w || 'clear') + '" viewBox="0 0 64 64" aria-hidden="true">' + g + '</svg>';
  };
  window.fillIcons = function (root) {
    [].forEach.call((root || document).querySelectorAll('[data-icon]'), function (e) { if (!e.firstChild) e.innerHTML = icon(e.getAttribute('data-icon')); });
  };
})();
