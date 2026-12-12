/** Ein Lucide-Symbol (SVG-Text aus lucide-static), in der Schriftfarbe und -größe des Umfelds. */
export function SvgIcon({ svg, className = "" }: { svg: string; className?: string }) {
  return <span className={`svg-icon ${className}`} aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg }} />;
}
