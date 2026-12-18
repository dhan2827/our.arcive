export function printSizeInfo(frame) {
  const grid = frame?.layout === '2x2';
  const width = grid ? 10 : 5;
  const ratio = frame ? frame.canvasHeight / frame.canvasWidth : 3;
  const height = Math.round(width * ratio * 10) / 10;
  const scale = grid ? 5 / 3 : 2;
  const pixels = frame ? `${Math.round(frame.canvasWidth * scale)}×${Math.round(frame.canvasHeight * scale)} px` : '';
  const standard = grid && Math.abs(ratio - 1.5) < .08 ? '4R / 4×6″' : !grid && Math.abs(ratio - 3) < .08 ? '2×6″' : 'proporsional';
  return { label: `${width} × ${height} cm`, detail: `${standard} · ${pixels}` };
}
