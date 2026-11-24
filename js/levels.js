// Seviyeler. Dünya 400x700. ink = mürekkep sınırı (çizgi uzunluğu toplamı).
// Engel tipleri: wall (gri, sektirir), hazard (kırmızı, değerse kaybedersin).
(function (root) {
  const LEVELS = [
    // ---- Öğretici ----
    { id: 1, name: 'First Line', hint: 'Drag to draw a line. Drag its end dots to rotate it, then press Drop.',
      ball: [110, 70], goal: { x: 300, y: 600, r: 34 }, ink: 500, obstacles: [] },
    { id: 2, name: 'The Other Way', hint: 'The tilt of the line sets the direction.',
      ball: [290, 70], goal: { x: 90, y: 610, r: 34 }, ink: 500, obstacles: [] },
    { id: 3, name: 'Two Ramps', hint: 'You can draw more than one line. Drag a line by its middle to move it.',
      ball: [80, 70], goal: { x: 90, y: 620, r: 34 }, ink: 600, star3: 240,
      obstacles: [{ type: 'wall', a: [40, 330], b: [230, 330] }] },
    { id: 4, name: 'Bounce', hint: 'A steep fall bounces back up. Aim the bounce.',
      ball: [200, 60], goal: { x: 335, y: 350, r: 34 },  ink: 300,
      obstacles: [{ type: 'wall', a: [290, 392], b: [390, 392] }] },
    { id: 5, name: 'Mind the Ink', hint: 'Ink is limited. Shorter lines earn more stars.',
      ball: [60, 70], goal: { x: 330, y: 630, r: 34 }, ink: 260, obstacles: [] },
    { id: 6, name: 'Red Means No', hint: 'Red bars end the run. Go around them.',
      ball: [120, 60], goal: { x: 300, y: 620, r: 34 }, ink: 500,
      obstacles: [{ type: 'hazard', a: [50, 400], b: [210, 400] }] },
    // ---- Engeller ----
    { id: 7, name: 'Over the Wall',
      ball: [70, 60], goal: { x: 330, y: 630, r: 34 }, ink: 400,
      obstacles: [{ type: 'wall', a: [210, 330], b: [210, 700] }] },
    { id: 8, name: 'The Cup',
      ball: [340, 60], goal: { x: 90, y: 640, r: 30 }, ink: 450,
      obstacles: [
        { type: 'wall', a: [45, 560], b: [45, 690] }, { type: 'wall', a: [135, 560], b: [135, 690] },
        { type: 'wall', a: [45, 690], b: [135, 690] },
        { type: 'hazard', a: [180, 690], b: [400, 690] }] },
    { id: 9, name: 'Needle',
      ball: [80, 60], goal: { x: 200, y: 640, r: 32 }, ink: 400,
      obstacles: [
        { type: 'hazard', a: [0, 400], b: [155, 400] }, { type: 'hazard', a: [245, 400], b: [400, 400] }] },
    { id: 10, name: 'Zigzag',
      ball: [60, 60], goal: { x: 60, y: 640, r: 32 }, ink: 600, star3: 329,
      obstacles: [
        { type: 'hazard', a: [0, 250], b: [190, 250] },
        { type: 'hazard', a: [190, 470], b: [400, 470] }] },
    { id: 11, name: 'High Shelf',
      ball: [60, 60], goal: { x: 340, y: 250, r: 34 }, ink: 400,
      obstacles: [
        { type: 'wall', a: [290, 292], b: [390, 292] },
        { type: 'hazard', a: [250, 340], b: [250, 700] }] },
    { id: 12, name: 'Ceiling',
      ball: [60, 60], goal: { x: 340, y: 640, r: 32 }, ink: 450, star3: 383,
      obstacles: [
        { type: 'wall', a: [140, 200], b: [400, 200] },
        { type: 'wall', a: [260, 380], b: [260, 700] },
        { type: 'hazard', a: [0, 700], b: [250, 700] }] },

    // ---- Bölüm 3: Kısıtlar (çizim yasağı bölgeleri, çizgi sınırı) ----
    { id: 13, name: 'Off Limits', hint: 'Striped areas block drawing. The ball can still pass through.',
      ball: [200, 60], goal: { x: 330, y: 630, r: 32 }, ink: 400,
      noDraw: [[0, 110, 400, 380]], obstacles: [] },
    { id: 14, name: 'One Shot', hint: 'The chip at the top shows how many lines you have left.',
      ball: [70, 60], goal: { x: 330, y: 560, r: 32 }, ink: 400, maxLines: 1,
      obstacles: [{ type: 'wall', a: [200, 450], b: [200, 700] }, { type: 'hazard', a: [210, 696], b: [400, 696] }] },
    { id: 15, name: 'Tunnel',
      ball: [60, 60], goal: { x: 352, y: 365, r: 26 }, ink: 400,
      noDraw: [[100, 0, 300, 322]],
      obstacles: [
        { type: 'wall', a: [110, 328], b: [392, 328] }, { type: 'wall', a: [110, 402], b: [392, 402] },
        { type: 'wall', a: [392, 328], b: [392, 402] },
        { type: 'hazard', a: [0, 696], b: [400, 696] }] },
    { id: 16, name: 'Side Door',
      ball: [320, 60], goal: { x: 78, y: 630, r: 30 }, ink: 350,
      obstacles: [
        { type: 'wall', a: [20, 570], b: [140, 570] }, { type: 'wall', a: [20, 570], b: [20, 690] },
        { type: 'wall', a: [20, 690], b: [140, 690] }] },
    { id: 17, name: 'Skyward', maxLines: 2,
      ball: [70, 60], goal: { x: 333, y: 172, r: 30 }, ink: 350, star3: 125,
      obstacles: [
        { type: 'wall', a: [285, 212], b: [385, 212] },
        { type: 'hazard', a: [0, 696], b: [400, 696] }] },
    { id: 18, name: 'Chimney',
      ball: [60, 60], goal: { x: 336, y: 620, r: 36 }, ink: 400, star3: 170,
      noDraw: [[200, 0, 200, 130]],
      obstacles: [
        { type: 'wall', a: [278, 220], b: [278, 700] }, { type: 'wall', a: [392, 160], b: [392, 700] },
        { type: 'hazard', a: [0, 696], b: [268, 696] }] },

    // ---- Bölüm 4: Hassasiyet ----
    { id: 19, name: 'Gauntlet', maxLines: 2,
      ball: [340, 60], goal: { x: 70, y: 640, r: 30 }, ink: 450,
      noDraw: [[120, 260, 280, 200]],
      obstacles: [
        { type: 'hazard', a: [0, 250], b: [220, 250] },
        { type: 'hazard', a: [180, 470], b: [400, 470] },
        { type: 'wall', a: [140, 580], b: [140, 700] }] },
    { id: 20, name: 'Keyhole',
      ball: [320, 60], goal: { x: 200, y: 640, r: 32 }, ink: 400, star3: 236,
      noDraw: [[0, 250, 400, 124]],
      obstacles: [
        { type: 'hazard', a: [0, 380], b: [165, 380] }, { type: 'hazard', a: [235, 380], b: [400, 380] }] },
    { id: 21, name: 'Hook Shot', maxLines: 2,
      ball: [60, 60], goal: { x: 345, y: 306, r: 33 }, ink: 400, star3: 164,
      noDraw: [[0, 150, 250, 170]],
      obstacles: [
        { type: 'wall', a: [300, 340], b: [392, 340] }, { type: 'wall', a: [392, 90], b: [392, 340] },
        { type: 'hazard', a: [250, 220], b: [250, 460] },
        { type: 'hazard', a: [0, 696], b: [400, 696] }] },
    { id: 22, name: 'Bank Shot', hint: 'Walls bounce too. Use them.',
      ball: [60, 60], goal: { x: 120, y: 620, r: 34 }, ink: 350, star3: 298,
      noDraw: [[0, 330, 400, 370]],
      obstacles: [
        { type: 'wall', a: [392, 120], b: [392, 600] },
        { type: 'hazard', a: [0, 320], b: [220, 320] }] },
    { id: 23, name: 'Double Back', maxLines: 2,
      ball: [340, 60], goal: { x: 300, y: 630, r: 38 }, ink: 500, star3: 425,
      noDraw: [[0, 0, 140, 225]],
      obstacles: [
        { type: 'hazard', a: [200, 230], b: [400, 230] },
        { type: 'hazard', a: [0, 440], b: [200, 440] }] },
    { id: 24, name: 'Pinball',
      ball: [200, 60], goal: { x: 200, y: 645, r: 34 }, ink: 400, star3: 340,
      obstacles: [
        { type: 'wall', a: [150, 200], b: [250, 200] },
        { type: 'wall', a: [60, 340], b: [130, 370] }, { type: 'wall', a: [270, 370], b: [340, 340] },
        { type: 'hazard', a: [120, 500], b: [280, 500] },
        { type: 'hazard', a: [0, 696], b: [150, 696] }, { type: 'hazard', a: [250, 696], b: [400, 696] }] },
  ];
  const CHAPTERS = [
    { name: 'Basics', from: 1 }, { name: 'Obstacles', from: 7 },
    { name: 'Constraints', from: 13 }, { name: 'Precision', from: 19 },
  ];
  if (typeof module !== 'undefined' && module.exports) { module.exports = LEVELS; module.exports.CHAPTERS = CHAPTERS; }
  else { root.LEVELS = LEVELS; root.CHAPTERS = CHAPTERS; }
})(typeof window !== 'undefined' ? window : globalThis);
