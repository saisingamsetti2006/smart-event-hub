import QRCode from 'qrcode';

/**
 * Generate a QR code base64 Data URL for a ticket
 * @param {string} ticketId 
 * @param {string} eventId 
 * @returns {Promise<string>}
 */
export const generateTicketQRCode = async (ticketId, eventId) => {
  try {
    const payload = JSON.stringify({
      ticketId,
      eventId: eventId.toString(),
      type: 'SMART_EVENT_HUB_TICKET',
    });

    const qrDataUrl = await QRCode.toDataURL(payload, {
      errorCorrectionLevel: 'H',
      type: 'image/png',
      margin: 2,
      width: 400,
      color: {
        dark: '#070b14', // Deep navy
        light: '#ffffff',
      },
    });

    return qrDataUrl;
  } catch (error) {
    console.error('[QR Generation Error]:', error);
    throw new Error('Failed to generate ticket QR code');
  }
};
