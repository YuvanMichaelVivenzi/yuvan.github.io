/**
 * Personal Developer Portfolio — Interactive Behavior
 * Vanilla ES6+ JavaScript with zero external dependencies.
 */

(() => {
  'use strict';

  const MOBILE_BREAKPOINT = 860;
  const THEME_STORAGE_KEY = 'portfolio-theme';
  const darkMediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
  let toastTimerId = null;

  const getStoredTheme = () => {
    try {
      const value = window.localStorage.getItem(THEME_STORAGE_KEY);
      return value === 'light' || value === 'dark' ? value : null;
    } catch {
      return null;
    }
  };

  const getEffectiveTheme = () => {
    const explicit = document.documentElement.getAttribute('data-theme');
    if (explicit === 'light' || explicit === 'dark') return explicit;
    return darkMediaQuery.matches ? 'dark' : 'light';
  };

  const initialTheme = getStoredTheme();
  if (initialTheme) {
    document.documentElement.setAttribute('data-theme', initialTheme);
  }

  /**
   * Show an accessible non-blocking toast message.
   * @param {string} message
   */
  const showToast = (message) => {
    const toast = document.getElementById('ui-toast');
    if (!toast) return;

    toast.textContent = message;
    toast.hidden = false;

    if (toastTimerId) {
      window.clearTimeout(toastTimerId);
    }

    toastTimerId = window.setTimeout(() => {
      toast.hidden = true;
      toast.textContent = '';
    }, 3600);
  };

  /**
   * Sticky header elevation and mobile navigation drawer behavior.
   */
  const initNavigation = () => {
    const header = document.getElementById('site-header');
    const navToggle = document.getElementById('nav-toggle');
    const navbar = document.getElementById('primary-nav');
    const navLinks = Array.from(document.querySelectorAll('.nav-link'));

    if (!header || !navToggle || !navbar) return;

    const setMenuState = (isOpen) => {
      navbar.classList.toggle('is-open', isOpen);
      navToggle.setAttribute('aria-expanded', String(isOpen));
      navToggle.setAttribute(
        'aria-label',
        isOpen ? 'Close navigation menu' : 'Open navigation menu'
      );
    };

    navToggle.addEventListener('click', () => {
      const currentlyOpen = navToggle.getAttribute('aria-expanded') === 'true';
      setMenuState(!currentlyOpen);
    });

    navLinks.forEach((link) => {
      link.addEventListener('click', () => {
        setMenuState(false);
      });
    });

    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && navbar.classList.contains('is-open')) {
        setMenuState(false);
        navToggle.focus();
      }
    });

    document.addEventListener('click', (event) => {
      if (
        navbar.classList.contains('is-open') &&
        !header.contains(event.target)
      ) {
        setMenuState(false);
      }
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > MOBILE_BREAKPOINT && navbar.classList.contains('is-open')) {
        setMenuState(false);
      }
    });

    const updateHeaderElevation = () => {
      header.classList.toggle('is-scrolled', window.scrollY > 12);
    };

    updateHeaderElevation();
    window.addEventListener('scroll', updateHeaderElevation, { passive: true });
  };

  /**
   * Highlight the active navigation link based on scroll position.
   */
  const initActiveSectionTracking = () => {
    const navLinks = Array.from(document.querySelectorAll('.nav-link'));
    const sections = navLinks
      .map((link) => document.getElementById(link.dataset.section))
      .filter(Boolean);

    if (sections.length === 0) return;

    const setActiveLink = (sectionId) => {
      navLinks.forEach((link) => {
        const isCurrent = link.dataset.section === sectionId;
        link.classList.toggle('is-active', isCurrent);
        if (isCurrent) {
          link.setAttribute('aria-current', 'location');
        } else {
          link.removeAttribute('aria-current');
        }
      });
    };

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

          if (visible.length > 0) {
            setActiveLink(visible[0].target.id);
          }
        },
        {
          rootMargin: '-25% 0px -55% 0px',
          threshold: [0.15, 0.35, 0.6],
        }
      );

      sections.forEach((section) => observer.observe(section));
    }

    window.addEventListener(
      'scroll',
      () => {
        const nearBottom =
          window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24;
        if (nearBottom) {
          setActiveLink(sections[sections.length - 1].id);
        }
      },
      { passive: true }
    );
  };

  /**
   * Subtle scroll-triggered entrance animations respecting reduced motion.
   */
  const initScrollReveal = () => {
    const revealItems = Array.from(document.querySelectorAll('[data-reveal]'));
    if (revealItems.length === 0) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      revealItems.forEach((item) => item.classList.add('is-visible'));
      return;
    }

    const revealObserver = new IntersectionObserver(
      (entries, observer) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );

    revealItems.forEach((item) => revealObserver.observe(item));
  };

  /**
   * Reusable filter button group controller.
   * @param {{ selector: string, dataKey: string, onChange: (value: string) => void }} config
   */
  const initFilterGroup = ({ selector, dataKey, onChange }) => {
    const buttons = Array.from(document.querySelectorAll(selector));
    if (buttons.length === 0) return;

    buttons.forEach((button) => {
      button.addEventListener('click', () => {
        const selectedValue = button.dataset[dataKey];
        buttons.forEach((btn) => {
          const isActive = btn === button;
          btn.classList.toggle('is-active', isActive);
          btn.setAttribute('aria-pressed', String(isActive));
        });
        onChange(selectedValue);
      });
    });
  };

  /**
   * Filter skills by familiarity level and projects by category.
   */
  const initFilters = () => {
    const skillCategories = Array.from(document.querySelectorAll('.skill-category'));
    const skillItems = Array.from(document.querySelectorAll('.skill-item'));

    initFilterGroup({
      selector: '[data-skill-filter]',
      dataKey: 'skillFilter',
      onChange: (level) => {
        skillItems.forEach((item) => {
          const matches = level === 'all' || item.dataset.level === level;
          item.classList.toggle('is-hidden', !matches);
        });

        skillCategories.forEach((category) => {
          const hasVisibleItem = category.querySelector('.skill-item:not(.is-hidden)') !== null;
          category.hidden = !hasVisibleItem;
        });
      },
    });

    const projectCards = Array.from(document.querySelectorAll('.project-card'));

    initFilterGroup({
      selector: '[data-project-filter]',
      dataKey: 'projectFilter',
      onChange: (category) => {
        projectCards.forEach((card) => {
          const matches = category === 'all' || card.dataset.category === category;
          card.classList.toggle('is-hidden', !matches);
        });
      },
    });
  };

  /**
   * Copy direct contact email to clipboard with fallback feedback.
   */
  const initCopyActions = () => {
    const copyButtons = Array.from(document.querySelectorAll('[data-copy-text]'));
    copyButtons.forEach((button) => {
      button.addEventListener('click', async () => {
        const value = button.dataset.copyText || '';
        const label = button.dataset.channelLabel || 'Value';
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(value);
          }
          showToast(`${label} (${value}) copied to clipboard.`);
        } catch {
          showToast(`${label}: ${value}`);
        }
      });
    });
  };

  /**
   * Initialize manual light/dark mode toggle while respecting system preference.
   */
  const initThemeToggle = () => {
    const themeToggle = document.getElementById('theme-toggle');
    if (!themeToggle) return;

    const syncToggleButton = () => {
      const isDark = getEffectiveTheme() === 'dark';
      themeToggle.setAttribute('aria-pressed', String(isDark));
      themeToggle.setAttribute(
        'aria-label',
        isDark ? 'Switch to light mode' : 'Switch to dark mode'
      );
    };

    syncToggleButton();

    themeToggle.addEventListener('click', () => {
      const nextTheme = getEffectiveTheme() === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', nextTheme);
      try {
        window.localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
      } catch {
        // Ignore storage restrictions
      }
      syncToggleButton();
    });

    if (typeof darkMediaQuery.addEventListener === 'function') {
      darkMediaQuery.addEventListener('change', () => {
        if (!getStoredTheme()) {
          syncToggleButton();
        }
      });
    }
  };

  document.addEventListener('DOMContentLoaded', () => {
    initThemeToggle();
    initNavigation();
    initActiveSectionTracking();
    initScrollReveal();
    initFilters();
    initCopyActions();
  });
})();
