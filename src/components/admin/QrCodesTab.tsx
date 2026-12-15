import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Check, Copy, Download, ExternalLink, QrCode } from 'lucide-react';
import type { Branch, MenuCatalog } from '../../types/menu';
import { getBranchProductCount } from '../../utils/menuHelpers';

interface QrCodesTabProps {
  catalog: MenuCatalog;
  onPreviewBranch: (branch: Branch) => void;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines = 2
): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else if (lines.length + 1 < maxLines) {
      lines.push(current);
      current = words[i];
    } else {
      current = `${current} ${words[i]}`;
    }
  }
  lines.push(current);
  return lines;
}

async function generateBrandedQrDataUrl(params: {
  url: string;
  branchName: string;
  brandName: string;
  logoImage?: string;
  includeCardFrame: boolean;
}): Promise<string> {
  const { url, branchName, brandName, logoImage, includeCardFrame } = params;

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // ignore font wait errors
    }
  }

  const qrSize = 820;
  const qrCanvas = document.createElement('canvas');
  await QRCode.toCanvas(qrCanvas, url, {
    width: qrSize,
    margin: 2,
    errorCorrectionLevel: 'H',
    color: {
      dark: '#2F1912',
      light: '#FDFBF7',
    },
  });

  const qrCtx = qrCanvas.getContext('2d');
  if (!qrCtx) return qrCanvas.toDataURL('image/png');

  // Load logo safely (works for local /images/... and CORS-enabled Cloudinary URLs)
  const logoImg = logoImage ? await loadImage(logoImage) : null;

  // Draw center medallion (~27% width, well inside Level-H 30% error recovery budget)
  const badgeW = 224;
  const badgeH = 220;
  const badgeX = (qrSize - badgeW) / 2;
  const badgeY = (qrSize - badgeH) / 2;

  // Subtle shadow & cream card backing so QR modules stay crisp around it
  qrCtx.save();
  qrCtx.shadowColor = 'rgba(47, 25, 18, 0.14)';
  qrCtx.shadowBlur = 14;
  qrCtx.shadowOffsetY = 4;
  drawRoundedRect(qrCtx, badgeX, badgeY, badgeW, badgeH, 28);
  qrCtx.fillStyle = '#FDFBF7';
  qrCtx.fill();
  qrCtx.restore();

  // Crisp inner border
  drawRoundedRect(qrCtx, badgeX + 3, badgeY + 3, badgeW - 6, badgeH - 6, 25);
  qrCtx.lineWidth = 3;
  qrCtx.strokeStyle = '#E5D8C8';
  qrCtx.stroke();

  // Draw logo in upper area of center medallion
  const logoAreaTop = badgeY + 14;
  const logoMaxW = 140;
  const logoMaxH = 122;

  if (logoImg && logoImg.naturalWidth > 0 && logoImg.naturalHeight > 0) {
    const scale = Math.min(logoMaxW / logoImg.naturalWidth, logoMaxH / logoImg.naturalHeight);
    const drawW = logoImg.naturalWidth * scale;
    const drawH = logoImg.naturalHeight * scale;
    const drawX = (qrSize - drawW) / 2;
    const drawY = logoAreaTop + (logoMaxH - drawH) / 2;
    qrCtx.drawImage(logoImg, drawX, drawY, drawW, drawH);
  } else {
    // Fallback monogram if logo unavailable
    const r = 46;
    const cx = qrSize / 2;
    const cy = logoAreaTop + logoMaxH / 2;
    qrCtx.beginPath();
    qrCtx.arc(cx, cy, r, 0, Math.PI * 2);
    qrCtx.fillStyle = '#2F1912';
    qrCtx.fill();
    qrCtx.fillStyle = '#F59A4E';
    qrCtx.font = '700 44px "Cormorant Garamond", Georgia, serif';
    qrCtx.textAlign = 'center';
    qrCtx.textBaseline = 'middle';
    qrCtx.fillText(brandName.charAt(0).toUpperCase() || 'M', cx, cy + 2);
  }

  // Draw branch name pill right underneath the logo inside the center medallion
  const labelText = branchName.trim().toUpperCase();
  const pillX = badgeX + 12;
  const pillW = badgeW - 24;
  const pillY = badgeY + badgeH - 68;
  const pillH = 54;

  drawRoundedRect(qrCtx, pillX, pillY, pillW, pillH, 14);
  qrCtx.fillStyle = '#C81E1A';
  qrCtx.fill();

  const textMaxW = pillW - 18;
  let fontSize = 18;
  let lines: string[] = [labelText];

  while (fontSize >= 12) {
    qrCtx.font = `700 ${fontSize}px "Plus Jakarta Sans", -apple-system, sans-serif`;
    lines = wrapTextLines(qrCtx, labelText, textMaxW, 2);
    const widest = Math.max(...lines.map((l) => qrCtx.measureText(l).width));
    if (widest <= textMaxW) break;
    fontSize -= 1;
  }

  qrCtx.fillStyle = '#FDFBF7';
  qrCtx.textAlign = 'center';
  qrCtx.textBaseline = 'middle';
  const lineHeight = fontSize + 4;
  const totalTextH = lines.length * lineHeight;
  const startY = pillY + (pillH - totalTextH) / 2 + lineHeight / 2;

  lines.forEach((line, idx) => {
    qrCtx.fillText(line, qrSize / 2, startY + idx * lineHeight, textMaxW);
  });

  if (!includeCardFrame) {
    return qrCanvas.toDataURL('image/png');
  }

  // Optional printable table-card frame around the QR
  const padX = 56;
  const headerH = 112;
  const footerH = 110;
  const cardW = qrSize + padX * 2;
  const cardH = headerH + qrSize + footerH;

  const cardCanvas = document.createElement('canvas');
  cardCanvas.width = cardW;
  cardCanvas.height = cardH;
  const ctx = cardCanvas.getContext('2d');
  if (!ctx) return qrCanvas.toDataURL('image/png');

  // Card background
  ctx.fillStyle = '#FDFBF7';
  ctx.fillRect(0, 0, cardW, cardH);

  // Top dark header strip
  ctx.fillStyle = '#2F1912';
  ctx.fillRect(0, 0, cardW, headerH);

  // Accent gradient bar
  const grad = ctx.createLinearGradient(0, 0, cardW, 0);
  grad.addColorStop(0, '#C81E1A');
  grad.addColorStop(0.5, '#E46F18');
  grad.addColorStop(1, '#C81E1A');
  ctx.fillStyle = grad;
  ctx.fillRect(0, headerH - 6, cardW, 6);

  // Header brand title
  ctx.fillStyle = '#FDFBF7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '700 40px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(brandName, cardW / 2, 46, cardW - 80);

  ctx.fillStyle = '#F59A4E';
  ctx.font = '600 18px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillText('MENÚ DIGITAL', cardW / 2, 84);

  // QR code centered
  ctx.drawImage(qrCanvas, padX, headerH, qrSize, qrSize);

  // Footer with branch name & scan call-to-action
  const footerTop = headerH + qrSize;
  ctx.fillStyle = '#2F1912';
  ctx.font = '700 32px "Cormorant Garamond", Georgia, serif';
  ctx.fillText(branchName, cardW / 2, footerTop + 36, cardW - 80);

  ctx.fillStyle = '#7E5F53';
  ctx.font = '600 19px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillText('Escanea el código con la cámara de tu celular', cardW / 2, footerTop + 74, cardW - 80);

  // Outer crisp border
  ctx.strokeStyle = '#E5D8C8';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, cardW - 6, cardH - 6);

  return cardCanvas.toDataURL('image/png');
}

