// TODO: Set SITE_URL and contact details to your real production values.
export const environment = {
  production: true,
  WHATSAPP_NUMBER: '234XXXXXXXXXX',
  SITE_URL: 'https://timsenergy.example',
  CONTACT_PHONE: '+234XXXXXXXXXX',
  CONTACT_EMAIL: 'hello@timsenergy.example',
  SERVICE_AREA: 'Nigeria — update with your service locations',
  WORKING_HOURS: 'Mon–Fri, 9am–5pm WAT — confirm your business hours',
  SOCIAL_LINKS: [
    { name: 'Instagram', url: 'https://www.instagram.com/YOUR_HANDLE/' },
    { name: 'Facebook', url: 'https://www.facebook.com/YOUR_PAGE' },
    { name: 'LinkedIn', url: 'https://www.linkedin.com/company/YOUR_PAGE/' },
  ],
  // TODO: Replace with the origin of the separately deployed API.
  API_ORIGIN: 'https://api.timsenergy.example',
} as const;
