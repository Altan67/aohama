// Planche des décors dessinée à la préparation du projet. Les inscriptions
// japonaises s'affichent aussi sur les machines sans police CJK installée.
export function artwork(port = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 3072;
  const c = canvas.getContext('2d');
  const white = '#fffbe9',
    navy = '#12233b',
    sea = port ? '#a94129' : '#07837b',
    red = '#dc4329';
  function rect(x, y, w, h, fill, r = 0) {
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  }
  function dot(x, y, r, fill) {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  function type(text, x, y, size, fill = navy, weight = 700, align = 'center', family = 'Arial') {
    c.font = weight + ' ' + size + 'px ' + family + ', "Hiragino Sans", sans-serif';
    c.textAlign = align;
    c.textBaseline = 'middle';
    c.fillStyle = fill;
    c.fillText(text, x, y);
  }
  function panel(x, y, w, h, fn, fill = white) {
    c.save();
    c.translate(x, y);
    rect(0, 0, w, h, fill);
    c.clip();
    fn(w, h);
    c.restore();
  }
  panel(0, 0, 1280, 480, () => {
    rect(0, 296, 1280, 80, sea);
    rect(0, 378, 1280, 9, '#0f3f4b');
    rect(45, 45, 158, 177, sea, 27);
    rect(56, 56, 136, 155, white, 17);
    type('AO', 124, 101, 47, sea, 800);
    type(port ? '07' : '06', 124, 164, 76, navy, 800);
    type(port ? '美　波' : '青　浜', 640, 128, 165, navy, 800);
    type(port ? 'み な み' : 'あ お は ま', 640, 251, 48);
    type(port ? 'Minami' : 'Aohama', 640, 342, 59, white, 600);
    type(port ? '潮 見   Shiomi' : '白 崎   Shirasaki', 42, 435, 42, navy, 700, 'left');
    type(port ? '青 浜   Aohama' : '美 波   Minami', 1238, 435, 42, navy, 700, 'right');
    type('A O S H I O', 1220, 81, 26, sea, 800, 'right');
    for (let i = 0; i < 3; i++) {
      c.strokeStyle = sea;
      c.lineWidth = 9;
      c.beginPath();
      c.moveTo(1077, 125 + i * 21);
      c.bezierCurveTo(1130, 77 + i * 21, 1160, 173 + i * 21, 1214, 125 + i * 21);
      c.stroke();
    }
    type('➜', 1150, 335, 88, white);
    dot(110, 335, 18, white);
    dot(110, 335, 10, sea);
  });
  panel(
    1280,
    0,
    768,
    200,
    () => {
      rect(0, 0, 178, 200, '#007774');
      type('1', 89, 115, 171, white);
      type(port ? '青浜・白崎 方面' : '美波・潮見 方面', 210, 72, 61, white, 700, 'left');
      type(port ? 'for Aohama & Shirasaki' : 'for Minami & Shiomi', 212, 149, 43, white, 500, 'left');
    },
    navy,
  );
  panel(
    1280,
    208,
    768,
    172,
    () => {
      type('↑', 72, 79, 148, navy);
      type('出 口', 175, 93, 95, navy, 800, 'left');
      type('Exit', 500, 99, 64, navy, 600, 'left');
    },
    '#ffd64b',
  );
  panel(1280, 388, 768, 92, () => type('足もとにご注意ください', 384, 52, 48, '#49362c'), '#f7bd4c');
  panel(
    800,
    488,
    736,
    138,
    () => {
      rect(0, 0, 254, 138, '#12506b');
      type('普 通', 127, 75, 84, white);
      type(port ? '青　浜' : '美　波', 491, 53, 80, '#ffb35a');
      type(port ? 'A O H A M A' : 'M I N A M I', 491, 113, 28, '#ffb35a');
      for (let i = 3; i < 140; i += 5) rect(0, i, 740, 1, '#0005');
    },
    '#131721',
  );
  panel(
    800,
    634,
    736,
    127,
    () => {
      type('AO   2036', 46, 70, 72, white, 700, 'left');
      type('青 潮 電 鉄', 692, 68, 45, white, 700, 'right');
    },
    '#155454',
  );
  panel(
    800,
    770,
    736,
    108,
    () => {
      type(port ? '1    青浜ゆき    AOHAMA' : '1    美波ゆき    MINAMI', 368, 60, 55, white);
    },
    sea,
  );
  panel(
    1544,
    488,
    504,
    390,
    () => {
      dot(252, 195, 185, '#333b41');
      dot(252, 195, 173, '#fffbdd');
      for (let i = 0; i < 60; i++) {
        const a = (i / 30) * Math.PI;
        c.save();
        c.translate(252, 195);
        c.rotate(a);
        rect(i % 5 ? -1 : -4, -165, i % 5 ? 2 : 8, i % 5 ? 9 : 24, navy);
        c.restore();
      }
      for (let i = 1; i <= 12; i++)
        type(i, 252 + 121 * Math.sin((i * Math.PI) / 6), 199 - 121 * Math.cos((i * Math.PI) / 6), 31);
      // Le cadran est complété par les aiguilles dans la scène.
    },
    '#303740',
  );
  // Cylindrical labels. Each band is mapped along the front arc of a can.
  const flavours = [
    ['潮', '天然水', 'MINERAL WATER', '#c1eff1', '#174783', '#3279be'],
    ['青', 'サイダー', 'AOSHIO SODA', '#044c94', '#ffffff', '#5fc7ff'],
    ['レモン', '微炭酸', 'LEMON SQUASH', '#f4bd04', '#124466', '#fff8c4'],
    ['お茶', '一番摘み', 'GREEN TEA', '#318645', '#fffae7', '#86bc3e'],
    ['SODA', '青浜の夏', 'SPARKLING', '#cb2421', '#fffac8', '#fa5246'],
    ['麦茶', '焙煎', 'MUGICHA', '#ae6123', '#fffaf0', '#ffbd5b'],
    ['波', 'スポーツ', 'ION WATER', '#f0f3f5', '#083681', '#38b5d8'],
    ['桃', '果汁 30%', 'WHITE PEACH', '#f6afae', '#b72d4b', '#fff5dc'],
    ['珈琲', '深煎り', 'BLACK COFFEE', '#23242a', '#e8c788', '#766047'],
    ['LATTE', 'ミルク', 'CAFÉ AU LAIT', '#f5e1b4', '#4e3329', '#bd7c42'],
    ['みかん', '果汁 100%', 'ORANGE', '#ee7026', '#fffedf', '#fcc52c'],
    ['ほうじ', 'ほうじ茶', 'ROASTED TEA', '#f3e7d0', '#574623', '#94381f'],
  ];
  flavours.forEach(([name, small, english, bg, ink, accent], i) => {
    panel((i % 4) * 198, 886 + Math.floor(i / 4) * 240, 198, 240, () => {
      rect(0, 0, 198, 240, bg);
      for (let j = 0; j < 4; j++) {
        c.beginPath();
        c.moveTo(0, 180 - j * 10);
        c.bezierCurveTo(88, 238 - j * 10, 81, 122 - j * 10, 202, 166 - j * 10);
        c.strokeStyle = accent;
        c.lineWidth = j === 0 ? 25 : 3;
        c.stroke();
      }
      if ([2, 7, 10].includes(i)) {
        dot(101, 156, 41, accent);
        dot(101, 156, 37, '#fff6ce');
        dot(101, 156, 33, bg);
        for (let j = 0; j < 8; j++) {
          c.save();
          c.translate(101, 156);
          c.rotate((j * Math.PI) / 4);
          rect(-1, 1, 2, 34, '#fff6ce');
          c.restore();
        }
      } else if (i === 8 || i === 9) {
        c.save();
        c.translate(96, 154);
        c.rotate(0.52);
        rect(-24, -31, 47, 63, ink, 20);
        rect(-2, -30, 4, 62, bg);
        c.restore();
      } else {
        for (let j = 0; j < 17; j++) dot(18 + ((j * 93) % 167), 50 + ((j * 31) % 120), 2 + (j % 5), '#ffffff2c');
      }
      rect(0, 6, 198, 5, accent);
      rect(0, 226, 198, 6, accent);
      type('K A I G A N', 99, 27, 15, ink);
      type(name, 99, 83, name.length > 3 ? 33 : name.length === 3 ? 45 : name.length === 2 ? 65 : 82, ink, 800);
      type(small, 99, 130, 17, ink, 700);
      type(english, 99, 207, 14, ink);
    });
  });
  const prices = [120, 130, 150, 160, 180, 140];
  for (let j = 0; j < 2; j++)
    prices.forEach((v, i) =>
      panel(132 * i, 1606 + 72 * j, 132, 72, () => {
        rect(2, 2, 128, 68, j ? '#b62916' : '#16578d');
        type('¥' + v, 66, 29, 39, white, 700);
        type(j ? 'あたたかい' : 'つめたい', 66, 57, 15, white);
      }),
    );
  panel(0, 1750, 343, 114, () => {
    rect(2, 2, 339, 110, '#101c20');
    type('販売中', 24, 52, 48, '#57fbaa', 600, 'left');
    type('0 円', 314, 52, 43, '#9bff95', 600, 'right');
    for (let i = 12; i < 336; i += 5) rect(i, 8, 2, 96, '#05252183');
  });
  panel(343, 1750, 449, 114, () => {
    rect(2, 2, 445, 110, navy);
    type('おつり・返却', 224, 41, 45, white);
    type('C H A N G E', 224, 86, 24, white);
  });
  panel(0, 1864, 399, 176, () => {
    rect(4, 4, 391, 168, navy);
    type('取 出 口', 199, 65, 68, white);
    type('P I C K   U P', 199, 133, 35, white);
  });
  panel(399, 1864, 393, 176, () => {
    rect(6, 6, 381, 164, '#186858');
    type('優先席', 194, 67, 81, white);
    type('P R I O R I T Y    S E A T', 196, 133, 24, white);
  });
  panel(1258, 886, 392, 716, () => {
    const grad = c.createLinearGradient(0, 0, 0, 716);
    grad.addColorStop(0, '#182c65');
    grad.addColorStop(1, '#ea5358');
    rect(0, 0, 392, 716, grad);
    for (const [x, y, r] of [
      [62, 302, 132],
      [284, 147, 102],
      [300, 389, 62],
    ]) {
      for (let i = 0; i < 48; i++)
        for (let j = 3; j <= 11; j++) {
          const a = (i / 24) * Math.PI,
            d = (j / 11) * r;
          dot(x + d * Math.cos(a), y + d * Math.sin(a), j < 10 ? 1.4 : 2.8, '#ffdb94');
        }
    }
    type('青浜', 205, 205, 78, white);
    type('花火大会', 196, 500, 83, white);
    type('08.06', 196, 610, 96, white);
    type('A O H A M A    ・   2 0 : 1 5', 196, 684, 20, white);
  });
  panel(1658, 886, 390, 716, () => {
    rect(0, 0, 390, 478, '#5cbcc3');
    dot(230, 280, 113, '#ff6835');
    for (let i = 0; i < 10; i++) rect(0, 371 + i * 16, 400, 16 - i, i % 2 ? '#153e56' : '#198990');
    type('海 へ 。', 195, 98, 68, white, 800);
    type('AOHAMA', 195, 568, 73, navy, 800);
    type('青  潮  電  鉄', 195, 658, 36);
  });
  panel(1258, 1610, 790, 430, () => {
    rect(27, 31, 736, 58, sea);
    type('青潮線  AOSHIO LINE', 48, 61, 32, white, 700, 'left');
    rect(0, 217, 790, 16, sea);
    for (let i = 0; i < 8; i++) {
      const x = 67 + 94 * i;
      dot(x, 225, i === (port ? 5 : 4) ? 30 : 19, i === (port ? 5 : 4) ? red : sea);
      dot(x, 225, i === (port ? 5 : 4) ? 16 : 10, white);
      type(['原田', '柏木', '神谷', '白崎', '青浜', '美波', '潮見', '海津'][i], x, i % 2 ? 287 : 165, 28);
      type('AO 0' + (i + 2), x, i % 2 ? 320 : 130, 16);
    }
    type('海岸方面　  COASTAL SERVICE    →', 739, 382, 24, sea, 700, 'right');
  });
  // Affiche de la limonade locale, imprimée sur la paroi du distributeur.
  panel(800, 886, 450, 1154, () => {
    const wall = c.createLinearGradient(0, 0, 435, 914);
    wall.addColorStop(0, '#bf2a1c');
    wall.addColorStop(0.52, '#ed4d26');
    wall.addColorStop(1, '#812014');
    rect(0, 0, 450, 1154, wall);
    type('青浜の夏', 226, 75, 47, white, 800);
    type('飲もう。', 225, 188, 98, white, 800);
    c.save();
    c.translate(226, 558);
    c.rotate(0.22);
    const can = c.createLinearGradient(-139, 0, 139, 0);
    for (const [k, col] of [
      [0, '#101c22'],
      [0.11, '#126788'],
      [0.23, '#b4e9e9'],
      [0.32, '#68bacf'],
      [0.55, '#248ab7'],
      [0.81, '#105277'],
      [0.93, '#103a50'],
      [1, '#4483a0'],
    ])
      can.addColorStop(k, col);
    c.shadowColor = '#250a09ba';
    c.shadowBlur = 38;
    c.shadowOffsetX = 23;
    c.shadowOffsetY = 22;
    rect(-131, -248, 262, 510, '#d7cfa9', 38);
    c.shadowColor = 'transparent';
    rect(-137, -226, 274, 468, can, 31);
    for (const y of [-254, 248]) {
      rect(-113, y, 226, 11, '#aaa99d', 4);
      rect(-110, y + 1, 220, 4, white);
    }
    dot(0, -95, 76, white);
    dot(0, -97, 67, '#de2d1f');
    type('ラムネ', 0, 33, 78, white, 800);
    type('A O H A M A', 0, 96, 23, white);
    type('S O D A', 0, 155, 37, white, 800);
    for (let i = 0; i < 118; i++) {
      const u = Math.sin(i * 37.6) * 114,
        v = Math.sin(i * 11.3) * 215;
      dot(u, v, 1.9 + (i % 6), '#00263740');
      dot(u - 1, v - 1, 1.1 + (i % 4), '#ffffff86');
    }
    c.restore();
    type('冷えてます', 225, 937, 59, white, 900);
    rect(38, 1001, 374, 3, white);
    type('A O H A M A   S O D A', 224, 1048, 26, white, 600);
    type('青浜飲料株式会社', 225, 1107, 23, white, 500);
  });
  panel(0, 2048, 207, 1014, () => {
    rect(0, 0, 207, 42, sea);
    rect(27, 65, 154, 173, sea, 27);
    rect(37, 76, 134, 152, white, 16);
    type('AO', 104, 119, 51, sea);
    type(port ? '07' : '06', 104, 181, 73);
    const name = port ? 'みなみ' : 'あおはま';
    for (let i = 0; i < name.length; i++)
      type(name[i], 104, (port ? 367 : 331) + i * (port ? 166 : 137), 113, navy, 600);
    rect(0, 831, 207, 67, sea);
    type(port ? '美 波' : '青 浜', 103, 869, 46, white, 600);
    type(port ? 'Minami' : 'Aohama', 103, 952, 43, navy, 600);
  });
  panel(214, 2048, 814, 202, () => {
    rect(2, 2, 810, 198, '#342919', 6);
    rect(7, 7, 800, 188, '#f9c84e', 5);
    c.beginPath();
    c.moveTo(98, 22);
    c.lineTo(180, 172);
    c.lineTo(16, 172);
    c.closePath();
    c.fillStyle = '#241f14';
    c.fill();
    type('!', 99, 119, 93, '#ffc038', 900);
    type('ドアにご注意ください', 201, 74, 55, navy, 800, 'left');
    type('Stand clear of the closing doors', 204, 146, 34, navy, 600, 'left');
  });
  panel(214, 2256, 814, 190, () => {
    rect(8, 8, 798, 174, red);
    type('非常停止ボタン', 407, 70, 81, white, 800);
    type('EMERGENCY STOP', 407, 143, 39, white, 800);
  });
  panel(214, 2452, 814, 132, () => {
    rect(0, 0, 814, 132, '#f4efd6');
    c.fillStyle = '#bc3021';
    for (let i = -1; i < 9; i++) {
      c.beginPath();
      c.moveTo(i * 106, 0);
      c.lineTo(i * 106 + 53, 0);
      c.lineTo(i * 106 - 27, 132);
      c.lineTo(i * 106 - 80, 132);
      c.fill();
    }
  });
  panel(214, 2590, 480, 469, () => {
    rect(7, 7, 466, 455, '#176250');
    type('♻', 240, 162, 210, white);
    type('カン・ビン', 240, 319, 66, white);
    type('CANS & BOTTLES', 240, 403, 41, white);
  });
  panel(700, 2590, 328, 469, () => {
    dot(164, 159, 129, red);
    dot(164, 159, 106, white);
    rect(76, 156, 169, 30, navy);
    rect(97, 156, 8, 30, white);
    c.strokeStyle = navy;
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(233, 145);
    c.bezierCurveTo(271, 104, 197, 111, 225, 65);
    c.stroke();
    c.strokeStyle = red;
    c.lineWidth = 24;
    c.beginPath();
    c.moveTo(77, 71);
    c.lineTo(252, 253);
    c.stroke();
    type('禁　煙', 164, 346, 75, navy);
    type('NO SMOKING', 164, 424, 35, navy);
  });
  for (const night of [true, false]) {
    panel(...(night ? [0, 488, 792, 390] : [1036, 2048, 1008, 371]), (w, h) => {
      c.scale(w / 1008, h / 371);
      rect(10, 9, 988, 353, '#172021');
      rect(38, 32, 925, 68, '#144744');
      type('先発　　青潮線　　発車案内', 64, 69, 41, white, 700, 'left');
      type('DEPARTURES', 925, 68, 31, white, 700, 'right');
      for (let i = 0; i < 2; i++) {
        const y = 169 + i * 121;
        type(
          night ? (i ? '20:29' : '20:16') : i ? '18:56' : '18:43',
          53,
          y,
          65,
          '#ef9b3a',
          600,
          'left',
          'monospace',
        );
        type(i ? '快 速' : '普 通', 363, y, 51, i ? '#ff8b32' : '#96d264', 800);
        type(port ? (i ? '白 崎' : '青 浜') : i ? '潮 見' : '美 波', 614, y, 61, '#ffa94e', 700);
        type(i ? '4 両' : '2 両', 874, y, 45, '#adce6e');
      }
      for (let i = 20; i < 972; i += 5) rect(i, 112, 1, 234, '#0717145a');
      for (let i = 112; i < 349; i += 5) rect(17, i, 963, 2, '#0717147a');
    });
  }
  panel(1036, 2426, 1008, 298, () => {
    rect(6, 7, 996, 284, '#ab4328');
    type(port ? '美波港 魚市場' : '海岸通り商店街', 499, 114, 128, white, 800);
    type(port ? 'M I N A M I   F I S H   M A R K E T' : 'A O H A M A    S H O T E N G A I', 500, 230, 41, white);
  });
  panel(1036, 2731, 1008, 325, () => {
    rect(15, 15, 978, 295, '#185465');
    type(port ? '美波観覧車' : '青浜水族館', 504, 130, 148, white, 800);
    type(port ? 'M I N A M I    S K Y   W H E E L' : 'A O H A M A   A Q U A R I U M', 504, 253, 43, white);
  });
  return canvas;
}
