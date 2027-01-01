// Store only the small blurred backdrop, never an additional full-size slide.
const backdrops = new WeakMap<HTMLImageElement, HTMLCanvasElement>();

function backdrop(photo: HTMLImageElement) {
  const cached = backdrops.get(photo);
  if (cached) return cached;
  const layer = document.createElement('canvas');
  layer.width = 180;
  layer.height = 120;
  const ctx = layer.getContext('2d', { alpha: false })!;
  ctx.filter = 'blur(5px) brightness(.68)';
  ctx.drawImage(photo, -16, -16, 212, 152);
  backdrops.set(photo, layer);
  return layer;
}

export function paintPhoto(ctx: CanvasRenderingContext2D, photo: HTMLImageElement, opacity = 1) {
  const { width, height, clientHeight } = ctx.canvas;
  const ratio = width / height;
  const style = getComputedStyle(ctx.canvas);
  const mobile = style.getPropertyValue('--mobile-crop').trim() === '1';
  const contain = !mobile && ratio <= 1.25;
  const speaker = photo.src.endsWith('/3.jpg');
  const top = speaker && !contain
    ? Math.round((parseFloat(style.getPropertyValue('--nav-height')) || 84) * (mobile ? 1 : .82) * height / clientHeight)
    : 0;
  const targetHeight = mobile ? height : height - top;
  const scale = (contain ? Math.min : Math.max)(width / photo.naturalWidth, targetHeight / photo.naturalHeight);
  const w = Math.ceil(photo.naturalWidth * scale);
  const h = Math.ceil(photo.naturalHeight * scale);
  const x = Math.floor((width - w) * (speaker && !contain ? .74 : .5));
  const alignY = mobile || contain ? .5 : .52;
  const y = top || Math.floor((height - h) * alignY);

  ctx.save();
  ctx.globalAlpha = opacity;
  if (mobile && top) {
    // Extend the top edge behind the curved navbar without shrinking the speaker.
    ctx.drawImage(photo, 0, 0, photo.naturalWidth, 1, x, 0, w, top);
  } else if (contain || top) {
    // Fill only the letterbox strips so each pixel is blended exactly once.
    const bg = backdrop(photo);
    if (y > 0) ctx.drawImage(bg, 0, 0, width, y);
    if (y + h < height) ctx.drawImage(bg, 0, y + h, width, height - y - h);
    if (x > 0) ctx.drawImage(bg, 0, 0, x, height);
    if (x + w < width) ctx.drawImage(bg, x + w, 0, width - x - w, height);
  }
  ctx.drawImage(photo, x, y, w, h);
  ctx.restore();
}
