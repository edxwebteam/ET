import Lenis from 'lenis';
import {ArrowDown, ArrowLeftRight, CheckCircle2, Plane, Search, Ticket, X} from 'lucide-react';
import {AnimatePresence, MotionConfig, motion, useScroll, useTransform} from 'motion/react';
import {FormEvent, useEffect, useMemo, useRef, useState} from 'react';
import {BlueRingCursor} from './components/BlueRingCursor';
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
  const lenisRef = useRef<Lenis | null>(null);
  const heroRef = useRef<HTMLElement | null>(null);

  const [isScrolled, setIsScrolled] = useState(false);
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

  // Scroll-linked parallax for the full-bleed hero aircraft
  const {scrollYProgress: heroScrollProgress} = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const heroImageY = useTransform(heroScrollProgress, [0, 1], ['0%', '16%']);
  const heroImageScale = useTransform(heroScrollProgress, [0, 1], [1, 1.08]);
  const heroContentOpacity = useTransform(heroScrollProgress, [0, 0.75], [1, 0.15]);

  // Lenis buttery smooth scroll setup
  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.5,
    });
    lenisRef.current = lenis;

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    return () => {
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // Pause Lenis scroll when a modal dialog is open
  useEffect(() => {
    if (selectedFlight || isLookupOpen) {
      lenisRef.current?.stop();
    } else {
      lenisRef.current?.start();
    }
  }, [selectedFlight, isLookupOpen]);

  // Header scroll state listener
  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 48);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, {passive: true});
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(bookedTickets));
    } catch {
      // Ignore storage quota issues
    }
  }, [bookedTickets]);

  const scrollToSection = (sectionId: string) => {
    const element = document.getElementById(sectionId);
    if (!element) return;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(element, {offset: -84, duration: 1.1});
    } else {
      element.scrollIntoView({behavior: 'smooth'});
    }
  };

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
    scrollToSection('flights');
  };

  const handleSelectDestinationCard = (city: string, originCity: string) => {
    setOrigin(originCity);
    setDestination(city);
    setScopeFilter('all');
    scrollToSection('flights');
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
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-slate-50 text-slate-900">
        {/* Custom Blue Ring Mouse Cursor */}
        <BlueRingCursor />

        {/* Fixed 3-Zone Top Bar transitioning cleanly from transparent sky overlay to frosted white */}
        <header
          className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
            isScrolled
              ? 'border-b border-slate-200/80 bg-white/90 text-slate-950 backdrop-blur-md'
              : 'border-b border-transparent bg-gradient-to-b from-slate-950/60 via-slate-950/25 to-transparent text-white'
          }`}
        >
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-8 px-5 sm:px-8 lg:px-12">
            {/* Zone 1: Single-line Brand Wordmark */}
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                if (lenisRef.current) {
                  lenisRef.current.scrollTo(0, {duration: 1.1});
                } else {
                  window.scrollTo({top: 0, behavior: 'smooth'});
                }
              }}
              className="text-xl font-extrabold tracking-tight whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-500"
            >
              آواپرواز
            </a>

            {/* Zone 2: 4 Clean Single-Line Nav Links */}
            <nav
              aria-label="ناوبری اصلی"
              className={`hidden md:flex items-center gap-8 text-sm font-medium ${
                isScrolled ? 'text-slate-600' : 'text-white/90'
              }`}
            >
              <a
                href="#search-dock"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('search-dock');
                }}
                className={`py-1 transition-colors hover:underline hover:underline-offset-8 whitespace-nowrap shrink-0 ${
                  isScrolled ? 'hover:text-slate-950' : 'hover:text-white'
                }`}
              >
                جستجوی پرواز
              </a>
              <a
                href="#flights"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('flights');
                }}
                className={`py-1 transition-colors hover:underline hover:underline-offset-8 whitespace-nowrap shrink-0 ${
                  isScrolled ? 'hover:text-slate-950' : 'hover:text-white'
                }`}
              >
                پروازها
              </a>
              <a
                href="#destinations"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('destinations');
                }}
                className={`py-1 transition-colors hover:underline hover:underline-offset-8 whitespace-nowrap shrink-0 ${
                  isScrolled ? 'hover:text-slate-950' : 'hover:text-white'
                }`}
              >
                مسیرهای محبوب
              </a>
              <a
                href="#support"
                onClick={(e) => {
                  e.preventDefault();
                  scrollToSection('support');
                }}
                className={`py-1 transition-colors hover:underline hover:underline-offset-8 whitespace-nowrap shrink-0 ${
                  isScrolled ? 'hover:text-slate-950' : 'hover:text-white'
                }`}
              >
                پشتیبانی
              </a>
            </nav>

            {/* Zone 3: 1 Primary Action */}
            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => {
                  setIsLookupOpen(true);
                  setLookupError('');
                }}
                className={`inline-flex h-10 items-center justify-center rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap shrink-0 cursor-pointer ${
                  isScrolled
                    ? 'bg-blue-700 text-white hover:bg-blue-800'
                    : 'border border-white/30 bg-white/15 text-white backdrop-blur-md hover:bg-white/25'
                }`}
              >
                پیگیری بلیط
              </button>
            </div>
          </div>
        </header>

        <main>
          {/* Full-Width & Full-Screen (100vw x 100svh) Edge-to-Edge Airplane Hero */}
          <section
            ref={heroRef}
            className="relative h-[100svh] min-h-[620px] w-full overflow-hidden bg-slate-950"
          >
            <motion.div
              style={{y: heroImageY, scale: heroImageScale}}
              className="absolute inset-0 h-full w-full will-change-transform"
            >
              <SmartImage
                src={HERO_AIRPLANE_IMAGE}
                alt="هواپیمای مسافربری مدرن در حال پرواز بر فراز ابرهای طلایی"
                className="h-full w-full object-cover object-center"
                fallbackLabel="ناوگان هوایی آواپرواز"
              />
            </motion.div>

            {/* Subtle Edge Scrims only at bottom/top so the airplane in center remains crystal clear */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/10 to-slate-950/35"
            />

            {/* Minimal Editorial Hero Copy positioned cleanly at bottom edges */}
            <motion.div
              style={{opacity: heroContentOpacity}}
              className="relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-end px-5 pb-16 sm:px-8 sm:pb-20 lg:px-12 lg:pb-24"
            >
              <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
                <motion.div
                  initial={{opacity: 0, y: 18}}
                  animate={{opacity: 1, y: 0}}
                  transition={{duration: 0.7, ease: [0.16, 1, 0.3, 1]}}
                  className="max-w-xl"
                >
                  <h1
                    className="font-extrabold leading-[1.15] tracking-tight text-white [text-wrap:balance]"
                    style={{fontSize: 'clamp(2.25rem, 4.4vw, 3.75rem)'}}
                  >
                    سفر آسمانی با یک کلیک
                  </h1>
                  <p className="mt-3 text-sm font-normal text-slate-200 sm:text-base">
                    رزرو مستقیم بلیط هواپیما به مقاصد داخلی و خارجی با نرخ شفاف و صدور آنی.
                  </p>
                  <div className="mt-6">
                    <button
                      type="button"
                      onClick={() => scrollToSection('search-dock')}
                      className="inline-flex h-12 items-center justify-center rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white shadow-lg shadow-blue-950/40 transition-all duration-200 hover:bg-blue-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-400 whitespace-nowrap cursor-pointer"
                    >
                      جستجو و خرید بلیط
                    </button>
                  </div>
                </motion.div>

                <motion.button
                  type="button"
                  initial={{opacity: 0}}
                  animate={{opacity: 1}}
                  transition={{delay: 0.35, duration: 0.6}}
                  onClick={() => scrollToSection('search-dock')}
                  className="hidden md:inline-flex items-center gap-2 self-end text-xs font-medium text-white/80 transition-colors hover:text-white whitespace-nowrap cursor-pointer"
                >
                  <span>مشاهده پروازها</span>
                  <ArrowDown className="h-4 w-4 animate-bounce" />
                </motion.button>
              </div>
            </motion.div>
          </section>

          {/* Clean Floating Search Dock transitioning directly below the full-screen Hero */}
          <section
            id="search-dock"
            className="relative z-20 mx-auto -mt-10 max-w-6xl px-4 sm:px-6 lg:px-8"
          >
            <motion.form
              initial={{opacity: 0, y: 20}}
              whileInView={{opacity: 1, y: 0}}
              viewport={{once: true, amount: 0.2}}
              transition={{duration: 0.55, ease: [0.16, 1, 0.3, 1]}}
              onSubmit={handleHeroSearchSubmit}
              className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-xl shadow-slate-900/5 sm:p-6"
            >
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-12 lg:items-end">
                {/* Origin */}
                <div className="lg:col-span-3">
                  <label htmlFor="origin-select" className="mb-1.5 block text-xs font-semibold text-slate-600">
                    شهر مبدأ
                  </label>
                  <select
                    id="origin-select"
                    value={origin}
                    onChange={(e) => setOrigin(e.target.value)}
                    className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-900 transition-colors focus:border-blue-700 focus:bg-white focus:outline-none"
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
                      className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-900 transition-colors focus:border-blue-700 focus:bg-white focus:outline-none"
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
                    className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-sm font-medium text-slate-900 tabular-nums transition-colors focus:border-blue-700 focus:bg-white focus:outline-none"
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
                      className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-sm font-medium text-slate-900 tabular-nums transition-colors focus:border-blue-700 focus:bg-white focus:outline-none"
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
                      className="h-11 w-full rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-sm font-medium text-slate-900 transition-colors focus:border-blue-700 focus:bg-white focus:outline-none"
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
            </motion.form>
          </section>

          {/* Live Available Flights Section */}
          <section id="flights" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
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
              <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-12 text-center">
                <p className="text-base font-semibold text-slate-900">
                  پروازی با فیلتر انتخاب‌شده یافت نشد.
                </p>
                <p className="mt-1.5 text-sm text-slate-600">
                  می‌توانید مبدأ یا مقصد را تغییر دهید یا تمام مسیرهای فعال امروز را مشاهده کنید.
                </p>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="mt-6 inline-flex h-10 items-center justify-center rounded-lg border border-slate-300 bg-white px-5 text-sm font-semibold text-slate-900 transition-colors hover:bg-slate-100 cursor-pointer"
                >
                  نمایش همه پروازها
                </button>
              </div>
            ) : (
              <div className="mt-8 space-y-4">
                {filteredFlights.map((flight, index) => {
                  const totalAmount = flight.priceToman * passengers;
                  return (
                    <motion.article
                      key={flight.id}
                      initial={{opacity: 0, y: 16}}
                      whileInView={{opacity: 1, y: 0}}
                      viewport={{once: true, amount: 0.15}}
                      transition={{duration: 0.45, delay: index * 0.05, ease: [0.16, 1, 0.3, 1]}}
                      className="flex flex-col justify-between gap-6 rounded-2xl border border-slate-200/90 bg-white p-6 transition-colors duration-200 hover:border-blue-700/40 md:flex-row md:items-center"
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

                        {/* Times & Flight Path */}
                        <div className="mt-5 flex flex-wrap items-center gap-6 sm:gap-8">
                          <div>
                            <div className="text-2xl font-extrabold text-slate-950 tabular-nums">
                              {toPersianDigits(flight.departureTime)}
                            </div>
                            <div className="mt-1 text-xs text-slate-600">
                              {flight.origin}{' '}
                              <span className="font-mono-code text-slate-500">({flight.originCode})</span>
                            </div>
                          </div>

                          <div className="flex flex-col items-center px-2">
                            <span className="text-xs text-slate-500">{flight.duration}</span>
                            <div className="my-2 flex items-center gap-2">
                              <span className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                              <div className="h-px w-20 bg-slate-300 sm:w-28" />
                              <Plane className="h-3.5 w-3.5 -scale-x-100 text-blue-700" strokeWidth={1.75} />
                            </div>
                            <span className="text-xs text-slate-500">پرواز مستقیم</span>
                          </div>

                          <div>
                            <div className="text-2xl font-extrabold text-slate-950 tabular-nums">
                              {toPersianDigits(flight.arrivalTime)}
                            </div>
                            <div className="mt-1 text-xs text-slate-600">
                              {flight.destination}{' '}
                              <span className="font-mono-code text-slate-500">({flight.destinationCode})</span>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center gap-x-2 text-xs text-slate-500">
                          <span>بار مجاز: {flight.baggage}</span>
                          <span aria-hidden="true">·</span>
                          <span>{toPersianDigits(flight.seatsLeft)} صندلی باقیمانده</span>
                        </div>
                      </div>

                      {/* Price & Primary Action */}
                      <div className="flex items-center justify-between gap-6 border-t border-slate-100 pt-4 md:flex-col md:items-end md:border-t-0 md:border-r md:border-slate-100 md:pr-8 md:pt-0">
                        <div className="text-right md:text-left">
                          <div className="text-2xl font-extrabold text-slate-950 tabular-nums">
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
                          className="inline-flex h-11 items-center justify-center rounded-xl bg-blue-700 px-6 text-sm font-semibold text-white transition-colors hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          انتخاب و رزرو
                        </button>
                      </div>
                    </motion.article>
                  );
                })}
              </div>
            )}
          </section>

          {/* Popular Destinations Grid */}
          <section id="destinations" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                مسیرهای پرطرفدار این هفته
              </h2>
              <p className="mt-2 text-sm text-slate-600 sm:text-base">
                با انتخاب هر مقصد، پروازهای مستقیم همان مسیر بلافاصله برای شما فیلتر می‌شود.
              </p>
            </div>

            <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
              {DESTINATION_HIGHLIGHTS.map((dest, index) => (
                <motion.button
                  key={dest.id}
                  type="button"
                  initial={{opacity: 0, y: 18}}
                  whileInView={{opacity: 1, y: 0}}
                  viewport={{once: true, amount: 0.2}}
                  transition={{duration: 0.5, delay: index * 0.08, ease: [0.16, 1, 0.3, 1]}}
                  onClick={() => handleSelectDestinationCard(dest.city, dest.originCity)}
                  className="group overflow-hidden rounded-2xl border border-slate-200 bg-white text-right transition-colors duration-200 hover:border-blue-700/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 cursor-pointer"
                >
                  <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                    <SmartImage
                      src={dest.imageSrc}
                      alt={dest.imageAlt}
                      className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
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
                </motion.button>
              ))}
            </div>
          </section>

          {/* Editorial Numbered Service Guarantees */}
          <section id="guarantees" className="border-y border-slate-200 bg-white">
            <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
              <div className="max-w-2xl">
                <h2 className="text-2xl font-bold tracking-tight text-slate-950 sm:text-3xl">
                  استاندارد خدمات آواپرواز
                </h2>
              </div>

              <div className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3">
                <div className="border-t border-slate-200 pt-6">
                  <h3 className="text-base font-bold text-slate-950">
                    01. صدور آنی بلیط الکترونیک
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    بلافاصله پس از ثبت اطلاعات مسافر، کد رزرو و نسخه چاپی بلیط بدون معطلی در اختیار شما قرار می‌گیرد.
                  </p>
                </div>

                <div className="border-t border-slate-200 pt-6">
                  <h3 className="text-base font-bold text-slate-950">
                    02. شفافیت کامل در نرخ نهایی
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    مبلغ نمایش‌داده‌شده شامل تمام مالیات‌ها و عوارض فرودگاهی است و هیچ هزینه پنهانی اضافه نمی‌شود.
                  </p>
                </div>

                <div className="border-t border-slate-200 pt-6">
                  <h3 className="text-base font-bold text-slate-950">
                    03. استرداد آنلاین و پشتیبانی ۲۴ ساعته
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
                    در صورت تغییر برنامه سفر، کنسلی طبق قوانین ایرلاین به صورت آنلاین انجام شده و وجه به حساب شما بازمی‌گردد.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Price Alert & Support Section */}
          <section id="support" className="mx-auto max-w-6xl px-4 py-16 sm:px-6 lg:px-8">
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
        <AnimatePresence>
          {selectedFlight && (
            <motion.div
              data-lenis-prevent
              role="dialog"
              aria-modal="true"
              aria-labelledby="booking-modal-title"
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              exit={{opacity: 0}}
              transition={{duration: 0.2}}
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
            >
              <motion.div
                initial={{opacity: 0, y: 14, scale: 0.98}}
                animate={{opacity: 1, y: 0, scale: 1}}
                exit={{opacity: 0, y: 10, scale: 0.98}}
                transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
                className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
              >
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
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Ticket Lookup Modal */}
        <AnimatePresence>
          {isLookupOpen && (
            <motion.div
              data-lenis-prevent
              role="dialog"
              aria-modal="true"
              aria-labelledby="lookup-modal-title"
              initial={{opacity: 0}}
              animate={{opacity: 1}}
              exit={{opacity: 0}}
              transition={{duration: 0.2}}
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs"
            >
              <motion.div
                initial={{opacity: 0, y: 14, scale: 0.98}}
                animate={{opacity: 1, y: 0, scale: 1}}
                exit={{opacity: 0, y: 10, scale: 0.98}}
                transition={{duration: 0.22, ease: [0.16, 1, 0.3, 1]}}
                className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
              >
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
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
