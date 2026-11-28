import {ArrowLeftRight, CheckCircle2, Search, Ticket, X} from 'lucide-react';
import {FormEvent, useEffect, useMemo, useState} from 'react';
import {SmartImage} from './components/SmartImage';
import {
  BookedTicket,
  CITIES,
  DESTINATION_HIGHLIGHTS,
  FLIGHTS_DATA,
  Flight,
  HERO_AIRPLANE_IMAGE,
  formatToman,
  toPersianDigits,
} from './data/flights';

type ScopeFilter = 'all' | 'domestic' | 'international';

const BOOKINGS_STORAGE_KEY = 'avaparvaz_bookings_v1';

export default function App() {
  const [origin, setOrigin] = useState<string>('تهران');
  const [destination, setDestination] = useState<string>('همه');
  const [departureDate, setDepartureDate] = useState<string>('2026-12-05');
  const [passengers, setPassengers] = useState<number>(1);
  const [cabinFilter, setCabinFilter] = useState<'همه' | 'اکونومی' | 'بیزینس'>('همه');
  const [scopeFilter, setScopeFilter] = useState<ScopeFilter>('all');

  const [selectedFlight, setSelectedFlight] = useState<Flight | null>(null);
  const [bookedTickets, setBookedTickets] = useState<BookedTicket[]>(() => {
    try {
      const saved = localStorage.getItem(BOOKINGS_STORAGE_KEY);
      return saved ? (JSON.parse(saved) as BookedTicket[]) : [];
    } catch {
      return [];
    }
  });

  // Booking form state
  const [fullName, setFullName] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [mobile, setMobile] = useState('');
  const [bookingError, setBookingError] = useState('');
  const [confirmedBooking, setConfirmedBooking] = useState<BookedTicket | null>(null);

  // Ticket lookup modal state
  const [isLookupOpen, setIsLookupOpen] = useState(false);
  const [lookupCode, setLookupCode] = useState('');
  const [lookupResult, setLookupResult] = useState<BookedTicket | null>(null);
  const [lookupError, setLookupError] = useState('');

  // Price alert form state
  const [alertContact, setAlertContact] = useState('');
  const [alertFeedback, setAlertFeedback] = useState<{type: 'success' | 'error'; message: string} | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(bookedTickets));
    } catch {
      // Ignore storage quota issues
    }
  }, [bookedTickets]);

  const filteredFlights = useMemo(() => {
    return FLIGHTS_DATA.filter((flight) => {
      if (scopeFilter !== 'all' && flight.scope !== scopeFilter) return false;
      if (origin !== 'همه' && flight.origin !== origin) return false;
      if (destination !== 'همه' && flight.destination !== destination) return false;
      if (cabinFilter !== 'همه' && flight.cabin !== cabinFilter) return false;
      return true;
    });
  }, [scopeFilter, origin, destination, cabinFilter]);

  const handleSwapCities = () => {
    if (destination === 'همه') return;
    const prevOrigin = origin;
    setOrigin(destination);
    setDestination(prevOrigin);
  };

  const handleHeroSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    const target = document.getElementById('flights');
    target?.scrollIntoView({behavior: 'smooth'});
  };

  const handleSelectDestinationCard = (city: string, originCity: string) => {
    setOrigin(originCity);
    setDestination(city);
    setScopeFilter('all');
    const target = document.getElementById('flights');
    target?.scrollIntoView({behavior: 'smooth'});
  };

  const handleResetFilters = () => {
    setOrigin('تهران');
    setDestination('همه');
    setCabinFilter('همه');
    setScopeFilter('all');
  };

  const openBookingModal = (flight: Flight) => {
    setSelectedFlight(flight);
    setConfirmedBooking(null);
    setBookingError('');
  };

  const closeBookingModal = () => {
    setSelectedFlight(null);
    setConfirmedBooking(null);
    setBookingError('');
  };

  const handleConfirmBooking = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedFlight) return;

    const cleanName = fullName.trim();
    const cleanNationalId = nationalId.trim();
    const cleanMobile = mobile.trim();

    if (cleanName.length < 3) {
      setBookingError('لطفاً نام و نام خانوادگی مسافر را به صورت کامل وارد کنید.');
      return;
    }
    if (!/^\d{10}$/.test(cleanNationalId)) {
      setBookingError('کد ملی باید دقیقاً ۱۰ رقم انگلیسی بدون خط تیره باشد.');
      return;
    }
    if (!/^09\d{9}$/.test(cleanMobile)) {
      setBookingError('شماره موبایل معتبر نیست (مثال: 09123456789).');
      return;
    }

    const randomDigits = Math.floor(100000 + Math.random() * 900000);
    const pnr = `AV-${randomDigits}`;
    const newBooking: BookedTicket = {
      pnr,
      flight: selectedFlight,
      date: departureDate,
      passengers,
      fullName: cleanName,
      nationalId: cleanNationalId,
      mobile: cleanMobile,
      totalPrice: selectedFlight.priceToman * passengers,
      createdAt: new Date().toLocaleDateString('fa-IR'),
    };

    setBookedTickets((prev) => [newBooking, ...prev]);
    setConfirmedBooking(newBooking);
    setBookingError('');
    setFullName('');
    setNationalId('');
    setMobile('');
  };

  const handleLookupSubmit = (e: FormEvent) => {
    e.preventDefault();
    const query = lookupCode.trim().toUpperCase();
    if (!query) {
      setLookupError('کد پیگیری رزرو را وارد کنید.');
      setLookupResult(null);
      return;
    }
    const found = bookedTickets.find((item) => item.pnr.toUpperCase() === query);
    if (!found) {
      setLookupError('بلیطی با این کد پیگیری یافت نشد.');
      setLookupResult(null);
      return;
    }
    setLookupError('');
    setLookupResult(found);
  };

  const handleAlertSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = alertContact.trim();
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed);
    const isPhone = /^09\d{9}$/.test(trimmed);

    if (!isEmail && !isPhone) {
      setAlertFeedback({
        type: 'error',
        message: 'لطفاً یک ایمیل معتبر یا شماره موبایل ۱۱ رقمی وارد کنید.',
      });
      return;
    }

    setAlertFeedback({
      type: 'success',
      message: 'اطلاع‌رسانی کاهش نرخ پروازها با موفقیت فعال شد.',
    });
    setAlertContact('');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Top Bar Contract: 3 zones separated by gap-8 */}
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          <a
            href="#"
            className="text-xl font-extrabold tracking-tight text-slate-950 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-700"
          >
            آواپرواز
          </a>

          <nav
            aria-label="ناوبری اصلی"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
          >
            <a
              href="#flights"
              className="py-1 transition-colors hover:text-slate-950 hover:underline hover:underline-offset-8 whitespace-nowrap shrink-0"
            >
              جستجوی پرواز
            </a>
            <a
              href="#destinations"
              className="py-1 transition-colors hover:text-slate-950 hover:underline hover:underline-offset-8 whitespace-nowrap shrink-0"
            >
              مسیرهای محبوب
            </a>
            <a
              href="#guarantees"
              className="py-1 transition-colors hover:text-slate-950 hover:underline hover:underline-offset-8 whitespace-nowrap shrink-0"
            >
              مزایای رزرو
            </a>
            <a
              href="#support"
              className="py-1 transition-colors hover:text-slate-950 hover:underline hover:underline-offset-8 whitespace-nowrap shrink-0"
            >
              پشتیبانی
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                setIsLookupOpen(true);
                setLookupError('');
              }}
              className="inline-flex h-10 items-center justify-center rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
            >
              پیگیری بلیط
            </button>
          </div>
        </div>
      </header>

      <main>
        {/* Hero Section featuring prominent 16:9 Airplane Photograph */}
        <section className="mx-auto max-w-6xl px-4 pt-6 pb-12 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-2xl border border-slate-200 bg-slate-950">
            <div className="relative aspect-[16/10] min-h-[460px] w-full sm:aspect-[16/8.5] lg:min-h-[540px]">
              <SmartImage
                src={HERO_AIRPLANE_IMAGE}
                alt="هواپیمای مسافربری مدرن در حال پرواز بر فراز ابرها هنگام طلوع طلایی"
                className="h-full w-full object-cover object-center"
                fallbackLabel="ناوگان هوایی آواپرواز"
              />
              {/* Measured contrast scrim preserving visibility of the airplane in upper/mid frame */}
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/45 to-slate-950/20"
              />

              <div className="absolute inset-0 flex flex-col justify-end p-5 sm:p-8 lg:p-10">
                <div className="max-w-2xl">
                  <h1
                    className="font-extrabold leading-[1.2] tracking-tight text-white [text-wrap:balance]"
                    style={{fontSize: 'clamp(1.85rem, 3.8vw, 3.35rem)'}}
                  >
                    رزرو مستقیم بلیط هواپیما به سراسر آسمان
                  </h1>
                  <p className="mt-3 max-w-xl text-sm leading-relaxed text-slate-200 sm:text-base">
                    مقایسه لحظه‌ای نرخ پروازهای داخلی و خارجی، انتخاب صندلی و صدور فوری بلیط الکترونیک با قیمت شفاف و بدون کارمزد پنهان.
                  </p>
                </div>

                {/* Integrated Flight Search Bar */}
                <form
                  onSubmit={handleHeroSearchSubmit}
                  className="mt-6 rounded-xl border border-white/15 bg-white p-3 shadow-xl sm:p-4"
                >
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
                    {/* Origin */}
                    <div className="lg:col-span-3">
                      <label htmlFor="origin-select" className="mb-1.5 block text-xs font-semibold text-slate-600">
                        شهر مبدأ
                      </label>
                      <select
                        id="origin-select"
                        value={origin}
                        onChange={(e) => setOrigin(e.target.value)}
                        className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-900 focus:border-blue-700 focus:bg-white focus:outline-none"
                      >
                        <option value="همه">همه مبدأها</option>
                        {CITIES.map((city) => (
                          <option key={city.code} value={city.name}>
                            {city.name} ({city.code})
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Swap & Destination */}
                    <div className="flex items-end gap-2 lg:col-span-3">
                      <button
                        type="button"
                        onClick={handleSwapCities}
                        aria-label="جابجایی مبدأ و مقصد"
                        title="جابجایی مبدأ و مقصد"
                        className="hidden sm:inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-950 cursor-pointer"
                      >
                        <ArrowLeftRight className="h-4 w-4" />
                      </button>
                      <div className="w-full">
                        <label htmlFor="destination-select" className="mb-1.5 block text-xs font-semibold text-slate-600">
                          شهر مقصد
                        </label>
                        <select
                          id="destination-select"
                          value={destination}
                          onChange={(e) => setDestination(e.target.value)}
                          className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-900 focus:border-blue-700 focus:bg-white focus:outline-none"
                        >
                          <option value="همه">همه مقاصد</option>
                          {CITIES.map((city) => (
                            <option key={city.code} value={city.name}>
                              {city.name} ({city.code})
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {/* Date */}
                    <div className="lg:col-span-2">
                      <label htmlFor="date-input" className="mb-1.5 block text-xs font-semibold text-slate-600">
                        تاریخ پرواز
                      </label>
                      <input
                        id="date-input"
                        type="date"
                        value={departureDate}
                        onChange={(e) => setDepartureDate(e.target.value)}
                        className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-900 tabular-nums focus:border-blue-700 focus:bg-white focus:outline-none"
                      />
                    </div>

                    {/* Passengers & Cabin */}
                    <div className="grid grid-cols-2 gap-2 lg:col-span-2">
                      <div>
                        <label htmlFor="passengers-select" className="mb-1.5 block text-xs font-semibold text-slate-600">
                          مسافر
                        </label>
                        <select
                          id="passengers-select"
                          value={passengers}
                          onChange={(e) => setPassengers(Number(e.target.value))}
                          className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-sm font-medium text-slate-900 tabular-nums focus:border-blue-700 focus:bg-white focus:outline-none"
                        >
                          {[1, 2, 3, 4, 5].map((count) => (
                            <option key={count} value={count}>
                              {toPersianDigits(count)} نفر
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label htmlFor="cabin-select" className="mb-1.5 block text-xs font-semibold text-slate-600">
                          کلاس
                        </label>
                        <select
                          id="cabin-select"
                          value={cabinFilter}
                          onChange={(e) => setCabinFilter(e.target.value as 'همه' | 'اکونومی' | 'بیزینس')}
                          className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-sm font-medium text-slate-900 focus:border-blue-700 focus:bg-white focus:outline-none"
                        >
                          <option value="همه">همه</option>
                          <option value="اکونومی">اکونومی</option>
                          <option value="بیزینس">بیزینس</option>
                        </select>
                      </div>
                    </div>

                    {/* Search CTA */}
                    <div className="lg:col-span-2">
                      <button
                        type="submit"
                        className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 whitespace-nowrap cursor-pointer"
                      >
                        <Search className="h-4 w-4" />
                        <span>جستجوی پرواز</span>
                      </button>
                    </div>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </section>

        {/* Live Available Flights Section */}
        <section id="flights" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                پروازهای آماده رزرو
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                نرخ نهایی برای {toPersianDigits(passengers)} مسافر با احتساب مالیات و عوارض فرودگاهی محاسبه شده است.
              </p>
            </div>

            {/* Interactive Segmented Control */}
            <div className="inline-flex items-center gap-1 self-start rounded-lg border border-slate-200 bg-white p-1 sm:self-auto">
              <button
                type="button"
                onClick={() => setScopeFilter('all')}
                className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  scopeFilter === 'all' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                همه مسیرها
              </button>
              <button
                type="button"
                onClick={() => setScopeFilter('domestic')}
                className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  scopeFilter === 'domestic' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                پرواز داخلی
              </button>
              <button
                type="button"
                onClick={() => setScopeFilter('international')}
                className={`rounded-md px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  scopeFilter === 'international' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-950'
                }`}
              >
                پرواز خارجی
              </button>
            </div>
          </div>

          {filteredFlights.length === 0 ? (
            <div className="mt-6 rounded-xl border border-slate-200 bg-white p-10 text-center">
              <p className="text-base font-semibold text-slate-900">
                پروازی با فیلتر انتخاب‌شده یافت نشد.
              </p>
              <p className="mt-1 text-sm text-slate-600">
                می‌توانید مبدأ یا مقصد را تغییر دهید یا تمام مسیرهای فعال امروز را مشاهده کنید.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-5 inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100 cursor-pointer"
              >
                نمایش همه پروازها
              </button>
            </div>
          ) : (
            <div className="mt-6 space-y-3">
              {filteredFlights.map((flight) => {
                const totalAmount = flight.priceToman * passengers;
                return (
                  <article
                    key={flight.id}
                    className="flex flex-col justify-between gap-5 rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300 md:flex-row md:items-center"
                  >
                    {/* Airline & Clean Inline Metadata */}
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm">
                        <span className="font-bold text-slate-950">{flight.airline}</span>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="font-mono-code text-xs font-semibold text-slate-600 tabular-nums">
                          {flight.flightNumber}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="text-xs text-slate-600">{flight.aircraft}</span>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="text-xs text-slate-600">{flight.cabin}</span>
                      </div>

                      {/* Times & Route */}
                      <div className="mt-4 flex flex-wrap items-center gap-6">
                        <div>
                          <div className="text-xl font-bold text-slate-950 tabular-nums">
                            {toPersianDigits(flight.departureTime)}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-600">
                            {flight.origin}{' '}
                            <span className="font-mono-code text-slate-500">({flight.originCode})</span>
                          </div>
                        </div>

                        <div className="flex flex-col items-center px-2">
                          <span className="text-xs text-slate-500">{flight.duration}</span>
                          <div className="my-1.5 h-px w-24 bg-slate-300 sm:w-32" />
                          <span className="text-xs text-slate-500">پرواز مستقیم</span>
                        </div>

                        <div>
                          <div className="text-xl font-bold text-slate-950 tabular-nums">
                            {toPersianDigits(flight.arrivalTime)}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-600">
                            {flight.destination}{' '}
                            <span className="font-mono-code text-slate-500">({flight.destinationCode})</span>
                          </div>
                        </div>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                        <span>بار مجاز: {flight.baggage}</span>
                        <span aria-hidden="true">·</span>
                        <span>{toPersianDigits(flight.seatsLeft)} صندلی باقیمانده</span>
                      </div>
                    </div>

                    {/* Price & Primary Action */}
                    <div className="flex items-center justify-between gap-6 border-t border-slate-100 pt-4 md:flex-col md:items-end md:border-t-0 md:border-r md:border-slate-100 md:pr-6 md:pt-0">
                      <div className="text-right md:text-left">
                        <div className="text-xl font-extrabold text-slate-950 tabular-nums">
                          {formatToman(totalAmount)}{' '}
                          <span className="text-xs font-medium text-slate-600">تومان</span>
                        </div>
                        {passengers > 1 && (
                          <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
                            هر مسافر {formatToman(flight.priceToman)} تومان
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => openBookingModal(flight)}
                        className="inline-flex h-10 items-center justify-center rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        انتخاب و رزرو
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Popular Destinations Grid */}
        <section id="destinations" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
              مسیرهای پرطرفدار این هفته
            </h2>
            <p className="mt-2 text-sm text-slate-600 sm:text-base">
              با انتخاب هر مقصد، پروازهای مستقیم همان مسیر بلافاصله برای شما نمایش داده می‌شود.
            </p>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-6 md:grid-cols-3">
            {DESTINATION_HIGHLIGHTS.map((dest) => (
              <button
                key={dest.id}
                type="button"
                onClick={() => handleSelectDestinationCard(dest.city, dest.originCity)}
                className="group overflow-hidden rounded-xl border border-slate-200 bg-white text-right transition-colors hover:border-blue-700/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 cursor-pointer"
              >
                <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                  <SmartImage
                    src={dest.imageSrc}
                    alt={dest.imageAlt}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    fallbackLabel={dest.city}
                  />
                </div>
                <div className="p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-lg font-bold text-slate-950">
                      {dest.originCity} به {dest.city}
                    </h3>
                    <span className="font-mono-code text-xs font-semibold text-slate-500">
                      {dest.code}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
                    <span>{dest.scopeLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{dest.flightDuration}</span>
                  </div>
                  <div className="mt-4 flex items-baseline justify-between border-t border-slate-100 pt-3">
                    <span className="text-xs text-slate-500">شروع نرخ بلیط</span>
                    <span className="text-base font-bold text-blue-700 tabular-nums">
                      {formatToman(dest.startingPrice)} تومان
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Editorial Numbered Service Guarantees */}
        <section id="guarantees" className="border-y border-slate-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                چرا مسافران بلیط خود را از آواپرواز تهیه می‌کنند
              </h2>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-8 md:grid-cols-3">
              <div className="border-t border-slate-200 pt-5">
                <h3 className="text-base font-bold text-slate-950">
                  01. صدور آنی بلیط الکترونیک
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  بلافاصله پس از ثبت اطلاعات مسافر، کد رزرو و نسخه چاپی بلیط بدون معطلی در اختیار شما قرار می‌گیرد.
                </p>
              </div>

              <div className="border-t border-slate-200 pt-5">
                <h3 className="text-base font-bold text-slate-950">
                  02. شفافیت کامل در نرخ نهایی
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  مبلغ نمایش‌داده‌شده شامل تمام مالیات‌ها و عوارض فرودگاهی است و هیچ هزینه پنهانی در مرحله پرداخت اضافه نمی‌شود.
                </p>
              </div>

              <div className="border-t border-slate-200 pt-5">
                <h3 className="text-base font-bold text-slate-950">
                  03. استرداد آنلاین و پشتیبانی ۲۴ ساعته
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  در صورت تغییر برنامه سفر، کنسلی طبق قوانین ایرلاین به صورت آنلاین انجام شده و وجه به حساب شما بازمی‌گردد.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Price Alert & Support Section */}
        <section id="support" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-8 rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <h2 className="text-xl font-bold text-slate-950 sm:text-2xl">
                اطلاع از کاهش نرخ پروازها و پروازهای چارتری
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                ایمیل یا شماره موبایل خود را ثبت کنید تا به محض باز شدن نرخ‌های ویژه در مسیرهای پرتقاضا مطلع شوید.
              </p>
            </div>

            <form onSubmit={handleAlertSubmit} className="lg:col-span-5">
              <div className="flex flex-col gap-2.5 sm:flex-row">
                <label htmlFor="alert-contact" className="sr-only">
                  ایمیل یا شماره موبایل
                </label>
                <input
                  id="alert-contact"
                  type="text"
                  value={alertContact}
                  onChange={(e) => setAlertContact(e.target.value)}
                  placeholder="ایمیل یا شماره موبایل (09...)"
                  className="h-11 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3.5 text-sm text-slate-900 focus:border-blue-700 focus:bg-white focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex h-11 items-center justify-center rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  ثبت اطلاع‌رسانی
                </button>
              </div>
              {alertFeedback && (
                <p
                  role="status"
                  className={`mt-2.5 text-xs font-medium ${
                    alertFeedback.type === 'success' ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {alertFeedback.message}
                </p>
              )}
            </form>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 py-8 text-xs text-slate-500 sm:flex-row sm:items-center sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm font-bold text-slate-900">آواپرواز</span>
            <span aria-hidden="true">·</span>
            <span>تلفن پشتیبانی ۲۴ ساعته: ۰۲۱-۴۸۹۰۱۰۰۰</span>
            <span aria-hidden="true">·</span>
            <span>تهران، فرودگاه مهرآباد، ترمینال ۴</span>
          </div>
          <div>© ۱۴۰۵ آواپرواز. تمامی حقوق محفوظ است.</div>
        </div>
      </footer>

      {/* Booking Modal */}
      {selectedFlight && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <h3 id="booking-modal-title" className="text-lg font-bold text-slate-950">
                {confirmedBooking ? 'رزرو بلیط با موفقیت ثبت شد' : 'تکمیل مشخصات مسافر'}
              </h3>
              <button
                type="button"
                onClick={closeBookingModal}
                aria-label="بستن پنجره"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {confirmedBooking ? (
              <div className="mt-5 space-y-5">
                <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700" />
                  <div className="text-sm leading-relaxed">
                    بلیط شما برای مسیر{' '}
                    <span className="font-bold">
                      {confirmedBooking.flight.origin} به {confirmedBooking.flight.destination}
                    </span>{' '}
                    صادر شد. کد پیگیری زیر را برای مشاهده مجدد بلیط نگه دارید.
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <span className="text-slate-600">کد پیگیری (PNR)</span>
                    <span className="font-mono-code text-base font-bold text-blue-700">
                      {confirmedBooking.pnr}
                    </span>
                  </div>
                  <div className="mt-3 space-y-2 text-slate-700">
                    <div className="flex justify-between">
                      <span className="text-slate-500">مسافر اصلی</span>
                      <span className="font-semibold">{confirmedBooking.fullName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">شماره پرواز و ساعت</span>
                      <span className="tabular-nums">
                        {confirmedBooking.flight.flightNumber} ·{' '}
                        {toPersianDigits(confirmedBooking.flight.departureTime)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">تاریخ و تعداد</span>
                      <span className="tabular-nums">
                        {toPersianDigits(confirmedBooking.date)} ·{' '}
                        {toPersianDigits(confirmedBooking.passengers)} مسافر
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-2 font-bold text-slate-950">
                      <span>مبلغ کل</span>
                      <span className="tabular-nums">
                        {formatToman(confirmedBooking.totalPrice)} تومان
                      </span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={closeBookingModal}
                  className="inline-flex h-11 w-full items-center justify-center rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 cursor-pointer"
                >
                  بازگشت به صفحه اصلی
                </button>
              </div>
            ) : (
              <form onSubmit={handleConfirmBooking} className="mt-5 space-y-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700">
                  <div className="flex items-center justify-between font-bold text-slate-950">
                    <span>
                      {selectedFlight.origin} به {selectedFlight.destination} ({selectedFlight.airline})
                    </span>
                    <span className="tabular-nums">
                      {formatToman(selectedFlight.priceToman * passengers)} تومان
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 text-slate-500 tabular-nums">
                    <span>پرواز {selectedFlight.flightNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span>ساعت {toPersianDigits(selectedFlight.departureTime)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{toPersianDigits(passengers)} مسافر</span>
                  </div>
                </div>

                <div>
                  <label htmlFor="passenger-name" className="mb-1.5 block text-xs font-semibold text-slate-700">
                    نام و نام خانوادگی مسافر
                  </label>
                  <input
                    id="passenger-name"
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="مثال: علی رضایی"
                    className="h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm text-slate-900 focus:border-blue-700 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="national-id" className="mb-1.5 block text-xs font-semibold text-slate-700">
                      کد ملی (۱۰ رقم)
                    </label>
                    <input
                      id="national-id"
                      type="text"
                      inputMode="numeric"
                      maxLength={10}
                      value={nationalId}
                      onChange={(e) => setNationalId(e.target.value)}
                      placeholder="0012345678"
                      className="h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm text-slate-900 tabular-nums focus:border-blue-700 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="passenger-mobile" className="mb-1.5 block text-xs font-semibold text-slate-700">
                      شماره موبایل
                    </label>
                    <input
                      id="passenger-mobile"
                      type="tel"
                      inputMode="tel"
                      maxLength={11}
                      value={mobile}
                      onChange={(e) => setMobile(e.target.value)}
                      placeholder="09123456789"
                      className="h-11 w-full rounded-lg border border-slate-300 px-3.5 text-sm text-slate-900 tabular-nums focus:border-blue-700 focus:outline-none"
                    />
                  </div>
                </div>

                {bookingError && (
                  <p role="alert" className="text-xs font-medium text-rose-700">
                    {bookingError}
                  </p>
                )}

                <div className="flex items-center gap-3 pt-2">
                  <button
                    type="submit"
                    className="inline-flex h-11 flex-1 items-center justify-center rounded-lg bg-blue-700 px-5 text-sm font-semibold text-white transition-colors hover:bg-blue-800 cursor-pointer"
                  >
                    تأیید و صدور بلیط
                  </button>
                  <button
                    type="button"
                    onClick={closeBookingModal}
                    className="inline-flex h-11 items-center justify-center rounded-lg border border-slate-300 px-4 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 cursor-pointer"
                  >
                    انصراف
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Ticket Lookup Modal */}
      {isLookupOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="lookup-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <Ticket className="h-5 w-5 text-blue-700" />
                <h3 id="lookup-modal-title" className="text-lg font-bold text-slate-950">
                  پیگیری وضعیت بلیط
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsLookupOpen(false)}
                aria-label="بستن پنجره"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleLookupSubmit} className="mt-5 space-y-3">
              <label htmlFor="lookup-pnr" className="block text-xs font-semibold text-slate-700">
                کد پیگیری رزرو (مثال: AV-849210)
              </label>
              <div className="flex gap-2">
                <input
                  id="lookup-pnr"
                  type="text"
                  value={lookupCode}
                  onChange={(e) => setLookupCode(e.target.value)}
                  placeholder="AV-XXXXXX"
                  className="font-mono-code h-11 flex-1 rounded-lg border border-slate-300 px-3.5 text-sm uppercase text-slate-900 focus:border-blue-700 focus:outline-none"
                />
                <button
                  type="submit"
                  className="inline-flex h-11 items-center justify-center rounded-lg bg-blue-700 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-800 whitespace-nowrap cursor-pointer"
                >
                  جستجو
                </button>
              </div>
              {lookupError && <p className="text-xs font-medium text-rose-700">{lookupError}</p>}
            </form>

            {lookupResult && (
              <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                <div className="flex items-center justify-between font-bold text-slate-950">
                  <span>
                    {lookupResult.flight.origin} به {lookupResult.flight.destination}
                  </span>
                  <span className="font-mono-code text-blue-700">{lookupResult.pnr}</span>
                </div>
                <div className="mt-2 space-y-1 text-xs text-slate-600 tabular-nums">
                  <div>مسافر: {lookupResult.fullName}</div>
                  <div>
                    پرواز {lookupResult.flight.flightNumber} · ساعت{' '}
                    {toPersianDigits(lookupResult.flight.departureTime)}
                  </div>
                  <div>تاریخ: {toPersianDigits(lookupResult.date)}</div>
                  <div className="pt-1 font-semibold text-emerald-700">وضعیت: صادر شده و تایید نهایی</div>
                </div>
              </div>
            )}

            {bookedTickets.length > 0 && !lookupResult && (
              <div className="mt-5 border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold text-slate-500">رزروهای اخیر شما در این مرورگر:</p>
                <div className="mt-2 space-y-2">
                  {bookedTickets.slice(0, 3).map((item) => (
                    <button
                      key={item.pnr}
                      type="button"
                      onClick={() => {
                        setLookupCode(item.pnr);
                        setLookupResult(item);
                        setLookupError('');
                      }}
                      className="flex w-full items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs transition-colors hover:bg-slate-50 cursor-pointer"
                    >
                      <span className="font-medium text-slate-800">
                        {item.flight.origin} به {item.flight.destination} ({item.fullName})
                      </span>
                      <span className="font-mono-code font-semibold text-blue-700">{item.pnr}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
