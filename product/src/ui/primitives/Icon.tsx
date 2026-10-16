import type { SVGProps } from "react";

/**
 * Line icons drawn to the system: square caps, mitred joins, 2px strokes on a
 * 20px grid. Add an icon by adding a path set to `paths`.
 */
const paths = {
  plus: <path d="M10 3v14M3 10h14" />,
  close: <path d="M4.5 4.5l11 11M15.5 4.5l-11 11" />,
  back: <path d="M9 4l-6 6 6 6M3 10h14" />,
  arrow: <path d="M11 4l6 6-6 6M17 10H3" />,
  file: (
    <>
      <path d="M4 2h8l4 4v12H4z" />
      <path d="M12 2v4h4" />
    </>
  ),
  link: (
    <>
      <path d="M8.5 11.5l3-3" />
      <path d="M7 9L4.5 11.5a2.5 2.5 0 003.5 3.5L10.5 12.5" />
      <path d="M13 11l2.5-2.5A2.5 2.5 0 0012 5L9.5 7.5" />
    </>
  ),
  note: (
    <>
      <path d="M3 3h14v14H3z" />
      <path d="M6 7h8M6 10h8M6 13h5" />
    </>
  ),
  trash: (
    <>
      <path d="M3 5h14M8 5V3h4v2" />
      <path d="M5 5l1 12h8l1-12" />
    </>
  ),
  edit: <path d="M3 17h3.5L16 7.5 12.5 4 3 13.5zM11 5.5L14.5 9" />,
  send: <path d="M3 10l14-7-5 14-2.5-5.5z" />,
  lesson: (
    <>
      <path d="M2 5l8-3 8 3-8 3z" />
      <path d="M5 6.5V12c1.5 1.5 3 2 5 2s3.5-.5 5-2V6.5" />
    </>
  ),
  upload: <path d="M10 13V3M5.5 7.5L10 3l4.5 4.5M3 13v4h14v-4" />,
  chat: <path d="M3 3h14v10H9l-4 4v-4H3z" />,
  panel: (
    <>
      <path d="M2 3h16v14H2z" />
      <path d="M7 3v14" />
    </>
  ),
  external: <path d="M11 3h6v6M17 3l-8 8M8 5H3v12h12v-5" />,
  menu: <path d="M3 5h14M3 10h14M3 15h14" />,
} as const;

export type IconName = keyof typeof paths;

export function Icon({
  name,
  size = 16,
  ...rest
}: { name: IconName; size?: number } & Omit<SVGProps<SVGSVGElement>, "name">) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="square"
      strokeLinejoin="miter"
      aria-hidden="true"
      focusable="false"
      style={{ flex: "none" }}
      {...rest}
    >
      {paths[name]}
    </svg>
  );
}
