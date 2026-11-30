// Re-mounts on every navigation, giving each page a soft fade-in.
// Opacity only: transforms here would break `position: fixed` sidebars/navs below.
export default function LocaleTemplate({ children }: { children: React.ReactNode }) {
  return <div className="page-enter">{children}</div>;
}
