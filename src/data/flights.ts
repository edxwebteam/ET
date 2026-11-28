export interface Flight {
  id: string;
  flightNumber: string;
  airline: string;
  aircraft: string;
  origin: string;
  originCode: string;
  destination: string;
  destinationCode: string;
  departureTime: string;
  arrivalTime: string;
  duration: string;
  cabin: 'اکونومی' | 'بیزینس';
  scope: 'domestic' | 'international';
  baggage: string;
  seatsLeft: number;
  priceToman: number;
}

export interface DestinationHighlight {
  id: string;
  city: string;
  code: string;
  originCity: string;
  scopeLabel: string;
  startingPrice: number;
  flightDuration: string;
  imageSrc: string;
  imageAlt: string;
}

export interface BookedTicket {
  pnr: string;
  flight: Flight;
  date: string;
  passengers: number;
  fullName: string;
  nationalId: string;
  mobile: string;
  totalPrice: number;
  createdAt: string;
}

export const CITIES = [
  {name: 'تهران', code: 'THR'},
  {name: 'کیش', code: 'KIH'},
  {name: 'مشهد', code: 'MHD'},
  {name: 'شیراز', code: 'SYZ'},
  {name: 'استانبول', code: 'IST'},
  {name: 'دبی', code: 'DXB'},
];

export const HERO_AIRPLANE_IMAGE = '/src/assets/images/hero_airline_jet_1795896262869.jpg';

export const DESTINATION_HIGHLIGHTS: DestinationHighlight[] = [
  {
    id: 'kish',
    city: 'کیش',
    code: 'KIH',
    originCity: 'تهران',
    scopeLabel: 'پرواز داخلی',
    startingPrice: 4850000,
    flightDuration: '۱ ساعت و ۴۵ دقیقه',
    imageSrc: '/src/assets/images/route_kish_island_1795896262917.jpg',
    imageAlt: 'نمای ساحل نیلگون جزیره کیش در نور طلایی عصر',
  },
  {
    id: 'istanbul',
    city: 'استانبول',
    code: 'IST',
    originCity: 'تهران',
    scopeLabel: 'پرواز خارجی',
    startingPrice: 14900000,
    flightDuration: '۳ ساعت و ۲۰ دقیقه',
    imageSrc: '/src/assets/images/route_istanbul_skyline_1795896263556.jpg',
    imageAlt: 'چشم‌انداز تنگه بسفر و افق استانبول هنگام غروب آفتاب',
  },
  {
    id: 'mashhad',
    city: 'مشهد',
    code: 'MHD',
    originCity: 'تهران',
    scopeLabel: 'پرواز داخلی',
    startingPrice: 3650000,
    flightDuration: '۱ ساعت و ۳۰ دقیقه',
    imageSrc: '/src/assets/images/route_mashhad_aerial_1795896263343.jpg',
    imageAlt: 'نمای هوایی بافت شهری و گنبدهای فیروزه‌ای در نور غروب',
  },
];

export const FLIGHTS_DATA: Flight[] = [
  {
    id: 'fl-101',
    flightNumber: 'AV-452',
    airline: 'هواپیمایی آوا',
    aircraft: 'ایرباس A320',
    origin: 'تهران',
    originCode: 'THR',
    destination: 'کیش',
    destinationCode: 'KIH',
    departureTime: '08:30',
    arrivalTime: '10:15',
    duration: '۱ ساعت و ۴۵ دقیقه',
    cabin: 'اکونومی',
    scope: 'domestic',
    baggage: '۲۰ کیلوگرم',
    seatsLeft: 6,
    priceToman: 4850000,
  },
  {
    id: 'fl-102',
    flightNumber: 'W5-1084',
    airline: 'ماهان ایر',
    aircraft: 'ایرباس A310',
    origin: 'تهران',
    originCode: 'THR',
    destination: 'کیش',
    destinationCode: 'KIH',
    departureTime: '16:40',
    arrivalTime: '18:20',
    duration: '۱ ساعت و ۴۰ دقیقه',
    cabin: 'بیزینس',
    scope: 'domestic',
    baggage: '۳۰ کیلوگرم',
    seatsLeft: 3,
    priceToman: 7400000,
  },
  {
    id: 'fl-103',
    flightNumber: 'TK-875',
    airline: 'ترکیش ایرلاینز',
    aircraft: 'بوئینگ 737 MAX',
    origin: 'تهران',
    originCode: 'IKA',
    destination: 'استانبول',
    destinationCode: 'IST',
    departureTime: '03:15',
    arrivalTime: '06:05',
    duration: '۳ ساعت و ۲۰ دقیقه',
    cabin: 'اکونومی',
    scope: 'international',
    baggage: '۳۰ کیلوگرم',
    seatsLeft: 9,
    priceToman: 14900000,
  },
  {
    id: 'fl-104',
    flightNumber: 'IR-718',
    airline: 'ایران ایر',
    aircraft: 'ایرباس A321',
    origin: 'تهران',
    originCode: 'THR',
    destination: 'مشهد',
    destinationCode: 'MHD',
    departureTime: '11:10',
    arrivalTime: '12:40',
    duration: '۱ ساعت و ۳۰ دقیقه',
    cabin: 'اکونومی',
    scope: 'domestic',
    baggage: '۲۰ کیلوگرم',
    seatsLeft: 12,
    priceToman: 3650000,
  },
  {
    id: 'fl-105',
    flightNumber: 'EK-978',
    airline: 'امارات',
    aircraft: 'بوئینگ 777',
    origin: 'تهران',
    originCode: 'IKA',
    destination: 'دبی',
    destinationCode: 'DXB',
    departureTime: '19:25',
    arrivalTime: '22:00',
    duration: '۲ ساعت و ۰۵ دقیقه',
    cabin: 'اکونومی',
    scope: 'international',
    baggage: '۳۰ کیلوگرم',
    seatsLeft: 4,
    priceToman: 16200000,
  },
  {
    id: 'fl-106',
    flightNumber: 'B9-942',
    airline: 'ایرتور',
    aircraft: 'ایرباس A300',
    origin: 'تهران',
    originCode: 'THR',
    destination: 'شیراز',
    destinationCode: 'SYZ',
    departureTime: '14:00',
    arrivalTime: '15:25',
    duration: '۱ ساعت و ۲۵ دقیقه',
    cabin: 'اکونومی',
    scope: 'domestic',
    baggage: '۲۰ کیلوگرم',
    seatsLeft: 7,
    priceToman: 3920000,
  },
];

export function formatToman(amount: number): string {
  return new Intl.NumberFormat('fa-IR').format(amount);
}

export function toPersianDigits(value: string | number): string {
  const persianDigits = ['۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹'];
  return String(value).replace(/\d/g, (digit) => persianDigits[Number(digit)]);
}
