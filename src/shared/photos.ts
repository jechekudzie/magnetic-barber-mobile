/**
 * The shop's own photos, bundled with the app so headers never wait on the
 * network. The same pictures as the website's page headers, so the two feel
 * like one shop.
 */
export const PHOTOS = {
    banner: require('../../assets/photos/banner-wide.webp'),
    prices: require('../../assets/photos/cut-03.webp'),
    styles: require('../../assets/photos/cut-05.webp'),
    bookings: require('../../assets/photos/cut-09.webp'),
    welcome: require('../../assets/photos/cut-01.webp'),
} as const;
