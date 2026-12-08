export function formatPrice(amount, currency = 'USD', symbol = '$') {
  const value = Number(amount) || 0;
  return `${symbol}${value.toFixed(2)}`;
}

export function formatNumber(n) {
  return Number(n || 0).toLocaleString('en-US');
}

export function discountPercent(price, originalPrice) {
  if (!originalPrice || originalPrice <= price) return 0;
  return Math.round(((originalPrice - price) / originalPrice) * 100);
}

export function starUrl(rating, size = 16) {
  const r = Math.round((Number(rating) || 0) * 2) / 2;
  const full = Math.floor(r);
  const hasHalf = r % 1 !== 0;
  let svg = `<svg viewBox="0 0 100 20" width="${size * 5}" height="${size}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">`;
  svg += `<defs>`;
  for (let i = 0; i < 5; i++) {
    let fillPct = 0;
    if (i < full) fillPct = 100;
    else if (i === full && hasHalf) fillPct = 50;
    svg += `<linearGradient id="s${i}" x1="0" x2="1" y1="0" y2="0">
      <stop offset="${fillPct}%" stop-color="#febd69"/>
      <stop offset="${fillPct}%" stop-color="#e3e6e6"/>
    </linearGradient>`;
  }
  svg += `</defs>`;
  for (let i = 0; i < 5; i++) {
    svg += `<path fill="url(#s${i})" d="M${i * 20 + 10} 0 L${i * 20 + 13} 6.5 L${i * 20 + 20} 7.5 L${i * 20 + 15} 12.5 L${i * 20 + 16.2} 19 L${i * 20 + 10} 15.5 L${i * 20 + 3.8} 19 L${i * 20 + 5} 12.5 L${i * 20} 7.5 L${i * 20 + 7} 6.5 Z"/>`;
  }
  svg += `</svg>`;
  return svg;
}

export function timeAgo(dateString) {
  const date = new Date(dateString);
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return date.toLocaleDateString();
}

export function escapeHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function truncate(str, n = 60) {
  if (!str) return '';
  return str.length > n ? str.slice(0, n) + '…' : str;
}

export function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}
