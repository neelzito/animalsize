/*
 * Vector silhouette renderer for Animal Size (animalsize.com).
 * Provides clean placeholder silhouettes for every animal archetype, posture, and
 * reference object so the comparison canvas and speed race work out of the box.
 * Once generated WebP silhouettes exist under img/animals/<id>.webp, app.js can
 * seamlessly prefer the raster artwork while keeping these SVGs as fallback.
 */
(function (root) {
  // Each shape defines:
  //   vb: [width, height] of the SVG viewBox
  //   anchorY: fraction of viewBox height corresponding to shoulder/withers (for shoulderHeight scaling)
  //   axis: default visual orientation ("height" | "length")
  //   path: SVG path(s) drawn with currentColor / fill
  var SHAPES = {
    bigcat: {
      vb: [180, 100], anchorY: 0.78,
      d: "M24 58 C12 52 8 64 16 74 C22 81 30 78 32 70 L38 66 L44 96 L55 96 L56 68 L112 68 L116 96 L127 96 L128 66 L142 54 C148 44 156 38 166 40 C174 42 176 50 170 55 L158 59 L144 62 L134 96 L144 96 L144 58 C142 36 124 22 104 22 L62 24 C44 25 32 36 28 52 Z"
    },
    cheetah: {
      vb: [185, 100], anchorY: 0.80,
      d: "M10 60 C22 58 32 52 40 44 C48 26 66 20 88 22 L126 24 C140 24 152 18 162 20 C170 22 174 28 168 34 L156 38 L142 48 L148 96 L138 96 L131 60 L78 58 L62 96 L52 96 L58 60 L44 96 L35 96 L40 54 C28 62 16 68 8 64 Z"
    },
    bear: {
      vb: [175, 105], anchorY: 0.82,
      d: "M26 52 C28 30 48 18 76 18 C96 18 112 20 128 24 C142 22 156 26 164 36 C170 42 168 50 160 52 L146 54 L144 100 L126 100 L122 72 L74 72 L70 100 L52 100 L50 74 L38 100 L24 100 L28 68 C22 64 22 56 26 52 Z"
    },
    "bear-standing": {
      vb: [90, 180], anchorY: 1.0,
      d: "M45 6 C56 6 62 14 62 24 C62 30 58 34 62 40 C74 48 80 68 78 90 C76 96 68 96 66 86 L64 72 L66 126 L68 174 L50 174 L48 134 L42 134 L40 174 L22 174 L24 126 L26 72 L24 86 C22 96 14 96 12 90 C10 68 16 48 28 40 C32 34 28 30 28 24 C28 14 34 6 45 6 Z"
    },
    elephant: {
      vb: [190, 125], anchorY: 0.86,
      d: "M22 64 L16 86 L22 86 L28 64 C32 34 56 18 92 18 C118 18 138 22 152 34 C162 42 168 56 168 74 C168 88 176 96 184 92 C186 98 176 106 164 100 C156 96 152 84 152 72 L144 74 L146 120 L124 120 L122 86 L74 86 L72 120 L50 120 L48 86 L38 120 L22 120 L24 72 Z"
    },
    giraffe: {
      vb: [120, 200], anchorY: 1.0,
      d: "M96 4 L100 12 L108 14 L112 20 L102 24 L94 24 L82 96 C78 104 68 108 56 112 L34 118 L24 148 L18 146 L26 116 C28 106 38 100 54 96 L74 88 L88 20 L84 8 L90 6 L92 12 Z M40 116 L36 196 L45 196 L50 132 L72 130 L76 196 L85 196 L82 112 Z"
    },
    hippo: {
      vb: [185, 95], anchorY: 0.84,
      d: "M22 50 C26 24 52 14 88 14 C118 14 136 22 146 28 C158 26 172 32 178 44 C182 54 176 66 162 68 L142 68 L138 92 L120 92 L118 72 L72 72 L70 92 L52 92 L50 72 L36 92 L22 92 L24 64 Z"
    },
    rhino: {
      vb: [190, 100], anchorY: 0.82,
      d: "M20 54 C24 28 48 16 86 16 C112 16 128 24 144 30 L158 26 L166 12 L170 30 L182 18 L184 42 C184 56 172 64 156 64 L144 64 L140 96 L122 96 L120 72 L72 72 L68 96 L50 96 L48 72 L36 96 L22 96 L24 66 Z"
    },
    moose: {
      vb: [180, 145], anchorY: 0.68,
      d: "M138 8 C144 2 154 4 158 14 C164 8 172 14 170 24 C166 32 156 34 146 32 L144 42 L166 48 C172 52 172 60 164 64 L146 66 L134 74 L132 140 L122 140 L118 92 L66 94 L56 140 L46 140 L52 94 L38 140 L28 140 L36 86 C32 62 46 46 72 44 L106 42 C118 36 128 28 134 20 Z"
    },
    bison: {
      vb: [180, 115], anchorY: 0.88,
      d: "M22 62 C26 38 44 26 68 24 C86 12 114 8 136 16 C152 22 162 34 166 50 L172 58 C172 68 162 74 150 74 L140 74 L136 110 L122 110 L118 82 L68 82 L64 110 L50 110 L48 82 L36 110 L24 110 L26 74 Z"
    },
    deer: {
      vb: [165, 130], anchorY: 0.64,
      d: "M132 8 L138 22 L146 10 L144 26 L158 32 C162 36 160 42 152 44 L138 46 L126 64 L126 126 L118 126 L114 84 L62 84 L54 126 L46 126 L50 84 L38 126 L30 126 L36 78 C36 58 48 48 68 48 L108 48 L122 26 Z"
    },
    kangaroo: {
      vb: [155, 140], anchorY: 1.0,
      d: "M8 126 C28 124 46 112 58 94 C64 74 74 52 90 36 L98 16 L104 4 L108 16 L116 14 L122 20 L112 28 L106 42 C116 50 124 62 120 72 L106 72 L98 62 C98 84 96 104 88 122 L116 130 L116 136 L74 136 L68 118 C52 128 28 134 8 132 Z"
    },
    gorilla: {
      vb: [150, 120], anchorY: 0.82,
      d: "M24 72 C28 46 48 34 74 28 C94 18 114 14 128 22 C136 26 140 36 136 46 L132 58 L138 114 L120 114 L112 74 L68 82 L64 114 L46 114 L44 86 L34 114 L20 114 Z"
    },
    "gorilla-standing": {
      vb: [100, 165], anchorY: 1.0,
      d: "M50 8 C62 8 68 18 66 30 C78 36 86 52 88 78 L86 118 L74 118 L70 84 L68 114 L72 160 L54 160 L52 126 L48 126 L46 160 L28 160 L32 114 L30 84 L26 118 L14 118 L12 78 C14 52 22 36 34 30 C32 18 38 8 50 8 Z"
    },
    wolf: {
      vb: [175, 110], anchorY: 0.72,
      d: "M12 72 C22 64 32 54 40 44 C48 34 62 30 84 30 L116 30 L132 14 L138 4 L144 14 L152 10 L150 22 L168 28 C172 32 170 38 162 40 L146 42 L134 56 L136 104 L126 104 L122 68 L68 68 L60 104 L50 104 L54 68 L42 104 L32 104 L36 62 C26 70 18 76 10 76 Z"
    },
    whale: {
      vb: [260, 72], anchorY: 1.0,
      d: "M6 26 C18 22 28 28 36 34 C66 16 126 10 186 14 C220 16 244 24 254 36 C256 44 246 52 228 54 C190 58 144 58 98 52 C68 48 48 44 34 42 C24 48 14 54 4 50 C12 42 14 34 6 26 Z M148 48 L124 68 L138 68 L164 52 Z"
    },
    orca: {
      vb: [230, 95], anchorY: 1.0,
      d: "M6 48 C18 42 28 48 36 54 C62 40 94 34 114 32 L124 4 L134 32 C164 30 196 36 218 50 C226 56 226 64 214 68 C184 74 134 76 84 68 C58 64 42 60 32 58 C22 64 14 70 4 66 C12 58 14 54 6 48 Z M146 66 L128 88 L142 88 L162 68 Z"
    },
    shark: {
      vb: [230, 88], anchorY: 1.0,
      d: "M4 22 L28 42 C58 30 92 24 114 24 L126 4 L136 24 C166 24 198 30 222 44 C228 48 226 54 214 58 C186 64 138 66 86 58 C58 54 40 50 28 50 L10 74 L20 48 Z M144 56 L124 82 L138 82 L160 58 Z"
    },
    croc: {
      vb: [240, 56], anchorY: 1.0,
      d: "M4 38 C32 30 62 24 94 22 L152 20 C174 18 192 22 212 24 L236 28 L236 36 L204 38 L184 40 L176 52 L164 52 L166 40 L106 40 L98 52 L86 52 L88 40 C58 42 30 44 4 42 Z"
    },
    snake: {
      vb: [240, 44], anchorY: 1.0,
      d: "M4 34 C24 34 36 18 58 18 C80 18 92 34 116 34 C140 34 152 18 176 18 C196 18 208 26 226 24 C234 24 238 28 236 32 C232 36 224 34 214 34 C194 34 186 26 174 26 C158 26 146 42 116 42 C86 42 74 26 58 26 C42 26 30 40 4 38 Z"
    },
    ostrich: {
      vb: [130, 175], anchorY: 1.0,
      d: "M82 6 C88 6 92 10 92 16 L104 18 L92 22 L84 68 C94 74 96 92 84 104 L76 112 L78 168 L90 170 L90 174 L68 174 L68 116 L58 116 L52 168 L64 170 L64 174 L42 174 L48 112 C30 106 20 94 22 80 C24 64 42 56 64 60 L74 62 L78 14 C78 10 80 6 82 6 Z"
    },
    penguin: {
      vb: [90, 145], anchorY: 1.0,
      d: "M46 6 C56 6 62 14 62 24 L74 28 L62 34 C72 52 74 88 68 122 L62 134 L72 138 L72 142 L34 142 L38 134 C26 116 24 72 34 34 C34 18 38 6 46 6 Z"
    },
    "bird-wingspan": {
      vb: [240, 88], anchorY: 1.0,
      d: "M120 12 C126 12 130 18 128 28 L236 16 C224 38 196 52 140 50 L132 72 L144 82 L120 76 L96 82 L108 72 L100 50 C44 52 16 38 4 16 L112 28 C110 18 114 12 120 12 Z"
    },
    "bird-perched": {
      vb: [110, 130], anchorY: 1.0,
      d: "M58 8 C68 8 76 14 82 22 L72 26 C78 44 76 74 64 98 L42 124 L30 122 L44 96 C32 82 32 54 44 32 C46 18 50 8 58 8 Z M58 98 L62 124 L72 124 L72 128 L48 128 L52 98 Z"
    },
    horse: {
      vb: [180, 135], anchorY: 0.72,
      d: "M16 74 C22 56 32 46 44 42 C56 36 86 34 114 38 L134 12 L142 6 L146 14 L164 26 C168 32 164 38 156 40 L142 38 L132 62 L134 130 L124 130 L120 82 L64 82 L56 130 L46 130 L50 82 L38 130 L28 130 L34 74 C26 84 22 96 16 96 Z"
    },
    trex: {
      vb: [250, 115], anchorY: 1.0,
      d: "M4 46 C44 40 84 32 122 26 C144 22 166 20 184 20 L198 10 C216 6 236 10 244 20 C246 28 242 36 226 38 L206 38 L226 44 L224 48 L196 46 L186 58 L194 64 L190 68 L178 62 L162 66 L168 110 L182 110 L182 114 L152 114 L148 74 L134 74 L126 110 L140 110 L140 114 L110 114 L116 64 C84 58 46 54 4 50 Z"
    },
    spinosaurus: {
      vb: [260, 115], anchorY: 1.0,
      d: "M4 54 C44 48 80 40 108 38 C114 10 132 2 152 4 C168 6 178 18 182 36 L204 28 L250 32 L254 40 L214 44 L192 52 L198 68 L188 70 L180 58 L160 66 L162 110 L174 110 L174 114 L148 114 L144 74 L130 74 L126 110 L138 110 L138 114 L112 114 L114 66 C82 62 44 60 4 58 Z"
    },
    // Reference objects
    human: {
      vb: [64, 175], anchorY: 1.0,
      d: "M32 6 C39 6 44 12 44 19 C44 26 39 32 32 32 C25 32 20 26 20 19 C20 12 25 6 32 6 Z M16 40 C20 35 44 35 48 40 L54 92 L46 92 L43 56 L42 98 L45 171 L35 171 L32 112 L29 171 L19 171 L22 98 L21 56 L18 92 L10 92 Z"
    },
    car: {
      vb: [230, 80], anchorY: 1.0,
      d: "M12 52 L20 34 L54 30 L82 10 L154 10 L186 30 L216 36 C224 38 226 46 226 56 L220 62 L202 62 A18 18 0 0 1 166 62 L66 62 A18 18 0 0 1 30 62 L14 62 Z M48 62 m-13 0 a13 13 0 1 0 26 0 a13 13 0 1 0 -26 0 M184 62 m-13 0 a13 13 0 1 0 26 0 a13 13 0 1 0 -26 0"
    },
    bus: {
      vb: [300, 92], anchorY: 1.0,
      d: "M8 14 C8 8 14 6 22 6 L260 6 C270 6 276 12 280 24 L292 40 L292 70 L264 70 A16 16 0 0 1 232 70 L84 70 A16 16 0 0 1 52 70 L14 70 L8 64 Z M68 70 m-12 0 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0 M248 70 m-12 0 a12 12 0 1 0 24 0 a12 12 0 1 0 -24 0"
    },
    doorway: {
      vb: [90, 205], anchorY: 1.0,
      d: "M6 6 H84 V205 H76 V14 H14 V205 H6 Z M66 106 m-4 0 a4 4 0 1 0 8 0 a4 4 0 1 0 -8 0"
    },
    ball: {
      vb: [60, 60], anchorY: 1.0,
      d: "M30 4 A26 26 0 1 0 30 56 A26 26 0 1 0 30 4 Z"
    },
    hand: {
      vb: [70, 120], anchorY: 1.0,
      d: "M24 116 L18 76 L8 58 C6 54 10 50 14 54 L22 64 L22 22 C22 18 28 18 28 22 L29 54 L32 10 C32 6 38 6 38 10 L39 54 L43 16 C43 12 49 12 49 16 L49 56 L54 30 C54 26 60 26 60 30 L58 76 L50 116 Z"
    }
  };

  function getShape(name) {
    return SHAPES[name] || SHAPES.bigcat;
  }

  /**
   * Compute rendered width and height in cm for a silhouette given its shape,
   * the active scaling metric ("shoulderHeight" | "totalHeight" | "standingHeight" | "length" | "wingspan"),
   * and the target dimension value in cm.
   */
  function dimensionsCm(shapeName, scaleMetric, valueCm) {
    var s = getShape(shapeName);
    var aspect = s.vb[0] / s.vb[1];
    if (scaleMetric === "length" || scaleMetric === "wingspan") {
      var wCm = valueCm;
      var hCm = valueCm / aspect;
      return { wCm: wCm, hCm: hCm, anchorY: 1.0 };
    }
    if (scaleMetric === "shoulderHeight") {
      var totalH = valueCm / (s.anchorY || 0.8);
      return { wCm: totalH * aspect, hCm: totalH, anchorY: s.anchorY || 0.8 };
    }
    // totalHeight / standingHeight / height
    return { wCm: valueCm * aspect, hCm: valueCm, anchorY: 1.0 };
  }

  /**
   * Render an inline SVG string for standalone previews / cards / race runners.
   */
  function renderSvg(shapeName, color, extraAttr) {
    var s = getShape(shapeName);
    var fill = color || "currentColor";
    return '<svg viewBox="0 0 ' + s.vb[0] + " " + s.vb[1] + '" ' + (extraAttr || 'aria-hidden="true"') + '>'
      + '<path d="' + s.d + '" fill="' + fill + '" fill-rule="evenodd"/></svg>';
  }

  root.AnimalRenderer = {
    SHAPES: SHAPES,
    getShape: getShape,
    dimensionsCm: dimensionsCm,
    renderSvg: renderSvg
  };
})(typeof window !== "undefined" ? window : globalThis);
