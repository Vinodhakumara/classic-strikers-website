import QRCode from "qrcode";

export async function QrCode({ url, label }: { url: string; label: string }) {
  const svg = await QRCode.toString(url, { type: "svg", margin: 1, color: { dark: "#1c1412", light: "#ffffff" } });
  return (
    <figure className="grid w-24 justify-items-center gap-2 text-center">
      <div className="size-24 bg-white p-1 [&_svg]:size-full" role="img" aria-label={`QR code: ${label}`} dangerouslySetInnerHTML={{ __html: svg }} />
      <figcaption className="text-xs tracking-[0.18em] text-(--hero-accent) uppercase">{label}</figcaption>
    </figure>
  );
}
