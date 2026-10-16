import s from "./PlusSign.module.css";

export function PlusSign({ size = 14 }: { size?: number }) {
  return <span className={s.sign} style={{ width: size, height: size }} aria-hidden="true" />;
}
