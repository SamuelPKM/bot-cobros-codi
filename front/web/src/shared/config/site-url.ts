/**
 * Dirección pública de la web, por ejemplo https://18-226-109-208.sslip.io. La usan los metadatos
 * (imagen al compartir), sitemap.xml y robots.txt, que necesitan URLs completas.
 *
 * Se lee al construir la web: en AWS llega como argumento del `docker build`
 * (deploy/aws/servidor/desplegar.sh). Sin ella se usa la dirección local.
 */
export const siteUrl = (process.env.SITE_URL?.trim() || 'http://localhost:3001').replace(/\/+$/, '');
