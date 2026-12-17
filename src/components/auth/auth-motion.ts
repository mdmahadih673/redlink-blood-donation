import type { Variants } from "framer-motion";

export const AUTH_EASE = [0.22, 1, 0.36, 1] as const;

export const authContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.045,
      delayChildren: 0.02,
    },
  },
};

export const authFieldVariants: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.32, ease: AUTH_EASE },
  },
};

export const authBrandContainerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.07,
      delayChildren: 0.03,
    },
  },
};

export const authBrandItemVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.38, ease: AUTH_EASE },
  },
};

export const authAlertVariants: Variants = {
  hidden: { opacity: 0, y: -4 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.2, ease: AUTH_EASE },
  },
  exit: {
    opacity: 0,
    y: -4,
    transition: { duration: 0.15, ease: AUTH_EASE },
  },
};

export const authButtonMotion = {
  whileHover: { scale: 1.01 },
  whileTap: { scale: 0.99 },
  transition: { duration: 0.15, ease: AUTH_EASE },
} as const;
