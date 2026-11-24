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
      ball: [80, 70], goal: { x: 90, y: 620, r: 34 }, ink: 600,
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
      ball: [60, 60], goal: { x: 60, y: 640, r: 32 }, ink: 600,
      obstacles: [
        { type: 'hazard', a: [0, 250], b: [190, 250] },
        { type: 'hazard', a: [190, 470], b: [400, 470] }] },
    { id: 11, name: 'High Shelf',
      ball: [60, 60], goal: { x: 340, y: 250, r: 34 }, ink: 400,
      obstacles: [
        { type: 'wall', a: [290, 292], b: [390, 292] },
        { type: 'hazard', a: [250, 340], b: [250, 700] }] },
    { id: 12, name: 'Ceiling',
      ball: [60, 60], goal: { x: 340, y: 640, r: 32 }, ink: 450,
      obstacles: [
        { type: 'wall', a: [140, 200], b: [400, 200] },
        { type: 'wall', a: [260, 380], b: [260, 700] },
        { type: 'hazard', a: [0, 700], b: [250, 700] }] },
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = LEVELS;
  else root.LEVELS = LEVELS;
})(typeof window !== 'undefined' ? window : globalThis);