export function QrCodesTab({ catalog, onPreviewBranch }: QrCodesTabProps) {
  const defaultOrigin =
    typeof window !== 'undefined'
      ? `${window.location.origin}/`
      : 'https://menu.milrojasdeleyva.com/';

  const [baseUrl, setBaseUrl] = useState(defaultOrigin);
  const [includeCardFrame, setIncludeCardFrame] = useState(false);
  const [qrDataUrls, setQrDataUrls] = useState<Record<string, string>>({});
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const buildUrlForBranch = (slug: string) => {
    const cleanBase = baseUrl.trim().replace(/\?.*$/, '').replace(/#.*$/, '');
    return `${cleanBase}?sede=${encodeURIComponent(slug)}`;
  };

  useEffect(() => {
    let cancelled = false;
    async function generateAll() {
      const results: Record<string, string> = {};
      for (const branch of catalog.branches) {
        try {
          const url = buildUrlForBranch(branch.slug);
          results[branch.id] = await generateBrandedQrDataUrl({
            url,
            branchName: branch.shortName || branch.name,
            brandName: catalog.brand.name,
            logoImage: catalog.brand.logoImage,
            includeCardFrame,
          });
        } catch {
          // ignore
        }
      }
      if (!cancelled) setQrDataUrls(results);
    }
    void generateAll();
    return () => {
      cancelled = true;
    };
  }, [catalog.branches, catalog.brand.name, catalog.brand.logoImage, baseUrl, includeCardFrame]);

  const handleCopy = async (branch: Branch) => {
    const url = buildUrlForBranch(branch.slug);
    await navigator.clipboard.writeText(url);
    setCopiedId(branch.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const handleDownload = (branch: Branch) => {
    const dataUrl = qrDataUrls[branch.id];
    if (!dataUrl) return;
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `QR-MILROJAS-${branch.slug}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <div className="bg-[#FDFBF7] border border-[#E6D8C8] rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2 text-[#B85A3A]">
          <QrCode className="w-5 h-5" />
          <h2 className="font-serif text-2xl font-semibold text-[#2C1E18]">
            Códigos QR y Enlaces Directos por Sede
          </h2>
        </div>
        <p className="text-xs sm:text-sm text-[#553E34]">
          Cada código QR incluye en el centro el <strong>logo de {catalog.brand.name}</strong> y el{' '}
          <strong>nombre de la sede</strong>, con corrección de errores alta (Nivel H) para que
          escanee al instante en cualquier celular.
        </p>

        <div className="pt-1 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="flex-1 max-w-xl">
            <label className="block text-xs font-semibold text-[#2C1E18] mb-1">
              Dominio base publicado (cámbialo por tu dominio final antes de imprimir los QRs)
            </label>
            <input
              type="url"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://menu.milrojasvilladeleyva.com/"
              className="w-full px-3.5 py-2 rounded-xl bg-white border border-[#E6D8C8] text-sm font-mono text-[#2C1E18]"
            />
          </div>

          <label className="inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white border border-[#E6D8C8] text-xs font-semibold text-[#2C1E18] cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={includeCardFrame}
              onChange={(e) => setIncludeCardFrame(e.target.checked)}
              className="accent-[#C81E1A] w-4 h-4"
            />
            Agregar marco de tarjeta lista para imprimir
          </label>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {catalog.branches.map((branch) => {
          const url = buildUrlForBranch(branch.slug);
          const qrSrc = qrDataUrls[branch.id];
          const prodCount = getBranchProductCount(catalog, branch);

          return (
            <div
              key={branch.id}
              className="bg-white border border-[#E6D8C8] rounded-2xl p-5 flex flex-col items-center text-center justify-between"
            >
              <div className="w-full">
                <span className="inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-[#F7F0DF] text-[#9C7836]">
                  {branch.badge ?? 'Sede'}
                </span>
                <h3 className="font-serif text-2xl font-semibold text-[#2C1E18] mt-2">
                  {branch.name}
                </h3>
                <p className="text-xs text-[#7E6559] mt-0.5">
                  {branch.enabledLineIds.length} líneas · {prodCount} productos
                </p>

                <div className="my-5 p-3 rounded-2xl bg-[#FDFBF7] border border-[#E6D8C8] inline-block">
                  {qrSrc ? (
                    <img
                      src={qrSrc}
                      alt={`QR ${branch.name}`}
                      className="w-52 h-auto rounded-lg"
                    />
                  ) : (
                    <div className="w-52 h-52 flex items-center justify-center text-xs text-[#7E5F53]">
                      Generando QR...
                    </div>
                  )}
                </div>

                <p className="text-[11px] font-mono text-[#553E34] bg-[#FAF6F0] border border-[#E6D8C8] rounded-lg px-2.5 py-1.5 break-all">
                  {url}
                </p>
              </div>

              <div className="w-full mt-4 pt-3 border-t border-[#F2EAE0] flex flex-col gap-2">
                <button
                  type="button"
                  onClick={() => handleDownload(branch)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#2C1E18] hover:bg-[#9E472A] text-white text-xs font-semibold transition cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Descargar QR (PNG)
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleCopy(branch)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#E6D8C8] text-[#2C1E18] text-xs font-semibold transition cursor-pointer"
                  >
                    {copiedId === branch.id ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#4C6447]" />
                        Copiado
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copiar link
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onPreviewBranch(branch)}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF6F0] hover:bg-[#F2EAE0] border border-[#E6D8C8] text-[#2C1E18] text-xs font-semibold transition cursor-pointer"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    Ver carta
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
