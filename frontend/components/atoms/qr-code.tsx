import {QRCodeSVG} from "qrcode.react";

interface QrCodeProps {
    url: string;
}

export function QrCode({ url }: QrCodeProps) {
    return (
        <div className="qr-code">
            <QRCodeSVG value={url} size={150} />
        </div>
    );
}
