// Shown first in the picker, and used if /api/fiat can't be reached.
export const POPULAR = ['USD', 'EUR', 'GBP', 'INR', 'AED', 'SGD', 'JPY', 'BRL', 'NGN', 'PHP', 'IDR', 'CAD', 'AUD', 'MXN', 'TRY', 'ZAR'];

export const FALLBACK_FIAT = [
  ['USD', 'US Dollar'], ['EUR', 'Euro'], ['GBP', 'Pound Sterling'], ['INR', 'Indian Rupee'], ['AED', 'UAE Dirham'],
  ['SGD', 'Singapore Dollar'], ['JPY', 'Japanese Yen'], ['BRL', 'Brazilian Real'], ['NGN', 'Nigerian Naira'],
  ['PHP', 'Philippine Peso'], ['IDR', 'Indonesian Rupiah'], ['CAD', 'Canadian Dollar'], ['AUD', 'Australian Dollar'],
  ['MXN', 'Mexican Peso'], ['TRY', 'Turkish Lira'], ['ZAR', 'South African Rand'], ['KES', 'Kenyan Shilling'],
  ['PKR', 'Pakistani Rupee'], ['BDT', 'Bangladeshi Taka'], ['VND', 'Vietnamese Dong'], ['THB', 'Thai Baht'],
  ['KRW', 'South Korean Won'], ['CHF', 'Swiss Franc'], ['SAR', 'Saudi Riyal'], ['EGP', 'Egyptian Pound'],
  ['ARS', 'Argentine Peso'], ['PLN', 'Polish Złoty'], ['SEK', 'Swedish Krona'], ['NZD', 'New Zealand Dollar'],
  ['HKD', 'Hong Kong Dollar'], ['CNY', 'Chinese Yuan'], ['UAH', 'Ukrainian Hryvnia'], ['GHS', 'Ghanaian Cedi'],
  ['MYR', 'Malaysian Ringgit'], ['COP', 'Colombian Peso'], ['CLP', 'Chilean Peso'], ['PEN', 'Peruvian Sol'],
].map(([code, name]) => ({ code, name }));
