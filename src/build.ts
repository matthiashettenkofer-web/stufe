// Filled in by vite.config.ts at build time.
declare const __BUILD_COMMIT__: string;
declare const __BUILD_TIME__: string;
declare const __GUIDE_URL__: string;

export const buildCommit = __BUILD_COMMIT__;
export const buildTime = __BUILD_TIME__;
/** Guide for the shortcuts on GitHub; empty if the repository is not known. */
export const guideUrl = __GUIDE_URL__;
