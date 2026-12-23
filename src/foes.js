// Left-facing frames [x, y, width, height] in assets/foes.png.
const FOE_FRAMES = {
  scuttler: [28,82,321,213],
  roller: [415,44,260,257],
  magma: [729,68,326,240],
  drake: [1073,12,363,280],
  raider: [33,366,307,318],
  viper: [399,388,269,286],
  giant: [719,350,346,333],
  beast: [1092,352,348,325],
  wraith: [18,757,348,293],
  warlock: [343,730,389,336],
  raiderJump: [774,727,266,329],
  drakeDown: [1074,769,363,298]
};

// The wraith's trailing cloak fits just under the warlock's staff. Separate
// those two overlapping source rectangles before using them with drawImage.
function prepareFoes(image) {
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height + 302;
  const g = canvas.getContext('2d');
  g.drawImage(image, 0, 0);
  g.save();
  g.beginPath();
  g.moveTo(0, 723);
  g.lineTo(335, 723);
  g.lineTo(335, 838);
  g.lineTo(378, 863);
  g.lineTo(378, 954);
  g.lineTo(359, 985);
  g.lineTo(359, 1078);
  g.lineTo(0, 1078);
  g.closePath();
  g.clip();
  g.clearRect(0, 723, 380, 360);
  g.restore();
  const [x, , w, h] = FOE_FRAMES.wraith;
  const dest = image.height + 4;
  g.drawImage(image, x, 757, w, h, x, dest, w, h);
  g.clearRect(335, dest, 35, 85);
  FOE_FRAMES.wraith[1] = dest;
  return canvas;
}
