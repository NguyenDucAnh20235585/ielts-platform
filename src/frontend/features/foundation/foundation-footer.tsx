import Link from "next/link";
import FoundationIcon from "./foundation-icons";
import styles from "./foundation.module.css";
import { foundationClasses } from "./foundation-primitives";

export function FoundationFooter() {
  return (
    <footer className="shrink-0 [border-top:1px_solid_var(--border)] bg-[var(--surface)] motion-safe:[[data-theme-ready=true]_&]:[transition:background-color_180ms_ease,border-color_180ms_ease,color_180ms_ease,outline-color_180ms_ease,transform_180ms_ease]">
      <div className={`${foundationClasses.container} flex min-h-[74px] items-center justify-between gap-[20px] [@media(max-width:600px)]:min-h-[68px] [@media(max-width:600px)_and_(width>380px)]:gap-[10px] [@media(max-width:380px)]:gap-[10px] [@media(max-width:380px)]:flex-col [@media(max-width:380px)]:justify-center [@media(max-width:380px)]:py-[14px]`}>
        <Link href="/" className="[font-family:var(--serif)] text-[18px] font-[700] tracking-[-0.6px] [@media(max-width:600px)]:text-[14px]">Ms Chau’s IELTS</Link>
        <a href="mailto:mschau.ielts@gmail.com" className={`${styles.contactLink} inline-flex items-center gap-[9px] text-[12px] leading-[1.6] [&>svg]:shrink-0 [@media(max-width:600px)]:gap-[6px] [@media(max-width:600px)]:text-[10px] [@media(max-width:600px)]:[&>svg]:size-[16px]`}>
          <FoundationIcon name="mail" width="19" height="19" />
          <span>mschau.ielts@gmail.com</span>
        </a>
      </div>
    </footer>
  );
}
