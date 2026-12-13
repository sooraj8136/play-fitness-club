import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Clock3,
  Maximize2,
  Facebook,
  Instagram,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Play,
  Star,
  X,
  Youtube,
} from 'lucide-react';
import { siteContent } from '@/data/siteContent';
import { supabase } from '@/lib/supabase';

type FormValues = { name: string; phone: string; goal: string; message: string };
type GalleryFilter = 'All' | 'Gym Floor' | 'Training' | 'Members' | 'Events';

type ImagePanelProps = {
  className?: string;
  position?: string;
  alt: string;
  image?: string;
  children?: ReactNode;
};

const initialForm: FormValues = { name: '', phone: '', goal: '', message: '' };
const galleryFilters: GalleryFilter[] = ['All', 'Gym Floor', 'Training', 'Members', 'Events'];
const GALLERY_INITIAL = 3;
const STEP = 6;

function ImagePanel({ className = '', position = 'center', alt, image = siteContent.brand.heroImage, children }: ImagePanelProps) {
  const [imageFailed, setImageFailed] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-[#191919] ${className}`}>
      {!imageFailed ? (
        <img
          src={image}
          alt={alt}
          onError={() => setImageFailed(true)}
          className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-105"
          style={{ objectPosition: position }}
        />
      ) : (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_65%_30%,#8d1d3b_0,#28101b_28%,#111_65%)]" aria-label={alt} />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/10" />
      {children}
    </div>
  );
}

function ArrowCta({ children, outline = false, href = '#' }: { children: ReactNode; outline?: boolean; href?: string }) {
  return (
    <a href={href} className={outline ? 'outline-button' : 'yellow-button'}>
      {children}
      <ArrowRight size={15} strokeWidth={2.5} />
    </a>
  );
}

function Reveal({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`reveal ${className}`}>{children}</div>;
}

function Counter({ value, suffix, label }: { value: number; suffix: string; label: string }) {
  const [count, setCount] = useState(0);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!started) return;
    const duration = 1200;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / duration, 1);
      setCount(Math.floor(progress * value));
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, [started, value]);

  return (
    <div onMouseEnter={() => setStarted(true)} onFocus={() => setStarted(true)} tabIndex={0} className="group outline-none">
      <div className="font-mono-display text-4xl font-medium tracking-[-0.08em] text-black transition duration-300 group-hover:translate-x-1 sm:text-5xl">
        {count}{suffix}
      </div>
      <div className="mt-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-black">{label}</div>
    </div>
  );
}

