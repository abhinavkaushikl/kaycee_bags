'use client';

/**
 * Single place GSAP is configured. Import `gsap` and the plugins from here,
 * never from 'gsap' directly, so registration can't be missed and the custom
 * eases are guaranteed to exist before a timeline asks for one.
 */

import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Observer } from 'gsap/Observer';
import { CustomEase } from 'gsap/CustomEase';
import { InertiaPlugin } from 'gsap/InertiaPlugin';

import { EASES } from '@/physics.config';

let registered = false;

if (typeof window !== 'undefined' && !registered) {
  gsap.registerPlugin(ScrollTrigger, Observer, CustomEase, InertiaPlugin);

  for (const [name, path] of Object.entries(EASES)) {
    // CustomEase.create is idempotent per name, but guard anyway for fast refresh.
    if (!CustomEase.get(name)) CustomEase.create(name, path);
  }

  // Nothing on this page should ever move on a built-in linear curve.
  gsap.defaults({ ease: 'kaycei', duration: 0.6 });

  registered = true;
}

export { gsap, ScrollTrigger, Observer, CustomEase, InertiaPlugin };
