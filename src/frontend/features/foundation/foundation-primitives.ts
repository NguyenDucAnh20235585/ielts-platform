import styles from "./foundation.module.css";

export const foundationClasses = {
  container: "w-[min(1280px,calc(100%_-_112px))] [margin-inline:auto] [@media(max-width:900px)_and_(width>600px)]:w-[calc(100%_-_64px)] [@media(max-width:600px)]:w-[calc(100%_-_36px)]",
  brand: "inline-flex shrink-0 items-center gap-[16px] [font-family:var(--serif)] text-[23px] font-[700] tracking-[-0.8px] before:w-[3px] before:h-[28px] before:bg-[var(--primary)] before:content-[''] [@media(max-width:900px)_and_(width>600px)]:gap-[12px] [@media(max-width:900px)_and_(width>600px)]:text-[20px] [@media(max-width:600px)]:gap-[9px] [@media(max-width:600px)]:text-[17px] [@media(max-width:600px)]:before:w-[2px] [@media(max-width:600px)]:before:h-[24px] motion-safe:[[data-theme-ready=true]_&]:before:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease,transform_180ms_ease]",
  corner: "absolute z-[-1] w-[clamp(260px,29vw,450px)] aspect-square border border-solid border-[color:var(--secondary)] rounded-[50%] opacity-[0.6] pointer-events-none after:absolute after:inset-[14px] after:[border-radius:inherit] after:bg-[var(--secondary)] after:content-[''] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease,transform_180ms_ease] motion-safe:[[data-theme-ready=true]_&]:after:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease,transform_180ms_ease]",
  cornerTop: "top-0 left-0 [transform:translate(-67%,-65%)]",
  cornerBottom: "right-0 bottom-0 [transform:translate(54%,49%)]",
  skipLink: `${styles.skipLink} fixed z-[10] top-[12px] left-[16px] px-[18px] py-[12px] rounded-[6px] bg-[var(--primary)] [transform:translateY(-180%)] focus:[transform:translateY(0)]`,
} as const;