function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [activeForge, setActiveForge] = useState(0);
  const [testimonial, setTestimonial] = useState(0);
  const [form, setForm] = useState<FormValues>(initialForm);
  const [submitState, setSubmitState] = useState<'idle' | 'sending' | 'success' | 'error'>('idle');
  const [heroOffset, setHeroOffset] = useState({ x: 0, y: 0 });
  const [galleryFilter, setGalleryFilter] = useState<GalleryFilter>('All');
  const [visibleCount, setVisibleCount] = useState(GALLERY_INITIAL);
  const [galleryLeaving, setGalleryLeaving] = useState(false);
  const [activeGalleryIndex, setActiveGalleryIndex] = useState<number | null>(null);
  const galleryDialogRef = useRef<HTMLDivElement>(null);
  const galleryCloseRef = useRef<HTMLButtonElement>(null);
  const gallerySectionRef = useRef<HTMLElement>(null);
  const galleryRevealFrom = useRef(0);
  const galleryLeaveTimer = useRef<number | null>(null);
  const touchStartX = useRef<number | null>(null);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 24);
    window.addEventListener('scroll', handleScroll);
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => entries.forEach(entry => entry.isIntersecting && entry.target.classList.add('is-visible')),
      { threshold: 0.12 },
    );
    const revealElements = document.querySelectorAll('.reveal');
    revealElements.forEach(element => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setTestimonial(current => (current + 1) % siteContent.testimonials.length), 6500);
    return () => window.clearInterval(timer);
  }, []);

  const galleryItems = siteContent.gallery.filter(item => galleryFilter === 'All' || item.category === galleryFilter);
  const visibleImages = galleryItems.slice(0, visibleCount);
  const activeGalleryItem = activeGalleryIndex === null ? null : visibleImages[activeGalleryIndex];
  const galleryCanPage = galleryItems.length > GALLERY_INITIAL;
  const showMoreVisible = galleryCanPage && visibleCount < galleryItems.length;
  const showLessVisible = galleryCanPage && visibleCount > GALLERY_INITIAL;

  const clearGalleryLeave = () => {
    if (galleryLeaveTimer.current === null) return;
    window.clearTimeout(galleryLeaveTimer.current);
    galleryLeaveTimer.current = null;
  };

  const showMorePhotos = () => {
    clearGalleryLeave();
    setGalleryLeaving(false);
    galleryRevealFrom.current = visibleCount;
    setVisibleCount(prev => Math.min(prev + STEP, galleryItems.length));
  };

  const showFewerPhotos = () => {
    if (visibleCount <= GALLERY_INITIAL || galleryLeaving) return;
    if (activeGalleryIndex !== null && activeGalleryIndex >= GALLERY_INITIAL) setActiveGalleryIndex(null);
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finish = () => {
      galleryLeaveTimer.current = null;
      galleryRevealFrom.current = GALLERY_INITIAL;
      setVisibleCount(GALLERY_INITIAL);
      setGalleryLeaving(false);
      gallerySectionRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    };
    if (reduceMotion) {
      finish();
      return;
    }
    setGalleryLeaving(true);
    const extra = visibleCount - GALLERY_INITIAL;
    galleryLeaveTimer.current = window.setTimeout(finish, 420 + Math.max(0, extra - 1) * 45);
  };

  const selectGalleryFilter = (filter: GalleryFilter) => {
    clearGalleryLeave();
    galleryRevealFrom.current = 0;
    setGalleryLeaving(false);
    setGalleryFilter(filter);
    setVisibleCount(GALLERY_INITIAL);
    setActiveGalleryIndex(null);
  };

  useEffect(() => {
    if (activeGalleryIndex === null || !activeGalleryItem) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    galleryCloseRef.current?.focus();

    const handleGalleryKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveGalleryIndex(null);
        return;
      }
      if (event.key === 'ArrowLeft') {
        setActiveGalleryIndex(current => current === null ? null : (current - 1 + visibleImages.length) % visibleImages.length);
        return;
      }
      if (event.key === 'ArrowRight') {
        setActiveGalleryIndex(current => current === null ? null : (current + 1) % visibleImages.length);
        return;
      }
      if (event.key === 'Tab') {
        const focusable = galleryDialogRef.current?.querySelectorAll<HTMLElement>('button:not([disabled])');
        if (!focusable || focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleGalleryKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', handleGalleryKeyDown);
    };
  }, [activeGalleryIndex, activeGalleryItem, visibleImages.length]);

  useEffect(() => () => {
    if (galleryLeaveTimer.current !== null) window.clearTimeout(galleryLeaveTimer.current);
  }, []);

  const updateForm = (field: keyof FormValues, value: string) => {
    setForm(current => ({ ...current, [field]: value }));
    if (submitState !== 'idle') setSubmitState('idle');
  };

  const submitForm = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitState('sending');

    if (!supabase) {
      setSubmitState('error');
      return;
    }

    const { error } = await supabase.from('play_contact_submissions').insert(form);
    setSubmitState(error ? 'error' : 'success');
    if (!error) setForm(initialForm);
  };

  const currentTestimonial = siteContent.testimonials[testimonial];

  return (
    <div className="overflow-hidden bg-[#070707] text-[#f5f4ef] selection:bg-[#ffd500] selection:text-black">
      <header className={`fixed inset-x-0 top-0 z-50 border-b border-white/15 transition duration-500 ${scrolled ? 'bg-[#070707]/90 shadow-[0_1px_0_rgba(255,255,255,.08)] backdrop-blur-xl' : 'bg-black/20'}`}>
        <div className="mx-auto flex h-[76px] max-w-[1440px] items-center justify-between px-5 sm:px-8 lg:px-12">
          <a href="#home" aria-label="PLAY Fitness Club home" className="flex items-center gap-3">
            <img src={siteContent.brand.logo} alt={siteContent.brand.name} className="h-9 w-[92px] object-contain object-left" />
            <span className="hidden border-l border-white/20 pl-3 font-mono-display text-[9px] uppercase tracking-[0.18em] text-white/50 sm:block">Move different</span>
          </a>
          <div className="flex items-center gap-4 sm:gap-6">
            <nav className="hidden items-center gap-5 lg:flex" aria-label="Primary navigation">
              {siteContent.nav.slice(1).map(item => <a key={item.label} href={item.href} className="text-[10px] font-semibold uppercase tracking-[0.14em] text-white/65 transition hover:text-[#ffd500]">{item.label}</a>)}
            </nav>
            <a href="#contact" className="yellow-button hidden px-4 py-2.5 lg:inline-flex">Join now <ArrowRight size={14} /></a>
            <button onClick={() => setMenuOpen(true)} className="group flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.16em] text-white focus:outline-none focus:ring-2 focus:ring-[#ffd500] focus:ring-offset-4 focus:ring-offset-[#070707] lg:hidden" aria-label="Open menu">
              <span>Menu</span>
              <span className="grid h-10 w-10 place-items-center rounded-full border border-white/20 transition group-hover:border-[#ffd500] group-hover:text-[#ffd500]"><Menu size={16} /></span>
            </button>
          </div>
        </div>
      </header>

      {menuOpen && (
        <div className="fixed inset-0 z-[60] flex flex-col bg-[#111]/95 p-6 backdrop-blur-xl sm:p-10">
          <div className="flex items-center justify-between">
            <img src={siteContent.brand.logo} alt={siteContent.brand.name} className="h-9 w-[92px] object-contain object-left" />
            <button onClick={() => setMenuOpen(false)} className="grid h-10 w-10 place-items-center rounded-full border border-white/20 text-white transition hover:border-[#ffd500] hover:text-[#ffd500]" aria-label="Close menu"><X size={18} /></button>
          </div>
          <nav className="my-auto flex flex-col gap-2 sm:gap-4">
            {siteContent.nav.map((item, index) => (
              <a key={item.label} href={item.href} onClick={() => setMenuOpen(false)} className="group flex items-center gap-4 font-semibold uppercase tracking-[-0.06em] text-white transition hover:text-[#ffd500] text-5xl sm:text-7xl lg:text-8xl">
                <span className="font-mono-display text-xs tracking-normal text-[#ffd500] opacity-60">0{index + 1}</span>{item.label}<ArrowUpRight className="opacity-0 transition group-hover:opacity-100" size={32} />
              </a>
            ))}
          </nav>
          <div className="flex items-end justify-between border-t border-white/10 pt-5 text-[10px] uppercase tracking-[0.16em] text-white/40"><span>PLAY Fitness Club</span><span>Newtown / NYC</span></div>
        </div>
      )}

      <main>
        <section
          id="home"
          className="hero-section relative min-h-[100svh] overflow-x-hidden overflow-y-hidden bg-[#0a0a0a] lg:min-h-screen"
          onMouseMove={event => {
            const bounds = event.currentTarget.getBoundingClientRect();
            setHeroOffset({
              x: (event.clientX - bounds.left - bounds.width / 2) / 45,
              y: (event.clientY - bounds.top - bounds.height / 2) / 45,
            });
          }}
          onMouseLeave={() => setHeroOffset({ x: 0, y: 0 })}
        >
          <div className="hero-glow absolute inset-0" style={{ transform: `translate3d(${heroOffset.x * 0.35}px, ${heroOffset.y * 0.35}px, 0)` }} />
          <div className="noise pointer-events-none absolute inset-0 opacity-[0.16]" />
          <div className="hero-container relative z-10 mx-auto flex min-h-[100svh] w-full max-w-[1440px] flex-col px-5 pb-6 pt-28 lg:min-h-screen lg:px-12 lg:pb-7">
            <div className="relative flex flex-1 items-center">
              <div className="relative z-10 -mt-10 w-full lg:-mt-20">
                <h1 className="hero-stack mt-6 uppercase" aria-label={siteContent.hero.title}>
                  {siteContent.hero.title.split(' ').map((word, index) => (
                    <span key={`${word}-${index}`} className={`hero-word block ${word === 'DIFFERENT' ? 'text-[#ffd400]' : 'text-white'}`} style={{ animationDelay: `${index * 120}ms` }}>{word}</span>
                  ))}
                </h1>
              </div>
              <div className="hero-athlete pointer-events-none absolute bottom-0 right-[-20%] z-20 h-[62vh] aspect-[1672/941] sm:right-[-10%] sm:h-[72vh] lg:right-[2%] lg:h-[91vh]" style={{ transform: `translate3d(${heroOffset.x * 0.55}px, ${heroOffset.y * 0.55}px, 0)` }}>
                <div className="hero-athlete-frame relative h-full w-full overflow-hidden">
                  <div className="hero-rim absolute inset-x-[16%] bottom-[8%] h-1/2 rounded-full" />
                  <img src={siteContent.brand.athleteImage} alt="Athlete ready to train" className="absolute inset-0 h-full w-full object-contain object-bottom" />
                </div>
              </div>
            </div>
            <div className="hero-bottom relative z-30 grid gap-4 border-t border-white/10 pt-5 pb-6 lg:grid-cols-[1fr_auto_1fr] lg:items-end lg:gap-8 lg:pb-0">
              <p className="max-w-xs text-xs leading-relaxed text-white/55 sm:text-sm">{siteContent.hero.description}</p>
              {/* <div className="hero-member-badge flex items-center gap-3">
                <div className="flex -space-x-3">
                  {[siteContent.brand.heroImage, siteContent.brand.trainerImage, siteContent.brand.heroImage].map((image, index) => (
                    <div key={`${image}-${index}`} className="h-10 w-10 overflow-hidden rounded-full border-2 border-[#0a0a0a] bg-[#252525] shadow-[0_8px_24px_rgba(0,0,0,.45)] sm:h-12 sm:w-12"><img src={image} alt="PLAY member" className="h-full w-full object-cover" style={{ objectPosition: `${index * 35}% center` }} /></div>
                  ))}
                </div>
                <div className="font-mono-display text-[8px] uppercase leading-relaxed tracking-[0.12em] text-white/65 sm:text-[9px] sm:tracking-[0.16em]"><strong className="block text-white">{siteContent.hero.memberCount}</strong>{siteContent.hero.memberLabel}</div>
              </div> */}
              <div className="hero-scroll flex items-center gap-3 font-mono-display text-[8px] uppercase tracking-[0.16em] text-white/35"></div>
              <div className="hero-cta flex w-full justify-start lg:justify-end"><ArrowCta href="#contact">{siteContent.hero.secondaryCta}</ArrowCta></div>
            </div>
          </div>
        </section>

        <section id="about" className="section-pad mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <Reveal><div className="mb-12 flex items-center justify-between"><span className="eyebrow"> {siteContent.forge.eyebrow}</span><span className="font-mono-display text-[10px] text-white/30">[ strength / focus / community ]</span></div></Reveal>
          <div className="grid gap-14 lg:grid-cols-[.85fr_1.15fr] lg:items-center lg:gap-20">
            <Reveal><div><h2 className="display-title max-w-lg font-semibold uppercase text-white">{siteContent.forge.title.split(' ').slice(0, 2).join(' ')} <span className="text-[#ffd500]">{siteContent.forge.title.split(' ').slice(2).join(' ')}</span></h2><p className="mt-7 max-w-md text-base leading-relaxed text-white/55">{siteContent.forge.description}</p><div className="mt-8"><ArrowCta href="#programs">{siteContent.forge.cta}</ArrowCta></div></div></Reveal>
            <Reveal className="delay-200"><div className="flex h-[480px] gap-2 sm:h-[560px] sm:gap-3">{siteContent.forge.cards.map((card, index) => <button key={card.label} onClick={() => setActiveForge(index)} className={`group relative min-w-0 overflow-hidden rounded-2xl text-left transition-all duration-500 focus:outline-none focus:ring-2 focus:ring-[#ffd500] ${activeForge === index ? 'flex-[2.5]' : 'flex-1'}`} aria-label={`Show ${card.label}`}><ImagePanel alt={card.label} position={card.position} className="h-full w-full"><div className={`absolute inset-0 transition duration-500 ${activeForge === index ? 'bg-[#ffd500]/25 mix-blend-screen' : 'bg-black/45'}`} /><div className="absolute inset-x-4 bottom-5 flex items-end justify-between sm:inset-x-6 sm:bottom-7"><div className={`origin-bottom-left -rotate-90 whitespace-nowrap font-mono-display text-[10px] font-medium uppercase tracking-[0.17em] transition ${activeForge === index ? 'text-black' : 'text-white/80'}`}>{card.label}</div>{activeForge === index && <span className="hidden text-right text-xs font-medium leading-relaxed text-black/70 sm:block">{card.detail}</span>}</div></ImagePanel></button>)}</div></Reveal>
          </div>
        </section>

        <section id="programs" className="section-pad bg-[#111] px-5 sm:px-8 lg:px-12">
          <div className="mx-auto max-w-[1440px]">
            <Reveal><div className="text-center"><div className="eyebrow"></div><h2 className="display-title mt-5 font-semibold uppercase text-white">{siteContent.programs.title}</h2><p className="mx-auto mt-5 max-w-md text-sm text-white/45">{siteContent.programs.description}</p><div className="mt-8 flex flex-wrap justify-center gap-3"><ArrowCta href="#membership">{siteContent.programs.primaryCta}</ArrowCta><ArrowCta href="#contact" outline>{siteContent.programs.secondaryCta}</ArrowCta></div></div></Reveal>
            <div className="mt-16 grid gap-4 md:grid-cols-3">{siteContent.programs.cards.map((card, index) => <Reveal key={card.title} className={index === 1 ? 'delay-100' : index === 2 ? 'delay-200' : ''}><a href="#contact" className="group block"><ImagePanel alt={card.title} position={card.imagePosition} className="aspect-[.82] rounded-2xl md:aspect-[.75]"><div className="absolute inset-0 bg-black/10 transition duration-500 group-hover:bg-black/0" /><div className="absolute inset-x-5 bottom-5 flex items-end justify-between"><div><div className="font-mono-display text-[9px] uppercase tracking-[0.16em] text-[#ffd500]"></div><div className="mt-2 text-xl font-medium uppercase tracking-[-0.04em] text-white">{card.title}</div></div><span className="grid h-10 w-10 place-items-center rounded-full bg-[#ffd500] text-black transition duration-300 group-hover:-rotate-45"><ArrowUpRight size={17} /></span></div></ImagePanel></a></Reveal>)}</div>
          </div>
        </section>

        <section id="trainer" className="section-pad mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12">
          <div className="grid gap-14 lg:grid-cols-[1fr_.9fr] lg:items-center lg:gap-24">
            <Reveal><div className="relative mx-auto w-full max-w-xl"><div className="absolute -bottom-5 -left-5 h-28 w-28 rounded-2xl bg-[#ffd500] sm:-bottom-7 sm:-left-7 sm:h-40 sm:w-40" /><div className="group relative aspect-[.9] overflow-hidden rounded-2xl"><ImagePanel image={siteContent.brand.trainerImage} alt={siteContent.trainer.name} position="57% center" className="h-full w-full"><div className="absolute left-5 top-5 rounded-full border border-white/25 px-3 py-2 font-mono-display text-[9px] uppercase tracking-[0.16em] text-white/65">PLAY / COACHING</div><div className="absolute bottom-5 left-5 flex items-center gap-2 text-[10px] uppercase tracking-[0.15em] text-white/65"><span className="grid h-7 w-7 place-items-center rounded-full bg-[#ffd500] text-black"><Play size={11} fill="currentColor" /></span> Watch the approach</div></ImagePanel></div></div></Reveal>
            <Reveal className="delay-200"><div><div className="eyebrow"></div><h2 className="display-title mt-5 font-semibold uppercase">{siteContent.trainer.name}</h2><div className="mt-4 font-mono-display text-[10px] uppercase tracking-[0.16em] text-[#ffd500]">{siteContent.trainer.role}</div><p className="mt-7 max-w-md text-base leading-relaxed text-white/55">{siteContent.trainer.bio}</p><div className="my-9 grid max-w-sm grid-cols-2 gap-4 border-y border-white/10 py-6">{siteContent.trainer.stats.map(stat => <div key={stat.label}><div className="font-mono-display text-3xl text-white">{stat.value}</div><div className="mt-2 text-[9px] uppercase tracking-[0.16em] text-white/40">{stat.label}</div></div>)}</div><ArrowCta href="#contact">{siteContent.trainer.cta}</ArrowCta></div></Reveal>
          </div>
        </section>

        <section id="membership" className="section-pad bg-[#111] px-5 sm:px-8 lg:px-12">
          <div className="mx-auto max-w-[1440px]"><Reveal><div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end"><div><div className="eyebrow">0{siteContent.membership.eyebrow}</div><h2 className="display-title mt-5 font-semibold uppercase">{siteContent.membership.title}</h2></div><p className="max-w-xs text-sm leading-relaxed text-white/45 sm:text-right">{siteContent.membership.description}</p></div></Reveal><div className="mt-14 grid gap-4 lg:grid-cols-3">{siteContent.membership.plans.map((plan, index) => <Reveal key={plan.name} className={index === 1 ? 'delay-100' : index === 2 ? 'delay-200' : ''}><div className={`relative flex h-full flex-col rounded-2xl border p-6 transition duration-300 hover:-translate-y-2 ${plan.badge ? 'border-[#ffd500] bg-[#171603]' : 'border-white/10 bg-[#0b0b0b]'}`}>{plan.badge && <div className="absolute right-5 top-5 rounded-full bg-[#ffd500] px-3 py-1 font-mono-display text-[8px] uppercase tracking-[0.14em] text-black">{plan.badge}</div>}<div className="font-mono-display text-[10px] uppercase tracking-[0.16em] text-white/45">{plan.name}</div><div className="mt-8 flex items-end gap-2"><span className="text-5xl font-semibold tracking-[-0.08em]">{plan.price}</span><span className="pb-2 font-mono-display text-[10px] text-white/40">{plan.cadence}</span></div><p className="mt-4 min-h-10 text-sm leading-relaxed text-white/45">{plan.description}</p><div className="my-7 h-px bg-white/10" /><ul className="flex flex-1 flex-col gap-4">{plan.features.map(feature => <li key={feature} className="flex items-center gap-3 text-sm text-white/70"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#ffd500]/15 text-[#ffd500]"><Check size={12} /></span>{feature}</li>)}</ul><a href="#contact" className={`mt-8 inline-flex items-center justify-center gap-2 rounded-full border py-3 text-[10px] font-semibold uppercase tracking-[0.16em] transition ${plan.badge ? 'border-[#ffd500] bg-[#ffd500] text-black hover:bg-[#ffe44c]' : 'border-white/15 text-white hover:border-[#ffd500] hover:text-[#ffd500]'}`}>{siteContent.membership.cta}<ArrowRight size={14} /></a></div></Reveal>)}</div></div>
        </section>

        <section className="border-y border-white/10 bg-[#ffd500] text-black"><div className="mx-auto grid max-w-[1440px] grid-cols-2 divide-x divide-black/15 sm:grid-cols-4">{siteContent.stats.map(stat => <div key={stat.label} className="px-5 py-8 sm:px-8 sm:py-10 lg:px-12"><Counter {...stat} /></div>)}</div></section>

        <section className="section-pad mx-auto max-w-[1440px] px-5 sm:px-8 lg:px-12"><Reveal><div className="grid gap-10 lg:grid-cols-[.65fr_1.35fr] lg:items-end"><div><div className="eyebrow"></div><h2 className="display-title mt-5 max-w-sm font-semibold uppercase">THE WORK <span className="text-[#ffd500]">SHOWS.</span></h2></div><div className="relative min-h-[290px] rounded-2xl border border-white/10 bg-[#111] p-7 sm:p-10"><div className="absolute right-7 top-7 flex gap-2"><button onClick={() => setTestimonial((testimonial - 1 + siteContent.testimonials.length) % siteContent.testimonials.length)} className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-white/60 transition hover:border-[#ffd500] hover:text-[#ffd500]" aria-label="Previous testimonial"><ChevronLeft size={16} /></button><button onClick={() => setTestimonial((testimonial + 1) % siteContent.testimonials.length)} className="grid h-9 w-9 place-items-center rounded-full border border-white/15 text-white/60 transition hover:border-[#ffd500] hover:text-[#ffd500]" aria-label="Next testimonial"><ChevronRight size={16} /></button></div><div className="flex items-center gap-1 text-[#ffd500]">{[1, 2, 3, 4, 5].map(star => <Star key={star} size={13} fill="currentColor" />)}</div><blockquote className="mt-8 max-w-2xl text-xl leading-relaxed tracking-[-0.03em] text-white sm:text-2xl">“{currentTestimonial.quote}”</blockquote><div className="mt-8 flex items-center gap-3"><div className="h-9 w-9 overflow-hidden rounded-full bg-[#351e29]"><img src={siteContent.brand.heroImage} alt={currentTestimonial.name} className="h-full w-full object-cover" style={{ objectPosition: `${testimonial * 25}% center` }} /></div><div><div className="font-mono-display text-[10px] uppercase tracking-[0.14em] text-[#ffd500]">{currentTestimonial.name}</div><div className="mt-1 text-[10px] text-white/35">{currentTestimonial.role}</div></div></div></div></div></Reveal></section>

        <section className="border-y border-white/10 bg-[#101010] py-5"><div className="marquee-track flex w-max items-center gap-8 whitespace-nowrap"><span className="font-mono-display text-[11px] uppercase tracking-[0.2em] text-[#ffd500]">Consistency is a superpower</span><span className="text-xl text-white/20">✳</span><span className="font-mono-display text-[11px] uppercase tracking-[0.2em] text-white/45">Move different / stay ready</span><span className="text-xl text-[#ffd500]">✳</span><span className="font-mono-display text-[11px] uppercase tracking-[0.2em] text-[#ffd500]">Consistency is a superpower</span><span className="text-xl text-white/20">✳</span><span className="font-mono-display text-[11px] uppercase tracking-[0.2em] text-white/45">Move different / stay ready</span><span className="text-xl text-[#ffd500]">✳</span></div></section>

        <section id="gallery" ref={gallerySectionRef} className="section-pad scroll-mt-20 bg-[#0a0a0a] px-5 sm:px-8 lg:px-12">
          <div className="mx-auto max-w-[1440px]">
            <Reveal>
              <div className="text-center">
                <div className="eyebrow text-[#ffd500]">OUR SPACE</div>
                <h2 className="display-title mt-5 font-semibold uppercase text-[#ffd500]">INSIDE PLAY FITNESS</h2>
                <p className="mx-auto mt-5 max-w-xl text-sm leading-relaxed text-white/45">Real workouts. Real people. See what training at PLAY looks like.</p>
              </div>
            </Reveal>
            <div className="mt-8 flex flex-wrap justify-center gap-2" role="tablist" aria-label="Filter gallery images">
              {galleryFilters.map(filter => (
                <button key={filter} type="button" role="tab" aria-selected={galleryFilter === filter} onClick={() => selectGalleryFilter(filter)} className={`rounded-full border px-4 py-2 font-mono-display text-[9px] uppercase tracking-[0.14em] transition focus:outline-none focus:ring-2 focus:ring-[#ffd500] focus:ring-offset-2 focus:ring-offset-[#0a0a0a] ${galleryFilter === filter ? 'border-[#ffd500] bg-[#ffd500] text-black' : 'border-white/20 text-white/70 hover:border-[#ffd500] hover:text-[#ffd500]'}`}>{filter}</button>
              ))}
            </div>
            <div className="gallery-grid mt-10">
              {visibleImages.map((item, index) => {
                const isLeaving = galleryLeaving && index >= GALLERY_INITIAL;
                const isEntering = !galleryLeaving && index >= galleryRevealFrom.current;
                const animationDelay = isLeaving ? (index - GALLERY_INITIAL) * 45 : (index - galleryRevealFrom.current) * 70;
                return (
                <button key={item.id} type="button" onClick={() => setActiveGalleryIndex(index)} className={`gallery-card group mb-3 block w-full break-inside-avoid overflow-hidden rounded-2xl text-left focus:outline-none focus:ring-2 focus:ring-[#ffd500] focus:ring-offset-2 focus:ring-offset-[#0a0a0a] sm:mb-4 ${isLeaving ? 'gallery-card-leave' : isEntering ? 'gallery-card-enter' : ''}`} style={isLeaving || isEntering ? { animationDelay: `${Math.max(0, animationDelay)}ms` } : undefined} aria-label={`Open ${item.caption}`}>
                  <div className="relative overflow-hidden rounded-2xl bg-[#151515]">
                    <img src={item.image} alt={item.alt} loading="lazy" decoding="async" className="block h-auto w-full transition duration-700 group-hover:scale-105" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/5 to-transparent opacity-0 transition duration-300 group-hover:opacity-100" />
                    <div className="absolute inset-x-4 bottom-4 flex translate-y-2 items-end justify-between gap-3 opacity-0 transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                      <span className="font-mono-display text-[9px] uppercase tracking-[0.16em] text-[#ffd500]">{item.category}</span>
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[#ffd500] text-black"><Maximize2 size={14} /></span>
                    </div>
                  </div>
                </button>
                );
              })}
            </div>
            {(showMoreVisible || showLessVisible) && (
              <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
                {showMoreVisible && (
                  <button type="button" onClick={showMorePhotos} aria-label="Show more photos" className="inline-flex items-center justify-center gap-2 rounded-full bg-[#ffd500] px-6 py-3 font-mono-display text-[10px] font-semibold uppercase tracking-[0.16em] text-black transition duration-300 hover:-translate-y-0.5 hover:bg-[#ffe44c] focus:outline-none focus:ring-2 focus:ring-[#ffd500] focus:ring-offset-2 focus:ring-offset-[#0a0a0a]">
                    Show more
                    <ChevronDown size={14} aria-hidden="true" />
                  </button>
                )}
                {showLessVisible && (
                  <button type="button" onClick={showFewerPhotos} aria-label="Show fewer photos" className="inline-flex items-center justify-center gap-2 rounded-full border border-[#ffd500] bg-transparent px-6 py-3 font-mono-display text-[10px] font-semibold uppercase tracking-[0.16em] text-white transition duration-300 hover:bg-[#ffd500]/10 focus:outline-none focus:ring-2 focus:ring-[#ffd500] focus:ring-offset-2 focus:ring-offset-[#0a0a0a]">
                    Show less
                    <ChevronUp size={14} aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
            <div className="mt-10 flex justify-center"><ArrowCta href="#">FOLLOW US ON INSTAGRAM</ArrowCta></div>
          </div>
        </section>

        {activeGalleryIndex !== null && activeGalleryItem && (
          <div ref={galleryDialogRef} role="dialog" aria-modal="true" aria-label="Gallery lightbox" className="fixed inset-0 z-[80] flex items-center justify-center bg-black/85 p-4 backdrop-blur-xl sm:p-8" onClick={event => { if (event.target === event.currentTarget) setActiveGalleryIndex(null); }}>
            <button ref={galleryCloseRef} type="button" onClick={() => setActiveGalleryIndex(null)} className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full border border-white/20 text-white transition hover:border-[#ffd500] hover:text-[#ffd500] focus:outline-none focus:ring-2 focus:ring-[#ffd500] sm:right-8 sm:top-8" aria-label="Close gallery"><X size={20} /></button>
            <button type="button" onClick={() => setActiveGalleryIndex(current => current === null ? null : (current - 1 + visibleImages.length) % visibleImages.length)} className="absolute left-3 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/40 text-white transition hover:border-[#ffd500] hover:text-[#ffd500] focus:outline-none focus:ring-2 focus:ring-[#ffd500] sm:left-8" aria-label="Previous gallery image"><ChevronLeft size={22} /></button>
            <figure className="flex max-h-[90vh] max-w-5xl flex-col items-center gap-5" onTouchStart={event => { touchStartX.current = event.changedTouches[0]?.clientX ?? null; }} onTouchEnd={event => { const start = touchStartX.current; const end = event.changedTouches[0]?.clientX; touchStartX.current = null; if (start === null || end === undefined || Math.abs(end - start) < 40) return; setActiveGalleryIndex(current => current === null ? null : end < start ? (current + 1) % visibleImages.length : (current - 1 + visibleImages.length) % visibleImages.length); }}>
              <img src={activeGalleryItem.image} alt={activeGalleryItem.alt} className="max-h-[76vh] max-w-full rounded-xl object-contain shadow-[0_24px_80px_rgba(0,0,0,.55)]" />
              <figcaption className="max-w-xl text-center text-sm text-white/70">{activeGalleryItem.caption}<span className="mt-2 block font-mono-display text-[9px] uppercase tracking-[0.16em] text-[#ffd500]">{activeGalleryItem.category}</span></figcaption>
            </figure>
            <button type="button" onClick={() => setActiveGalleryIndex(current => current === null ? null : (current + 1) % visibleImages.length)} className="absolute right-3 top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-black/40 text-white transition hover:border-[#ffd500] hover:text-[#ffd500] focus:outline-none focus:ring-2 focus:ring-[#ffd500] sm:right-8" aria-label="Next gallery image"><ChevronRight size={22} /></button>
          </div>
        )}

        <section id="contact" className="relative overflow-hidden bg-[#ffd500] px-5 py-20 text-black sm:px-8 sm:py-28 lg:px-12"><div className="noise pointer-events-none absolute inset-0 mix-blend-multiply opacity-10" /><div className="relative mx-auto grid max-w-[1440px] gap-16 lg:grid-cols-[1fr_.85fr] lg:gap-24"><Reveal><div><div className="font-mono-display text-[10px] font-medium uppercase tracking-[0.2em] text-black/55">07 / {siteContent.contact.eyebrow}</div><h2 className="display-title mt-6 max-w-xl font-semibold uppercase">{siteContent.contact.title}</h2><p className="mt-7 max-w-sm text-base leading-relaxed text-black/65">{siteContent.contact.description}</p><div className="mt-14 space-y-5 border-t border-black/15 pt-6 text-sm"><div className="flex items-start gap-3"><MapPin size={17} className="mt-0.5 shrink-0" /><span>{siteContent.contact.address}</span></div><div className="flex items-start gap-3"><Clock3 size={17} className="mt-0.5 shrink-0" /><span>{siteContent.contact.hours}</span></div><div className="flex items-start gap-3"><Phone size={17} className="mt-0.5 shrink-0" /><span>{siteContent.contact.phone}</span></div></div><a href="https://wa.me/12125550196" className="mt-8 inline-flex items-center gap-3 text-[10px] font-semibold uppercase tracking-[0.16em] underline underline-offset-4 transition hover:opacity-60"><MessageCircle size={15} />{siteContent.contact.whatsappLabel}</a></div></Reveal><Reveal className="delay-200"><form onSubmit={submitForm} className="rounded-2xl bg-black p-6 text-white sm:p-8"><div className="mb-8 flex items-center justify-between"><span className="font-mono-display text-[10px] uppercase tracking-[0.16em] text-[#ffd500]">Tell us your goal</span><span className="font-mono-display text-[10px] text-white/30">01 / 04</span></div><div className="space-y-5"><label className="block"><span className="sr-only">{siteContent.contact.form.name}</span><input required value={form.name} onChange={event => updateForm('name', event.target.value)} type="text" placeholder={siteContent.contact.form.name} className="w-full border-b border-white/15 bg-transparent px-0 py-3 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-[#ffd500]" /></label><label className="block"><span className="sr-only">{siteContent.contact.form.phone}</span><input required value={form.phone} onChange={event => updateForm('phone', event.target.value)} type="tel" placeholder={siteContent.contact.form.phone} className="w-full border-b border-white/15 bg-transparent px-0 py-3 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-[#ffd500]" /></label><label className="relative block"><span className="sr-only">{siteContent.contact.form.goal}</span><select required value={form.goal} onChange={event => updateForm('goal', event.target.value)} className="w-full appearance-none border-b border-white/15 bg-transparent px-0 py-3 text-sm text-white outline-none transition focus:border-[#ffd500] [&:invalid]:text-white/35"><option value="" disabled>{siteContent.contact.form.goal}</option>{siteContent.contact.goalOptions.map(option => <option key={option} value={option} className="bg-black text-white">{option}</option>)}</select><ChevronDown size={16} className="pointer-events-none absolute right-0 top-3 text-white/40" /></label><label className="block"><span className="sr-only">{siteContent.contact.form.message}</span><textarea value={form.message} onChange={event => updateForm('message', event.target.value)} placeholder={siteContent.contact.form.message} rows={3} maxLength={2000} className="w-full resize-none border-b border-white/15 bg-transparent px-0 py-3 text-sm text-white outline-none transition placeholder:text-white/35 focus:border-[#ffd500]" /></label></div><button disabled={submitState === 'sending'} type="submit" className="yellow-button mt-8 w-full disabled:cursor-wait disabled:opacity-60">{submitState === 'sending' ? 'Sending...' : siteContent.contact.form.submit}<ArrowRight size={15} /></button>{submitState === 'success' && <p role="status" className="mt-4 text-center text-xs text-[#ffd500]">{siteContent.contact.form.success}</p>}{submitState === 'error' && <p role="alert" className="mt-4 text-center text-xs text-red-300">{siteContent.contact.form.error}</p>}</form></Reveal></div></section>
      </main>

      <footer className="bg-[#070707] px-5 pb-24 pt-12 sm:px-8 sm:pb-12 lg:px-12"><div className="mx-auto max-w-[1440px]"><div className="flex flex-col justify-between gap-10 border-b border-white/10 pb-12 sm:flex-row sm:items-start"><div><img src={siteContent.brand.logo} alt={siteContent.brand.name} className="h-12 w-[128px] object-contain object-left" /><p className="mt-5 max-w-[180px] text-sm leading-relaxed text-white/40">{siteContent.footer.tagline}</p></div><div className="grid grid-cols-2 gap-x-12 gap-y-4 sm:grid-cols-4">{siteContent.nav.slice(0, 4).map(item => <a key={item.label} href={item.href} className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/50 transition hover:text-[#ffd500]">{item.label}</a>)}</div><div className="flex gap-2">{siteContent.footer.socials.map(social => { const Icon = social === 'Instagram' ? Instagram : social === 'Facebook' ? Facebook : social === 'YouTube' ? Youtube : MessageCircle; return <a key={social} href="#contact" aria-label={social} className="grid h-9 w-9 place-items-center rounded-full border border-white/10 text-white/50 transition hover:border-[#ffd500] hover:text-[#ffd500]"><Icon size={14} /></a>; })}</div></div><div className="flex flex-col justify-between gap-3 pt-6 font-mono-display text-[9px] uppercase tracking-[0.14em] text-white/25 sm:flex-row"><span>{siteContent.footer.copyright}</span><span>Made to move / Newtown, NYC</span></div></div></footer>
      <a href="#contact" className="fixed inset-x-4 bottom-4 z-40 flex items-center justify-center gap-3 rounded-full bg-[#ffd500] py-4 text-[11px] font-semibold uppercase tracking-[0.16em] text-black shadow-[0_10px_30px_rgba(0,0,0,.45)] sm:hidden">Join now <ArrowRight size={15} /></a>
    </div>
  );
}

export default App;
