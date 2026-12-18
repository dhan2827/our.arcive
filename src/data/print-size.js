export function printSizeInfo(frame) {
  const poster = frame?.layout === 'poster';
  const width = poster ? 10 : 5;
  const ratio = frame ? frame.canvasHeight / frame.canvasWidth : 3;
  const height = Math.round(width * ratio * 10) / 10;
  const scale = poster ? 1 : frame ? 1200 / frame.canvasWidth : 1;
  const pixels = frame ? `${Math.round(frame.canvasWidth * scale)}×${Math.round(frame.canvasHeight * scale)} px` : '';
  const standard = poster ? '4R / 4×6″' : '2×6″';
  return { label: `${width} × ${height} cm`, detail: `${standard} · ${pixels}` };
}
