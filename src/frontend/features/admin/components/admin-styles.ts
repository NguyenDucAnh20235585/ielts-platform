export const themeTransition =
  "motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease]";

export const adminControls = [
  "[&_svg]:shrink-0 [&_fieldset]:min-w-0 [&_button:disabled]:cursor-not-allowed! [&_button:disabled]:opacity-50",
  "[&_:focus-visible:not([data-workspace-local-focus])]:[outline:3px_solid_var(--brand-accent)] [&_:focus-visible:not([data-workspace-local-focus])]:outline-offset-[5px]",
].join(" ");

export const pageHeading =
  "text-[clamp(25px,2.4vw,32px)] font-[700] leading-[1.4] tracking-[-0.7px] text-[color:var(--text)] [overflow-wrap:anywhere]";
export const sectionHeading = "text-[20px] font-[600] leading-[1.5] [@media(max-width:600px)]:text-[18px]";

export const listDividers = "divide-y divide-[color:var(--border)] border-y border-solid border-[color:var(--border)]";
export const listRow = [
  "grid min-w-0 grid-cols-1 items-center gap-x-5 gap-y-2 px-1 py-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:px-2",
  "hover:bg-[var(--surface-hover)] focus-within:bg-[var(--surface-hover)]",
  themeTransition,
].join(" ");
export const textAction = [
  "inline-flex min-h-11 items-center gap-2 rounded-md text-[13px]! font-medium! text-[color:var(--primary)]!",
  "hover:underline! hover:underline-offset-4",
  themeTransition,
].join(" ");

const button = [
  "inline-flex items-center justify-center gap-[8px] rounded-[8px] border border-solid font-[600]! leading-[1.6]! whitespace-nowrap",
  themeTransition,
].join(" ");
export const actionButton = `${button} min-h-[44px] px-[16px] py-[10px] text-[13px]!`;
const smallAction = `${button} min-h-[36px] px-[10px] py-[7px] text-[12px]!`;
const primaryColors =
  "border-[color:var(--primary)] bg-[var(--primary)] text-[color:var(--on-primary)]! hover:not-disabled:border-[color:var(--primary-hover)] hover:not-disabled:bg-[var(--primary-hover)]";
const secondaryColors =
  "border-[color:var(--control-border)] bg-[var(--surface)] text-[color:var(--text)]! hover:not-disabled:border-[color:var(--brand-accent)] hover:not-disabled:bg-[var(--surface-hover)]";

export const primaryButton = `${actionButton} ${primaryColors}`;
export const secondaryButton = `${actionButton} ${secondaryColors}`;
export const dangerButton = `${actionButton} border-[color:var(--danger)] bg-[var(--danger-surface)] text-[color:var(--danger)] enabled:hover:bg-[var(--danger)] enabled:hover:text-[color:var(--danger-surface)]`;
export const smallPrimary = `${smallAction} ${primaryColors}`;
export const smallSecondary = `${smallAction} ${secondaryColors}`;

const controlBase = [
  "min-h-[44px] min-w-0 rounded-[8px] border border-solid border-[color:var(--control-border)] bg-[var(--background)] px-[12px] py-[10px]",
  "font-[400]! leading-[1.6]! text-[color:var(--text)] placeholder:text-[color:var(--text-muted)]",
  "enabled:hover:border-[color:var(--brand-accent)] focus:border-[color:var(--brand-accent)] disabled:cursor-not-allowed disabled:border-[color:var(--border)] disabled:text-[color:var(--text-muted)]",
  "[&:is(textarea)]:resize-y [&:is(select):enabled]:cursor-pointer",
  themeTransition,
].join(" ");
export const control = `${controlBase} w-full text-[13px]!`;
export const filterSelect = `${controlBase} text-[12px]!`;

// Keep the page locked until the last open Admin dialog closes.
export const dialogSurface = [
  "overflow-y-auto overscroll-contain bg-[var(--surface)] text-[color:var(--text)]",
  "backdrop:bg-[color:color-mix(in_srgb,var(--text)_35%,transparent)] [html:has(&[open])]:overflow-hidden",
].join(" ");
export const sideDrawer = `${dialogSurface} fixed inset-y-0 left-0 m-0 h-dvh max-h-none w-[min(320px,calc(100%_-_24px))] max-w-none border-0`;

export const modalFooter = [
  "flex flex-wrap items-center justify-end gap-[10px] border-t border-solid border-[color:var(--border)] bg-[var(--background)] px-[24px] py-[16px]",
  "[@media(max-width:560px)]:px-[18px] [@media(max-width:560px)]:py-[14px] [@media(max-width:560px)]:[&>button]:w-full",
  themeTransition,
].join(" ");

export const panel = `min-w-0 rounded-[14px] border border-solid border-[color:var(--border)] bg-[var(--surface)] ${themeTransition}`;
export const headingIcon = `grid size-[40px] shrink-0 place-items-center rounded-[9px] bg-[var(--secondary)] text-[color:var(--on-secondary)] ${themeTransition}`;
