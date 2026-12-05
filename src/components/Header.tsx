import React from 'react';
import { Globe, ShoppingBag, Wrench } from 'lucide-react';
import { ONLINE_CHECKOUT_ENABLED } from '../config/storeMode';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { AppScreen } from '../types/commerce';

interface HeaderProps {
  activeScreen: AppScreen;
  onNavigate: (screen: AppScreen) => void;
  cartCount: number;
  onOpenCart: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeScreen,
  onNavigate,
  cartCount,
  onOpenCart,
}) => {
  const { lang, toggleLang, t } = useLanguage();
  const { isAdmin } = useAuth();

  const navItems: { id: AppScreen; label: string }[] = [
    { id: 'catalog', label: t('nav.products') },
    { id: 'servicing', label: t('nav.services') },
    { id: 'about', label: t('nav.about') },
    { id: 'portal', label: t('nav.portal') },
    ...(isAdmin ? [{ id: 'admin' as AppScreen, label: t('nav.admin') }] : []),
  ];

  return (
    <header className="no-print sticky top-0 z-40 glass-panel border-b border-[#d6e6f5] shadow-[0_4px_20px_-4px_rgba(10,37,64,0.06)]">
      {/* Subtle 3px aquatic gradient top accent */}
      <div
        className="h-[3px] w-full bg-gradient-to-r from-[#0a2540] via-[#005baf] to-[#00c2ff]"
        aria-hidden="true"
      />

      <div className="max-w-[1344px] mx-auto px-4 sm:px-8 lg:px-12 h-16 sm:h-[74px] flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Brand Logo */}
        <button
          type="button"
          onClick={() => onNavigate('catalog')}
          aria-label="Janki Marketing — Home"
          className="flex items-center shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#005baf] rounded-lg py-1 transition-transform duration-150 hover:scale-[1.01]"
        >
          <img
            src="/assets/aistudio/Janki_Marketing_Branding_Showcase_f8ea5b52.png"
            alt="Janki Marketing — Pure Water. Better Living."
            referrerPolicy="no-referrer"
            className="h-10 sm:h-12 w-auto object-contain mix-blend-multiply"
          />
        </button>

        {/* Zone 2: Clean Segmented Aquatic Navigation (5 concise links) */}
        <nav
          className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-[#eff6fc] border border-[#d6e6f5]"
          aria-label="Primary Navigation"
        >
          {navItems.map((item) => {
            const isActive =
              activeScreen === item.id ||
              (item.id === 'catalog' &&
                (activeScreen === 'pdp' ||
                  activeScreen === 'studio' ||
                  activeScreen === 'compare' ||
                  activeScreen === 'lab'));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#005baf] ${
                  isActive
                    ? 'bg-white text-[#005baf] shadow-[0_2px_8px_rgba(10,37,64,0.08)]'
                    : 'text-[#404754] hover:text-[#0a2540] hover:bg-white/60'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Language Switcher + Primary Cart Action */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={toggleLang}
            aria-label={lang === 'en' ? 'Switch language to Gujarati' : 'Switch language to English'}
            title={lang === 'en' ? 'Switch to ગુજરાતી' : 'Switch to English'}
            className="inline-flex items-center gap-1.5 h-11 px-3 rounded-xl bg-[#f4f9fd] hover:bg-[#eaf4fc] border border-[#d6e6f5] text-xs font-bold text-[#0a2540] whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[#005baf]"
          >
            <Globe className="w-3.5 h-3.5 text-[#005baf] shrink-0" aria-hidden="true" />
            <span className={lang === 'en' ? 'text-[#005baf]' : 'text-[#717785]'}>EN</span>
            <span className="text-[#c1d9f0]" aria-hidden="true">/</span>
            <span className={lang === 'gu' ? 'text-[#005baf]' : 'text-[#717785]'}>ગુજ</span>
          </button>

          {ONLINE_CHECKOUT_ENABLED ? (
            <button
              type="button"
              onClick={onOpenCart}
              className="inline-flex items-center gap-2.5 h-11 px-4 sm:px-5 rounded-xl bg-[#005baf] hover:bg-[#004d94] text-white text-sm font-semibold whitespace-nowrap shrink-0 shadow-[0_4px_12px_-2px_rgba(0,91,175,0.32)] transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005baf]"
            >
              <ShoppingBag className="w-4 h-4 shrink-0 text-[#c2e8ff]" aria-hidden="true" />
              <span className="hidden sm:inline">{t('nav.cart')}</span>
              <span className="font-tech text-xs font-bold bg-white/15 px-2 py-0.5 rounded-md tabular-nums">
                {cartCount}
              </span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('servicing')}
              className="inline-flex items-center gap-2 h-11 px-4 sm:px-5 rounded-xl bg-[#005baf] hover:bg-[#004d94] text-white text-sm font-semibold whitespace-nowrap shrink-0 shadow-[0_4px_12px_-2px_rgba(0,91,175,0.32)] transition-all duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005baf]"
            >
              <Wrench className="w-4 h-4 shrink-0 text-[#c2e8ff]" aria-hidden="true" />
              <span>{t('nav.bookVisit')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Compact Mobile Navigation Strip */}
      <nav
        className="flex md:hidden items-center justify-between px-4 py-2 border-t border-[#d6e6f5] bg-white/95 overflow-x-auto gap-2"
        aria-label="Mobile Navigation"
      >
        {navItems.map((item) => {
          const isActive =
            activeScreen === item.id ||
            (item.id === 'catalog' &&
              (activeScreen === 'pdp' ||
                activeScreen === 'studio' ||
                activeScreen === 'compare' ||
                activeScreen === 'lab'));
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`text-xs font-semibold whitespace-nowrap shrink-0 px-3 py-1.5 rounded-lg transition-colors ${
                isActive ? 'bg-[#eaf4fc] text-[#005baf]' : 'text-[#404754]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
